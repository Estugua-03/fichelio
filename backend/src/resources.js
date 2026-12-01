import { Router } from "express";
import mongoose from "mongoose";
import { finishDeletion } from "./maintenance.js";
import { Friendship, otherParty } from "./models/Friendship.js";
import { Resource } from "./models/Resource.js";
import { User } from "./models/User.js";
import { activeFriends, friendIds } from "./friends.js";
import { forgetFile, inspectUpload, uploadMiddleware } from "./files.js";
import {
  exploration, grantClause, HttpError, objectId, pageResult, paging, pairKey, publicUser, readableResource, resourceFields,
} from "./domain.js";

function serialize(resource, userId, active = []) {
  const person = publicUser(resource.owner);
  const own = person.id === userId;
  const currentShare = active.find(share => String(share.user) === userId);
  return {
    id: String(resource._id), owner: person, own, title: resource.title, description: resource.description,
    subject: resource.subject, kind: resource.kind, keywords: resource.keywords, visibility: resource.visibility,
    originalName: resource.originalName, mimeType: resource.mimeType, size: resource.size, preview: resource.preview,
    createdAt: resource.createdAt, updatedAt: resource.updatedAt, publishedAt: resource.publishedAt,
    sharedAt: currentShare?.grantedAt,
  };
}

function activeShares(resource, friends) {
  const valid = new Set(friends.map(friend => String(friend._id)));
  return resource.shares.filter(share => valid.has(String(share.friendship)));
}

async function sendPage(res, filter, page, sort, userId, friends = []) {
  const [resources, total] = await Promise.all([
    Resource.find(filter).sort(sort).skip((page.page - 1) * page.limit).limit(page.limit).populate("owner", "name").lean(),
    Resource.countDocuments(filter),
  ]);
  const items = resources.map(resource => serialize(resource, userId, activeShares(resource, friends)));
  res.json(pageResult(items, total, page));
}

function ownerFilter(req) {
  return { _id: objectId(req.params.id), owner: req.userId, deleting: false };
}

function missing() {
  return new HttpError(404, "Ressource introuvable ou inaccessible.");
}

async function readable(req, stored = false) {
  const id = objectId(req.params.id);
  const friends = req.userId ? await activeFriends(req.userId) : [];
  const query = Resource.findOne(readableResource(id, req.userId, friendIds(friends))).populate("owner", "name");
  if (stored) query.select("+storedName");
  const resource = await query.lean();
  if (!resource) throw missing();
  return { resource, friends };
}

