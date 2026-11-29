import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import { AppError } from "../utils/errors.js";

const repoRootEnvPath = path.resolve(import.meta.dirname, "../../../.env");
const serverEnvPath = path.resolve(import.meta.dirname, "../../.env");

if (fs.existsSync(serverEnvPath)) {
  dotenv.config({ path: serverEnvPath, quiet: true });
}
if (fs.existsSync(repoRootEnvPath)) {
  dotenv.config({ path: repoRootEnvPath, quiet: true });
}

export const config = {
  port: Number(process.env.PORT) || 3001,
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
};

/**
 * Returns the configured Gemini API key or throws a clear configuration error.
 * Never logs or exposes the key value.
 * @returns {string}
 */
export function getGeminiApiKey() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      "Server configuration error: GEMINI_API_KEY is not set in the environment.",
      500,
      "MISSING_API_KEY"
    );
  }
  return apiKey;
}
