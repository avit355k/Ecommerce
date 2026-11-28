
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Pagination from "@mui/material/Pagination";

import API from "../../../Services/api";
import FilterTab from "../FilterTab";
import ProductItem from "../../../components/ProductItem";

const ITEMS_PER_PAGE = 10;

const AiSearchResult = () => {
    const [searchParams] = useSearchParams();
    const keyword = searchParams.get("keyword") || "";

    const [products, setProducts] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [totalProducts, setTotalProducts] = useState(0);

    const [filtersData, setFiltersData] = useState(null);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [page, setPage] = useState(1);

    const [filters, setFilters] = useState({
        category: [],
        brand: [],
        minPrice: "",
        maxPrice: "",
        rating: [],
        includeOutOfStock: false,
        sortBy: ""
    });


    // Reset page when keyword or filters change
    useEffect(() => {
        setPage(1);
    }, [keyword, filters]);

    // Fetch filter options
    useEffect(() => {
        if (!keyword.trim()) {
            setFiltersData(null);
            return;
        }

        const controller = new AbortController();

        const fetchFilters = async () => {
            try {
                const params = new URLSearchParams({
                    keyword
                });

                const { data } = await API.get(
                    `/api/search/filters?${params.toString()}`,
                    {
                        signal: controller.signal
                    }
                );

                if (data.success) {
                    setFiltersData(data);
                }

            } catch (error) {
                if (
                    error.name !== "CanceledError" &&
                    error.code !== "ERR_CANCELED"
                ) {
                    console.error(
                        "AI filter fetch error:",
                        error
                    );
                }
            }
        };

        fetchFilters();

        return () => controller.abort();

    }, [keyword]);

    // Fetch AI semantic search results
    useEffect(() => {
        if (!keyword.trim()) {
            setProducts([]);
            setTotalProducts(0);
            setTotalPages(0);
            setError("");
            return;
        }

        const controller = new AbortController();

        const fetchAIResults = async () => {
            try {
                setLoading(true);
                setError("");

                // Build API query parameters
                const params = new URLSearchParams();

                params.set("q", keyword);
                params.set("page", String(page));
                params.set("limit", String(ITEMS_PER_PAGE));
                params.set("minScore", "0.80");

                // Category filter
                if (filters.category.length > 0) {
                    params.set(
                        "category",
                        filters.category.join(",")
                    );
                }

                // Brand filter
                if (filters.brand.length > 0) {
                    params.set(
                        "brand",
                        filters.brand.join(",")
                    );
                }

                // Minimum rating
                if (filters.rating.length > 0) {
                    const minRating = Math.min(
                        ...filters.rating.map(Number)
                    );

                    params.set(
                        "minRating",
                        String(minRating)
                    );
                }

                // Price range
                if (filters.minPrice !== "") {
                    params.set(
                        "minPrice",
                        filters.minPrice
                    );
                }

                if (filters.maxPrice !== "") {
                    params.set(
                        "maxPrice",
                        filters.maxPrice
                    );
                }

                // Sorting
                if (filters.sortBy) {
                    params.set(
                        "sortBy",
                        filters.sortBy
                    );
                }

                // Stock filter
                // false = only in-stock products
                // true = include out-of-stock products
                if (!filters.includeOutOfStock) {
                    params.set("inStock", "true");
                }

                const { data } = await API.get(
                    `/api/search/ai-search?${params.toString()}`,
                    {
                        signal: controller.signal
                    }
                );

                console.log("AI Search Results:", data);

                if (data.success) {
                    setProducts(data.data || []);

                    // Use the same response structure as normal search
                    setTotalProducts(
                        data.totalProducts ?? data.count ?? 0
                    );

                    setTotalPages(data.pages || 0);

                } else {
                    setProducts([]);
                    setTotalProducts(0);
                    setTotalPages(0);

                    setError(
                        data.message || "No products found"
                    );
                }

            } catch (error) {
                if (
                    error.name === "CanceledError" ||
                    error.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "AI Search Error:",
                    error.response?.data || error.message
                );

                setProducts([]);
                setTotalProducts(0);
                setTotalPages(0);

                setError(
                    error.response?.data?.message ||
                    "Failed to search products using AI"
                );

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchAIResults();

        return () => {
            controller.abort();
        };

    }, [keyword, filters, page]);

    return (
        <section className="search-result-page">
            <div className="container">

                <div className="SearchListing d-flex">

                    {/* Existing Filter Component */}
                    <FilterTab
                        filters={filters}
                        setFilters={setFilters}
                        filtersData={filtersData}
                    />

                    <div className="content-right">

                        {/* Search Heading */}
                        <div className="mb-3">
                            <h5>
                                AI Search Results for "{keyword}"
                            </h5>

                            <p className="text-muted">
                                {loading
                                    ? "Finding relevant products..."
                                    : `${totalProducts} relevant products found`}
                            </p>

                            <span className="badge bg-success">
                                AI Semantic Search
                            </span>
                        </div>

                        {/* Product Grid */}
                        <div className="search-result">

                            {loading ? (
                                <p>Searching products using AI...</p>

                            ) : error ? (
                                <p className="text-danger">{error}</p>

                            ) : products.length === 0 ? (
                                <p>
                                    No relevant products found.
                                    Try describing the product differently.
                                </p>

                            ) : (
                                <div className="row g-4">
                                    {products.map((product) => (
                                        <div className="col-12 col-md-4 mb-4" >
                                            <ProductItem
                                                key={product._id}
                                                product={product}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}

                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="d-flex align-items-center justify-content-center mt-4">
                                <Pagination
                                    count={totalPages}
                                    page={page}
                                    onChange={(e, value) => setPage(value)}
                                    color="primary"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AiSearchResult;
