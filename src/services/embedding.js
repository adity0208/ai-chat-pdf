import { GoogleGenAI } from '@google/genai';
import { config } from '../config/index.js';

const ai = new GoogleGenAI({
    apikey: config.geminiApiKey,
});

export async function createEmbedding(text) {
    try {
        const result = await ai.models.embedContent({
            model: 'gemini-embedding-2',
            contents: text,
        });
        
        const embedding = result.embeddings?.[0]?.values || result.embedding?.values;
        
        if (!embedding || !Array.isArray(embedding) || embedding.length === 0) {
            throw new Error('No valid embedding found');
        }
        
        console.log(`✅ Created embedding: ${embedding.length} dimensions`);
        return embedding;
    } catch (error) {
        console.error('❌ Embedding error:', error);
        throw error;
    }
}