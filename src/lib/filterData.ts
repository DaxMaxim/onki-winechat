// ============================================================
// Filter Data – Apply hard filters deterministically
// ============================================================

import { Wine, HardFilters } from "./types";

/**
 * Apply hard filters to the wine dataset.
 * All filtering is deterministic and case-insensitive.
 */
export function filterData(wines: Wine[], filters: HardFilters): Wine[] {
  let result = wines;

  // Price range
  if (filters.min_price !== null) {
    result = result.filter(
      (w) => w.price !== null && w.price >= filters.min_price!
    );
  }
  if (filters.max_price !== null) {
    result = result.filter(
      (w) => w.price !== null && w.price <= filters.max_price!
    );
  }

  // Country
  if (filters.country) {
    const country = filters.country.toLowerCase();
    result = result.filter((w) => w._country_lower === country);
  }

  // Region (includes-based for partial matches like "Napa" → "Napa Valley")
  if (filters.region) {
    const region = filters.region.toLowerCase();
    result = result.filter(
      (w) =>
        w._region_lower.includes(region) || region.includes(w._region_lower)
    );
  }

  // Color
  if (filters.color) {
    const color = filters.color.toLowerCase();
    result = result.filter((w) => w._color_lower === color);
  }

  // Varietal (includes-based for partial matches)
  if (filters.varietal) {
    const varietal = filters.varietal.toLowerCase();
    result = result.filter(
      (w) =>
        w._varietal_lower.includes(varietal) ||
        varietal.includes(w._varietal_lower)
    );
  }

  // Vintage
  if (filters.vintage !== null) {
    result = result.filter((w) => w.vintage === filters.vintage);
  }

  return result;
}

/**
 * Describe applied filters in human-readable form.
 */
export function describeFilters(filters: HardFilters): Record<string, string> {
  const described: Record<string, string> = {};

  if (filters.min_price !== null && filters.max_price !== null) {
    described["Price"] = `$${filters.min_price} – $${filters.max_price}`;
  } else if (filters.min_price !== null) {
    described["Price"] = `$${filters.min_price}+`;
  } else if (filters.max_price !== null) {
    described["Price"] = `Under $${filters.max_price}`;
  }

  if (filters.country) described["Country"] = filters.country;
  if (filters.region) described["Region"] = filters.region;
  if (filters.color) described["Color"] = filters.color;
  if (filters.varietal) described["Varietal"] = filters.varietal;
  if (filters.vintage !== null)
    described["Vintage"] = String(filters.vintage);

  return described;
}
