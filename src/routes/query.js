import express from 'express';
import { createEmbedding } from '../services/embedding.js';
import { searchChunks } from '../services/qdrant.js';
import { generateAnswer } from '../services/generation.js';
import { getSession, searchSession } from '../services/ephemeral.js';
import { webSearchFallback } from '../services/websearch.js';

const router = express.Router();

async function optionalWebSearch(query, currentScore) {
    if (!query) return null;
    if (currentScore !== null && currentScore >= 0.45) return null;
    return await webSearchFallback(query);
}


router.post('/query', async (req, res) => {
    try {
        const { question, preferGroq, sessionId } = req.body;

        if (!question) {
            return res.status(400).json({ error: 'Please provide a question' });
        }

        console.log(`❓ Question: ${question}`);
        const useGroq = preferGroq !== false;
        console.log(`🤖 Generation preference: ${useGroq ? 'Groq preferred' : 'TinyLlama preferred'}`);

        // If a sessionId is provided and exists in ephemeral store, search it instead of Qdrant
        if (sessionId) {
            const session = getSession(sessionId);
            if (!session) {
                return res.status(404).json({ error: 'Session not found or expired' });
            }
            const questionEmbedding = await createEmbedding(question);
            const searchResults = searchSession(sessionId, questionEmbedding, 3);

            let bestMatch = searchResults[0] || null;
            let webSearchText = null;
            let source = 'ephemeral';
            let webFallback = false;

            if (!bestMatch || bestMatch.score < 0.45) {
                webSearchText = await optionalWebSearch(question, bestMatch ? bestMatch.score : null);
                webFallback = !!webSearchText;
                source = bestMatch ? 'ephemeral+web' : 'web';
            }

            if (!bestMatch && !webSearchText) {
                return res.status(404).json({ error: 'No matching content found in session or on the web' });
            }

            const answer = await generateAnswer(bestMatch?.payload.text || '', question, useGroq, webSearchText);

            let usedGenerator = 'unknown';
            if (answer.includes('[via Groq]')) usedGenerator = 'Groq (cloud)';
            else if (answer.includes('[via TinyLlama]')) usedGenerator = 'TinyLlama (local)';

            const payload = {
                success: true,
                question: question,
                answer: answer,
                fromFile: bestMatch?.payload.fileName ?? 'ephemeral',
                similarity: bestMatch?.score ?? null,
                source,
                webFallback,
                embeddingModel: 'gemini-embedding-2',
                generationModel: 'auto-fallback',
                usedGenerator: usedGenerator,
                ephemeral: true,
                sessionId
            };
            console.log('➡️ Sending query response payload (ephemeral):', { ...payload, answer: '[redacted]' });
            return res.json(payload);
        }

        // Default path: search Qdrant
        const questionEmbedding = await createEmbedding(question);
        const searchResults = await searchChunks(questionEmbedding, 3);

        let bestMatch = searchResults[0] || null;
        let webSearchText = null;
        let source = 'document';
        let webFallback = false;

        if (!bestMatch || bestMatch.score < 0.45) {
            webSearchText = await optionalWebSearch(question, bestMatch ? bestMatch.score : null);
            webFallback = !!webSearchText;
            source = bestMatch ? 'document+web' : 'web';
        }

        if (!bestMatch && !webSearchText) {
            return res.status(404).json({ error: 'No matching content found locally or on the web' });
        }

        const answer = await generateAnswer(
            bestMatch?.payload.text || '',
            question,
            useGroq,
            webSearchText
        );

        let usedGenerator = 'unknown';
        if (answer.includes('[via Groq]')) usedGenerator = 'Groq (cloud)';
        else if (answer.includes('[via TinyLlama]')) usedGenerator = 'TinyLlama (local)';

        const payload = {
            success: true,
            question: question,
            answer: answer,
            fromFile: bestMatch?.payload.fileName ?? null,
            similarity: bestMatch?.score ?? null,
            source,
            webFallback,
            embeddingModel: 'gemini-embedding-2',
            generationModel: 'auto-fallback',
            usedGenerator: usedGenerator,
            ephemeral: false
        };

        console.log('➡️ Sending query response payload:', { ...payload, answer: '[redacted]' });
        res.json(payload);

    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

export default router;
