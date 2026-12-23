import React, {
    useState,
    useEffect,
    useRef
} from "react";

import { useLocation } from "react-router-dom";

import "./SearchFilter.css";

const initialFilters = {
    searchTerm: "",
    sortBy: "default",

    priceRange: {
        min: "",
        max: ""
    },

    ratingFilter: "all"
};

export function focusSearch() {
    const input = document.getElementById(
        "tf-food-query"
    );

    if (!input) return;

    input.focus({
        preventScroll: true
    });

    input.select();

    input.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

const SearchFilter = ({
    onFilterChange,
    clearCategory
}) => {
    const location = useLocation();

    const [draft, setDraft] = useState("");

    const [filters, setFilters] = useState(
        initialFilters
    );

    const panel = useRef(null);

    useEffect(() => {
        if (location.hash !== "#tim-mon") {
            return;
        }

        const frame = requestAnimationFrame(
            focusSearch
        );

        return () => {
            cancelAnimationFrame(frame);
        };

    }, [location.key, location.hash]);

    const updateFilters = (patch) => {
        const nextFilters = {
            ...filters,
            ...patch
        };

        setFilters(nextFilters);

        onFilterChange(nextFilters);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const keyword = draft.trim();

        clearCategory();

        updateFilters({
            searchTerm: keyword
        });

        if (panel.current) {
            panel.current.open = false;
        }

        const input = document.getElementById(
            "tf-food-query"
        );

        input?.blur();

        event.currentTarget.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    };

    const handleSearchChange = (event) => {
        const value = event.target.value;

        setDraft(value);

        if (!value.trim()) {
            updateFilters({
                searchTerm: ""
            });
        }
    };

    const handlePriceChange = (type, value) => {
        updateFilters({
            priceRange: {
                ...filters.priceRange,
                [type]: value
            }
        });
    };

    const clearFilters = () => {
        setDraft("");

        clearCategory();

        updateFilters(initialFilters);

        if (panel.current) {
            panel.current.open = false;
        }
    };

    const clearSearch = () => {
        setDraft("");

        updateFilters({
            searchTerm: ""
        });

        document.getElementById(
            "tf-food-query"
        )?.focus();
    };

    return (
        <section
            className="tf-search"
            id="tim-mon"
        >

            <form onSubmit={handleSubmit}>

                <input
                    id="tf-food-query"
                    type="search"
                    aria-label="Tên món ăn"
                    placeholder="Hôm nay bạn muốn ăn gì?"
                    value={draft}
                    onChange={handleSearchChange}
                    autoComplete="off"
                />

                {draft && (
                    <button
                        type="button"
                        className="tf-clear-search"
                        onClick={clearSearch}
                        aria-label="Xóa từ khóa"
                    >
                        ×
                    </button>
                )}

                <button
                    type="submit"
                    className="tf-search-submit"
                    aria-label="Tìm món"
                    title="Tìm kiếm món ăn"
                >

                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >

                        <circle
                            cx="10"
                            cy="10"
                            r="7"
                        />

                        <path d="M15 15L21 21" />

                    </svg>

                </button>

            </form>

            <details ref={panel}>

                <summary>

                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                    >
                        <path d="M3 6h18" />
                        <path d="M6 12h12" />
                        <path d="M9 18h6" />
                    </svg>

                    Bộ lọc và sắp xếp

                </summary>

                <div className="tf-filter-options">

                    <label>

                        Sắp xếp

                        <select
                            value={filters.sortBy}
                            onChange={(event) =>
                                updateFilters({
                                    sortBy: event.target.value
                                })
                            }
                        >

                            <option value="default">
                                Mặc định
                            </option>

                            <option value="price-low">
                                Giá tăng dần
                            </option>

                            <option value="price-high">
                                Giá giảm dần
                            </option>

                            <option value="name-asc">
                                Tên A đến Z
                            </option>

                            <option value="name-desc">
                                Tên Z đến A
                            </option>

                            <option value="rating">
                                Đánh giá cao nhất
                            </option>

                        </select>

                    </label>

                    <label>

                        Giá thấp nhất (nghìn đồng)

                        <input
                            type="number"
                            min="0"
                            placeholder="Ví dụ: 10"
                            value={filters.priceRange.min}
                            onChange={(event) =>
                                handlePriceChange(
                                    "min",
                                    event.target.value
                                )
                            }
                        />

                    </label>

                    <label>

                        Giá cao nhất (nghìn đồng)

                        <input
                            type="number"
                            min="0"
                            placeholder="Ví dụ: 100"
                            value={filters.priceRange.max}
                            onChange={(event) =>
                                handlePriceChange(
                                    "max",
                                    event.target.value
                                )
                            }
                        />

                    </label>

                    <label>

                        Đánh giá

                        <select
                            value={filters.ratingFilter}
                            onChange={(event) =>
                                updateFilters({
                                    ratingFilter:
                                        event.target.value
                                })
                            }
                        >

                            <option value="all">
                                Tất cả đánh giá
                            </option>

                            <option value="4">
                                Từ 4 sao trở lên
                            </option>

                            <option value="3">
                                Từ 3 sao trở lên
                            </option>

                            <option value="2">
                                Từ 2 sao trở lên
                            </option>

                        </select>

                    </label>

                </div>

            </details>

            <button
                type="button"
                className="tf-reset-filter"
                onClick={clearFilters}
            >
                Xóa bộ lọc
            </button>

        </section>
    );
};

export default SearchFilter;