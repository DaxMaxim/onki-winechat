"use client";

import { useCallback, useRef, useState } from "react";

interface AnswerDisplayProps {
  answer: string;
  explanation: string;
  topPickExplanation: string;
  isLoading: boolean;
}

export default function AnswerDisplay({
  answer,
  explanation,
  topPickExplanation,
  isLoading,
}: AnswerDisplayProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speak = useCallback(() => {
    if (!answer || typeof window === "undefined") return;

    // Cancel any existing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(answer);
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = 1;

    // Try to find a good voice
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      (v) => v.name.includes("Samantha") || v.name.includes("Google") || v.name.includes("Natural")
    );
    if (preferred) utterance.voice = preferred;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, [answer]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  if (isLoading) {
    return null;
  }

  if (!answer) {
    return null;
  }

  return (
    <div className="answer-display" id="answer-display">
      <div className="answer-content">
        <div className="answer-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </div>
        <div className="answer-text-block">
          <p className="answer-text">{answer}</p>
          {explanation && (
            <p className="answer-explanation">{explanation}</p>
          )}
          {topPickExplanation && (
            <p className="answer-top-pick">{topPickExplanation}</p>
          )}
        </div>
      </div>
      <button
        className={`tts-btn ${isSpeaking ? "tts-btn-active" : ""}`}
        onClick={isSpeaking ? stopSpeaking : speak}
        title={isSpeaking ? "Stop speaking" : "Read answer aloud"}
        aria-label={isSpeaking ? "Stop speaking" : "Read answer aloud"}
        id="tts-btn"
      >
        {isSpeaking ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <rect x="4" y="4" width="6" height="16" rx="2" />
            <rect x="14" y="4" width="6" height="16" rx="2" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
        )}
      </button>
    </div>
  );
}
