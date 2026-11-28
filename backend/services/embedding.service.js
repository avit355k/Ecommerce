
let geminiClient;

const getGeminiClient = async () => {
    if (geminiClient) return geminiClient;

    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing");
    }

    const { GoogleGenAI } = await import("@google/genai");

    geminiClient = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });

    return geminiClient;
};

// Generate embedding
const generateEmbedding = async (text, taskType) => {
    if (!text || !text.trim()) {
        throw new Error("Embedding text cannot be empty");
    }

    const ai = await getGeminiClient();

    const response = await ai.models.embedContent({
        model: process.env.GEMINI_EMBEDDING_MODEL ||
            "gemini-embedding-001",

        contents: text,

        config: {
            taskType,
            outputDimensionality: Number(
                process.env.GEMINI_EMBEDDING_DIMENSIONS || 768
            )
        }
    });

    const values = response.embeddings?.[0]?.values;

    if (!values || values.length !== Number(
        process.env.GEMINI_EMBEDDING_DIMENSIONS || 768
    )) {
        throw new Error("Invalid Gemini embedding response");
    }

    return values;
};

// For product documents
const generateProductEmbedding = async (text) => {
    return generateEmbedding(text, "RETRIEVAL_DOCUMENT");
};

// For customer search queries
const generateQueryEmbedding = async (text) => {
    return generateEmbedding(text, "RETRIEVAL_QUERY");
};

module.exports = {
    generateProductEmbedding,
    generateQueryEmbedding
};
