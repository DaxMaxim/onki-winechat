// ============================================================
// Query Processor – Resolve descriptors → numeric filters
// ============================================================

import { StructuredQuery, ResolvedQuery } from "./types";

/**
 * Price descriptor → numeric range mapping.
 */
const PRICE_DESCRIPTORS: Record<
  string,
  { min: number | null; max: number | null; label: string }
> = {
  cheap: { min: null, max: 20, label: "under $20" },
  moderate: { min: 20, max: 50, label: "$20 – $50" },
  expensive: { min: 50, max: null, label: "$50+" },
};

/**
 * Process a structured query: resolve price descriptors,
 * normalize strings, and document assumptions.
 */
export function processQuery(query: StructuredQuery): ResolvedQuery {
  const assumptions: string[] = [];
  const resolved = JSON.parse(
    JSON.stringify(query.hard_filters)
  ) as typeof query.hard_filters;

  // Resolve price descriptor (only if no explicit numeric filters)
  if (query.price_descriptor && PRICE_DESCRIPTORS[query.price_descriptor]) {
    const desc = PRICE_DESCRIPTORS[query.price_descriptor];

    // Explicit numeric filters ALWAYS override descriptor
    if (resolved.min_price === null && desc.min !== null) {
      resolved.min_price = desc.min;
      assumptions.push(
        `Interpreted "${query.price_descriptor}" as price ${desc.label}`
      );
    }
    if (resolved.max_price === null && desc.max !== null) {
      resolved.max_price = desc.max;
      if (assumptions.length === 0) {
        assumptions.push(
          `Interpreted "${query.price_descriptor}" as price ${desc.label}`
        );
      }
    }
  }

  // Normalize string fields to match dataset casing
  // (actual matching is done case-insensitively in filterData)

  return {
    ...query,
    resolved_filters: resolved,
    assumptions,
  };
}
