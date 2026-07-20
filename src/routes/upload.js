import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { parsePDF } from '../utils/pdf.js';
import { chunkText } from '../utils/chunk.js';
import { createEmbedding } from '../services/embedding.js';
import { ensureCollection, storeChunks, searchChunks } from '../services/qdrant.js';
import { generateAnswer } from '../services/generation.js';  // ✅ Unified with fallback
import { createSession, searchSession, deleteSession } from '../services/ephemeral.js';
import { webSearchFallback } from '../services/websearch.js';

const router = express.Router();
const upload = multer({ dest: "uploads/" });

async function getOptionalWebSearch(query, scoreThreshold) {
    if (!query) return null;
    const shouldSearch = scoreThreshold === null || scoreThreshold < 0.45;
    if (!shouldSearch) return null;
    return await webSearchFallback(query);
}


// Accept any file field name to be backwards-compatible with different frontends
router.post('/upload', upload.any(), async (req, res) => {
    let file = null;
    try {
        // Find uploaded file in req.files (multer any()) or fallback to req.file
        file = (req.files && req.files.find(f => ['pdf', 'file', 'document', 'pdfFile'].includes(f.fieldname))) || req.file;
        if (!file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        const question = req.body.question || req.query.question;
        if (!question) {
            return res.status(400).json({ error: 'Please provide a question' });
        }

        // Ephemeral / privacy mode: if true, do not persist to Qdrant; keep session ephemeral
        const ephemeral = req.body.ephemeral === 'true' || req.body.store === 'false';

        // ✅ Control generation preference (default: Groq first)
        const preferGroq = req.body.preferGroq !== 'false';
        console.log(`🤖 Generation preference: ${preferGroq ? 'Groq preferred' : 'TinyLlama preferred'}`);

        const text = await parsePDF(file.path);
        console.log(`📝 Extracted ${text.length} characters`);

        const chunks = chunkText(text);

        console.log('🔄 Creating embeddings with Gemini...');
        const chunkEmbeddings = [];
        for (const chunk of chunks) {
            const embedding = await createEmbedding(chunk);
            chunkEmbeddings.push(embedding);
        }

        // If ephemeral, create an in-memory session and search locally
        if (ephemeral) {
            const sessionId = createSession({ chunks, embeddings: chunkEmbeddings, ttlMs: 1000 * 60 * 60 });

            console.log('🔄 Creating embedding for question with Gemini...');
            const questionEmbedding = await createEmbedding(question);

            console.log('🔍 Searching ephemeral session...');
            const searchResults = searchSession(sessionId, questionEmbedding, 3);

            let bestMatch = searchResults[0] || null;
            let webSearchText = null;
            let source = 'ephemeral';
            let webFallback = false;

            if (!bestMatch || bestMatch.score < 0.45) {
                webSearchText = await getOptionalWebSearch(question, bestMatch ? bestMatch.score : null);
                webFallback = !!webSearchText;
                source = bestMatch ? 'ephemeral+web' : 'web';
            }

            if (!bestMatch && !webSearchText) {
                deleteSession(sessionId);
                return res.status(404).json({ error: 'No matching content found locally or on the web' });
            }

            const contextText = bestMatch ? bestMatch.payload.text : '';
            const answer = await generateAnswer(contextText, question, preferGroq, webSearchText);

            let usedGenerator = 'unknown';
            if (answer.includes('[via Groq]')) usedGenerator = 'Groq (cloud)';
            else if (answer.includes('[via TinyLlama]')) usedGenerator = 'TinyLlama (local)';

            const payload = {
                success: true,
                ephemeral: true,
                sessionId,
                question: question,
                answer: answer,
                source,
                webFallback,
                bestMatch: bestMatch ? {
                    similarity: bestMatch.score,
                    chunk: bestMatch.payload.text.substring(0, 500) + '...'
                } : null,
                embeddingModel: 'gemini-embedding-2',
                generationModel: 'auto-fallback',
                usedGenerator: usedGenerator,
                note: 'This session is ephemeral and will not be stored long-term.'
            };

            try { await fs.unlink(file.path); } catch (e) { /* ignore */ }

            console.log('➡️ Sending upload response payload (ephemeral):', { ...payload, answer: '[redacted]' });
            return res.json(payload);
        }

        // Non-ephemeral path: store chunks in Qdrant
        await ensureCollection();

        console.log('🔄 Storing chunks in Qdrant...');
        await storeChunks(chunks, chunkEmbeddings, file.originalname);

        console.log('🔄 Creating embedding for question with Gemini...');
        const questionEmbedding = await createEmbedding(question);

        console.log('🔍 Searching Qdrant...');
        const searchResults = await searchChunks(questionEmbedding, 3);

        let bestMatch = searchResults[0] || null;
        let webSearchText = null;
        let source = 'document';
        let webFallback = false;

        if (!bestMatch || bestMatch.score < 0.45) {
            webSearchText = await getOptionalWebSearch(question, bestMatch ? bestMatch.score : null);
            webFallback = !!webSearchText;
            source = bestMatch ? 'document+web' : 'web';
        }

        if (!bestMatch && !webSearchText) {
            try { await fs.unlink(file.path); } catch (e) { /* ignore */ }
            return res.status(404).json({ error: 'No matching content found locally or on the web' });
        }

        const contextText = bestMatch ? bestMatch.payload.text : '';
        const answer = await generateAnswer(
            contextText,
            question,
            preferGroq,
            webSearchText
        );

        try { await fs.unlink(file.path); } catch (e) { /* ignore */ }

        let usedGenerator = 'unknown';
        if (answer.includes('[via Groq]')) usedGenerator = 'Groq (cloud)';
        else if (answer.includes('[via TinyLlama]')) usedGenerator = 'TinyLlama (local)';

        const payload = {
            success: true,
            ephemeral: false,
            question: question,
            answer: answer,
            source,
            webFallback,
            bestMatch: bestMatch ? {
                similarity: bestMatch.score,
                chunk: bestMatch.payload.text.substring(0, 500) + '...'
            } : null,
            embeddingModel: 'gemini-embedding-2',
            generationModel: 'auto-fallback',
            usedGenerator: usedGenerator,
            fallbackStrategy: preferGroq ? 'Groq → TinyLlama' : 'TinyLlama → Groq'
        };

        console.log('➡️ Sending upload response payload:', { ...payload, answer: '[redacted]' });
        res.json(payload);

    } catch (error) {
        console.error('❌ Error:', error);
        // try to delete uploaded file if exists
        if (file && file.path) {
            try { await fs.unlink(file.path); } catch (e) { /* ignore */ }
        }
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
