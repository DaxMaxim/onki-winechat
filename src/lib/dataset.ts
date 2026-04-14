// ============================================================
// Dataset Loader – Fetch, parse, preprocess wine CSV
// ============================================================

import { Wine, ProfessionalRating, DatasetMetadata } from "./types";

const CSV_URL =
  "https://docs.google.com/spreadsheets/d/1b0QkFrHOE8gx0BsvjaksFLnwR6VDcz5vWn6vFEEkZ0w/export?format=csv";

// Module-level cache
let cachedWines: Wine[] | null = null;
let cachedMetadata: DatasetMetadata | null = null;

/**
 * Parse a CSV string into an array of row objects.
 * Single-pass parser that correctly handles quoted fields with commas,
 * newlines, and doubled-quote escaping (as used by Google Sheets).
 */
function parseCSV(csv: string): Record<string, string>[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let insideQuotes = false;
  let i = 0;

  while (i < csv.length) {
    const char = csv[i];

    if (insideQuotes) {
      if (char === '"') {
        if (i + 1 < csv.length && csv[i + 1] === '"') {
          // Escaped double-quote inside quoted field → keep as ""
          // We'll unescape later in parseRatings
          currentField += '""';
          i += 2;
          continue;
        } else {
          // End of quoted field
          insideQuotes = false;
          i++;
          continue;
        }
      } else {
        currentField += char;
        i++;
        continue;
      }
    }

    // Not inside quotes
    if (char === '"') {
      insideQuotes = true;
      i++;
      continue;
    }

    if (char === ',') {
      currentRow.push(currentField);
      currentField = "";
      i++;
      continue;
    }

    if (char === '\r' || char === '\n') {
      // End of row
      currentRow.push(currentField);
      currentField = "";
      if (currentRow.some(f => f.trim() !== "")) {
        rows.push(currentRow);
      }
      currentRow = [];
      // Skip \r\n
      if (char === '\r' && i + 1 < csv.length && csv[i + 1] === '\n') {
        i++;
      }
      i++;
      continue;
    }

    currentField += char;
    i++;
  }

  // Final row
  currentRow.push(currentField);
  if (currentRow.some(f => f.trim() !== "")) {
    rows.push(currentRow);
  }

  if (rows.length === 0) return [];

  // First row = headers
  const headers = rows[0].map(h => h.trim());
  const result: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = (rows[r][idx] || "").trim();
    });
    result.push(row);
  }

  return result;
}

/**
 * Parse the professional_ratings JSON string.
 * The CSV uses doubled quotes ("") for inner JSON quotes.
 */
function parseRatings(raw: string): ProfessionalRating[] {
  if (!raw || raw.trim() === "") return [];

  try {
    // The CSV escapes JSON inner quotes as "" — replace them
    let cleaned = raw.trim();
    // Replace escaped double-double quotes with regular quotes
    cleaned = cleaned.replace(/""/g, '"');
    // If the string starts and ends with quotes, remove outer ones
    if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
      cleaned = cleaned.slice(1, -1);
    }

    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (r: Record<string, unknown>) =>
          r && typeof r.score === "number" && typeof r.source === "string"
      )
      .map((r: Record<string, unknown>) => ({
        source: String(r.source),
        score: Number(r.score),
        max_score: Number(r.max_score) || 100,
        note: r.note ? String(r.note) : null,
      }));
  } catch {
    // Try a second approach: the raw string might still have CSV escaping
    try {
      const secondAttempt = raw.replace(/""/g, '"');
      const parsed = JSON.parse(secondAttempt);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (r: Record<string, unknown>) =>
            r && typeof r.score === "number" && typeof r.source === "string"
        )
        .map((r: Record<string, unknown>) => ({
          source: String(r.source),
          score: Number(r.score),
          max_score: Number(r.max_score) || 100,
          note: r.note ? String(r.note) : null,
        }));
    } catch {
      console.warn("Failed to parse ratings:", raw.substring(0, 100));
      return [];
    }
  }
}

/**
 * Parse a price string like "$89.99" or "89.99" → number.
 */
function parsePrice(raw: string): number | null {
  if (!raw || raw.trim() === "") return null;
  const cleaned = raw.replace(/[$,\s]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) || num <= 0 ? null : num;
}

/**
 * Preprocess a raw CSV row into a Wine object.
 */
