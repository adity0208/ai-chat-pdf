import { generateAnswerWithGroq } from './generation-groq.js';

/**
 * Unified generation with optional web search context.
 *
 * @param {string} context - The document context text
 * @param {string} question - The user's question
 * @param {boolean} preferGroq - Whether to use Groq as the primary generator
 * @param {string|null} webSearchText - Optional additional web search context
 * @returns {Promise<string>} - The generated answer
 */
export async function generateAnswer(context, question, preferGroq = true, webSearchText = null) {
    try {
        console.log('🔄 Generating answer with Groq and optional web search context...');
        const answer = await generateAnswerWithGroq(context, question, webSearchText);
        return answer;
    } catch (error) {
        console.error('❌ Groq generation failed:', error);
        throw error;
    }
}
