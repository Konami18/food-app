
import React, {
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback
} from 'react';

import './PlaceOrder.css';
import { StoreContext } from '../../context/StoreContext';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import QRPayment from '../../components/common/QRPayment/QRPayment';

const PlaceOrder = () => {
  const {
    getTotalCartAmount,
    token,
    food_list,
    cartItems,
    url
  } = useContext(StoreContext);

  const navigate = useNavigate();
  const location = useLocation();

  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const submittingRef = useRef(false);

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [showQRPayment, setShowQRPayment] = useState(false);
  const [paymentData, setPaymentData] = useState(null);

  const [email, setEmail] = useState('');

  const [data, setData] = useState({
    firstName: '',
    lastName: '',
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: '',
    phone: ''
  });

  const discount = Number(location.state?.discount) || 0;

  const subtotal = Number(
    location.state?.subtotal ?? getTotalCartAmount()
  );

  const delivery = subtotal > 0 ? 10 : 0;

  const finalTotal = Math.max(
    0,
    subtotal + delivery - discount
  );

  const fetchSavedAddresses = useCallback(async () => {
    if (!token) return;

    try {
      setLoadingAddresses(true);

      const response = await axios.post(
        `${url}/api/address/list`,
        {},
        {
          headers: { token }
        }
      );

      if (response.data.success) {
        const addresses = response.data.data || [];

        setSavedAddresses(addresses);

        if (addresses.length > 0) {
          const defaultAddress =
            addresses.find(addr => addr.isDefault) ||
            addresses[0];

          setSelectedAddressId(defaultAddress._id);
          setUseNewAddress(false);
          setData({
            firstName: defaultAddress.firstName || '',
            lastName: defaultAddress.lastName || '',
            street: defaultAddress.street || '',
            city: defaultAddress.city || '',
            state: defaultAddress.state || '',
            zipcode: defaultAddress.zipcode || '',
            country: defaultAddress.country || '',
            phone: defaultAddress.phone || ''
          });
        } else {
          setUseNewAddress(true);
        }
      }
    } catch (error) {
      console.error(
        'Lỗi tải địa chỉ:',
        error.response?.data || error.message
      );

      setUseNewAddress(true);
    } finally {
      setLoadingAddresses(false);
    }
  }, [url, token]);

  useEffect(() => {
    fetchSavedAddresses();
  }, [fetchSavedAddresses]);

  const handleAddressSelect = (addressId) => {
    const address = savedAddresses.find(
      addr => addr._id === addressId
    );

    if (!address) return;

    setSelectedAddressId(addressId);
    setUseNewAddress(false);

    setData({
      firstName: address.firstName || '',
      lastName: address.lastName || '',
      street: address.street || '',
      city: address.city || '',
      state: address.state || '',
      zipcode: address.zipcode || '',
      country: address.country || '',
      phone: address.phone || ''
    });
  };

  const handleNewAddress = () => {
    setUseNewAddress(true);
    setSelectedAddressId('');

    setData({
      firstName: '',
      lastName: '',
      street: '',
      city: '',
      state: '',
      zipcode: '',
      country: '',
      phone: ''
    });
  };

  const handleSavedAddress = () => {
    if (savedAddresses.length === 0) return;

    const defaultAddress =
      savedAddresses.find(addr => addr.isDefault) ||
      savedAddresses[0];

    handleAddressSelect(defaultAddress._id);
  };

  const onChangeHandler = (event) => {
    const { name, value } = event.target;

    setData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const placeOrder = async (event) => {
    event.preventDefault();

    if (submittingRef.current) return;

    if (!token) {
      navigate('/cart');
      return;
    }

    if (showQRPayment || paymentData) return;

    if (!email.trim()) {
      alert('Vui lòng nhập email!');
      return;
    }

    if (!selectedAddressId && !useNewAddress) {
      alert('Vui lòng chọn địa chỉ giao hàng!');
      return;
    }

    if (
      useNewAddress &&
      (
        !data.firstName.trim() ||
        !data.lastName.trim() ||
        !data.street.trim() ||
        !data.city.trim() ||
        !data.phone.trim()
      )
    ) {
      alert('Vui lòng nhập đầy đủ thông tin địa chỉ giao hàng!');
      return;
    }

    if (finalTotal <= 0) {
      alert('Tổng tiền đơn hàng không hợp lệ!');
      return;
    }

    submittingRef.current = true;
    setIsPlacingOrder(true);

    try {
      const orderItems = [];

      food_list.forEach(item => {
        const quantity = Number(cartItems[item._id]) || 0;

        if (quantity > 0) {
          orderItems.push({
            ...item,
            quantity
          });
        }
      });

      if (orderItems.length === 0) {
        alert('Giỏ hàng đang trống!');
        return;
      }

      const orderData = {
        address: {
          ...data,
          email: email.trim()
        },
        items: orderItems,
        amount: finalTotal
      };

      const response = await axios.post(
        `${url}/api/order/place`,
        orderData,
        {
          headers: { token }
        }
      );

      if (!response.data.success) {
        alert(
          response.data.message ||
          'Đặt hàng thất bại!'
        );
        return;
      }

      const paymentInfo = response.data.paymentInfo;

      if (
        !response.data.orderId ||
        !response.data.qrCode ||
        !paymentInfo
      ) {
        alert('Không nhận được thông tin thanh toán từ máy chủ!');
        return;
      }

      setPaymentData({
        qrCode: response.data.qrCode,
        paymentInfo,
        orderId: response.data.orderId
      });

      setShowQRPayment(true);

    } catch (error) {
      console.error('Lỗi đặt hàng:', error);

      alert(
        error.response?.data?.message ||
        'Không thể tạo đơn hàng. Vui lòng thử lại!'
      );

    } finally {
      submittingRef.current = false;
      setIsPlacingOrder(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/cart');
      return;
    }

    if (getTotalCartAmount() === 0) {
      navigate('/cart');
    }
  }, [token, navigate, getTotalCartAmount]);

  return (
    <form onSubmit={placeOrder} className="place-order">

      <div className="place-order-left">

        <p className="title">
          Thông tin giao hàng
        </p>

        {loadingAddresses ? (
          <p>Đang tải địa chỉ đã lưu...</p>
        ) : (
          <>
            {/* DANH SÁCH ĐỊA CHỈ */}
            {savedAddresses.length > 0 && !useNewAddress && (
              <div className="saved-address-section">

                <label>
                  📍 Chọn địa chỉ giao hàng:
                </label>

                <select
                  value={selectedAddressId}
                  onChange={(e) =>
                    handleAddressSelect(e.target.value)
                  }
                >
                  {savedAddresses.map(addr => (
                    <option
                      key={addr._id}
                      value={addr._id}
                    >
                      {addr.label} - {addr.street}, {addr.city}
                      {addr.isDefault ? ' (Mặc định)' : ''}
                    </option>
                  ))}
                </select>

                {/* XEM ĐỊA CHỈ ĐANG CHỌN */}
                <div className="selected-address-preview">
                  <h4>Địa chỉ giao hàng đang chọn</h4>

                  <p>
                    <strong>
                      {data.firstName} {data.lastName}
                    </strong>
                  </p>

                  <p>{data.street}</p>
                  <p>{data.city}</p>
                  <p>{data.phone}</p>
                </div>

                <button
                  type="button"
                  className="new-address-btn"
                  onClick={handleNewAddress}
                >
                  + Thêm địa chỉ giao hàng mới
                </button>

              </div>
            )}

            {/* NHẬP ĐỊA CHỈ MỚI */}
            {useNewAddress && (
              <div className="new-address-section">

                <h3>Nhập địa chỉ giao hàng mới</h3>

                {savedAddresses.length > 0 && (
                  <button
                    type="button"
                    className="back-address-btn"
                    onClick={handleSavedAddress}
                  >
                    ← Chọn địa chỉ đã lưu
                  </button>
                )}

                <div className="multi-fields">

                  <input
                    required
                    name="firstName"
                    value={data.firstName}
                    onChange={onChangeHandler}
                    placeholder="Họ"
                  />

                  <input
                    required
                    name="lastName"
                    value={data.lastName}
                    onChange={onChangeHandler}
                    placeholder="Tên"
                  />

                </div>

                <input
                  required
                  name="street"
                  value={data.street}
                  onChange={onChangeHandler}
                  placeholder="Địa chỉ đường/phố"
                />

                <input
                  required
                  name="city"
                  value={data.city}
                  onChange={onChangeHandler}
                  placeholder="Tỉnh/Thành phố"
                />

                <input
                  name="state"
                  value={data.state}
                  onChange={onChangeHandler}
                  placeholder="Quận/Huyện"
                />

                <input
                  name="zipcode"
                  value={data.zipcode}
                  onChange={onChangeHandler}
                  placeholder="Mã bưu điện"
                />

                <input
                  name="country"
                  value={data.country}
                  onChange={onChangeHandler}
                  placeholder="Quốc gia"
                />

                <input
                  required
                  name="phone"
                  type="tel"
                  value={data.phone}
                  onChange={onChangeHandler}
                  placeholder="Số điện thoại"
                />

              </div>
            )}

            {/* TRƯỜNG HỢP CHƯA CÓ ĐỊA CHỈ */}
            {savedAddresses.length === 0 && (
              <p className="no-address-message">
                Bạn chưa có địa chỉ giao hàng được lưu.
                Vui lòng nhập địa chỉ mới bên dưới.
              </p>
            )}

          </>
        )}

        {/* EMAIL DÙNG CHO ĐƠN HÀNG */}
        {!loadingAddresses && (
          <div className="checkout-email">
            <label>Email nhận thông tin đơn hàng</label>

            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập địa chỉ email"
            />
          </div>
        )}

      </div>

      {/* TỔNG TIỀN */}
      <div className="place-order-right">

        <div className="cart-total">

          <h2>Tổng tiền giỏ hàng</h2>

          <div>

            <div className="cart-total-details">
              <p>Tạm tính</p>
              <p>
                {(subtotal * 1000).toLocaleString('vi-VN')} ₫
              </p>
            </div>

            <hr />

            <div className="cart-total-details">
              <p>Phí giao hàng</p>
              <p>
                {(delivery * 1000).toLocaleString('vi-VN')} ₫
              </p>
            </div>

            <hr />

            <div className="cart-total-details">
              <p>Giảm giá</p>
              <p>
                -{(discount * 1000).toLocaleString('vi-VN')} ₫
              </p>
            </div>

            <hr />

            <div className="cart-total-details">
              <b>Tổng thanh toán</b>
              <b>
                {(finalTotal * 1000).toLocaleString('vi-VN')} ₫
              </b>
            </div>

          </div>

          <button
            type="submit"
            disabled={isPlacingOrder || showQRPayment}
          >
            {isPlacingOrder
              ? 'ĐANG XỬ LÝ...'
              : 'TIẾN HÀNH THANH TOÁN'}
          </button>

        </div>

      </div>

      {/* THANH TOÁN QR */}
      {showQRPayment && paymentData && (
        <QRPayment
          qrCode={paymentData.qrCode}
          paymentInfo={paymentData.paymentInfo}
          orderId={paymentData.orderId}
          url={url}
          token={token}
        />
      )}

    </form>
  );
};

export default PlaceOrder;
