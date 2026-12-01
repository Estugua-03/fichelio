import mongoose from "mongoose";
import path from "node:path";
import { createApp } from "./app.js";
import { User } from "./models/User.js";
import { resumeStorageMaintenance } from "./maintenance.js";
import { Resource } from "./models/Resource.js";
import { Friendship } from "./models/Friendship.js";

const port = Number(process.env.PORT ?? 3000);
const uri = process.env.MONGODB_URI;
const demo = process.env.FICHELIO_DEMO === "1";
const dbName = demo ? "fichelio_demo" : "fichelio";
const directory = path.resolve(demo ? "data/demo-uploads" : "data/uploads");
try {
  if (!uri) throw new Error("MONGODB_URI est requise.");
  const app = createApp({ secret: process.env.JWT_SECRET, directory, demo });
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 5000 });
  await Promise.all([User.init(), Resource.init(), Friendship.init()]);
  await resumeStorageMaintenance(directory);
  const server = app.listen(port, "127.0.0.1", () => console.log(`Fichélio · http://localhost:${port}/api/health`));
  server.on("error", async error => {
    console.error("[démarrage] Port indisponible.", error.code);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
} catch (error) {
  console.error("[démarrage] Vérifiez MONGODB_URI, la connexion MongoDB et JWT_SECRET.", error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
}
