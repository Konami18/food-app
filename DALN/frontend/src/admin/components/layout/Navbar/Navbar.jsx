
import React, { useState } from 'react'
import './Navbar.css'
import { assets } from '../../../assets/assets.js'

const Navbar = () => {
  const [showMenu, setShowMenu] = useState(false)

  const handleLogout = () => {
    localStorage.removeItem('adminToken')
    window.location.href = '/'
  }

  return (
    <div className='navbar'>
      <img className='logo' src={assets.logo} alt="" />

      <div className='profile-container'>
        <img
          className='profile'
          src={assets.profile_image}
          alt="Admin"
          onClick={() => setShowMenu(!showMenu)}
        />

        {showMenu && (
          <div className='profile-dropdown'>
            <button onClick={handleLogout}>
              Đăng xuất
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Navbar
