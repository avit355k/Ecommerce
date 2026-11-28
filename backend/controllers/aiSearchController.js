
const mongoose = require("mongoose");

const Product = require("../models/product");
const ProductVariant = require("../models/ProductVariant");

const {
    generateQueryEmbedding
} = require("../services/embedding.service");

// GET /api/search/ai-search
const aiProductSearch = async (req, res) => {
    try {
        const {
            q,
            category,
            brand,
            minRating,
            minScore = 0.80,
            inStock,
            minPrice,
            maxPrice,
            sortBy,
            page = 1,
            limit = 12
        } = req.query;

        // 1. Validate search query
        if (!q || typeof q !== "string" || !q.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a search query"
            });
        }

        const searchQuery = q.trim();

        if (searchQuery.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Search query is too long"
            });
        }

        // 2. Parse and validate pagination
        const currentPage = Number(page);
        const resultLimit = Number(limit);

        if (
            !Number.isInteger(currentPage) ||
            currentPage < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Page must be a positive integer"
            });
        }

        if (
            !Number.isInteger(resultLimit) ||
            resultLimit < 1 ||
            resultLimit > 50
        ) {
            return res.status(400).json({
                success: false,
                message: "Limit must be between 1 and 50"
            });
        }

        const skip = (currentPage - 1) * resultLimit;

        // 3. Parse multiple category IDs
        const categoryIds = category
            ? (Array.isArray(category) ? category : String(category).split(","))
                .map(id => id.trim())
                .filter(Boolean)
            : [];

        for (const id of categoryIds) {
            if (!mongoose.Types.ObjectId.isValid(id)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category ID"
                });
            }
        }

        // 4. Parse multiple brands
        const brandNames = brand
            ? (Array.isArray(brand) ? brand : String(brand).split(","))
                .map(name => name.trim())
                .filter(Boolean)
            : [];

        // 5. Validate minimum rating
        let ratingFilter;

        if (minRating !== undefined && minRating !== "") {
            ratingFilter = Number(minRating);

            if (
                !Number.isFinite(ratingFilter) ||
                ratingFilter < 0 ||
                ratingFilter > 5
            ) {
                return res.status(400).json({
                    success: false,
                    message: "minRating must be between 0 and 5"
                });
            }
        }

        // 6. Validate minimum similarity score
        const scoreThreshold = Number(minScore);

        if (
            !Number.isFinite(scoreThreshold) ||
            scoreThreshold < 0 ||
            scoreThreshold > 1
        ) {
            return res.status(400).json({
                success: false,
                message: "minScore must be between 0 and 1"
            });
        }

        // 7. Validate stock filter
        if (
            inStock !== undefined &&
            !["true", "false"].includes(inStock)
        ) {
            return res.status(400).json({
                success: false,
                message: "inStock must be true or false"
            });
        }

        // 8. Validate price filters
        let minPriceFilter;
        let maxPriceFilter;

        if (minPrice !== undefined && minPrice !== "") {
            minPriceFilter = Number(minPrice);

            if (
                !Number.isFinite(minPriceFilter) ||
                minPriceFilter < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid minimum price"
                });
            }
        }

        if (maxPrice !== undefined && maxPrice !== "") {
            maxPriceFilter = Number(maxPrice);

            if (
                !Number.isFinite(maxPriceFilter) ||
                maxPriceFilter < 0
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid maximum price"
                });
            }
        }

        if (
            minPriceFilter !== undefined &&
            maxPriceFilter !== undefined &&
            minPriceFilter > maxPriceFilter
        ) {
            return res.status(400).json({
                success: false,
                message: "Minimum price cannot exceed maximum price"
            });
        }

        // 9. Validate sorting
        const allowedSortOptions = [
            "",
            "price_low_high",
            "price_high_low",
            "rating"
        ];

        const selectedSort = sortBy || "";

        if (!allowedSortOptions.includes(selectedSort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort option"
            });
        }

        // 10. Generate query embedding using Gemini
        const queryEmbedding = await generateQueryEmbedding(
            searchQuery
        );

        if (
            !Array.isArray(queryEmbedding) ||
            queryEmbedding.length !== 768 ||
            !queryEmbedding.every(Number.isFinite)
        ) {
            throw new Error(
                "Invalid query embedding. Expected 768 numeric dimensions."
            );
        }

        // 11. Build MongoDB Vector Search filters
        const vectorFilter = {};

        if (categoryIds.length === 1) {
            vectorFilter.category = new mongoose.Types.ObjectId(
                categoryIds[0]
            );
        } else if (categoryIds.length > 1) {
            vectorFilter.category = {
                $in: categoryIds.map(
                    id => new mongoose.Types.ObjectId(id)
                )
            };
        }

        if (brandNames.length === 1) {
            vectorFilter.brand = brandNames[0];
        } else if (brandNames.length > 1) {
            vectorFilter.brand = {
                $in: brandNames
            };
        }

        if (ratingFilter !== undefined) {
            vectorFilter.averageRating = {
                $gte: ratingFilter
            };
        }

        // 12. Fetch more candidates for pagination and filtering
        // Vector Search has a candidate limit, so this is capped.
        const candidateLimit = Math.min(
            (skip + resultLimit) * 5,
            1000
        );

        const vectorSearchStage = {
            index: "product_vector_index",
            path: "embedding",
            queryVector: queryEmbedding,
            numCandidates: Math.min(
                Math.max(candidateLimit * 20, 100),
                10000
            ),
            limit: candidateLimit
        };

        if (Object.keys(vectorFilter).length > 0) {
            vectorSearchStage.filter = vectorFilter;
        }

        // 13. Execute MongoDB Vector Search
        const searchResults = await Product.aggregate([
            {
                $vectorSearch: vectorSearchStage
            },
            {
                $project: {
                    _id: 1,
                    score: {
                        $meta: "vectorSearchScore"
                    }
                }
            }
        ]);

        // 14. Apply minimum similarity threshold
        const relevantResults = searchResults.filter(
            item =>
                typeof item.score === "number" &&
                item.score >= scoreThreshold
        );

        // Empty response helper
        const emptyResponse = () => ({
            success: true,
            searchType: "semantic",
            query: searchQuery,
            totalProducts: 0,
            page: currentPage,
            limit: resultLimit,
            pages: 0,
            count: 0,
            filters: {
                category: categoryIds,
                brand: brandNames,
                minRating: ratingFilter ?? null,
                minScore: scoreThreshold,
                minPrice: minPriceFilter ?? null,
                maxPrice: maxPriceFilter ?? null,
                inStock: inStock === "true",
                sortBy: selectedSort
            },
            data: []
        });

        if (!relevantResults.length) {
            return res.status(200).json(emptyResponse());
        }

        // 15. Fetch original product details
        const productIds = relevantResults.map(
            item => item._id
        );

        const products = await Product.find({
            _id: {
                $in: productIds
            }
        })
            .populate("category", "name slug")
            .select("-embedding")
            .lean();

        // 16. Fetch active product variants
        const variantQuery = {
            product: {
                $in: productIds
            },
            isActive: true
        };

        if (inStock === "true") {
            variantQuery.countInStock = {
                $gt: 0
            };
        }

        const variants = await ProductVariant.find(
            variantQuery
        ).lean();

        // 17. Group variants by product
        const variantGroups = new Map();

        for (const variant of variants) {
            const productId = variant.product.toString();

            if (!variantGroups.has(productId)) {
                variantGroups.set(productId, []);
            }

            variantGroups.get(productId).push(variant);
        }

        // 18. Select cheapest variant using effective price
        const variantMap = new Map();

        for (const [productId, productVariants] of variantGroups) {
            const getEffectivePrice = variant => {
                return (
                    variant.discountedPrice > 0 &&
                    variant.discountedPrice < variant.price
                )
                    ? variant.discountedPrice
                    : variant.price;
            };

            const cheapestVariant = productVariants.reduce(
                (cheapest, current) => {
                    return getEffectivePrice(current) <
                        getEffectivePrice(cheapest)
                        ? current
                        : cheapest;
                }
            );

            const price = cheapestVariant.price;

            const hasDiscount =
                cheapestVariant.discountedPrice > 0 &&
                cheapestVariant.discountedPrice < price;

            const discountedPrice = hasDiscount
                ? cheapestVariant.discountedPrice
                : null;

            const effectivePrice = hasDiscount
                ? discountedPrice
                : price;

            const discountPercent = hasDiscount
                ? Math.round(
                    ((price - discountedPrice) / price) * 100
                )
                : 0;

            variantMap.set(productId, {
                price,
                discountedPrice,
                effectivePrice,
                discountPercent,
                countInStock: cheapestVariant.countInStock,
                defaultVariantId: cheapestVariant._id,
                totalActiveVariants: productVariants.length
            });
        }

        // 19. Create product lookup map
        const productMap = new Map(
            products.map(product => [
                product._id.toString(),
                product
            ])
        );

        // 20. Preserve semantic ranking and merge variant details
        let rankedProducts = relevantResults
            .map(result => {
                const productId = result._id.toString();

                const product = productMap.get(productId);

                if (!product) return null;

                const variantInfo = variantMap.get(productId);

                // Skip products without stock when inStock=true
                if (inStock === "true" && !variantInfo) {
                    return null;
                }

                return {
                    ...product,

                    ...(variantInfo || {
                        price: null,
                        discountedPrice: null,
                        effectivePrice: null,
                        discountPercent: 0,
                        countInStock: 0,
                        defaultVariantId: null,
                        totalActiveVariants: 0
                    }),

                    similarityScore: result.score
                };
            })
            .filter(Boolean);

        // 21. Apply price filters
        if (minPriceFilter !== undefined) {
            rankedProducts = rankedProducts.filter(
                product =>
                    product.effectivePrice !== null &&
                    product.effectivePrice >= minPriceFilter
            );
        }

        if (maxPriceFilter !== undefined) {
            rankedProducts = rankedProducts.filter(
                product =>
                    product.effectivePrice !== null &&
                    product.effectivePrice <= maxPriceFilter
            );
        }

        // 22. Apply sorting
        if (selectedSort === "price_low_high") {
            rankedProducts.sort(
                (a, b) =>
                    (a.effectivePrice ?? Infinity) -
                    (b.effectivePrice ?? Infinity)
            );
        } else if (selectedSort === "price_high_low") {
            rankedProducts.sort(
                (a, b) =>
                    (b.effectivePrice ?? -Infinity) -
                    (a.effectivePrice ?? -Infinity)
            );
        } else if (selectedSort === "rating") {
            rankedProducts.sort(
                (a, b) =>
                    (b.averageRating || 0) -
                    (a.averageRating || 0)
            );
        }

        // 23. Calculate pagination
        const totalProducts = rankedProducts.length;
        const totalPages = Math.ceil(
            totalProducts / resultLimit
        );

        const paginatedProducts = rankedProducts.slice(
            skip,
            skip + resultLimit
        );

        // 24. Final response
        return res.status(200).json({
            success: true,
            searchType: "semantic",
            query: searchQuery,

            totalProducts,
            page: currentPage,
            limit: resultLimit,
            pages: totalPages,
            count: paginatedProducts.length,

            filters: {
                category: categoryIds,
                brand: brandNames,
                minRating: ratingFilter ?? null,
                minScore: scoreThreshold,
                minPrice: minPriceFilter ?? null,
                maxPrice: maxPriceFilter ?? null,
                inStock: inStock === "true",
                sortBy: selectedSort
            },

            data: paginatedProducts
        });

    } catch (error) {
        console.error(
            "AI Product Search Error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "AI product search failed",
            error: error.message
        });
    }
};

module.exports = {
    aiProductSearch
};
