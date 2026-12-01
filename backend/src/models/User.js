import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { normalize } from "../domain.js";

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  nameSearch: { type: String, select: false },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
}, { timestamps: true });

schema.virtual("password").set(function (value) {
  this._plainPassword = value;
});

schema.pre("validate", async function () {
  if (this.isModified("name") && typeof this.name === "string") this.nameSearch = normalize(this.name);
  if (this.isNew && this._plainPassword) {
    this.passwordHash = await bcrypt.hash(this._plainPassword, 10);
    this._plainPassword = undefined;
  }
});

schema.methods.verifyPassword = function (value) {
  return bcrypt.compare(value, this.passwordHash);
};

export const User = mongoose.model("User", schema);
