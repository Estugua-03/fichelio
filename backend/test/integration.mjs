import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createApp } from "../src/app.js";
import { Friendship } from "../src/models/Friendship.js";
import { Resource } from "../src/models/Resource.js";
import { User } from "../src/models/User.js";
import { MAX_BYTES } from "../src/files.js";
import { resumeStorageMaintenance } from "../src/maintenance.js";

const uri = process.env.FICHELIO_TEST_MONGO_URI ?? "mongodb://127.0.0.1:27017";
const dbName = "fichelio_test_" + randomUUID().replaceAll("-", "");
const secret = randomUUID() + randomUUID();
const angular = await readFile(new URL("../../demo/fiche-angular.pdf", import.meta.url));
const office = await readFile(new URL("../../demo/modele-cours.docx", import.meta.url));
const password = "Démo-Fichélio-2026!";
const baseFields = {
  title: "Fiche de révision Angular", description: "Composants et injection de dépendances",
  subject: "Développement web", kind: "Fiche de révision", keywords: ["Angular", "signaux"], visibility: "public",
};

let directory, server, base, alice, bob, charlie;

async function request(path, { method = "GET", as, body } = {}) {
  const headers = {};
  if (as) headers.authorization = "Bearer " + as.token;
  if (body && !(body instanceof FormData)) {
    headers["content-type"] = "application/json";
    body = JSON.stringify(body);
  }
  return fetch(base + path, { method, headers, body });
}

async function expectStatus(response, status) {
  assert.equal(response.status, status, response.status === status ? "" : await response.text());
  return response;
}

async function json(path, options, status = 200) {
  return (await expectStatus(await request(path, options), status)).json();
}

async function register(name) {
  return json("/api/auth/register", {
    method: "POST", body: { name, email: name.toLowerCase() + "@example.test", password },
  }, 201);
}

async function upload(overrides = {}, { bytes = angular, name = "Révision.pdf", mime = "text/plain", status = 201, as = alice } = {}) {
  const form = new FormData();
  const data = { ...baseFields, ...overrides };
  for (const [key, value] of Object.entries(data)) form.set(key, Array.isArray(value) ? value.join(",") : value);
  form.set("file", new Blob([bytes], { type: mime }), name);
  return expectStatus(await request("/api/resources", { method: "POST", as, body: form }), status);
}

async function invite(from, to, status = 201) {
  return json("/api/friends", { method: "POST", as: from, body: { userId: to.user.id } }, status);
}

async function relation(id, action, as, status = 204) {
  return expectStatus(await request("/api/friends/" + id, { method: "PATCH", as, body: { action } }), status);
}

async function share(resource, owner, recipient, method = "PUT", status = 204) {
  return expectStatus(await request(`/api/resources/${resource.id}/shares/${recipient.user.id}`, { method, as: owner }), status);
}

test.before(async () => {
  directory = await mkdtemp(join(tmpdir(), "fichelio-files-"));
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 4000 });
  await Promise.all([User.init(), Friendship.init(), Resource.init()]);
  server = createApp({ secret, directory }).listen(0, "127.0.0.1");
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port;
  [alice, bob, charlie] = await Promise.all([register("Alice"), register("Bob"), register("Charlie")]);
});

test.after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  try {
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
    if (directory) await rm(directory, { recursive: true, force: true });
  }
});

test("comptes réels, validation, profil et session expirée", async () => {
  assert.deepEqual(await json("/api/health"), { status: "ok" });
  const result = await json("/api/auth/login", { method: "POST", body: { email: "ALICE@example.test", password } });
  assert.equal(result.user.id, alice.user.id);
  assert.equal(result.user.passwordHash, undefined);
  await json("/api/auth/register", { method: "POST", body: { email: "alice@example.test", password, name: "Alice" } }, 409);
  await json("/api/auth/register", { method: "POST", body: { email: "invalide", password, name: "Alice" } }, 400);
  const updated = await json("/api/users/me", { method: "PUT", as: charlie, body: { name: "Chárlie de Démo", email: "ignore@example.test" } });
  assert.equal(updated.email, charlie.user.email);
  const results = await json("/api/people?q=charlie&limit=1", { as: alice });
  assert.deepEqual(results.items.map(Object.keys), [["id", "name", "relationship"]]);
  assert.equal(results.items[0].name, updated.name);
  const expired = { token: jwt.sign({}, secret, { issuer: "fichelio", subject: alice.user.id, expiresIn: -1 }) };
  await expectStatus(await request("/api/users/me", { as: expired }), 401);
  await expectStatus(await request("/api/resources", { as: expired }), 401);
  await expectStatus(await request("/api/people?q=Alice"), 401);
});

