import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from '@mui/material/Button';

import { RiSearchAiLine } from "react-icons/ri";

import API from "../../../Services/api";


const SearchBox = () => {
    const [keyword, setKeyword] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);

    const navigate = useNavigate();
    const wrapperRef = useRef();

    // Debounce Search
    // useEffect(() => {
    //     const delayDebounce = setTimeout(() => {
    //         if (keyword.trim().length >= 2) {
    //             fetchSuggestions();
    //         } else {
    //             setSuggestions([]);
    //             setShowDropdown(false);
    //         }
    //     }, 400);

    //     return () => clearTimeout(delayDebounce);
    // }, [keyword]);

    // Get suggestions
    // const fetchSuggestions = async () => {
    //     try {
    //         setLoading(true);
    //         const { data } = await API.get(
    //             `/api/search/suggestions?keyword=${encodeURIComponent(keyword.trim())}`
    //         );

    //         if (data.success) {
    //             setSuggestions(data.suggestions);
    //             setShowDropdown(true);
    //         }
    //         console.log(data);
    //     } catch (error) {
    //         console.error("Suggestion error", error);
    //     } finally {
    //         setLoading(false);
    //     }
    // };
    //Get suggestions +  Debounce Search
    useEffect(() => {
        const trimmed = keyword.trim();

        if (trimmed.length < 2) {
            setSuggestions([]);
            setShowDropdown(false);
            return;
        }

        let cancelled = false;

        const timer = setTimeout(async () => {
            try {
                setLoading(true);
                const { data } = await API.get(
                    `/api/search/suggestions?keyword=${encodeURIComponent(trimmed)}`
                );

                if (!cancelled && data.success) {
                    setSuggestions(data.suggestions);
                    setShowDropdown(true);
                }
            } catch (error) {
                if (!cancelled) console.error("Suggestion error", error);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }, 400);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [keyword]);

    // Click Outside to Close
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleRedirect = (_id) => {
        setShowDropdown(false);
        setKeyword("");
        navigate(`/product/${_id}`);
    };

    // Enter key -> Normal Search
    const handleSearchSubmit = () => {
        if (keyword.trim()) {
            navigate(`/search?keyword=${encodeURIComponent(keyword.trim())}`);
            setShowDropdown(false);
        }
    };

    // Search icon click -> AI Search
    const handleAISearch = () => {
        if (keyword.trim()) {
            navigate(`/ai-search?keyword=${encodeURIComponent(keyword.trim())}`);
            setShowDropdown(false);
        }
    };

    return (
        <>
            <div className='headerSearch ml-3 mr-3 position-relative' ref={wrapperRef}>
                <input
                    type='text'
                    placeholder='Search for products'
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onFocus={() => keyword.length >= 2 && setShowDropdown(true)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearchSubmit();
                        }
                    }}
                />

                <Button onClick={handleAISearch}>
                    <RiSearchAiLine className="ai-search-icon" />
                </Button>

                {/* Gradient definition for the icon */}
                <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
                    <defs>
                        <linearGradient id="aiSearchGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#7c3aed" />
                            <stop offset="50%" stopColor="#ec4899" />
                            <stop offset="100%" stopColor="#06b6d4" />
                        </linearGradient>
                    </defs>
                </svg>

                {/* Suggestions dropdown */}
                {showDropdown && (loading || suggestions.length > 0) && (
                    <div className="search-dropdown shadow">

                        {loading && suggestions.length === 0 && (
                            <div className="search-item">Searching...</div>
                        )}
                        
                        {suggestions.map((item) => (
                            <div
                                key={item._id}
                                className="search-item d-flex align-items-center"
                                onClick={() => handleRedirect(item._id)}
                            >
                                <img
                                    src={item.images?.[0]?.url}
                                    alt={item.name}
                                    width="45"
                                    height="45"
                                />

                                <div className="info">
                                    <h6>{item.name}</h6>
                                    <span className="text-muted">
                                        in {item.category?.name}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    )
}

export default SearchBox;