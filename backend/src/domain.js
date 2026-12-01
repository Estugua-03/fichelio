export const SUBJECTS = [
  "Développement web", "Bases de données", "Algorithmique", "Systèmes et réseaux",
  "Mathématiques", "Gestion de projet", "Anglais", "Autre",
];

export const KINDS = ["Cours", "Fiche de révision", "TD/TP", "Corrigé", "Annale", "Autre"];

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function string(value, label, min, max) {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
    throw new HttpError(400, `${label} : ${min} à ${max} caractères.`);
  }
  return value.trim();
}

export function choice(value, options, label) {
  if (!options.includes(value)) throw new HttpError(400, `${label} invalide.`);
  return value;
}

export function objectId(value) {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) {
    throw new HttpError(400, "Identifiant invalide.");
  }
  return value.toLowerCase();
}

export function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function literalSearch(value) {
  return normalize(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function resourceFields(body) {
  const title = string(body?.title, "Titre", 2, 120);
  const description = string(body?.description, "Description", 0, 1200);
  const subject = choice(body?.subject, SUBJECTS, "Matière");
  const kind = choice(body?.kind, KINDS, "Type");
  const visibility = choice(body?.visibility, ["public", "private"], "Visibilité");
  const raw = typeof body?.keywords === "string" ? body.keywords.split(",").filter(word => word.trim()) : body?.keywords;
  if (!Array.isArray(raw) || raw.length > 10) throw new HttpError(400, "Ajoutez au plus dix mots-clés.");
  const keywords = [...new Set(raw.map(word => string(word, "Mot-clé", 1, 32)))];
  return { title, description, subject, kind, visibility, keywords,
    searchText: normalize([title, description, ...keywords].join(" ")) };
}

function integer(value, fallback, max) {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^\d+$/.test(value) || Number(value) < 1 || Number(value) > max) {
    throw new HttpError(400, "Pagination invalide.");
  }
  return Number(value);
}

export function paging(query) {
  return { page: integer(query.page, 1, 10_000), limit: integer(query.limit, 9, 30) };
}

export function pageResult(items, total, { page, limit }) {
  return { items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function exploration(query) {
  const page = paging(query);
  const filter = { visibility: "public", deleting: false };
  if (query.q !== undefined) {
    const term = string(query.q, "Recherche", 0, 100);
    if (term) filter.searchText = { $regex: literalSearch(term) };
  }
  if (query.subject !== undefined) filter.subject = choice(query.subject, SUBJECTS, "Matière");
  if (query.kind !== undefined) filter.kind = choice(query.kind, KINDS, "Type");
  const direction = choice(query.sort ?? "recent", ["recent", "ancien"], "Tri") === "ancien" ? 1 : -1;
  return { filter, page, sort: { publishedAt: direction, _id: direction } };
}

export function publicUser(user) {
  return { id: String(user._id), name: user.name };
}

export function ownUser(user) {
  return { ...publicUser(user), email: user.email, createdAt: user.createdAt };
}

export function pairKey(left, right) {
  if (left === right) throw new HttpError(400, "Vous ne pouvez pas vous inviter.");
  return [left, right].sort().join(":");
}

export function invitationConflict(relation, sender) {
  if (relation.status === "accepted") return "Vous êtes déjà amis.";
  if (String(relation.sender) === sender) return "Invitation déjà envoyée.";
  return "Cette personne vous a déjà invité. Répondez à son invitation.";
}

export function grantClause(userId, friends) {
  return { shares: { $elemMatch: { user: userId, friendship: { $in: friends } } } };
}

export function readableResource(id, userId, friends = []) {
  const filter = { _id: id, deleting: false };
  if (!userId) return { ...filter, visibility: "public" };
  return { ...filter, $or: [
    { visibility: "public" },
    { owner: userId },
    { visibility: "private", ...grantClause(userId, friends) },
  ] };
}