test("exploration publique, recherche et téléchargement de la fiche Angular", async () => {
  const first = await (await upload()).json();
  const second = await (await upload({ title: "Cours complémentaire Angular", kind: "Cours" })).json();
  const results = await json("/api/resources?q=dependances&subject=D%C3%A9veloppement%20web&sort=ancien&limit=1");
  assert.deepEqual(results.items.map(item => item.id), [first.id]);
  assert.equal(results.total, 2);
  assert.equal(results.pages, 2);
  const recent = await json("/api/resources?q=signaux&kind=Cours");
  assert.deepEqual(recent.items.map(item => item.id), [second.id]);
  assert.deepEqual(recent.items[0].owner, { id: alice.user.id, name: "Alice" });
  assert.equal(recent.items[0].storedName, undefined);
  const file = await expectStatus(await request(`/api/resources/${first.id}/file`), 200);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), angular);
  assert.match(file.headers.get("content-disposition"), /^attachment/);
  assert.match(file.headers.get("cache-control"), /no-store/);
  const inline = await expectStatus(await request(`/api/resources/${first.id}/file?preview=1`), 200);
  assert.equal(inline.headers.get("content-disposition"), "inline");
  await inline.arrayBuffer();
  const mine = await json("/api/resources/mine?limit=1&page=2", { as: alice });
  assert.equal(mine.total, 2);
  assert.equal(mine.items[0].own, true);
});

test("Multer, validation de contenu et nettoyage après rejet", async () => {
  const before = await readdir(directory);
  await upload({}, { bytes: Buffer.from("invalide"), status: 415 });
  await upload({ title: "x" }, { status: 400 });
  await upload({}, { bytes: Buffer.alloc(MAX_BYTES + 1), status: 413 });
  assert.deepEqual(await readdir(directory), before);
  const doc = await (await upload({}, { bytes: office, name: "modèle.docx" })).json();
  assert.equal(doc.preview, false);
  assert.equal(doc.originalName, "modèle.docx");
  await expectStatus(await request(`/api/resources/${doc.id}/file?preview=1`), 415);
  const fakeZip = Buffer.from(office);
  await upload({}, { bytes: fakeZip, name: "faux.xlsx", status: 415 });
});

test("invitations atomiques, refus, annulation et cas limites", async () => {
  await invite(alice, alice, 400);
  const invitations = await Promise.all([invite(alice, charlie).catch(error => error), invite(alice, charlie).catch(error => error)]);
  const acceptedRequest = invitations.find(result => result.id);
  assert.ok(acceptedRequest);
  assert.equal(invitations.filter(result => result.id).length, 1);
  assert.equal(invitations.find(result => !result.id).actual, 409);
  await invite(charlie, alice, 409);
  const got = await json("/api/friends?view=received", { as: charlie });
  assert.deepEqual(got.items[0].person, { id: alice.user.id, name: "Alice" });
  await relation(acceptedRequest.id, "accept", alice, 404);
  await relation(acceptedRequest.id, "cancel", charlie, 404);
  await relation(acceptedRequest.id, "decline", charlie);
  const retry = await invite(alice, charlie);
  await relation(retry.id, "cancel", alice);
  const bobInvite = await invite(alice, bob);
  await relation(bobInvite.id, "accept", bob);
  await invite(alice, bob, 409);
});

