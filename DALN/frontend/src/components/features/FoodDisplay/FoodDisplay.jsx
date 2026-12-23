
import React, { useContext, useMemo } from 'react';
import './FoodDisplay.css';
import { StoreContext } from '../../../context/StoreContext';
import FoodItem from '../FoodItem/FoodItem';

const normalizeText = (value) => {
    return String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
};

const FoodDisplay = ({ category, filters = {} }) => {
    const { food_list } = useContext(StoreContext);

    const filteredFoods = useMemo(() => {
        let result = Array.isArray(food_list)
            ? [...food_list]
            : [];


        if (category && category !== 'All') {
            const selectedCategory = normalizeText(category);

            result = result.filter(item =>
                normalizeText(item.category) === selectedCategory
            );
        }


        const searchTerm = normalizeText(filters.searchTerm);

        if (searchTerm) {
            result = result.filter(item =>
                normalizeText(item.name).includes(searchTerm) ||
                normalizeText(item.description).includes(searchTerm) ||
                normalizeText(item.category).includes(searchTerm)
            );
        }

        const min = filters.priceRange?.min;
        const max = filters.priceRange?.max;

        if (min !== '' && min != null) {
            result = result.filter(
                item => Number(item.price) >= Number(min)
            );
        }

        if (max !== '' && max != null) {
            result = result.filter(
                item => Number(item.price) <= Number(max)
            );
        }


        if (filters.ratingFilter &&
            filters.ratingFilter !== 'all') {
            result = result.filter(
                item =>
                    Number(item.averageRating || 0) >=
                    Number(filters.ratingFilter)
            );
        }

        switch (filters.sortBy) {
            case 'price-low':
                result.sort((a, b) => a.price - b.price);
                break;

            case 'price-high':
                result.sort((a, b) => b.price - a.price);
                break;

            case 'name-asc':
                result.sort((a, b) =>
                    a.name.localeCompare(b.name, 'vi')
                );
                break;

            case 'name-desc':
                result.sort((a, b) =>
                    b.name.localeCompare(a.name, 'vi')
                );
                break;

            case 'rating':
                result.sort(
                    (a, b) =>
                        (b.averageRating || 0) -
                        (a.averageRating || 0)
                );
                break;

            default:
                break;
        }

        return result;
    }, [food_list, category, filters]);

    return (
        <div className="food-display" id="food-display">

            <h2>
                {category === 'All'
                    ? 'Những món ăn nổi bật gần bạn'
                    : category}
            </h2>

            <p className="food-count">
                Tìm thấy {filteredFoods.length} món ăn
            </p>

            {filteredFoods.length > 0 ? (
                <div className="food-display-list">
                    {filteredFoods.map(item => (
                        <FoodItem
                            key={item._id}
                            id={item._id}
                            name={item.name}
                            price={item.price}
                            description={item.description}
                            image={item.image}
                            averageRating={item.averageRating}
                            totalReviews={item.totalReviews}
                        />
                    ))}
                </div>
            ) : (
                <div className="no-food-found">
                    <p>Không tìm thấy món ăn nào!</p>
                    <span>
                        Hãy thử chọn danh mục khác hoặc thay đổi bộ lọc.
                    </span>
                </div>
            )}

        </div>
    );
};

export default FoodDisplay;
