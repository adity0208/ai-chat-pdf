const FILTER_PATTERNS = [
    /table of contents/i,
    /contents/i,
    /index/i,
    /copyright/i,
    /all rights reserved/i,
    /page \d+/i,
    /^[-=*]{3,}$/,
    /^\d+\.\s+/,
    /\bchapter\b/i,
    /\bsection\b/i,
];

function isGarbageChunk(chunk) {
    const trimmed = chunk.trim();
    if (trimmed.length < 40) return true;
    if (FILTER_PATTERNS.some(pattern => pattern.test(trimmed))) return true;
    const nonTextRatio = (trimmed.replace(/[\p{L}\p{N}\s]/gu, '').length / Math.max(trimmed.length, 1));
    return nonTextRatio > 0.45;
}

export function chunkText(text) {
    const normalized = text.replace(/\r/g, '').trim();
    const rawChunks = normalized.split(/\n\s*\n+/g).map(c => c.trim()).filter(Boolean);
    const cleaned = rawChunks.filter(chunk => !isGarbageChunk(chunk));

    const chunks = [];
    for (const chunk of cleaned) {
        if (chunks.length && chunk.length < 180) {
            chunks[chunks.length - 1] += '\n\n' + chunk;
        } else {
            chunks.push(chunk);
        }
    }

    console.log(`📚 Created ${chunks.length} filtered chunks from ${rawChunks.length} raw paragraphs`);
    return chunks;
}
