import {
    createContext,
    useEffect,
    useState,
    useCallback,
    useMemo
} from "react";

import axios from "axios";

export const StoreContext = createContext(null);

const StoreProvider = (props) => {

    const [cartItems, setCartItems] = useState({});

    const [baseFoods, setFoodList] = useState([]);

    const [flashSales, setFlashSales] = useState([]);

    const [now, setNow] = useState(Date.now());

    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [loyaltyPoints, setLoyaltyPoints] = useState(0);

    const [pointsLoading, setPointsLoading] = useState(false);

    const url =
        import.meta.env.VITE_API_URL ||
        "http://localhost:4000";

    const liveSales = useMemo(() => {

        return flashSales.filter(sale =>

            +new Date(sale.startTime) <= now &&

            +new Date(sale.endTime) > now
        );

    }, [flashSales, now]);

    const food_list = useMemo(() => {

        const saleMap = new Map();

        for (const sale of liveSales) {

            for (const item of sale.foodItems || []) {

                if (item && !saleMap.has(item._id)) {

                    saleMap.set(item._id, sale);
                }
            }
        }

        return baseFoods.map(food => {

            const sale = saleMap.get(food._id);

            if (!sale) {

                return food;
            }

            return {
                ...food,

                originalPrice: food.price,

                price:
                    Math.round(
                        Number(food.price) *
                        (100 - Number(sale.discountPercent)) *
                        10
                    ) / 1000,

                flashSaleId: sale._id
            };
        });

    }, [baseFoods, liveSales]);

    useEffect(() => {

        let active = true;

        let pending = false;

        async function refresh() {

            if (pending) return;

            pending = true;

            try {

                const { data } = await axios.get(
                    url + "/api/flashsale/active"
                );

                if (active && data.success) {

                    setFlashSales(
                        Array.isArray(data.data)
                            ? data.data
                            : []
                    );
                }

            } catch (error) {

                console.error(
                    "Không tải được Flash Sale",
                    error
                );

            } finally {

                pending = false;
            }
        }

        refresh();

        const timer = setInterval(
            refresh,
            5000
        );

        const clock = setInterval(
            () => setNow(Date.now()),
            1000
        );

        window.addEventListener(
            "focus",
            refresh
        );

        return () => {

            active = false;

            clearInterval(timer);

            clearInterval(clock);

            window.removeEventListener(
                "focus",
                refresh
            );
        };

    }, [url]);

    const fetchLoyaltyPoints = useCallback(
        async (userToken = token) => {

            if (!userToken) {
                setLoyaltyPoints(0);
                return;
            }

            try {
                setPointsLoading(true);

                const response = await axios.post(
                    url + "/api/loyalty/points",
                    {},
                    {
                        headers: {
                            token: userToken
                        }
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
                    "Lỗi tải điểm thưởng",
                    error
                );

            } finally {
                setPointsLoading(false);
            }

        },
        [url, token]
    );

    const refreshLoyaltyPoints = async () => {
        await fetchLoyaltyPoints();
    };

    const addToCart = async (itemId) => {

        setCartItems(prev => ({
            ...prev,

            [itemId]: (prev[itemId] || 0) + 1
        }));

        if (token) {
            try {
                await axios.post(
                    url + "/api/cart/add",
                    { itemId },
                    {
                        headers: { token }
                    }
                );

            } catch (error) {
                console.error("Lỗi thêm món", error);
            }
        }
    };

    const removeFromCart = async (itemId) => {

        setCartItems(prev => {

            const currentQuantity = prev[itemId] || 0;

            if (currentQuantity <= 1) {

                const updatedCart = {
                    ...prev
                };

                delete updatedCart[itemId];

                return updatedCart;
            }

            return {
                ...prev,

                [itemId]: currentQuantity - 1
            };
        });

        if (token) {
            try {
                await axios.post(
                    url + "/api/cart/remove",
                    { itemId },
                    {
                        headers: { token }
                    }
                );

            } catch (error) {

                console.error("Lỗi xóa món", error);
            }
        }
    };

    const getTotalCartAmount = () => {

        let totalAmount = 0;

        for (const item in cartItems) {

            if (cartItems[item] > 0) {

                const itemInfo = food_list.find(
                    product => product._id === item
                );

                if (itemInfo) {

                    totalAmount +=
                        Number(itemInfo.price) *
                        cartItems[item];
                }
            }
        }

        return Math.round(totalAmount * 1000) / 1000;
    };

    const fetchFoodList = async () => {
        try {

            const response = await axios.get(
                url + "/api/food/list"
            );

            if (response.data.success) {

                const foods = Array.isArray(response.data.data)
                    ? response.data.data
                    : [];

                setFoodList(foods);
            }

        } catch (error) {

            console.error(
                "Lỗi tải danh sách món ăn",
                error
            );
        }
    };

    const loadCartData = async (userToken) => {
        try {
            const response = await axios.post(
                url + "/api/cart/get",
                {},
                {
                    headers: {
                        token: userToken
                    }
                }
            );

            if (response.data.success) {
                setCartItems(
                    response.data.cartData || {}
                );
            }

        } catch (error) {
            console.error("Lỗi tải giỏ hàng", error);
        }
    };

    useEffect(() => {

        fetchFoodList();

        const savedToken =
            localStorage.getItem("token");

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

        flashSales: liveSales,

        flashNow: now,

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