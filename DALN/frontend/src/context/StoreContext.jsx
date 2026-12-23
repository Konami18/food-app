
import { createContext, useEffect, useState, useCallback } from "react";
import axios from "axios";

export const StoreContext = createContext(null);

const StoreProvider = (props) => {

    const [cartItems, setCartItems] = useState({});
    const [food_list, setFoodList] = useState([]);

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [loyaltyPoints, setLoyaltyPoints] = useState(0);
    const [pointsLoading, setPointsLoading] = useState(false);

    const url = import.meta.env.VITE_API_URL || "http://localhost:4000";


    const fetchLoyaltyPoints = useCallback(async (userToken = token) => {

        if (!userToken) {
            setLoyaltyPoints(0);
            return;
        }

        try {
            setPointsLoading(true);

            const response = await axios.post(
                `${url}/api/loyalty/points`,
                {},
                {
                    headers: { token: userToken }
                }
            );

            if (response.data.success) {

                const points =
                    response.data.points ??
                    response.data.loyaltyPoints ??
                    response.data.data?.loyaltyPoints ??
                    response.data.data?.points ??
                    0;

                setLoyaltyPoints(Number(points) || 0);
            }

        } catch (error) {
            console.error(
                "Lỗi tải điểm thưởng:",
                error.response?.data || error.message
            );
        } finally {
            setPointsLoading(false);
        }

    }, [url, token]);


    const refreshLoyaltyPoints = async () => {
        await fetchLoyaltyPoints();
    };

    const addToCart = async (itemId) => {

        setCartItems((prev) => ({
            ...prev,
            [itemId]: (prev[itemId] || 0) + 1,
        }));

        if (token) {
            try {
                await axios.post(
                    `${url}/api/cart/add`,
                    { itemId },
                    { headers: { token } }
                );
            } catch (error) {
                console.error("Lỗi thêm món:", error);
            }
        }
    };


    const removeFromCart = async (itemId) => {

        setCartItems((prev) => {
            const currentQuantity = prev[itemId] || 0;

            if (currentQuantity <= 1) {
                const updatedCart = { ...prev };
                delete updatedCart[itemId];
                return updatedCart;
            }

            return {
                ...prev,
                [itemId]: currentQuantity - 1,
            };
        });

        if (token) {
            try {
                await axios.post(
                    `${url}/api/cart/remove`,
                    { itemId },
                    { headers: { token } }
                );
            } catch (error) {
                console.error("Lỗi xóa món:", error);
            }
        }
    };

    const getTotalCartAmount = () => {

        let totalAmount = 0;

        for (const item in cartItems) {

            if (cartItems[item] > 0) {

                const itemInfo = food_list.find(
                    (product) => product._id === item
                );

                if (itemInfo) {
                    totalAmount +=
                        Number(itemInfo.price) * cartItems[item];
                }
            }
        }

        return totalAmount;
    };


    const fetchFoodList = async () => {

        try {
            const response = await axios.get(
                `${url}/api/food/list`
            );

            if (response.data.success) {

                const foods = Array.isArray(response.data.data)
                    ? response.data.data
                    : [];

                setFoodList(foods);
            }

        } catch (error) {
            console.error(
                "Lỗi tải danh sách món ăn:",
                error.response?.data || error.message
            );
        }
    };


    const loadCartData = async (userToken) => {

        try {
            const response = await axios.post(
                `${url}/api/cart/get`,
                {},
                {
                    headers: { token: userToken }
                }
            );

            if (response.data.success) {
                setCartItems(response.data.cartData || {});
            }

        } catch (error) {
            console.error(
                "Lỗi tải giỏ hàng:",
                error.response?.data || error.message
            );
        }
    };

    useEffect(() => {

        fetchFoodList();

        const savedToken = localStorage.getItem("token");

        if (savedToken) {
            setToken(savedToken);
            loadCartData(savedToken);
        }

    }, []);


    useEffect(() => {

        if (token) {
            fetchLoyaltyPoints(token);
        } else {
            setLoyaltyPoints(0);
            setCartItems({});
        }

    }, [token, fetchLoyaltyPoints]);

    const contextValue = {

        food_list,
        setFoodList,
        fetchFoodList,


        cartItems,
        setCartItems,

        addToCart,
        removeFromCart,

        getTotalCartAmount,

        url,

        token,
        setToken,

        loyaltyPoints,
        setLoyaltyPoints,
        fetchLoyaltyPoints,
        refreshLoyaltyPoints,
        pointsLoading
    };

    return (
        <StoreContext.Provider value={contextValue}>
            {props.children}
        </StoreContext.Provider>
    );
};

export default StoreProvider;
