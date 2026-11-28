
const Product = require("../models/product");

const { generateProductEmbedding } = require("./embedding.service");

// Convert product information into searchable text
const createProductEmbeddingText = (product) => {

    const details = product.productDetails || {};

    const detailsText = Object.entries(details)
        .map(([key, value]) => {
            if (value === null || value === undefined) return "";

            const formattedValue =
                typeof value === "object"
                    ? JSON.stringify(value)
                    : String(value);

            return `${key}: ${formattedValue}`;
        })
        .filter(Boolean)
        .join("\n");

    return `
        Product Name: ${product.name}

        Brand: ${product.brand || "Not specified"}

        Category: ${product.category?.name || "Not specified"}

        Description: ${product.description}

        Product Specifications:
        ${detailsText}

        Search Keywords:
        ${product.name}
        ${product.brand || ""}
        ${product.category?.name || ""}
    `.trim();
};

// Generate and save embedding for one product
const syncProductEmbedding = async (productId) => {

    const product = await Product.findById(productId)
        .populate("category", "name slug");

    if (!product) {
        throw new Error("Product not found");
    }

    const productText = createProductEmbeddingText(product);

    const embedding = await generateProductEmbedding(productText);

    await Product.updateOne(
        { _id: product._id },
        {
            $set: {
                embedding
            }
        }
    );

    return {
        productId: product._id,
        productName: product.name,
        dimensions: embedding.length
    };
};

module.exports = {
    createProductEmbeddingText,
    syncProductEmbedding
};
