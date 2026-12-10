import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET must be set in production");
  }
  return "tvf_dev_secret_change_me";
};

export const verifyPassword = (plainPassword, storedHash) => {
  if (!plainPassword || !storedHash || !storedHash.includes(":")) return false;
  const [salt, keyHex] = storedHash.split(":");
  const expectedBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = crypto.scryptSync(plainPassword, salt, 64);
  if (expectedBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, derivedBuffer);
};

export const signToken = (payload) => {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
};

export const verifyToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};
