import React from 'react';
import { Link } from 'react-router-dom';

const NotFoundPage = () => {
  return (
    <main className="page-container">
      <div className="empty-state">
        <p className="not-found-code">404</p>
        <h1 className="empty-title">Page not found</h1>
        <p className="empty-subtitle">
          The page you are looking for doesn&apos;t exist or has been moved.
        </p>
        <Link to="/shop" className="btn-primary">
          Back to Shop
        </Link>
      </div>
    </main>
  );
};

export default NotFoundPage;
