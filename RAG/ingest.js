import fs from "fs/promises";
import path from "path";
import { chunkText } from "./chunk.js";
import { KNOWLEDGE_DIR } from "./config.js";
import { addDocuments, resetCollection } from "./chroma.js";
import { embedTexts } from "./ollama.js";

async function listKnowledgeFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listKnowledgeFiles(fullPath)));
    } else if (/\.(md|txt)$/i.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

const files = await listKnowledgeFiles(KNOWLEDGE_DIR);
if (!files.length) {
  console.log(`No .md or .txt files found in ${KNOWLEDGE_DIR}`);
  process.exit(0);
}

const records = [];
for (const filePath of files) {
  const source = path.relative(KNOWLEDGE_DIR, filePath).split(path.sep).join("/");
  const text = await fs.readFile(filePath, "utf8");
  chunkText(text).forEach((document, index) => {
    records.push({
      id: `${source}#${index}`,
      document,
      metadata: { source },
    });
  });
}

console.log(`Embedding ${records.length} chunks from ${files.length} file(s)...`);
const embeddings = await embedTexts(records.map((record) => record.document));
records.forEach((record, index) => {
  record.embedding = embeddings[index];
});

const collection = await resetCollection();
await addDocuments(collection.id, records);
console.log(`Indexed ${records.length} chunks into ${collection.name}.`);
