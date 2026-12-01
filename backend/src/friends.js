import { Router } from "express";
import { User } from "./models/User.js";
import { Friendship, otherParty, relationships } from "./models/Friendship.js";
import { Resource } from "./models/Resource.js";
import { choice, HttpError, invitationConflict, literalSearch, objectId, pageResult, paging, pairKey, publicUser, string } from "./domain.js";

export function activeFriends(userId) {
  return Friendship.find(relationships(userId, "accepted")).lean();
}

export function friendIds(friends) {
  return friends.map(friend => friend._id);
}

export function friendRoutes(auth) {
  const router = Router();
  router.use(["/people", "/friends"], auth);

  router.get("/people", async (req, res) => {
    const term = string(req.query.q, "Nom public", 2, 80);
    const page = paging(req.query);
    const filter = { _id: { $ne: req.userId }, nameSearch: { $regex: literalSearch(term) } };
    const [users, total] = await Promise.all([
      User.find(filter).select("name").sort({ nameSearch: 1, _id: 1 }).skip((page.page - 1) * page.limit).limit(page.limit).lean(),
      User.countDocuments(filter),
    ]);
    const pairs = users.map(user => pairKey(req.userId, String(user._id)));
    const relations = await Friendship.find({ pair: { $in: pairs } }).lean();
    const byPair = new Map(relations.map(relation => [relation.pair, relation]));
    const items = users.map(user => {
      const publicProfile = publicUser(user);
      const relation = byPair.get(pairKey(req.userId, publicProfile.id));
      const relationship = relation?.status === "pending"
        ? (String(relation.sender) === req.userId ? "sent" : "received")
        : (relation?.status ?? "none");
      return { ...publicProfile, relationship };
    });
    res.json(pageResult(items, total, page));
  });

  router.get("/friends", async (req, res) => {
    const view = choice(req.query.view ?? "accepted", ["accepted", "received", "sent"], "Liste");
    const page = paging(req.query);
    let filter = relationships(req.userId, "accepted");
    if (view === "received") filter = { recipient: req.userId, status: "pending" };
    if (view === "sent") filter = { sender: req.userId, status: "pending" };
    const [relations, total] = await Promise.all([
      Friendship.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page.page - 1) * page.limit).limit(page.limit)
        .populate("sender recipient", "name").lean(),
      Friendship.countDocuments(filter),
    ]);
    const items = relations.map(relation => ({
      id: String(relation._id),
      person: publicUser(otherParty(relation, req.userId)),
      createdAt: relation.createdAt,
    }));
    res.json(pageResult(items, total, page));
  });

  router.post("/friends", async (req, res) => {
    const recipient = objectId(req.body?.userId);
    const pair = pairKey(req.userId, recipient);
    if (!(await User.exists({ _id: recipient }))) throw new HttpError(404, "Étudiant introuvable.");
    try {
      const relation = await Friendship.create({ pair, sender: req.userId, recipient });
      res.status(201).json({ id: relation.id });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const relation = await Friendship.findOne({ pair }).lean();
      throw new HttpError(409, relation ? invitationConflict(relation, req.userId) : "Relation modifiée. Réessayez.");
    }
  });

  router.patch("/friends/:id", async (req, res) => {
    const _id = objectId(req.params.id);
    const action = choice(req.body?.action, ["accept", "decline", "cancel", "remove"], "Action");
    let filter = { _id, status: "pending", recipient: req.userId };
    if (action === "accept") {
      const result = await Friendship.updateOne(filter, { $set: { status: "accepted" } });
      if (!result.matchedCount) throw new HttpError(404, "Invitation introuvable.");
      return res.status(204).end();
    }
    if (action === "cancel") filter = { _id, status: "pending", sender: req.userId };
    if (action === "remove") filter = { _id, ...relationships(req.userId, "accepted") };
    const removed = await Friendship.findOneAndDelete(filter);
    if (!removed) throw new HttpError(404, "Relation introuvable.");
    if (action === "remove") {
      // La suppression de la relation coupe l'accès avant le nettoyage
      // physique des partages, y compris si cette seconde écriture échoue.
      await Resource.updateMany({ "shares.friendship": _id }, { $pull: { shares: { friendship: _id } } })
        .catch(error => console.error("[partages] Nettoyage différé", error.name));
    }
    res.status(204).end();
  });

  return router;
}