function preprocessWine(row: Record<string, string>): Wine | null {
  const name = (row["Name"] || "").trim();
  if (!name) return null; // Skip empty rows

  const ratings = parseRatings(row["professional_ratings"] || "");
  const scores = ratings.map((r) => r.score).filter((s) => s > 0);
  const maxRating = scores.length > 0 ? Math.max(...scores) : null;
  const vintage = parseInt(row["Vintage"]);
  const price = parsePrice(row["Retail"] || "");
  const abv = parseFloat(row["ABV"]);
  const volumeMl = parseInt(row["volume_ml"]);

  return {
    id: row["Id"] || `wine-${Math.random().toString(36).slice(2)}`,
    name,
    producer: (row["Producer"] || "").trim(),
    country: (row["Country"] || "").trim(),
    region: (row["Region"] || "").trim(),
    appellation: (row["Appellation"] || "").trim(),
    varietal: (row["Varietal"] || "").trim(),
    vintage: isNaN(vintage) ? null : vintage,
    color: (row["color"] || "").trim(),
    price,
    abv: isNaN(abv) ? null : abv,
    image_url: (row["image_url"] || "").trim(),
    reference_url: (row["reference_url"] || "").trim(),
    volume_ml: isNaN(volumeMl) ? null : volumeMl,
    ratings,
    max_rating_score: maxRating,
    rating_count: ratings.length,
    // Normalized lowercase for matching
    _name_lower: name.toLowerCase(),
    _producer_lower: (row["Producer"] || "").trim().toLowerCase(),
    _country_lower: (row["Country"] || "").trim().toLowerCase(),
    _region_lower: (row["Region"] || "").trim().toLowerCase(),
    _varietal_lower: (row["Varietal"] || "").trim().toLowerCase(),
    _color_lower: (row["color"] || "").trim().toLowerCase(),
    _appellation_lower: (row["Appellation"] || "").trim().toLowerCase(),
  };
}

/**
 * Build metadata (unique values, ranges) from the wine dataset.
 */
function buildMetadata(wines: Wine[]): DatasetMetadata {
  const countries = new Set<string>();
  const regions = new Set<string>();
  const varietals = new Set<string>();
  const colors = new Set<string>();
  const appellations = new Set<string>();
  let minPrice = Infinity;
  let maxPrice = 0;
  let minVintage = Infinity;
  let maxVintage = 0;

  for (const w of wines) {
    if (w.country) countries.add(w.country);
    if (w.region) regions.add(w.region);
    if (w.varietal) varietals.add(w.varietal);
    if (w.color) colors.add(w.color);
    if (w.appellation) appellations.add(w.appellation);
    if (w.price !== null) {
      minPrice = Math.min(minPrice, w.price);
      maxPrice = Math.max(maxPrice, w.price);
    }
    if (w.vintage !== null) {
      minVintage = Math.min(minVintage, w.vintage);
      maxVintage = Math.max(maxVintage, w.vintage);
    }
  }

  return {
    countries: Array.from(countries).sort(),
    regions: Array.from(regions).sort(),
    varietals: Array.from(varietals).sort(),
    colors: Array.from(colors).sort(),
    appellations: Array.from(appellations).sort(),
    priceRange: {
      min: minPrice === Infinity ? 0 : minPrice,
      max: maxPrice,
    },
    vintageRange: {
      min: minVintage === Infinity ? 2000 : minVintage,
      max: maxVintage === 0 ? 2024 : maxVintage,
    },
  };
}

/**
 * Load and preprocess the wine dataset.
 * Caches in memory after first load.
 */
export async function loadDataset(): Promise<{
  wines: Wine[];
  metadata: DatasetMetadata;
}> {
  if (cachedWines && cachedMetadata) {
    return { wines: cachedWines, metadata: cachedMetadata };
  }

  console.log("[dataset] Fetching wine data from Google Sheets...");
  const response = await fetch(CSV_URL, {
    next: { revalidate: 3600 }, // Cache for 1 hour
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch dataset: ${response.status} ${response.statusText}`
    );
  }

  const csvText = await response.text();
  const rows = parseCSV(csvText);
  console.log(`[dataset] Parsed ${rows.length} CSV rows`);

  const wines = rows
    .map(preprocessWine)
    .filter((w): w is Wine => w !== null);

  console.log(`[dataset] Preprocessed ${wines.length} wines`);

  const metadata = buildMetadata(wines);
  console.log(
    `[dataset] Metadata: ${metadata.countries.length} countries, ${metadata.regions.length} regions, ${metadata.colors.length} colors`
  );

  cachedWines = wines;
  cachedMetadata = metadata;

  return { wines, metadata };
}

/**
 * Get cached metadata only (for validation).
 */
export async function getMetadata(): Promise<DatasetMetadata> {
  const { metadata } = await loadDataset();
  return metadata;
}
