import path from "node:path";
import { forgetFile } from "./files.js";
import { Friendship } from "./models/Friendship.js";
import { Resource } from "./models/Resource.js";

export async function finishDeletion(resource, directory) {
  await forgetFile(path.join(directory, resource.storedName));
  await Resource.deleteOne({ _id: resource._id, deleting: true });
}

export async function resumeStorageMaintenance(directory) {
  // Avant d'accepter des requêtes, terminer les suppressions interrompues
  // et retirer les entrées de partage dont l'amitié a déjà pris fin.
  for await (const resource of Resource.find({ deleting: true }).select("+storedName").cursor()) {
    await finishDeletion(resource, directory).catch(error => {
      console.error("[fichiers] Suppression à reprendre", error.code ?? error.name);
    });
  }
  const active = new Set((await Friendship.distinct("_id", { status: "accepted" })).map(String));
  const epochs = await Resource.distinct("shares.friendship");
  const expired = epochs.filter(epoch => !active.has(String(epoch)));
  if (expired.length) {
    await Resource.updateMany({ "shares.friendship": { $in: expired } },
      { $pull: { shares: { friendship: { $in: expired } } } });
  }
}
