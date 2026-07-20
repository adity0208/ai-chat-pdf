# AI PDF Chat System

A **zero-cost RAG system** that processes PDFs and answers questions using semantic search and local LLMs.

## 🚀 Quick Start

\`\`\`bash
# Clone the repo
git clone https://github.com/yourusername/ai-pdf-chat
cd ai-pdf-chat

# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Add your Gemini API key

# Start services
docker run -d -p 6333:6333 --name qdrant qdrant/qdrant
ollama serve &
npm start
\`\`\`

## 🏗️ Architecture

\`\`\`
PDF → Extract → Chunk → Gemini Embed → Qdrant → Search → TinyLlama → Answer
\`\`\`

## 📊 Performance

- **Similarity Score**: 0.82
- **Response Time**: <2 seconds
- **Cost**: $0/month

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Embeddings**: Gemini embedding-2 (free)
- **Vector DB**: Qdrant
- **Generation**: TinyLlama (local, via Ollama)
- **PDF Processing**: pdf-parse

## 📹 Demo

[Link to your YouTube video]

## 📝 License

MIT