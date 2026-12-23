import React from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const Navbar = ({ searchValue, onSearchChange }) => {
  const { distinctCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  const handleInputChange = (e) => {
    const val = e.target.value;
    onSearchChange(val);
    if (location.pathname !== '/shop') {
      navigate('/shop');
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/shop" className="brand-logo">
            FreshCart
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              Shop
            </NavLink>
            <NavLink
              to="/cart"
              className={({ isActive }) =>
                `nav-link ${isActive ? 'nav-link-active' : ''}`
              }
            >
              Cart
            </NavLink>
          </nav>

          <div className="navbar-search">
            <input
              type="search"
              className="search-input"
              placeholder="Search groceries..."
              value={searchValue}
              onChange={handleInputChange}
              aria-label="Search groceries"
            />
          </div>
        </div>

        <Link to="/cart" className="cart-nav-button" aria-label="Open cart">
          <div className="cart-icon-wrap">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {distinctCount > 0 && (
              <span className="cart-badge" data-testid="cart-badge">
                {distinctCount}
              </span>
            )}
          </div>
          <span className="cart-nav-label">Cart</span>
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
