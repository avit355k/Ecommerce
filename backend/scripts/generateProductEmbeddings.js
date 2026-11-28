
require("dotenv").config();

const mongoose = require("mongoose");

const Product = require("../models/product");

const {
    syncProductEmbedding
} = require("../services/productEmbedding.service");

const generateAllEmbeddings = async () => {
    try {
        const mongoUri = process.env.CONNECTION_STRING;

        if (!mongoUri) {
            throw new Error("MongoDB connection string is missing");
        }

        await mongoose.connect(mongoUri);

        console.log("MongoDB connected successfully");

        const products = await Product.find({})
            .select("_id name");

        console.log(`Found ${products.length} products`);

        let successCount = 0;
        let failedCount = 0;

        for (const product of products) {
            try {
                console.log(`\nProcessing: ${product.name}`);

                const result = await syncProductEmbedding(
                    product._id
                );

                console.log("Embedding generated:", result);

                successCount++;

            } catch (error) {
                failedCount++;

                console.error(
                    `Failed: ${product.name}`,
                    error.message
                );
            }
        }

        console.log("\n========== SUMMARY ==========");
        console.log("Total products:", products.length);
        console.log("Successful:", successCount);
        console.log("Failed:", failedCount);
        console.log("=============================");

    } catch (error) {
        console.error("Embedding generation failed:", error);

    } finally {
        await mongoose.disconnect();
        process.exit();
    }
};

generateAllEmbeddings();
