import React, { useContext } from "react";

import "./FoodItem.css";

import { assets } from "../../../assets/assets";

import { StoreContext } from "../../../context/StoreContext";

import { useNavigate } from "react-router-dom";

import FavoriteButton from "../FavoriteButton/FavoriteButton";

const FoodItem = ({

  id,
  name,
  price,
  description,
  image,
  averageRating = 0,
  totalReviews = 0

}) => {

  const {
    food_list,
    cartItems,
    setCartItems,
    addToCart,
    removeFromCart,
    url
  } = useContext(StoreContext);

  const displayPrice =
    food_list?.find(food => food._id === id)?.price
    ?? price;

  const navigate = useNavigate();

  return (

    <div className="food-item">

      {/* HÌNH ẢNH MÓN ĂN */}

      <div className="food-item-img-container">

        {/* NÚT YÊU THÍCH */}

        <FavoriteButton foodId={id} />

        <img

          className="food-item-image"

          src={url + "/images/" + image}

          alt={name}

          onClick={() => navigate(`/food/${id}`)}

          style={{ cursor: "pointer" }}

        />

        {/* THÊM VÀO GIỎ HÀNG */}

        {!cartItems[id] ? (

          <img

            className="add"

            onClick={() => addToCart(id)}

            src={assets.add_icon_white}

            alt="Thêm vào giỏ hàng"

          />

        ) : (

          <div className="food-item-counter">

            <img

              onClick={() => removeFromCart(id)}

              src={assets.remove_icon_red}

              alt="Giảm số lượng"

            />

            <p>{cartItems[id]}</p>

            <img

              onClick={() => addToCart(id)}

              src={assets.add_icon_green}

              alt="Tăng số lượng"

            />

          </div>

        )}

      </div>

      {/* THÔNG TIN MÓN ĂN */}

      <div className="food-item-info">

        {/* TÊN MÓN ĂN */}

        <div className="food-item-name-rating">

          <p

            onClick={() => navigate(`/food/${id}`)}

            style={{ cursor: "pointer" }}

            title={name}

          >

            {name}

          </p>

        </div>

        {/* MÔ TẢ MÓN ĂN */}

        <p className="food-item-desc">

          {description}

        </p>

        {/* ĐÁNH GIÁ THỰC TẾ CỦA KHÁCH HÀNG */}

        <div

          style={{

            minHeight: "22px",

            display: "flex",

            alignItems: "center",

            gap: "6px",

            fontSize: "14px",

            color: "#666"

          }}

        >

          {Number(totalReviews) > 0 &&

            Number(averageRating) > 0 && (

              <>

                <span

                  style={{

                    color: "#f5a623",

                    fontSize: "18px"

                  }}

                >

                  ★

                </span>

                <span

                  style={{

                    fontWeight: "600",

                    color: "#333"

                  }}

                >

                  {Number(averageRating).toFixed(1)}/5

                </span>

                <span

                  style={{

                    fontSize: "13px",

                    color: "#777"

                  }}

                >

                  ({totalReviews} đánh giá)

                </span>

              </>

            )}

        </div>

        {/* GIÁ MÓN ĂN */}

        <p className="food-item-price">
          {Math.round(displayPrice * 1000)
            .toLocaleString("vi-VN")}₫
        </p>

      </div>

    </div>

  );
};

export default FoodItem;