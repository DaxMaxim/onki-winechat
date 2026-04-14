// ============================================================
// Rank Results – Scoring + sorting
// ============================================================

import { Wine, ScoredWine } from "./types";

const RATING_WEIGHT = 0.5;
const VALUE_WEIGHT = 0.15;
const PREFERENCE_WEIGHT = 0.35;

/**
 * Compute preference boost based on soft preferences.
 */
function computePreferenceBoost(
  wine: Wine,
  preferences: string[]
): number {
  if (preferences.length === 0) return 0;

  let boost = 0;
  const rating = wine.max_rating_score ?? 0;
  const price = wine.price ?? 50; // default to mid-range if unknown

  for (const pref of preferences) {
    const p = pref.toLowerCase();

    if (p.includes("gift") || p.includes("impressive") || p.includes("present")) {
      // Gift: higher rating + mid-range price ($30-$100)
      if (rating >= 93 && price >= 40 && price <= 100) boost += 0.35;
      else if (rating >= 90 && price >= 30 && price <= 100) boost += 0.25;
      else if (rating >= 88 && price >= 25 && price <= 120) boost += 0.15;
      // Penalize very cheap wines for gifting
      if (price < 15) boost -= 0.2;
    }

    if (p.includes("everyday") || p.includes("casual") || p.includes("weeknight")) {
      if (price < 25 && rating >= 85) boost += 0.25;
      else if (price < 35 && rating >= 83) boost += 0.15;
    }

    if (p.includes("celebration") || p.includes("special") || p.includes("party")) {
      if (
        wine._color_lower === "sparkling" ||
        wine._color_lower === "rose"
      ) {
        boost += 0.2;
      }
      if (rating >= 93) boost += 0.15;
    }

    if (p.includes("premium") || p.includes("luxury") || p.includes("splurge")) {
      if (price > 80 && rating >= 93) boost += 0.25;
      else if (price > 60 && rating >= 91) boost += 0.15;
      if (price < 30) boost -= 0.15;
    }

    if (p.includes("budget") || p.includes("cheap") || p.includes("value") || p.includes("affordable")) {
      if (price < 20 && rating >= 88) boost += 0.25;
      else if (price < 25 && rating >= 85) boost += 0.15;
    }

    if (p.includes("best") || p.includes("top") || p.includes("highest") || p.includes("highly-rated")) {
      // Best: purely rating-driven, strong gradient
      if (rating >= 97) boost += 0.4;
      else if (rating >= 95) boost += 0.3;
      else if (rating >= 93) boost += 0.2;
      else if (rating >= 91) boost += 0.1;
    }

    if (p.includes("date") || p.includes("romantic")) {
      if (wine._color_lower === "rose" || wine._color_lower === "sparkling") {
        boost += 0.2;
      }
      if (price >= 30 && price <= 80 && rating >= 90) boost += 0.15;
    }
  }

  // Cap boost at 1.0, floor at 0
  return Math.max(0, Math.min(boost, 1.0));
}

/**
 * Rank and score wines.
 * Returns sorted array of ScoredWine (highest score first).
 */
export function rankResults(
  wines: Wine[],
  softPreferences: string[],
  topN: number = 5
): ScoredWine[] {
  // Only score wines that have ratings and prices
  const scorable = wines.filter(
    (w) => w.max_rating_score !== null && w.price !== null
  );

  // If no scorable wines, fall back to wines with just ratings
  const toScore =
    scorable.length > 0
      ? scorable
      : wines.filter((w) => w.max_rating_score !== null);

  if (toScore.length === 0) {
    // Last resort: return first N wines with minimal scoring
    return wines.slice(0, topN).map((w) => ({
      ...w,
      score: 0,
      score_breakdown: {
        normalized_rating: 0,
        value_score: 0,
        preference_boost: 0,
      },
    }));
  }

  // Compute value scores using log-dampened ratio to prevent
  // very cheap wines from having outsized value scores.
  // log(rating/price + 1) provides a more balanced distribution.
  const valueScores = toScore.map((w) => {
    if (w.price && w.price > 0 && w.max_rating_score) {
      return Math.log(w.max_rating_score / w.price + 1);
    }
    return 0;
  });
  const maxValueScore = Math.max(...valueScores, 0.01);

  // Score each wine
  const scored: ScoredWine[] = toScore.map((wine, idx) => {
    const normalizedRating = (wine.max_rating_score ?? 0) / 100;
    const valueScore = valueScores[idx] / maxValueScore;
    const preferenceBoost = computePreferenceBoost(wine, softPreferences);

    const score =
      RATING_WEIGHT * normalizedRating +
      VALUE_WEIGHT * valueScore +
      PREFERENCE_WEIGHT * preferenceBoost;

    return {
      ...wine,
      score: Math.round(score * 1000) / 1000,
      score_breakdown: {
        normalized_rating: Math.round(normalizedRating * 1000) / 1000,
        value_score: Math.round(valueScore * 1000) / 1000,
        preference_boost: Math.round(preferenceBoost * 1000) / 1000,
      },
    };
  });

  // Sort descending by score
  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, topN);
}
