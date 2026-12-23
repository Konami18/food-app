import React, { useContext } from "react";

import { Link } from "react-router-dom";

import {
    StoreContext
} from "../../../context/StoreContext";

import "./FlashSaleBanner.css";

const money = (n) =>
    Math.round(n * 1000)
        .toLocaleString("vi-VN") + " ₫";

function Countdown({ end, now }) {

    const secs = Math.max(
        0,
        Math.floor(
            (new Date(end) - now) / 1000
        )
    );

    const parts = [
        [Math.floor(secs / 86400), "Ngày"],

        [Math.floor(secs / 3600) % 24, "Giờ"],

        [Math.floor(secs / 60) % 60, "Phút"],

        [secs % 60, "Giây"]
    ];

    return (
        <div className="fs-countdown">

            <small>Kết thúc sau</small>

            <div>

                {parts.map(([n, label]) => (

                    <span key={label}>

                        <b>
                            {String(n).padStart(2, "0")}
                        </b>

                        <small>{label}</small>

                    </span>

                ))}

            </div>

        </div>
    );
}

export default function FlashSaleBanner() {

    const {
        url,
        flashSales = [],
        flashNow,
        food_list
    } = useContext(StoreContext);

    const seen = new Set();

    const groups = flashSales.map(sale => ({

        ...sale,

        foodItems: (sale.foodItems || []).filter(item => {

            if (!item || seen.has(item._id)) {

                return false;
            }

            seen.add(item._id);

            return true;
        })

    })).filter(sale =>
        sale.foodItems.length > 0
    );

    if (!groups.length) {

        return null;
    }

    return (
        <section
            className="fs-home"
            aria-label="Khuyến mãi chớp nhoáng"
        >

            {groups.map(sale => (

                <article
                    key={sale._id}
                    className="fs-group"
                >

                    <header className="fs-header">

                        <div>

                            <span className="fs-label">
                                ⚡ FLASH SALE · GIẢM{" "}
                                {sale.discountPercent}%
                            </span>

                            <h2>{sale.title}</h2>

                            <p>
                                {sale.description ||
                                    "Ưu đãi giới hạn thời gian"}
                            </p>

                        </div>

                        <Countdown
                            end={sale.endTime}
                            now={flashNow}
                        />

                    </header>

                    <div className="fs-grid">

                        {sale.foodItems.map(item => {

                            const food = food_list.find(
                                f => f._id === item._id
                            );

                            const price =
                                food?.flashSaleId === sale._id
                                    ? food.price
                                    : Math.round(
                                        item.price *
                                        (100 - sale.discountPercent) *
                                        10
                                    ) / 1000;

                            return (

                                <Link
                                    to={"/food/" + item._id}

                                    key={item._id}

                                    className="fs-product"
                                >

                                    <div className="fs-image">

                                        <img
                                            src={
                                                url +
                                                "/images/" +
                                                item.image
                                            }

                                            alt={item.name}
                                        />

                                        <span>
                                            −{sale.discountPercent}%
                                        </span>

                                    </div>

                                    <div className="fs-info">

                                        <h3>{item.name}</h3>

                                        <strong>
                                            {money(price)}
                                        </strong>

                                        <del>
                                            {money(item.price)}
                                        </del>

                                    </div>

                                </Link>

                            );

                        })}

                    </div>

                </article>

            ))}

        </section>
    );
}