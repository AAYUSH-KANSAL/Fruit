export default function NotFoundPage({ navigate }) {
  return (
    <main className="container py-5">
      <div className="card text-center py-5 border">
        <div className="display-4 fw-bold brand-green mb-2">404</div>
        <h4 className="fw-semibold mb-2">Page not found</h4>
        <p className="text-secondary small mb-3">
          The page you are looking for doesn&apos;t exist.
        </p>
        <div>
          <button
            type="button"
            className="btn btn-brand text-white px-4 fw-semibold"
            onClick={() => navigate('/shop')}
          >
            Back to Shop
          </button>
        </div>
      </div>
    </main>
  );
}
