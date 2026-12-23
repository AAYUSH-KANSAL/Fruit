import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import ShopPage from './pages/ShopPage';
import CartPage from './pages/CartPage';
import NotFoundPage from './pages/NotFoundPage';

function App() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce navbar search by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  return (
    <CartProvider>
      <div className="app-shell">
        <Navbar searchValue={searchInput} onSearchChange={setSearchInput} />
        <Routes>
          <Route path="/" element={<Navigate to="/shop" replace />} />
          <Route
            path="/shop"
            element={<ShopPage debouncedSearch={debouncedSearch} />}
          />
          <Route path="/cart" element={<CartPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>
    </CartProvider>
  );
}

export default App;
