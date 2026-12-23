import React, { useState } from "react";

import "./Home.css";

import Header from "../../components/common/Header/Header";

import ExploreMenu from "../../components/features/ExploreMenu/ExploreMenu";

import FoodDisplay from "../../components/features/FoodDisplay/FoodDisplay";

import AppDownload from "../../components/common/AppDownload/AppDownload";

import SearchFilter from "../../components/common/SearchFilter/SearchFilter";

import FlashSaleBanner from "../../components/common/FlashSaleBanner/FlashSaleBanner";

import Recommendations from "../../components/features/recommendations/Recommendations/Recommendations";

const Home = () => {
  const [category, setCategory] = useState("All");

  const [filters, setFilters] = useState({
    searchTerm: "",
    sortBy: "default",
    priceRange: {
      min: "",
      max: ""
    },
    ratingFilter: "all"
  });

  return (
    <>
      <Header />

      <FlashSaleBanner />

      <Recommendations type="personalized" />

      <ExploreMenu
        category={category}
        setCategory={setCategory}
      />

      <SearchFilter
        onFilterChange={setFilters}
        clearCategory={() => setCategory("All")}
      />

      <div
        className={
          filters.searchTerm
            ? "tf-results"
            : ""
        }
        aria-live="polite"
      >

        {filters.searchTerm && (

          <h2>
            Kết quả tìm kiếm cho
            {" "}
            <span>
              “{filters.searchTerm}”
            </span>
          </h2>

        )}

        <FoodDisplay
          category={category}
          filters={filters}
        />

      </div>

      <AppDownload />

    </>
  );
};

export default Home;