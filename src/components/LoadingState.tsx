"use client";

export default function LoadingState() {
  return (
    <div className="loading-state" id="loading-state">
      <div className="loading-wine">
        <div className="loading-glass">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 2h8l2 8a6 6 0 0 1-12 0l2-8z" />
            <path d="M12 16v4" />
            <path d="M8 22h8" />
          </svg>
        </div>
        <div className="loading-fill" />
      </div>
      <p className="loading-text">Searching the cellar...</p>
      <div className="loading-dots">
        <span className="loading-dot" />
        <span className="loading-dot" />
        <span className="loading-dot" />
      </div>
    </div>
  );
}
