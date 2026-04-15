// ============================================================
// Wine Lookup – Pre-LLM entity resolution for direct name queries
// ============================================================

import { Wine } from "./types";

/**
 * Normalize a string for matching:
 * lowercase, strip punctuation/hyphens, collapse whitespace.
 */
function normalize(str: string): string {
  return str
    .toLowerCase()
    .replace(/[''`]/g, "") // strip apostrophes
    .replace(/[-–—]/g, " ") // hyphens → spaces
    .replace(/[^a-z0-9\s]/g, "") // strip remaining punctuation
    .replace(/\s+/g, " ") // collapse whitespace
    .trim();
}

/**
 * Tokenize a normalized string into meaningful words.
 * Filters out very short tokens (1 char) to avoid noise.
 */
function tokenize(normalized: string): string[] {
  return normalized.split(" ").filter((t) => t.length > 1);
}

interface WineNameEntry {
  normalized: string;
  tokens: string[];
  wine: Wine;
}

/** Cached index */
let nameIndex: WineNameEntry[] | null = null;

/**
 * Build a normalized name index from the wine dataset.
 * Cached after first call.
 */
function buildIndex(wines: Wine[]): WineNameEntry[] {
  if (nameIndex) return nameIndex;

  nameIndex = wines.map((wine) => {
    const normalized = normalize(wine.name);
    return {
      normalized,
      tokens: tokenize(normalized),
      wine,
    };
  });

  return nameIndex;
}

/**
 * Strip common question prefixes to isolate the wine name.
 * "tell me about X" → "X", "what is X" → "X", etc.
 */
function stripQueryPrefix(query: string): string {
  const prefixes = [
    /^(tell\s+me\s+(something\s+)?about)\s+/i,
    /^(what\s+is)\s+/i,
    /^(what\s+about)\s+/i,
    /^(show\s+me(\s+info)?\s+(about|on|for))\s+/i,
    /^(do\s+you\s+have)\s+/i,
    /^(find(\s+me)?)\s+/i,
    /^(search\s+for)\s+/i,
    /^(look\s+up)\s+/i,
    /^(info\s+(about|on|for))\s+/i,
    /^(details\s+(about|on|for))\s+/i,
    /^(give\s+me\s+info\s+(about|on|for))\s+/i,
  ];

  let stripped = query;
  for (const prefix of prefixes) {
    stripped = stripped.replace(prefix, "");
  }
  return stripped.trim();
}

/**
 * Attempt to match a user query to a specific wine by name.
 *
 * Strategy (high precision, ordered by confidence):
 * 1. Exact normalized match
 * 2. Normalized containment (query in wine name or wine name in query)
 * 3. Full token overlap (all query tokens present in wine name)
 *
 * Returns the matched wine or null.
 */
export function lookupWineByName(
  query: string,
  wines: Wine[]
): Wine | null {
  const index = buildIndex(wines);

  // Strip question prefixes to isolate the probable wine name
  const stripped = stripQueryPrefix(query);
  const normalizedQuery = normalize(stripped);
  const queryTokens = tokenize(normalizedQuery);

  // Need at least 2 meaningful tokens to attempt a name match
  // (prevents matching single common words like "red" or "wine")
  if (queryTokens.length < 2) return null;

  // Reject queries that are just generic wine/grape terms — these are
  // informational queries, not wine-name lookups.
  const genericTerms = new Set([
    "wine", "wines", "red", "white", "rose", "sparkling", "dessert",
    "pinot", "noir", "grigio", "gris", "blanc", "cabernet", "sauvignon",
    "merlot", "chardonnay", "riesling", "syrah", "shiraz", "malbec",
    "tempranillo", "sangiovese", "nebbiolo", "zinfandel", "grenache",
    "burgundy", "bordeaux", "champagne", "tuscany", "rioja", "barolo",
    "chianti", "prosecco", "cava", "port", "sherry",
    "about", "information", "general", "tell", "what",
  ]);
  const nonGenericTokens = queryTokens.filter((t) => !genericTerms.has(t));
  if (nonGenericTokens.length < 1) return null;

  // 1. Exact normalized match
  const exactMatch = index.find((e) => e.normalized === normalizedQuery);
  if (exactMatch) return exactMatch.wine;

  // 2. Containment match — query is a substring of wine name,
  //    or wine name is a substring of query.
  //    Require at least 6 chars to prevent short false positives.
  if (normalizedQuery.length >= 6) {
    // Prefer: wine name contains the full query
    const containsMatch = index.find((e) =>
      e.normalized.includes(normalizedQuery)
    );
    if (containsMatch) return containsMatch.wine;

    // Also: query contains the full wine name (for very specific names)
    const reverseMatch = index.find(
      (e) =>
        e.normalized.length >= 6 &&
        normalizedQuery.includes(e.normalized)
    );
    if (reverseMatch) return reverseMatch.wine;
  }

  // 3. Full token overlap — ALL query tokens appear in wine name.
  //    This handles cases like "lacoste borie" matching "LACOSTE-BORIE"
  //    where normalized forms differ slightly.
  if (queryTokens.length >= 2) {
    const tokenMatches = index.filter((entry) => {
      return queryTokens.every((qt) =>
        entry.tokens.some((et) => et.includes(qt) || qt.includes(et))
      );
    });

    // If exactly one wine matches all tokens, high confidence
    if (tokenMatches.length === 1) {
      return tokenMatches[0].wine;
    }

    // If multiple matches, pick the one with the closest token count
    // (prevents matching a wine just because it has many tokens)
    if (tokenMatches.length > 1 && tokenMatches.length <= 3) {
      const best = tokenMatches.reduce((a, b) => {
        const aDiff = Math.abs(a.tokens.length - queryTokens.length);
        const bDiff = Math.abs(b.tokens.length - queryTokens.length);
        return aDiff <= bDiff ? a : b;
      });
      return best.wine;
    }
  }

  return null;
}

/**
 * Generate a grounded summary for a directly-matched wine.
 * Uses ONLY dataset fields — no hallucination.
 */
export function generateWineSummary(wine: Wine): string {
  const parts: string[] = [];

  parts.push(`${wine.name} is produced by ${wine.producer}`);

  if (wine.region && wine.country) {
    parts.push(`from ${wine.region}, ${wine.country}`);
  } else if (wine.country) {
    parts.push(`from ${wine.country}`);
  }

  if (wine.varietal) {
    parts.push(`— a ${wine.varietal}`);
  }

  if (wine.vintage) {
    parts.push(`(${wine.vintage} vintage)`);
  }

  let summary = parts.join(" ") + ".";

  if (wine.price !== null) {
    summary += ` Priced at $${wine.price}.`;
  }

  if (wine.max_rating_score !== null) {
    const ratingDetails = wine.ratings
      .filter((r) => r.score > 0)
      .slice(0, 2)
      .map((r) => `${r.score} from ${r.source}`)
      .join(", ");
    summary += ` Rated ${wine.max_rating_score}/100${ratingDetails ? ` (${ratingDetails})` : ""}.`;
  }

  if (wine.color) {
    summary += ` Color: ${wine.color}.`;
  }

  return summary;
}
