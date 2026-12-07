import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(here, "../backend/.env");

if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const separator = trimmed.indexOf("=");
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export const CHROMA_URL = process.env.CHROMA_URL || "http://localhost:8000";
export const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
export const CHAT_MODEL = process.env.OLLAMA_CHAT_MODEL || "llama3.2";
export const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text";
export const COLLECTION_NAME = process.env.CHROMA_COLLECTION || "hospital_knowledge";
export const KNOWLEDGE_DIR = path.join(here, "knowledge");
