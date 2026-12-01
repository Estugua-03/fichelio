import jwt from "jsonwebtoken";
import { Router } from "express";
import { User } from "./models/User.js";
import { HttpError, objectId, ownUser, string } from "./domain.js";

function credentials(body) {
  const email = string(body?.email, "Adresse e-mail", 3, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Adresse e-mail invalide.");
  const password = body?.password;
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, "Mot de passe : au moins 8 caractères et au plus 72 octets.");
  }
  return { email, password };
}

export function authMiddleware(secret, required = true) {
  return (req, _res, next) => {
    const header = req.get("authorization");
    if (!header && !required) return next();
    try {
      if (!header?.startsWith("Bearer ")) throw new HttpError(401, "Connexion requise.");
      const token = jwt.verify(header.slice(7), secret, { algorithms: ["HS256"], issuer: "fichelio" });
      req.userId = objectId(token.sub);
    } catch (error) {
      return next(new HttpError(401, header ? "Votre session est invalide ou expirée." : "Connexion requise."));
    }
    next();
  };
}

export function accountRoutes(secret) {
  const router = Router();
  const auth = authMiddleware(secret);
  const session = user => ({
    token: jwt.sign({}, secret, { algorithm: "HS256", issuer: "fichelio", subject: user.id, expiresIn: "2h" }),
    user: ownUser(user),
  });

  router.post("/auth/register", async (req, res) => {
    const name = string(req.body?.name, "Nom public", 2, 80);
    const user = await User.create({ name, ...credentials(req.body) });
    res.status(201).json(session(user));
  });

  router.post("/auth/login", async (req, res) => {
    const { email, password } = credentials(req.body);
    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await user.verifyPassword(password))) throw new HttpError(401, "Identifiants incorrects.");
    res.json(session(user));
  });

  router.get("/users/me", auth, async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw new HttpError(401, "Compte indisponible.");
    res.json(ownUser(user));
  });

  router.put("/users/me", auth, async (req, res) => {
    const name = string(req.body?.name, "Nom public", 2, 80);
    const user = await User.findById(req.userId);
    if (!user) throw new HttpError(401, "Compte indisponible.");
    user.name = name;
    await user.save();
    res.json(ownUser(user));
  });

  return router;
}
