// ============================================================
// Query Validator – Schema + data validation
// ============================================================

import { StructuredQuery, DatasetMetadata, ValidationResult } from "./types";

/**
 * Find the closest match for a value in a list of valid values.
 * Returns the match if similarity is close enough, otherwise null.
 */
function findClosestMatch(
  value: string,
  validValues: string[]
): string | null {
  const lower = value.toLowerCase().trim();

  // Exact match (case-insensitive)
  const exact = validValues.find((v) => v.toLowerCase() === lower);
  if (exact) return exact;

  // Contains match
  const containsMatch = validValues.find(
    (v) =>
      v.toLowerCase().includes(lower) || lower.includes(v.toLowerCase())
  );
  if (containsMatch) return containsMatch;

  return null;
}

/**
 * Validate a StructuredQuery against dataset metadata.
 */
export function validateQuery(
  query: StructuredQuery,
  metadata: DatasetMetadata
): ValidationResult {
  const errors: string[] = [];
  const corrected = JSON.parse(JSON.stringify(query)) as StructuredQuery;
  let wasCorrected = false;

  // Validate query_type
  if (!["lookup", "filter", "recommendation"].includes(query.query_type)) {
    corrected.query_type = "recommendation";
    wasCorrected = true;
    errors.push(
      `Invalid query_type "${query.query_type}", defaulting to "recommendation"`
    );
  }

  // Validate numeric values
  const { hard_filters } = query;

  if (hard_filters.max_price !== null && hard_filters.max_price < 0) {
    errors.push(`Negative max_price: ${hard_filters.max_price}`);
    corrected.hard_filters.max_price = null;
    wasCorrected = true;
  }

  if (hard_filters.min_price !== null && hard_filters.min_price < 0) {
    errors.push(`Negative min_price: ${hard_filters.min_price}`);
    corrected.hard_filters.min_price = null;
    wasCorrected = true;
  }

  if (
    hard_filters.min_price !== null &&
    hard_filters.max_price !== null &&
    hard_filters.min_price > hard_filters.max_price
  ) {
    errors.push(
      `min_price (${hard_filters.min_price}) > max_price (${hard_filters.max_price}), swapping`
    );
    corrected.hard_filters.min_price = hard_filters.max_price;
    corrected.hard_filters.max_price = hard_filters.min_price;
    wasCorrected = true;
  }

  // Validate vintage
  if (hard_filters.vintage !== null) {
    if (
      hard_filters.vintage < 1900 ||
      hard_filters.vintage > new Date().getFullYear() + 1
    ) {
      errors.push(`Invalid vintage: ${hard_filters.vintage}`);
      corrected.hard_filters.vintage = null;
      wasCorrected = true;
    }
  }

  // Validate country
  if (hard_filters.country) {
    const match = findClosestMatch(hard_filters.country, metadata.countries);
    if (!match) {
      errors.push(
        `Unknown country: "${hard_filters.country}". Available: ${metadata.countries.join(", ")}`
      );
      corrected.hard_filters.country = null;
      wasCorrected = true;
    } else if (match !== hard_filters.country) {
      corrected.hard_filters.country = match;
      wasCorrected = true;
    }
  }

  // Validate region
  if (hard_filters.region) {
    const match = findClosestMatch(hard_filters.region, metadata.regions);
    if (!match) {
      errors.push(
        `Unknown region: "${hard_filters.region}". Available: ${metadata.regions.join(", ")}`
      );
      corrected.hard_filters.region = null;
      wasCorrected = true;
    } else if (match !== hard_filters.region) {
      corrected.hard_filters.region = match;
      wasCorrected = true;
    }
  }

  // Validate color
  if (hard_filters.color) {
    const match = findClosestMatch(hard_filters.color, metadata.colors);
    if (!match) {
      errors.push(
        `Unknown color: "${hard_filters.color}". Available: ${metadata.colors.join(", ")}`
      );
      corrected.hard_filters.color = null;
      wasCorrected = true;
    } else if (match !== hard_filters.color) {
      corrected.hard_filters.color = match;
      wasCorrected = true;
    }
  }

  // Validate varietal
  if (hard_filters.varietal) {
    const match = findClosestMatch(hard_filters.varietal, metadata.varietals);
    if (!match) {
      errors.push(
        `Unknown varietal: "${hard_filters.varietal}". Will attempt partial match during filtering.`
      );
      // Don't null out varietal — let filterData handle partial matching
    } else if (match !== hard_filters.varietal) {
      corrected.hard_filters.varietal = match;
      wasCorrected = true;
    }
  }

  // Validate price_descriptor
  if (
    query.price_descriptor &&
    !["cheap", "moderate", "expensive"].includes(query.price_descriptor)
  ) {
    errors.push(`Invalid price_descriptor: "${query.price_descriptor}"`);
    corrected.price_descriptor = null;
    wasCorrected = true;
  }

  return {
    valid: errors.length === 0,
    errors,
    corrected_query: wasCorrected ? corrected : null,
  };
}
