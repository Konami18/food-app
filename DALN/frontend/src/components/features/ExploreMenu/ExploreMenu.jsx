
import React from 'react';
import './ExploreMenu.css';
import { menu_list } from '../../../assets/assets';

const ExploreMenu = ({ category, setCategory }) => {

  const handleCategoryClick = (menuName) => {
    setCategory(prev =>
      prev === menuName ? 'All' : menuName
    );
  };

  return (
    <div className="explore-menu" id="explore-menu">

      <h1>Khám phá thực đơn của chúng tôi</h1>

      <p className="explore-menu-text">
        Hãy lựa chọn từ thực đơn đa dạng với nhiều món ăn thơm ngon,
        được chế biến từ những nguyên liệu tươi ngon và chất lượng nhất,
        mang đến hương vị tuyệt vời, làm hài lòng khẩu vị và nâng tầm
        trải nghiệm ẩm thực của bạn trong từng bữa ăn.
      </p>

      <div className="explore-menu-list">

        {menu_list.map((item) => (

          <div
            key={item.menu_name}
            className={`explore-menu-list-item ${category === item.menu_name ? 'selected' : ''
              }`}
            onClick={() => handleCategoryClick(item.menu_name)}
            role="button"
            tabIndex={0}
            aria-pressed={category === item.menu_name}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleCategoryClick(item.menu_name);
              }
            }}
          >

            <img
              className={
                category === item.menu_name ? 'active' : ''
              }
              src={item.menu_image}
              alt={item.menu_name}
            />

            <p>{item.menu_name}</p>

          </div>

        ))}

      </div>

      <hr />

    </div>
  );
};

export default ExploreMenu;
