import 'dotenv/config';

export const config = {
    port: process.env.PORT || 3000,
    geminiApiKey: process.env.GEMINI_API_KEY,
    groqApiKey: process.env.GROQ_API_KEY,  
    qdrant: {
        host: 'localhost',
        port: 6333,
    },
    collection: {
        name: 'pdf_knowledge_base',
        vectorSize: 3072,
    },
    ollama: {
        model: 'tinyllama',
    },
    groq: {
        model: 'llama-3.3-70b-versatile',  // ✅ Add this
    },
};