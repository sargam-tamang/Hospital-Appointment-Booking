import { getCollection, queryDocuments } from "./chroma.js";
import { complete, embedTexts } from "./ollama.js";

const EMPTY_KNOWLEDGE =
  "No knowledge base is indexed yet. Add .md or .txt files to RAG/knowledge, then run npm run ingest:knowledge from the backend folder.";

export async function answerQuestion(question) {
  const collection = await getCollection();
  if (!collection) return EMPTY_KNOWLEDGE;

  const [embedding] = await embedTexts([question]);
  const matches = await queryDocuments(collection.id, embedding, 4);
  if (!matches.length) return EMPTY_KNOWLEDGE;

  const context = matches
    .map((match, index) => `[${index + 1}] (${match.source})\n${match.text}`)
    .join("\n\n");

  return complete(question, context);
}
