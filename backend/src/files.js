import crypto from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { inflateRawSync } from "node:zlib";
import multer from "multer";
import { HttpError } from "./domain.js";

export const MAX_BYTES = 20 * 1024 * 1024;

const office = {
  ".docx": ["word/document.xml", "wordprocessingml.document.main+xml", "wordprocessingml.document"],
  ".xlsx": ["xl/workbook.xml", "spreadsheetml.sheet.main+xml", "spreadsheetml.sheet"],
  ".pptx": ["ppt/presentation.xml", "presentationml.presentation.main+xml", "presentationml.presentation"],
};

const image = {
  ".png": ["image/png", bytes => bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))],
  ".jpg": ["image/jpeg", bytes => bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))],
  ".webp": ["image/webp", bytes => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP"],
};

function extension(name) {
  const ext = path.extname(name).toLowerCase();
  return ext === ".jpeg" ? ".jpg" : ext;
}

export function filename(value) {
  // Multer expose les noms du multipart sans encodage explicite en latin1.
  const converted = Buffer.from(value, "latin1").toString("utf8");
  const name = (converted.includes("�") ? value : converted).normalize("NFC").trim();
  if (!name || name.length > 180 || /[\x00-\x1f\x7f/\\<>:"|?*\p{Cf}]/u.test(name) || name.startsWith(".")) {
    throw new HttpError(400, "Nom de fichier invalide.");
  }
  if (![...Object.keys(image), ...Object.keys(office), ".pdf"].includes(extension(name))) {
    throw new HttpError(415, "Ce format de fichier n’est pas accepté.");
  }
  return name;
}

// Vérifie le répertoire ZIP d'Office sans extraire l'archive. Seul le manifeste
// est décompressé, avec une limite stricte sur la mémoire de sortie.
function officeMatches(bytes, [entry, contentType]) {
  const eocd = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0 || eocd + 22 > bytes.length || bytes.readUInt32LE(0) !== 0x04034b50) return false;
  const count = bytes.readUInt16LE(eocd + 10);
  let cursor = bytes.readUInt32LE(eocd + 16);
  if (bytes.readUInt32LE(eocd + 4) !== 0 || eocd + 22 + bytes.readUInt16LE(eocd + 20) !== bytes.length
      || cursor + bytes.readUInt32LE(eocd + 12) !== eocd || count > 10_000) return false;
  let main = false;
  let manifest = "";
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > eocd || bytes.readUInt32LE(cursor) !== 0x02014b50) return false;
    const length = bytes.readUInt16LE(cursor + 28);
    if (cursor + 46 + length > eocd) return false;
    const key = bytes.toString("utf8", cursor + 46, cursor + 46 + length);
    if (key === entry) main = true;
    if (/vbaProject\.bin$/i.test(key)) return false;
    if (key === "[Content_Types].xml") {
      const offset = bytes.readUInt32LE(cursor + 42);
      const size = bytes.readUInt32LE(cursor + 20);
      if (offset + 30 > eocd || size > 256 * 1024 || bytes.readUInt32LE(offset) !== 0x04034b50) return false;
      const start = offset + 30 + bytes.readUInt16LE(offset + 26) + bytes.readUInt16LE(offset + 28);
      if (start + size > eocd) return false;
      const chunk = bytes.subarray(start, start + size);
      const method = bytes.readUInt16LE(cursor + 10);
      try {
        if (method === 0) manifest = chunk.toString("utf8");
        if (method === 8) manifest = inflateRawSync(chunk, { maxOutputLength: 256 * 1024 }).toString("utf8");
      } catch {
        return false; // Un manifeste ZIP illisible est refusé.
      }
    }
    cursor += 46 + length + bytes.readUInt16LE(cursor + 30) + bytes.readUInt16LE(cursor + 32);
  }
  return main && manifest.includes(contentType) && !/macroEnabled/i.test(manifest);
}

export function detectFile(name, bytes) {
  const ext = extension(name);
  if (ext === ".pdf" && /^%PDF-\d\.\d/.test(bytes.toString("ascii", 0, 8))) {
    return { mimeType: "application/pdf", preview: true };
  }
  if (image[ext]?.[1](bytes)) return { mimeType: image[ext][0], preview: true };
  if (office[ext] && officeMatches(bytes, office[ext])) {
    return { mimeType: `application/vnd.openxmlformats-officedocument.${office[ext][2]}`, preview: false };
  }
  throw new HttpError(415, "Le contenu du fichier ne correspond pas à son format.");
}

export function uploadMiddleware(directory) {
  return multer({
    preservePath: true,
    storage: multer.diskStorage({
      destination: directory,
      filename: (_req, _file, done) => done(null, crypto.randomUUID()),
    }),
    limits: { fileSize: MAX_BYTES + 1, files: 1, fields: 6, fieldSize: 8 * 1024, parts: 8 },
    fileFilter: (_req, file, done) => {
      try {
        filename(file.originalname);
        done(null, true);
      } catch (error) {
        done(error);
      }
    },
  }).single("file");
}

export async function inspectUpload(file) {
  if (!file) throw new HttpError(400, "Sélectionnez un fichier.");
  if (file.size < 1 || file.size > MAX_BYTES) throw new HttpError(413, "Le fichier doit contenir de 1 octet à 20 Mio.");
  const originalName = filename(file.originalname);
  const bytes = await readFile(file.path);
  return { originalName, storedName: file.filename, size: file.size, ...detectFile(originalName, bytes) };
}

export async function forgetFile(filePath) {
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
