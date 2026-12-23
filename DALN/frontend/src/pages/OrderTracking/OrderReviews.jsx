import {
    useContext,
    useEffect,
    useState
} from "react";

import axios from "axios";

import { StoreContext } from "../../context/StoreContext";

const OrderReviews = ({ order }) => {

    const {

        url,

        token,

        fetchFoodList

    } = useContext(StoreContext);

    const [reviews, setReviews] = useState(null);

    const [active, setActive] = useState("");

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");

    const id = order._id;


    useEffect(() => {

        let live = true;

        axios.get(

            `${url}/api/review/mine/${id}`,

            {
                headers: { token }
            }

        ).then(({ data }) => {

            if (live) {

                setReviews(data.data);
            }

        }).catch(() => {

            if (live) {

                setError(
                    "Không tải được đánh giá. Hãy tải lại trang."
                );
            }
        });

        return () => {

            live = false;
        };

    }, [url, token, id]);



    async function send(event) {

        event.preventDefault();

        if (busy) return;

        const form = new FormData(
            event.currentTarget
        );

        const files = form

            .getAll("images")

            .filter(file => file.name);

        if (

            files.length > 5 ||

            files.some(file => file.size > 5242880)

        ) {

            setError(
                "Tối đa 5 ảnh, mỗi ảnh tối đa 5 MB."
            );

            return;
        }

        form.set("orderId", id);

        form.set("foodId", active);

        setBusy(true);

        setError("");

        try {

            const { data } = await axios.post(

                `${url}/api/review/add`,

                form,

                {
                    headers: {
                        token
                    }
                }
            );

            if (!data.success) {

                setError(data.message);

                return;
            }



            setReviews(old => [

                ...old,

                data.data
            ]);


            await fetchFoodList();


            setActive("");

        } catch (error) {

            setError(

                error.response?.data?.message ||

                "Gửi đánh giá không thành công."
            );

        } finally {

            setBusy(false);
        }
    }

    if (!reviews) {

        return (

            <p>

                {error || "Đang tải đánh giá..."}

            </p>
        );
    }


    const items = [

        ...new Map(

            order.items.map(item => [

                item._id,

                item
            ])

        ).values()
    ];

    return (

        <section className="order-reviews">

            <h3>
                Đánh giá món đã giao
            </h3>

            <p className="order-review-description">

                Chia sẻ trải nghiệm của bạn để giúp
                Tomato Food phục vụ tốt hơn.

            </p>

            {items.map(item => {

                const done = reviews.find(

                    review => review.foodId === item._id
                );

                return (

                    <article key={item._id}>

                        <strong>

                            {item.name}

                        </strong>

                        {/* MÓN ĐÃ ĐÁNH GIÁ */}

                        {done ? (

                            <>

                                <p className="review-done">

                                    ✓ Đã đánh giá

                                </p>

                                <p className="order-review-stars">

                                    {"★".repeat(done.rating)}

                                    {"☆".repeat(5 - done.rating)}

                                </p>

                                <p className="order-review-comment">

                                    {done.comment}

                                </p>

                                <div className="order-review-gallery">

                                    {done.images?.map(img => {

                                        const src =

                                            url +

                                            "/images/reviews/" +

                                            encodeURIComponent(img);

                                        return (

                                            <a

                                                href={src}

                                                key={img}

                                                target="_blank"

                                                rel="noreferrer"

                                            >

                                                <img

                                                    src={src}

                                                    alt="Ảnh đánh giá"

                                                />

                                            </a>
                                        );
                                    })}

                                </div>

                                {done.adminReply?.message && (

                                    <div className="order-admin-reply">

                                        <strong>

                                            Phản hồi từ Tomato Food

                                        </strong>

                                        <p>

                                            {done.adminReply.message}

                                        </p>

                                    </div>

                                )}

                            </>

                        ) : active === item._id ? (


                            <form onSubmit={send}>

                                <label>

                                    Chất lượng món ăn

                                    <select

                                        name="rating"

                                        aria-label="Số sao"

                                        required

                                        defaultValue=""

                                    >

                                        <option
                                            value=""
                                            disabled
                                        >
                                            Chọn số sao
                                        </option>

                                        <option value="5">
                                            ★★★★★ - Rất hài lòng
                                        </option>

                                        <option value="4">
                                            ★★★★☆ - Hài lòng
                                        </option>

                                        <option value="3">
                                            ★★★☆☆ - Bình thường
                                        </option>

                                        <option value="2">
                                            ★★☆☆☆ - Không hài lòng
                                        </option>

                                        <option value="1">
                                            ★☆☆☆☆ - Rất không hài lòng
                                        </option>

                                    </select>

                                </label>

                                <label>

                                    Nội dung đánh giá

                                    <textarea

                                        name="comment"

                                        placeholder="Bạn thấy món ăn này thế nào?"

                                        maxLength={1000}

                                        rows={4}

                                        required

                                    />

                                </label>

                                <label>

                                    Thêm hình ảnh

                                    <input

                                        type="file"

                                        name="images"

                                        accept="image/jpeg,image/png,image/webp"

                                        multiple

                                    />

                                </label>

                                <small>
                                    Tối đa 5 ảnh, mỗi ảnh không quá
                                    5 MB. Hỗ trợ JPG, PNG và WebP.
                                </small>

                                {error && (

                                    <p role="alert">

                                        {error}

                                    </p>

                                )}

                                <button

                                    type="submit"

                                    disabled={busy}

                                >

                                    {busy

                                        ? "Đang gửi..."

                                        : "Gửi đánh giá"}

                                </button>

                                <button

                                    type="button"

                                    disabled={busy}

                                    onClick={() => {

                                        setActive("");

                                        setError("");
                                    }}

                                >

                                    Hủy

                                </button>

                            </form>

                        ) : (


                            <button

                                disabled={!!active}

                                onClick={() => {

                                    setActive(item._id);

                                    setError("");
                                }}

                            >

                                Đánh giá món ăn

                            </button>

                        )}

                    </article>
                );
            })}

        </section>
    );
};

export default OrderReviews;