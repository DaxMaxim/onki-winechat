"use client";

import { ScoredWine } from "@/lib/types";
import { useState } from "react";

interface WineCardProps {
  wine: ScoredWine;
  rank: number;
}

export default function WineCard({ wine, rank }: WineCardProps) {
  const [imgError, setImgError] = useState(false);

  const colorBadgeClass = `color-badge color-${wine._color_lower || "unknown"}`;

  return (
    <div className="wine-card" id={`wine-card-${rank}`}>
      <div className="wine-card-rank">#{rank}</div>
      <div className="wine-card-image-container">
        {wine.image_url && !imgError ? (
          <img
            src={wine.image_url}
            alt={wine.name}
            className="wine-card-image"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="wine-card-image-placeholder">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.3">
              <path d="M8 2h8l2 8H6l2-8z" />
              <path d="M12 10v8" />
              <path d="M8 22h8" />
              <circle cx="12" cy="6" r="1" />
            </svg>
          </div>
        )}
      </div>
      <div className="wine-card-content">
        <div className="wine-card-header">
          <span className={colorBadgeClass}>{wine.color || "wine"}</span>
          {wine.vintage && (
            <span className="wine-vintage">{wine.vintage}</span>
          )}
        </div>
        <h3 className="wine-card-name">{wine.name}</h3>
        <p className="wine-card-producer">{wine.producer}</p>
        <div className="wine-card-details">
          {wine.region && (
            <div className="wine-detail">
              <span className="wine-detail-label">Region</span>
              <span className="wine-detail-value">
                {wine.region}
                {wine.country ? `, ${wine.country}` : ""}
              </span>
            </div>
          )}
          {wine.varietal && (
            <div className="wine-detail">
              <span className="wine-detail-label">Varietal</span>
              <span className="wine-detail-value">{wine.varietal}</span>
            </div>
          )}
        </div>
        <div className="wine-card-footer">
          <div className="wine-price">
            {wine.price !== null ? `$${wine.price}` : "N/A"}
          </div>
          <div className="wine-rating">
            {wine.max_rating_score !== null ? (
              <>
                <span className="rating-score">
                  {wine.max_rating_score}
                </span>
                <span className="rating-max">/100</span>
              </>
            ) : (
              <span className="rating-na">No rating</span>
            )}
          </div>
        </div>
        <div className="wine-card-score">
          <div
            className="score-bar"
            style={{ width: `${Math.min(wine.score * 100, 100)}%` }}
          />
          <span className="score-label">
            Match: {Math.round(wine.score * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