test("partage, révocation, visibilité, retrait d'ami et réamitié", async () => {
  const resource = await (await upload({ title: "Annale privée", kind: "Annale", visibility: "private" })).json();
  const detail = `/api/resources/${resource.id}`;
  for (const as of [undefined, charlie, bob]) {
    await expectStatus(await request(detail, { as }), 404);
    await expectStatus(await request(detail + "/file", { as }), 404);
  }
  await expectStatus(await request("/data/uploads/" + (await Resource.findById(resource.id).select("+storedName")).storedName), 404);
  await share(resource, alice, charlie, "PUT", 403);
  const friend = (await json("/api/friends", { as: alice })).items[0];
  const activityBefore = await json("/api/activity", { as: bob });
  assert.ok(activityBefore.items.some(event => event.kind === "publication"));
  await Promise.all([share(resource, alice, bob), share(resource, alice, bob)]);
  const shares = await json(detail + "/shares", { as: alice });
  assert.deepEqual(shares.map(item => item.person), [{ id: bob.user.id, name: "Bob" }]);
  assert.equal((await json("/api/resources/shared", { as: bob })).items[0].id, resource.id);
  assert.equal((await json(detail, { as: bob })).own, false);
  const downloaded = await expectStatus(await request(detail + "/file?preview=1", { as: bob }), 200);
  assert.match(downloaded.headers.get("cache-control"), /private, no-store/);
  await downloaded.arrayBuffer();
  await expectStatus(await request(detail, { method: "PUT", as: bob, body: baseFields }), 404);
  await expectStatus(await request(detail, { method: "DELETE", as: bob }), 404);
  await expectStatus(await request(detail + "/shares", { as: bob }), 404);
  const feed = await json("/api/activity", { as: bob });
  const event = feed.items.find(item => item.id === resource.id);
  assert.equal(event.kind, "share");
  assert.equal(event.owner.email, undefined);
  assert.equal(feed.items[0].id, resource.id);
  assert.ok(!(await json("/api/activity", { as: charlie })).items.length);
  await share(resource, alice, bob, "DELETE");
  await expectStatus(await request(detail + "/file", { as: bob }), 404);
  assert.equal((await json("/api/resources/shared", { as: bob })).total, 0);
  assert.ok(!(await json("/api/activity", { as: bob })).items.some(item => item.id === resource.id));

  await share(resource, alice, bob);
  await json(detail, { method: "PUT", as: alice, body: { ...baseFields, title: "$Titre public" } });
  assert.equal((await json(detail)).title, "$Titre public");
  await share(resource, alice, bob, "PUT", 409);
  await json(detail, { method: "PUT", as: alice, body: { ...baseFields, visibility: "private" } });
  await expectStatus(await request(detail, { as: bob }), 404);
  await expectStatus(await request(detail + "/file"), 404);
  assert.ok(!(await json("/api/activity", { as: bob })).items.some(item => item.id === resource.id));

  await share(resource, alice, bob);
  const reciprocal = await (await upload({ title: "Document de Bob", visibility: "private" }, { as: bob })).json();
  await share(reciprocal, bob, alice);
  await relation(friend.id, "remove", bob);
  await expectStatus(await request(detail + "/file", { as: bob }), 404);
  await expectStatus(await request(`/api/resources/${reciprocal.id}/file`, { as: alice }), 404);
  assert.equal((await Resource.findById(resource.id)).shares.length, 0);
  assert.equal((await Resource.findById(reciprocal.id)).shares.length, 0);
  assert.equal((await json("/api/activity", { as: bob })).total, 0);
  const next = await invite(bob, alice);
  assert.notEqual(next.id, friend.id);
  await relation(next.id, "accept", alice);
  await expectStatus(await request(detail + "/file", { as: bob }), 404);

  const persisted = await Resource.findById(resource.id).select("+storedName");
  assert.ok((await readdir(directory)).includes(persisted.storedName));
  await expectStatus(await request(detail, { method: "DELETE", as: alice }), 204);
  await expectStatus(await request(detail + "/file", { as: alice }), 404);
  assert.equal(await Resource.countDocuments({ _id: resource.id }), 0);
  assert.equal((await readdir(directory)).includes(persisted.storedName), false);
});

test("reprise d’une suppression et nettoyage des accès orphelins au démarrage", async () => {
  const remove = await (await upload({ title: "Suppression interrompue" })).json();
  const keep = await (await upload({ title: "Document à conserver", visibility: "private" })).json();
  const pending = await Resource.findById(remove.id).select("+storedName");
  await Resource.updateOne({ _id: remove.id }, { $set: { deleting: true } });
  await Resource.updateOne({ _id: keep.id }, { $push: { shares: {
    user: bob.user.id, friendship: new mongoose.Types.ObjectId(), grantedAt: new Date(),
  } } });
  await expectStatus(await request("/api/resources/" + remove.id + "/file"), 404);
  await resumeStorageMaintenance(directory);
  assert.equal(await Resource.exists({ _id: remove.id }), null);
  assert.equal((await readdir(directory)).includes(pending.storedName), false);
  assert.equal((await Resource.findById(keep.id)).shares.length, 0);
});