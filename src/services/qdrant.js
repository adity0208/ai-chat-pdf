import { QdrantClient } from '@qdrant/js-client-rest';
import { config } from '../config/index.js';

const client = new QdrantClient({
    host: config.qdrant.host,
    port: config.qdrant.port,
});

const COLLECTION_NAME = config.collection.name;
const VECTOR_SIZE = config.collection.vectorSize;

export async function ensureCollection() {
    try {
        await client.getCollection(COLLECTION_NAME);
        console.log(`📚 Collection '${COLLECTION_NAME}' already exists`);
    } catch (error) {
        if (error.status === 404) {
            await client.createCollection(COLLECTION_NAME, {
                vectors: {
                    size: VECTOR_SIZE,
                    distance: 'Cosine',
                },
            });
            console.log(`✅ Collection '${COLLECTION_NAME}' created`);
        } else {
            console.error('❌ Error checking collection:', error);
            throw error;
        }
    }
}

export async function storeChunks(chunks, embeddings, fileName) {
    const points = chunks.map((chunk, index) => ({
        id: Date.now() + index,
        vector: embeddings[index],
        payload: {
            text: chunk,
            fileName: fileName,
            chunkIndex: index,
            timestamp: new Date().toISOString()
        }
    }));

    await client.upsert(COLLECTION_NAME, {
        points: points,
        batch_size: 100,
    });
    
    console.log(`✅ Stored ${points.length} chunks in Qdrant`);
}

export async function searchChunks(queryEmbedding, limit = 3) {
    const results = await client.search(COLLECTION_NAME, {
        vector: queryEmbedding,
        limit: limit,
        with_payload: true,
    });
    return results;
}