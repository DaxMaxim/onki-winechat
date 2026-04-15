// ============================================================
// Response Generator – Template-based grounded responses
// ============================================================

import { ScoredWine, ResolvedQuery, RelaxationStep } from "./types";

/**
 * Build a precise ranking description based on query type and preferences.
 * Replaces vague "ranked for best and highly-rated" with data-backed phrasing.
 */
function buildRankingDescription(query: ResolvedQuery): string {
  const hasFilters =
    query.resolved_filters.max_price !== null ||
    query.resolved_filters.min_price !== null ||
    query.resolved_filters.color !== null ||
    query.resolved_filters.region !== null ||
    query.resolved_filters.country !== null ||
    query.resolved_filters.varietal !== null ||
    query.resolved_filters.vintage !== null;

  const prefs = query.soft_preferences.map((p) => p.toLowerCase());

  if (prefs.some((p) => p.includes("gift") || p.includes("impressive"))) {
    return "ranked by critic score and presentation value";
  }
  if (prefs.some((p) => p.includes("budget") || p.includes("cheap") || p.includes("value"))) {
    return "ranked by best value (critic score relative to price)";
  }
  if (prefs.some((p) => p.includes("best") || p.includes("top") || p.includes("highly-rated"))) {
    if (hasFilters) {
      return "ranked by highest critic ratings within your constraints";
    }
    return "ranked by highest critic ratings";
  }
  if (prefs.some((p) => p.includes("celebration") || p.includes("special"))) {
    return "ranked by critic score and occasion suitability";
  }
  if (prefs.some((p) => p.includes("premium") || p.includes("luxury"))) {
    return "ranked by critic score and exclusivity";
  }
  if (prefs.some((p) => p.includes("everyday") || p.includes("casual"))) {
    return "ranked by best value for everyday drinking";
  }

  if (query.query_type === "recommendation") {
    return "ranked by critic score and value";
  }
  if (query.query_type === "filter") {
    return "sorted by highest critic score";
  }
  return "sorted by relevance";
}

/**
 * Generate the explanation line shown below the main answer.
 */
export function generateExplanation(
  query: ResolvedQuery,
  totalMatched: number,
  relaxationSteps: RelaxationStep[]
): string {
  const hasRelaxation = relaxationSteps.length > 0;

  if (query.needs_clarification) {
    return "";
  }

  if (hasRelaxation) {
    const relaxDesc = relaxationSteps.map((s) => s.description).join(". ");
    return `No exact matches found. ${relaxDesc}. Results shown are the closest alternatives.`;
  }

  const hasFilters = Object.values(query.resolved_filters).some(
    (v) => v !== null
  );

  if (query.query_type === "recommendation") {
    if (hasFilters) {
      return `I prioritized wines with the highest critic ratings within your constraints, weighted by value.`;
    }
    return `I analyzed all ${totalMatched} wines and prioritized those with the highest critic ratings, weighted by value and your preferences.`;
  }

  if (query.query_type === "filter") {
    return `Results filtered deterministically and sorted by highest critic score.`;
  }

  return `Results are derived from the full dataset, sorted by relevance.`;
}

/**
 * Generate the "Why this result?" explanation for the top wine.
 */
export function generateTopPickExplanation(
  wine: ScoredWine,
  query: ResolvedQuery
): string {
  const parts: string[] = [];

  // Rating
  if (wine.max_rating_score !== null) {
    if (wine.max_rating_score >= 95) {
      parts.push(`exceptional ${wine.max_rating_score}-point critic rating`);
    } else if (wine.max_rating_score >= 90) {
      parts.push(`strong ${wine.max_rating_score}-point critic rating`);
    } else {
      parts.push(`${wine.max_rating_score}-point rating`);
    }
  }

  // Value context
  if (wine.price !== null && wine.max_rating_score !== null) {
    const ratio = wine.max_rating_score / wine.price;
    if (ratio > 3) {
      parts.push("outstanding value for price");
    } else if (ratio > 1.5) {
      parts.push("strong value for price");
    }
  }

  // Preference match
  const prefs = query.soft_preferences.map((p) => p.toLowerCase());
  if (
    prefs.some((p) => p.includes("gift")) &&
    wine.price !== null &&
    wine.price >= 30 &&
    wine.price <= 100
  ) {
    parts.push("ideal price range for gifting");
  }
  if (
    prefs.some((p) => p.includes("budget") || p.includes("cheap")) &&
    wine.price !== null &&
    wine.price < 20
  ) {
    parts.push("fits budget criteria");
  }

  if (parts.length === 0) {
    return `Top pick based on overall scoring.`;
  }

  return `Top pick: ${parts.join(" · ")}.`;
}

/**
 * Generate a natural language response from retrieved data.
 * Uses ONLY data from the wine records — no hallucination.
 */
