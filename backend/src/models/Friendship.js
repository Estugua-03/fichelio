import mongoose from "mongoose";

const user = { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true };
const schema = new mongoose.Schema({
  pair: { type: String, unique: true, required: true },
  sender: user,
  recipient: user,
  status: { type: String, enum: ["pending", "accepted"], default: "pending" },
}, { timestamps: true });

schema.index({ sender: 1, status: 1, createdAt: -1 });
schema.index({ recipient: 1, status: 1, createdAt: -1 });

export const Friendship = mongoose.model("Friendship", schema);

export function relationships(userId, status) {
  return { status, $or: [{ sender: userId }, { recipient: userId }] };
}

export function otherParty(relation, userId) {
  return String(relation.sender?._id ?? relation.sender) === String(userId)
    ? relation.recipient : relation.sender;
}
