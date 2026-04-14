"use client";

import { useState, useCallback, useEffect } from "react";
import QueryInput from "@/components/QueryInput";
import AnswerDisplay from "@/components/AnswerDisplay";
import WineCard from "@/components/WineCard";
import ShowYourWork from "@/components/ShowYourWork";
import LoadingState from "@/components/LoadingState";
import { QueryResponse, QueryReasoning, ScoredWine } from "@/lib/types";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [explanation, setExplanation] = useState("");
  const [topPickExplanation, setTopPickExplanation] = useState("");
  const [wines, setWines] = useState<ScoredWine[]>([]);
  const [reasoning, setReasoning] = useState<QueryReasoning | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasQueried, setHasQueried] = useState(false);
  const [visibleCount, setVisibleCount] = useState(3);

  // Auto-speak on new answer
  useEffect(() => {
    if (answer && typeof window !== "undefined" && window.speechSynthesis) {
      // Small delay to let the UI render first
      const timer = setTimeout(() => {
        const utterance = new SpeechSynthesisUtterance(answer);
        utterance.rate = 0.95;
        utterance.pitch = 1;
        // Try to find a good voice
        const voices = window.speechSynthesis.getVoices();
        const preferred = voices.find(
          (v) =>
            v.name.includes("Samantha") ||
            v.name.includes("Google") ||
            v.name.includes("Natural")
        );
        if (preferred) utterance.voice = preferred;
        window.speechSynthesis.speak(utterance);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [answer]);

  const handleQuery = useCallback(async (query: string) => {
    setIsLoading(true);
    setError(null);
    setHasQueried(true);
    setVisibleCount(3);

    // Cancel any existing speech
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      const data: QueryResponse = await res.json();

      if (data.success) {
        setAnswer(data.answer);
        setExplanation(data.explanation || "");
        setTopPickExplanation(data.top_pick_explanation || "");
        setWines(data.wines);
        setReasoning(data.reasoning);
        setError(null);
      } else {
        setError(data.error || "Something went wrong.");
        setAnswer("");
        setExplanation("");
        setTopPickExplanation("");
        setWines([]);
        setReasoning(null);
      }
    } catch (err) {
      console.error("Query failed:", err);
      setError(
        "Failed to connect to the server. Please check your connection and try again."
      );
      setAnswer("");
      setExplanation("");
      setTopPickExplanation("");
      setWines([]);
      setReasoning(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="app-logo">
          <svg
            className="app-logo-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M8 2h8l2 8a6 6 0 0 1-12 0l2-8z" />
            <path d="M12 16v4" />
            <path d="M8 22h8" />
          </svg>
          <h1 className="app-title">Wine Explorer</h1>
        </div>
        <p className="app-subtitle">
          Voice-enabled wine discovery · Grounded in data · Transparent
          reasoning
        </p>
      </header>

      {/* Query Input */}
      <QueryInput onSubmit={handleQuery} isLoading={isLoading} />

      {/* Loading State */}
      {isLoading && <LoadingState />}

      {/* Error */}
      {error && !isLoading && (
        <div className="error-display" id="error-display">
          <div className="error-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="error-text">{error}</p>
        </div>
      )}

      {/* Answer */}
      {!isLoading && answer && (
        <AnswerDisplay
          answer={answer}
          explanation={explanation}
          topPickExplanation={topPickExplanation}
          isLoading={isLoading}
        />
      )}

      {/* Wine Results */}
      {!isLoading && wines.length > 0 && (
        <div className="wine-results" id="wine-results">
          <h2 className="wine-results-title">
            {wines.length <= 3
              ? `${wines.length} Match${wines.length === 1 ? "" : "es"}`
              : `Showing ${Math.min(visibleCount, wines.length)} of ${wines.length} matches`}
          </h2>
          <div className="wine-cards-grid">
            {wines.slice(0, visibleCount).map((wine, idx) => (
              <WineCard key={wine.id + idx} wine={wine} rank={idx + 1} />
            ))}
          </div>
          {wines.length > visibleCount && (
            <button
              className="load-more-btn"
              id="load-more-btn"
              onClick={() => setVisibleCount((prev) => prev + 3)}
            >
              Load more ({wines.length - visibleCount} remaining)
            </button>
          )}
          <p className="trust-line">
            All results are derived directly from the dataset — no external data used.
          </p>
        </div>
      )}

      {/* Show Your Work */}
      {!isLoading && reasoning && <ShowYourWork reasoning={reasoning} />}

      {/* Empty State (before any query) */}
      {!hasQueried && !isLoading && (
        <div className="empty-state">
          <div className="empty-state-icon">🍷</div>
          <p className="empty-state-text">
            Ask me anything about wine — try your voice or type a question
            above. I&apos;ll search our curated collection and explain my
            reasoning.
          </p>
        </div>
      )}
    </div>
  );
}
