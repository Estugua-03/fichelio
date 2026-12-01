import mongoose from "mongoose";
import { KINDS, SUBJECTS } from "../domain.js";

const { ObjectId } = mongoose.Schema.Types;
const share = new mongoose.Schema({
  user: { type: ObjectId, ref: "User", required: true },
  friendship: { type: ObjectId, ref: "Friendship", required: true },
  grantedAt: { type: Date, required: true },
});

const schema = new mongoose.Schema({
  owner: { type: ObjectId, ref: "User", required: true },
  title: { type: String, required: true, maxlength: 120 },
  description: { type: String, maxlength: 1200 },
  subject: { type: String, enum: SUBJECTS, required: true },
  kind: { type: String, enum: KINDS, required: true },
  visibility: { type: String, enum: ["public", "private"], required: true },
  visibilityRevision: { type: Number, default: 0, select: false },
  keywords: [String],
  searchText: { type: String, select: false },
  originalName: { type: String, required: true },
  storedName: { type: String, required: true, select: false },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  preview: { type: Boolean, required: true },
  shares: [share],
  publishedAt: Date,
  deleting: { type: Boolean, default: false, select: false },
}, { timestamps: true });

schema.index({ visibility: 1, deleting: 1, publishedAt: -1, _id: -1 });
schema.index({ visibility: 1, deleting: 1, subject: 1, kind: 1, publishedAt: -1 });
schema.index({ owner: 1, deleting: 1, createdAt: -1, _id: -1 });
schema.index({ "shares.user": 1, "shares.friendship": 1 });

export const Resource = mongoose.model("Resource", schema);
