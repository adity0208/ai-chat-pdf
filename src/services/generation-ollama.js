import { generateAnswer as generateWithOllama } from './generation-ollama.js';
import { generateAnswerWithGroq } from './generation-groq.js';

/**
 * Unified generation with automatic fallback
 * Tries Groq first (cloud), then falls back to TinyLlama (local)
 */
export async function generateAnswer(context, question, preferGroq = true) {
    let lastError = null;
    
    // Try Groq first (if preferred)
    if (preferGroq) {
        try {
            console.log('🔄 Trying Groq (cloud) first...');
            const answer = await generateAnswerWithGroq(context, question);
            console.log('✅ Answer generated with Groq!');
            return answer;
        } catch (error) {
            console.warn('⚠️ Groq failed, falling back to TinyLlama:', error.message);
            lastError = error;
        }
    }
    
    // Fallback to TinyLlama (local)
    try {
        console.log('🔄 Falling back to TinyLlama (local)...');
        const answer = await generateWithOllama(context, question);
        console.log('✅ Answer generated with TinyLlama!');
        return answer;
    } catch (error) {
        console.error('❌ Both generators failed!');
        console.error('Groq error:', lastError);
        console.error('TinyLlama error:', error);
        throw new Error('All generators failed. Please try again later.');
    }
}