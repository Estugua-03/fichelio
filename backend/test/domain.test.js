import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../src/auth.js";
import {
  exploration, invitationConflict, objectId, ownUser, paging, pairKey, publicUser, readableResource, resourceFields,
} from "../src/domain.js";
import { detectFile, filename, inspectUpload, MAX_BYTES } from "../src/files.js";
import { User } from "../src/models/User.js";

const alice = "ac5a5d19b45742fcaacda001";
const bob = "ac5a5d19b45742fcaacda002";
const fields = {
  title: "  Résumé angular  ", description: "Événements", kind: "Fiche de révision",
  subject: "Développement web", visibility: "private", keywords: " Angular, RxJS, Angular ",
};

test("validation des métadonnées et préparation de la recherche", () => {
  const validated = resourceFields(fields);
  assert.deepEqual(validated.keywords, ["Angular", "RxJS"]);
  assert.equal(validated.title, "Résumé angular");
  assert.match(validated.searchText, /resume angular evenements angular rxjs/);
  assert.throws(() => resourceFields({ ...fields, kind: "inconnu" }), { status: 400 });
  assert.throws(() => resourceFields({ ...fields, title: " x " }), { status: 400 });
  assert.throws(() => resourceFields({ ...fields, keywords: ["a".repeat(33)] }), { status: 400 });
  assert.throws(() => resourceFields({ ...fields, keywords: Array(11).fill("a") }), { status: 400 });
});

test("recherche littérale publique, filtres, tri et pagination bornée", () => {
  const query = exploration({ q: "É.*", kind: "Annale", subject: "Mathématiques", sort: "ancien", limit: "4", page: "3" });
  assert.deepEqual(query, {
    filter: { visibility: "public", deleting: false, searchText: { $regex: "e\\.\\*" }, kind: "Annale", subject: "Mathématiques" },
    page: { page: 3, limit: 4 }, sort: { publishedAt: 1, _id: 1 },
  });
  assert.equal(exploration({}).sort.publishedAt, -1);
  assert.throws(() => paging({ limit: "31" }), { status: 400 });
  assert.throws(() => paging({ page: ["2"] }), { status: 400 });
  assert.throws(() => objectId("non"), { status: 400 });
});

test("règles communes des accès privés et projection minimale d'un étudiant", () => {
  const user = { _id: alice, name: "Alice", email: "alice@example.test", passwordHash: "interne" };
  assert.deepEqual(publicUser(user), { id: alice, name: "Alice" });
  assert.equal(ownUser(user).email, user.email);
  assert.equal("passwordHash" in ownUser(user), false);
  assert.deepEqual(readableResource("r"), { _id: "r", deleting: false, visibility: "public" });
  assert.deepEqual(readableResource("r", alice, ["friend"]).$or, [
    { visibility: "public" }, { owner: alice },
    { visibility: "private", shares: { $elemMatch: { user: alice, friendship: { $in: ["friend"] } } } },
  ]);
});

test("l'identité de la paire est unique et les trois conflits sont distincts", () => {
  assert.equal(pairKey(alice, bob), pairKey(bob, alice));
  assert.throws(() => pairKey(alice, alice), { status: 400 });
  assert.match(invitationConflict({ status: "accepted" }, alice), /amis/);
  assert.match(invitationConflict({ status: "pending", sender: alice }, alice), /déjà envoyée/);
  assert.match(invitationConflict({ status: "pending", sender: bob }, alice), /vous a déjà invité/);
});

test("l'authentification distingue visiteur, JWT valable et expiration", () => {
  const secret = "secret-de-tests-local-sans-usage-reel";
  const issue = expiresIn => jwt.sign({}, secret, { issuer: "fichelio", subject: alice, expiresIn });
  function check(middleware, header) {
    const req = { get: () => header };
    let error;
    middleware(req, null, value => { error = value; });
    return { user: req.userId, status: error?.status };
  }
  assert.deepEqual(check(authMiddleware(secret, false)), { user: undefined, status: undefined });
  assert.equal(check(authMiddleware(secret)).status, 401);
  assert.equal(check(authMiddleware(secret), "Bearer " + issue(60)).user, alice);
  assert.equal(check(authMiddleware(secret, false), "Bearer " + issue(-1)).status, 401);
  assert.equal(check(authMiddleware(secret), "Bearer corrompu").status, 401);
});

test("le modèle conserve le nom et hache le mot de passe sans MongoDB", async () => {
  const user = new User({ name: " Élise ", email: "ELISE@example.test", password: "mot-de-passe-de-test" });
  await user.validate();
  assert.equal(user.nameSearch, "elise");
  assert.equal(user.email, "elise@example.test");
  assert.equal(user._plainPassword, undefined);
  assert.equal(await user.verifyPassword("mot-de-passe-de-test"), true);
  assert.equal(await user.verifyPassword("mot-de-passe-different"), false);
});

test("contrôle des noms, signatures et taille indépendamment du MIME annoncé", async () => {
  assert.equal(filename("Feuille 1.PDF"), "Feuille 1.PDF");
  assert.throws(() => filename("../autre.pdf"), { status: 400 });
  assert.throws(() => filename("fiche.svg"), { status: 415 });
  assert.deepEqual(detectFile("fiche.pdf", Buffer.from("%PDF-1.7")), { mimeType: "application/pdf", preview: true });
  assert.throws(() => detectFile("fiche.png", Buffer.from("%PDF-1.7")), { status: 415 });
  assert.throws(() => detectFile("fiche.docx", Buffer.from("PK")), { status: 415 });
  await assert.rejects(() => inspectUpload({ size: MAX_BYTES + 1 }), { status: 413 });
  await assert.rejects(() => inspectUpload(null), { status: 400 });
});