export function generateResponse(
  wines: ScoredWine[],
  query: ResolvedQuery,
  totalMatched: number,
  relaxationSteps: RelaxationStep[]
): string {
  // Clarification needed
  if (query.needs_clarification && query.clarifying_question) {
    return query.clarifying_question;
  }

  // No results at all
  if (wines.length === 0) {
    // Build specific filter description for the empty-result message
    const failParts: string[] = [];
    const f = query.resolved_filters;
    if (f.color) failParts.push(f.color + " wines");
    if (f.region) failParts.push(`from ${f.region}`);
    if (f.country) failParts.push(`from ${f.country}`);
    if (f.max_price) failParts.push(`under $${f.max_price}`);
    if (f.min_price) failParts.push(`over $${f.min_price}`);
    if (f.varietal) failParts.push(f.varietal);

    const failDesc =
      failParts.length > 0
        ? failParts.join(" ")
        : "those exact criteria";

    return `No wines found matching ${failDesc}. Try broadening your search — remove a region or widen the price range.`;
  }

  const top = wines[0];
  const hasRelaxation = relaxationSteps.length > 0;

  // Build top pick details (shared by all paths)
  const topDetails: string[] = [];
  if (top.max_rating_score) topDetails.push(`${top.max_rating_score} points`);
  if (top.price) topDetails.push(`$${top.price}`);
  const topPickStr = topDetails.length > 0
    ? `${top.name} by ${top.producer} — ${topDetails.join(", ")}`
    : `${top.name} by ${top.producer}`;

  // ── FALLBACK PATH: relaxation was applied ──
  // Never say "matching your criteria" — results don't match the original query.
  if (hasRelaxation) {
    const relaxDescs = relaxationSteps.map((s) => s.description).join(". ");

    if (wines.length === 1) {
      return `No exact matches found for your criteria. ${relaxDescs}. Here's the closest alternative: ${topPickStr}.`;
    }
    return `No exact matches found for your criteria. ${relaxDescs}. Showing closest alternatives. Top pick: ${topPickStr}.`;
  }

  // ── EXACT MATCH PATHS: no relaxation ──

  // Build filter description for context
  const filterParts: string[] = [];
  const f = query.resolved_filters;
  if (f.color) filterParts.push(f.color);
  if (f.varietal) filterParts.push(f.varietal);
  if (f.country) filterParts.push(`from ${f.country}`);
  if (f.region) filterParts.push(`in ${f.region}`);
  if (f.max_price && f.min_price)
    filterParts.push(`between $${f.min_price} and $${f.max_price}`);
  else if (f.max_price) filterParts.push(`under $${f.max_price}`);
  else if (f.min_price) filterParts.push(`over $${f.min_price}`);
  if (f.vintage) filterParts.push(`from ${f.vintage}`);

  const hasFilters = filterParts.length > 0;
  const filterDesc = filterParts.join(", ");

  // Ranking description — precise, data-backed
  const rankDesc = buildRankingDescription(query);

  // Lookup — single specific wine
  if (query.query_type === "lookup" && wines.length === 1) {
    const ratingStr = top.max_rating_score
      ? `, rated ${top.max_rating_score} points`
      : "";
    const priceStr = top.price ? ` at $${top.price}` : "";
    return `Here's what I found: ${top.name} by ${top.producer}${priceStr}${ratingStr}. ${
      top.region ? `It's from ${top.region}, ${top.country}.` : ""
    }`;
  }

  // Single exact match
  if (totalMatched === 1) {
    const ratingStr = top.max_rating_score
      ? `, rated ${top.max_rating_score} points`
      : "";
    return `There's exactly one wine matching ${filterDesc}: ${top.name} by ${top.producer} at $${top.price ?? "N/A"}${ratingStr}.`;
  }

  // Multiple exact results — no filters
  if (!hasFilters) {
    return `Here are some great options based on your request, ${rankDesc}. Top pick: ${topPickStr}.`;
  }

  // Multiple exact results — filter query
  if (query.query_type === "filter") {
    return `Here are the top wines matching ${filterDesc}, ${rankDesc}. Top pick: ${topPickStr}.`;
  }

  // Multiple exact results — recommendation with filters
  return `From ${totalMatched} matching wines (${filterDesc}), here are the best options ${rankDesc}. Top pick: ${topPickStr}.`;
}

/**
 * Generate a human-readable ranking explanation for the reasoning panel.
 */
export function generateRankingExplanation(query: ResolvedQuery): string {
  if (query.query_type === "filter") {
    return "Results sorted by highest critic score within the filtered set.";
  }
  return "Results ranked using a weighted formula: critic rating (primary), value for price, and preference alignment.";
}

/**
 * Generate a short TTS-friendly version of the response.
 */
export function generateTTSResponse(
  wines: ScoredWine[],
  fullResponse: string
): string {
  // Keep TTS concise — first 2 sentences max
  const sentences = fullResponse.split(/\.\s+/);
  const tts = sentences.slice(0, 2).join(". ");
  return tts.endsWith(".") ? tts : tts + ".";
}
