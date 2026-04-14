// ============================================================
// Relax Filters – Graceful fallback for empty results
// ============================================================

import { Wine, HardFilters, RelaxationStep } from "./types";
import { filterData } from "./filterData";

/**
 * Progressively relax filters until results are found.
 * Returns results + log of what was relaxed.
 */
export function relaxFilters(
  wines: Wine[],
  originalFilters: HardFilters
): { results: Wine[]; steps: RelaxationStep[] } {
  const steps: RelaxationStep[] = [];
  let filters = { ...originalFilters };

  // Step 1: Widen price range by ±50%
  if (filters.max_price !== null || filters.min_price !== null) {
    const widened = { ...filters };
    if (widened.max_price !== null) {
      widened.max_price = Math.round(widened.max_price * 1.5);
    }
    if (widened.min_price !== null) {
      widened.min_price = Math.max(0, Math.round(widened.min_price * 0.5));
    }

    const priceRelaxed = filterData(wines, widened);
    if (priceRelaxed.length > 0) {
      const desc =
        widened.max_price !== null
          ? `Widened price range to under $${widened.max_price}`
          : `Lowered minimum price to $${widened.min_price}`;
      steps.push({
        action: "widen_price",
        description: desc,
      });
      return { results: priceRelaxed, steps };
    }

    filters = widened;
    steps.push({
      action: "widen_price",
      description: "Widened price range (no results yet)",
    });
  }

  // Step 2: Remove region constraint
  if (filters.region !== null) {
    const noRegion = { ...filters, region: null };
    const regionRelaxed = filterData(wines, noRegion);
    if (regionRelaxed.length > 0) {
      steps.push({
        action: "remove_region",
        description: `Removed region filter "${originalFilters.region}" to find alternatives`,
      });
      return { results: regionRelaxed, steps };
    }

    filters = noRegion;
    steps.push({
      action: "remove_region",
      description: `Removed region "${originalFilters.region}" (no results yet)`,
    });
  }

  // Step 3: Remove country constraint
  if (filters.country !== null) {
    const noCountry = { ...filters, country: null };
    const countryRelaxed = filterData(wines, noCountry);
    if (countryRelaxed.length > 0) {
      steps.push({
        action: "remove_country",
        description: `Removed country filter "${originalFilters.country}" to find alternatives`,
      });
      return { results: countryRelaxed, steps };
    }

    filters = noCountry;
    steps.push({
      action: "remove_country",
      description: `Removed country "${originalFilters.country}" (no results yet)`,
    });
  }

  // Step 4: Remove varietal constraint
  if (filters.varietal !== null) {
    const noVarietal = { ...filters, varietal: null };
    const varietalRelaxed = filterData(wines, noVarietal);
    if (varietalRelaxed.length > 0) {
      steps.push({
        action: "remove_varietal",
        description: `Removed varietal filter "${originalFilters.varietal}" to find alternatives`,
      });
      return { results: varietalRelaxed, steps };
    }

    filters = noVarietal;
    steps.push({
      action: "remove_varietal",
      description: `Removed varietal "${originalFilters.varietal}" (no results yet)`,
    });
  }

  // Step 5: Remove all price constraints
  if (filters.max_price !== null || filters.min_price !== null) {
    const noPrice = { ...filters, max_price: null, min_price: null };
    const priceRemoved = filterData(wines, noPrice);
    if (priceRemoved.length > 0) {
      steps.push({
        action: "remove_price",
        description: "Removed all price constraints to find alternatives",
      });
      return { results: priceRemoved, steps };
    }
  }

  // Step 6: Last resort – return top-rated wines from entire dataset
  steps.push({
    action: "full_fallback",
    description:
      "No matches found for any relaxed criteria. Showing top-rated wines from the full catalog.",
  });

  const topRated = wines
    .filter((w) => w.max_rating_score !== null)
    .sort((a, b) => (b.max_rating_score ?? 0) - (a.max_rating_score ?? 0))
    .slice(0, 10);

  return { results: topRated, steps };
}