export function resourceRoutes(auth, optional, directory) {
  const router = Router();
  const upload = uploadMiddleware(directory);

  router.get("/resources", optional, async (req, res) => {
    const { filter, page, sort } = exploration(req.query);
    await sendPage(res, filter, page, sort, req.userId);
  });

  router.get("/resources/mine", auth, async (req, res) => {
    await sendPage(res, { owner: req.userId, deleting: false }, paging(req.query), { createdAt: -1, _id: -1 }, req.userId);
  });

  router.get("/resources/shared", auth, async (req, res) => {
    const friends = await activeFriends(req.userId);
    await sendPage(res, { visibility: "private", deleting: false, ...grantClause(req.userId, friendIds(friends)) },
      paging(req.query), { updatedAt: -1, _id: -1 }, req.userId, friends);
  });

  router.post("/resources", auth, upload, async (req, res) => {
    let resource;
    let attemptedSave = false;
    try {
      const file = await inspectUpload(req.file);
      const fields = resourceFields(req.body);
      attemptedSave = true;
      resource = await Resource.create({
        ...fields, ...file, owner: req.userId,
        publishedAt: fields.visibility === "public" ? new Date() : undefined,
      });
    } catch (error) {
      if (req.file) {
        try {
          // Une erreur réseau peut arriver après la confirmation de
          // l’écriture côté MongoDB. Garder les octets si le document existe.
          const persisted = attemptedSave && await Resource.exists({ storedName: req.file.filename });
          if (!persisted) await forgetFile(req.file.path);
        } catch (cleanup) {
          console.error("[fichiers] Nettoyage de l’envoi à vérifier", cleanup.code ?? cleanup.name);
        }
      }
      throw error;
    }
    await resource.populate("owner", "name");
    res.status(201).json(serialize(resource, req.userId));
  });

  router.get("/resources/:id", optional, async (req, res) => {
    const { resource, friends } = await readable(req);
    res.json(serialize(resource, req.userId, activeShares(resource, friends)));
  });

  router.get("/resources/:id/file", optional, async (req, res, next) => {
    const { resource } = await readable(req, true);
    const inline = req.query.preview === "1";
    if (inline && !resource.preview) throw new HttpError(415, "Aperçu indisponible pour ce format.");
    if (inline) res.set("Content-Disposition", "inline");
    else res.attachment(resource.originalName);
    res.type(resource.mimeType);
    res.sendFile(resource.storedName, { root: directory, cacheControl: false, lastModified: false }, error => {
      if (error && !res.headersSent) next(error.status === 404 ? missing() : error);
      if (error && res.headersSent) next(error);
    });
  });

  router.put("/resources/:id", auth, async (req, res) => {
    const filter = ownerFilter(req);
    const fields = resourceFields(req.body);
    // Chaque transition de visibilité efface les partages dans la même
    // écriture que le changement de visibilité, même avec des requêtes concurrentes.
    const changed = { $ne: ["$visibility", fields.visibility] };
    const values = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, { $literal: value }]));
    const resource = await Resource.findOneAndUpdate(filter, [{ $set: {
      ...values,
      shares: { $cond: [changed, [], "$shares"] },
      visibilityRevision: { $cond: [changed, { $add: [{ $ifNull: ["$visibilityRevision", 0] }, 1] }, "$visibilityRevision"] },
      publishedAt: { $cond: [changed, fields.visibility === "public" ? "$$NOW" : "$$REMOVE", "$publishedAt"] },
    } }], { returnDocument: "after", updatePipeline: true }).populate("owner", "name").lean();
    if (!resource) throw missing();
    res.json(serialize(resource, req.userId));
  });

  router.delete("/resources/:id", auth, async (req, res) => {
    const { _id, owner } = ownerFilter(req);
    // Le tombstone retire immédiatement l'accès et autorise un nouvel essai
    // si le disque ou la suppression MongoDB échoue temporairement.
    const resource = await Resource.findOneAndUpdate({ _id, owner }, { $set: { deleting: true } }).select("+storedName");
    if (!resource) throw missing();
    await finishDeletion(resource, directory);
    res.status(204).end();
  });

  router.get("/resources/:id/shares", auth, async (req, res) => {
    const resource = await Resource.findOne(ownerFilter(req)).lean();
    if (!resource) throw missing();
    const friends = await activeFriends(req.userId);
    const shares = activeShares(resource, friends);
    const people = await User.find({ _id: { $in: shares.map(share => share.user) } }).select("name").lean();
    res.json(shares.flatMap(share => {
      const person = people.find(user => String(user._id) === String(share.user));
      return person ? [{ person: publicUser(person), grantedAt: share.grantedAt }] : [];
    }));
  });

  router.put("/resources/:id/shares/:userId", auth, async (req, res) => {
    const filter = ownerFilter(req);
    const user = objectId(req.params.userId);
    const resource = await Resource.findOne(filter).select("visibility +visibilityRevision").lean();
    if (!resource) throw missing();
    if (resource.visibility !== "private") throw new HttpError(409, "La ressource doit être privée.");
    const pair = pairKey(req.userId, user);
    const friend = await Friendship.findOne({ pair, status: "accepted" }).lean();
    if (!friend) throw new HttpError(403, "Le partage est réservé à vos amis.");
    const person = new mongoose.Types.ObjectId(user);
    const current = { user: person, friendship: friend._id };
    const grant = { _id: new mongoose.Types.ObjectId(), ...current, grantedAt: new Date() };
    const sameVisibility = { ...filter, visibility: "private", visibilityRevision: resource.visibilityRevision ?? null };
    // Deux générations d'amitié ne s'écrasent jamais. Un changement de
    // visibilité pendant la requête rend cette attribution obsolète.
    const updated = await Resource.updateOne({
      ...sameVisibility, shares: { $not: { $elemMatch: current } },
    }, { $push: { shares: grant } });
    if (!(await Friendship.exists({ _id: friend._id, status: "accepted" }))) {
      await Resource.updateOne(filter, { $pull: { shares: current } });
      throw new HttpError(409, "Cette amitié a pris fin.");
    }
    if (!updated.matchedCount && !(await Resource.exists({ ...sameVisibility, shares: { $elemMatch: current } }))) {
      throw new HttpError(409, "La ressource a changé. Rechargez la fiche.");
    }
    res.status(204).end();
  });

  router.delete("/resources/:id/shares/:userId", auth, async (req, res) => {
    const result = await Resource.updateOne(ownerFilter(req), { $pull: { shares: { user: objectId(req.params.userId) } } });
    if (!result.matchedCount) throw missing();
    res.status(204).end();
  });

  router.get("/activity", auth, async (req, res) => {
    const page = paging(req.query);
    const friends = await activeFriends(req.userId);
    const person = new mongoose.Types.ObjectId(req.userId);
    const valid = friendIds(friends);
    const owners = friends.map(friend => otherParty(friend, req.userId));
    const [result] = await Resource.aggregate([
      { $match: { deleting: false, $or: [
        { visibility: "public", owner: { $in: owners } },
        { visibility: "private", ...grantClause(person, valid) },
      ] } },
      { $set: { activityAt: { $cond: [
        { $eq: ["$visibility", "public"] }, "$publishedAt",
        { $max: { $map: {
          input: { $filter: { input: "$shares", as: "share", cond: { $and: [
            { $eq: ["$$share.user", person] }, { $in: ["$$share.friendship", valid] },
          ] } } },
          as: "share", in: "$$share.grantedAt",
        } } },
      ] } } },
      { $facet: {
        items: [
          { $sort: { activityAt: -1, _id: -1 } },
          { $skip: (page.page - 1) * page.limit }, { $limit: page.limit },
          { $project: { owner: 1, title: 1, visibility: 1, activityAt: 1 } },
        ],
        count: [{ $count: "total" }],
      } },
    ]);
    const items = await Resource.populate(result.items, { path: "owner", select: "name" });
    res.json(pageResult(items.map(item => ({
      id: String(item._id), owner: publicUser(item.owner), title: item.title,
      at: item.activityAt, kind: item.visibility === "public" ? "publication" : "share",
    })), result.count[0]?.total ?? 0, page));
  });

  return router;
}
