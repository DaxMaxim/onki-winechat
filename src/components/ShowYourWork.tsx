"use client";

import { useState } from "react";
import { QueryReasoning } from "@/lib/types";

interface ShowYourWorkProps {
  reasoning: QueryReasoning | null;
}

export default function ShowYourWork({ reasoning }: ShowYourWorkProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!reasoning) return null;

  const filterCount = Object.keys(reasoning.applied_filters).length;
  const hasRelaxation = reasoning.relaxation_steps.length > 0;

  return (
    <div className="show-your-work" id="show-your-work">
      <button
        className="syw-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        aria-controls="syw-content"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`syw-chevron ${isExpanded ? "syw-chevron-open" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
        <span className="syw-toggle-label">Show Your Work</span>
        <span className="syw-toggle-subtitle">
          {filterCount} filter{filterCount !== 1 ? "s" : ""} ·{" "}
          {reasoning.matched_count} of {reasoning.total_wines} matched ·{" "}
          {hasRelaxation ? "relaxed" : "exact match"}
        </span>
      </button>

      {isExpanded && (
        <div className="syw-content" id="syw-content">
          {/* Human-readable ranking summary */}
          {reasoning.ranking_explanation && (
            <div className="syw-section syw-section-highlight">
              <h4 className="syw-section-title">
                <span className="syw-icon">📖</span> How Results Were Ranked
              </h4>
              <p className="syw-summary-text">
                {reasoning.ranking_explanation}
              </p>
              <p className="syw-formula">
                Score = {reasoning.scoring_weights.rating_weight} × critic rating
                + {reasoning.scoring_weights.value_weight} × value
                + {reasoning.scoring_weights.preference_weight} × preference alignment
              </p>
            </div>
          )}

          {/* Query Understanding */}
          <div className="syw-section">
            <h4 className="syw-section-title">
              <span className="syw-icon">📋</span> Query Understanding
            </h4>
            <div className="syw-grid">
              <div className="syw-item">
                <span className="syw-key">Type</span>
                <span className="syw-value syw-badge">
                  {reasoning.parsed_query.query_type}
                </span>
              </div>
              {reasoning.parsed_query.soft_preferences.length > 0 && (
                <div className="syw-item">
                  <span className="syw-key">Preferences</span>
                  <span className="syw-value">
                    {reasoning.parsed_query.soft_preferences.join(", ")}
                  </span>
                </div>
              )}
              {reasoning.parsed_query.price_descriptor && (
                <div className="syw-item">
                  <span className="syw-key">Price Descriptor</span>
                  <span className="syw-value">
                    {reasoning.parsed_query.price_descriptor}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Applied Filters */}
          {filterCount > 0 && (
            <div className="syw-section">
              <h4 className="syw-section-title">
                <span className="syw-icon">🔍</span> Applied Filters
              </h4>
              <div className="syw-grid">
                {Object.entries(reasoning.applied_filters).map(
                  ([key, value]) => (
                    <div className="syw-item" key={key}>
                      <span className="syw-key">{key}</span>
                      <span className="syw-value">{value}</span>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Assumptions — ALWAYS shown */}
          <div className="syw-section">
            <h4 className="syw-section-title">
              <span className="syw-icon">💡</span> Assumptions
            </h4>
            {reasoning.assumptions.length > 0 ? (
              <ul className="syw-list">
                {reasoning.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            ) : (
              <p className="syw-empty-note">
                No assumptions — explicit filters provided.
              </p>
            )}
          </div>

          {/* Relaxation Steps */}
          {hasRelaxation && (
            <div className="syw-section syw-section-warning">
              <h4 className="syw-section-title">
                <span className="syw-icon">⚠️</span> Filter Relaxation
              </h4>
              <ul className="syw-list">
                {reasoning.relaxation_steps.map((step, i) => (
                  <li key={i}>{step.description}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Retrieval Stats */}
          <div className="syw-section">
            <h4 className="syw-section-title">
              <span className="syw-icon">📊</span> Retrieval Stats
            </h4>
            <div className="syw-grid">
              <div className="syw-item">
                <span className="syw-key">Dataset size</span>
                <span className="syw-value">{reasoning.total_wines} wines</span>
              </div>
              <div className="syw-item">
                <span className="syw-key">Matched</span>
                <span className="syw-value">
                  {reasoning.matched_count} wine{reasoning.matched_count !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="syw-item">
                <span className="syw-key">Match rate</span>
                <span className="syw-value">
                  {reasoning.total_wines > 0
                    ? Math.round(
                        (reasoning.matched_count / reasoning.total_wines) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
            </div>
          </div>

          {/* Raw Parsed JSON */}
          <div className="syw-section">
            <h4 className="syw-section-title">
              <span className="syw-icon">🔧</span> Raw Parsed Query
            </h4>
            <pre className="syw-json">
              {JSON.stringify(reasoning.parsed_query, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
