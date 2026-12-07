import { CHROMA_URL, COLLECTION_NAME } from "./config.js";

async function chroma(requestPath, options = {}) {
  let response;
  try {
    response = await fetch(`${CHROMA_URL}${requestPath}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch (error) {
    throw new Error(`Cannot reach Chroma at ${CHROMA_URL}. ${error.message}`);
  }

  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Chroma request failed (${response.status}): ${body}`);
  }
  return body ? JSON.parse(body) : null;
}

function asList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.collections)) return payload.collections;
  return [];
}

export async function resetCollection() {
  const existing = asList(await chroma("/api/v1/collections"));
  const found = existing.find((collection) => collection.name === COLLECTION_NAME);
  if (found) {
    await chroma(`/api/v1/collections/${encodeURIComponent(COLLECTION_NAME)}`, {
      method: "DELETE",
    });
  }

  return chroma("/api/v1/collections", {
    method: "POST",
    body: JSON.stringify({
      name: COLLECTION_NAME,
      get_or_create: true,
    }),
  });
}

export async function getCollection() {
  const collections = asList(await chroma("/api/v1/collections"));
  const found = collections.find((collection) => collection.name === COLLECTION_NAME);
  if (!found) return null;
  return found;
}

export async function addDocuments(collectionId, records) {
  if (!records.length) return;
  await chroma(`/api/v1/collections/${collectionId}/add`, {
    method: "POST",
    body: JSON.stringify({
      ids: records.map((record) => record.id),
      documents: records.map((record) => record.document),
      embeddings: records.map((record) => record.embedding),
      metadatas: records.map((record) => record.metadata),
    }),
  });
}

export async function queryDocuments(collectionId, embedding, nResults = 4) {
  const result = await chroma(`/api/v1/collections/${collectionId}/query`, {
    method: "POST",
    body: JSON.stringify({
      query_embeddings: [embedding],
      n_results: nResults,
      include: ["documents", "metadatas", "distances"],
    }),
  });

  const documents = result?.documents?.[0] || [];
  const metadatas = result?.metadatas?.[0] || [];
  return documents
    .map((text, index) => ({
      text,
      source: metadatas[index]?.source || "",
    }))
    .filter((item) => item.text);
}
