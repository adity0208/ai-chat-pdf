import Groq from 'groq-sdk';
import { config } from '../config/index.js';

// Initialize Groq client
const groq = new Groq({
    apiKey: config.groqApiKey,
});

export async function generateAnswerWithGroq(context, question, webSearchText = null) {
    try {
        console.log('🔄 Generating answer with Groq (cloud)...');

        const systemPrompt = `You are a privacy-conscious assistant that answers user questions using the provided context and optional web search information. Use the document context first, and only use web search content when the document context is insufficient. Avoid hallucinations. If the answer is not present in the document, say "I could not find this in the provided document." Be concise and factual.`;
        const userPrompt = `CONTEXT:
${context || 'No document context available.'}

${webSearchText ? `WEB SEARCH RESULTS:\n${webSearchText}\n\n` : ''}QUESTION:
${question}

Answer in 2-3 sentences. If the answer is not found, say that it was not available in the document and only use web search text when necessary.`;

        const chatCompletion = await groq.chat.completions.create({
            messages: [
                {
                    role: 'system',
                    content: systemPrompt
                },
                {
                    role: 'user',
                    content: userPrompt
                }
            ],
            model: config.groq.model,
            temperature: 0.25,
            max_tokens: 220,
        });

        console.log('✅ Answer generated with Groq!');
        return chatCompletion.choices[0]?.message?.content || 'No response generated';

    } catch (error) {
        console.error('❌ Groq generation error:', error);
        throw error;
    }
}