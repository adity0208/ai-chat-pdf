import express from 'express';

const router = express.Router();

router.get('/', (req, res) => {
    res.send("🚀 AI PDF Chat Server (Hybrid: Gemini Embeddings + TinyLlama)");
});

router.get('/health', (req, res) => {
    res.send("server is healthy");
});

// ✅ Make sure this is at the end
export default router;