// Simple in-memory ephemeral session store with TTL
const sessions = new Map();
const DEFAULT_TTL_MS = 1000 * 60 * 60; // 1 hour

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function createSession({ chunks, embeddings, ttlMs } = {}) {
  const id = makeId();
  const entry = {
    chunks: chunks || [],
    embeddings: embeddings || [],
    createdAt: Date.now(),
  };
  sessions.set(id, entry);
  const ttl = ttlMs || DEFAULT_TTL_MS;
  entry.timeout = setTimeout(() => {
    sessions.delete(id);
  }, ttl);
  return id;
}

export function getSession(id) {
  const s = sessions.get(id);
  return s || null;
}

export function deleteSession(id) {
  const s = sessions.get(id);
  if (!s) return false;
  clearTimeout(s.timeout);
  sessions.delete(id);
  return true;
}

export function searchSession(id, queryEmbedding, topK = 3) {
  const s = sessions.get(id);
  if (!s) return [];
  const { embeddings, chunks } = s;
  if (!embeddings || embeddings.length === 0) return [];

  // compute cosine similarity
  function dot(a, b) {
    let r = 0; for (let i = 0; i < a.length; i++) { r += a[i] * b[i] || 0; } return r;
  }
  function norm(a) { let s = 0; for (let i = 0; i < a.length; i++) { s += a[i] * a[i] || 0; } return Math.sqrt(s); }
  const qnorm = norm(queryEmbedding);
  const scores = embeddings.map((emb, idx) => {
    const score = dot(emb, queryEmbedding) / ((norm(emb) || 1) * (qnorm || 1));
    return { score, payload: { text: chunks[idx], fileName: s.fileName || 'ephemeral' } };
  });
  scores.sort((a, b) => b.score - a.score);
  return scores.slice(0, topK);
}
