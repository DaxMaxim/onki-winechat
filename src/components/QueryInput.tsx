"use client";

import { useState, FormEvent } from "react";
import VoiceInput from "./VoiceInput";

interface QueryInputProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
}

const SUGGESTIONS = [
  "Best red wines under $50",
  "Good wine for gifting",
  "Cheap sparkling wine",
  "Italian wines from Tuscany",
  "Top rated Champagne",
];

export default function QueryInput({ onSubmit, isLoading }: QueryInputProps) {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
    }
  };

  const handleVoiceTranscript = (text: string) => {
    setQuery(text);
    // Auto-submit after voice transcription
    if (text.trim()) {
      onSubmit(text.trim());
    }
  };

  const handleSuggestion = (suggestion: string) => {
    setQuery(suggestion);
    onSubmit(suggestion);
  };

  return (
    <div className="query-input-container">
      <form onSubmit={handleSubmit} className="query-form">
        <div className="input-wrapper">
          <input
            id="query-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about wines... e.g. 'Best reds under $50'"
            className="query-text-input"
            disabled={isLoading}
            autoComplete="off"
          />
          <div className="input-actions">
            <VoiceInput
              onTranscript={handleVoiceTranscript}
              disabled={isLoading}
            />
            <button
              type="submit"
              className="submit-btn"
              disabled={!query.trim() || isLoading}
              id="submit-query-btn"
              aria-label="Search"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>
      </form>
      <div className="suggestions">
        <span className="suggestions-label">Try:</span>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            className="suggestion-chip"
            onClick={() => handleSuggestion(s)}
            disabled={isLoading}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
