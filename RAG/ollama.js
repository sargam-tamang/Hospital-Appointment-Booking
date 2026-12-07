import { CHAT_MODEL, EMBED_MODEL, OLLAMA_URL } from "./config.js";

async function ollama(requestPath, body) {
  let response;
  try {
    response = await fetch(`${OLLAMA_URL}${requestPath}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw new Error(`Cannot reach Ollama at ${OLLAMA_URL}. ${error.message}`);
  }

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Ollama ${requestPath} failed (${response.status}): ${detail}`);
  }

  return response.json();
}

export async function embedTexts(texts) {
  try {
    const data = await ollama("/api/embed", {
      model: EMBED_MODEL,
      input: texts,
    });
    if (Array.isArray(data.embeddings)) return data.embeddings;
  } catch (error) {
    if (!String(error.message).includes("404")) throw error;
  }

  const embeddings = [];
  for (const text of texts) {
    const data = await ollama("/api/embeddings", {
      model: EMBED_MODEL,
      prompt: text,
    });
    embeddings.push(data.embedding);
  }
  return embeddings;
}

export async function complete(question, context) {
  const data = await ollama("/api/chat", {
    model: CHAT_MODEL,
    stream: false,
    messages: [
      {
        role: "system",
        content:
          "You answer questions about this hospital appointment service. Use only the supplied context. If the context does not contain the answer, say that you do not know.",
      },
      {
        role: "user",
        content: `Context:\n${context}\n\nQuestion: ${question}`,
      },
    ],
  });

  const answer = data.message?.content?.trim();
  if (!answer) {
    throw new Error("Ollama returned an empty answer");
  }
  return answer;
}
