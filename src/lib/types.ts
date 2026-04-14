// ============================================================
// Voice Wine Explorer – Core Types
// ============================================================

/** Raw CSV row as parsed from the Google Sheet */
export interface RawWineCSV {
  ABV: string;
  Appellation: string;
  Country: string;
  Id: string;
  Name: string;
  Producer: string;
  Region: string;
  Retail: string;
  Upc: string;
  Varietal: string;
  Vintage: string;
  color: string;
  image_url: string;
  professional_ratings: string;
  reference_url: string;
  volume_ml: string;
}

/** A single professional rating entry */
export interface ProfessionalRating {
  source: string;
  score: number;
  max_score: number;
  note: string | null;
}

/** Preprocessed wine record ready for querying */
export interface Wine {
  id: string;
  name: string;
  producer: string;
  country: string;
  region: string;
  appellation: string;
  varietal: string;
  vintage: number | null;
  color: string;
  price: number | null;
  abv: number | null;
  image_url: string;
  reference_url: string;
  volume_ml: number | null;
  ratings: ProfessionalRating[];
  max_rating_score: number | null;
  rating_count: number;
  // Normalized lowercase fields for matching
  _name_lower: string;
  _producer_lower: string;
  _country_lower: string;
  _region_lower: string;
  _varietal_lower: string;
  _color_lower: string;
  _appellation_lower: string;
}

/** Dataset metadata for validation */
export interface DatasetMetadata {
  countries: string[];
  regions: string[];
  varietals: string[];
  colors: string[];
  appellations: string[];
  priceRange: { min: number; max: number };
  vintageRange: { min: number; max: number };
}

/** Hard filters extracted from user query */
export interface HardFilters {
  max_price: number | null;
  min_price: number | null;
  region: string | null;
  country: string | null;
  color: string | null;
  varietal: string | null;
  vintage: number | null;
}

/** Structured query output from LLM */
export interface StructuredQuery {
  query_type: "lookup" | "filter" | "recommendation";
  hard_filters: HardFilters;
  price_descriptor: "cheap" | "moderate" | "expensive" | null;
  soft_preferences: string[];
  needs_clarification: boolean;
  clarifying_question: string | null;
}

/** Resolved query after processing descriptors */
export interface ResolvedQuery extends StructuredQuery {
  resolved_filters: HardFilters;
  assumptions: string[];
}

/** Validation result */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  corrected_query: StructuredQuery | null;
}

/** Filter relaxation step */
export interface RelaxationStep {
  action: string;
  description: string;
}

/** Scored wine for ranking */
export interface ScoredWine extends Wine {
  score: number;
  score_breakdown: {
    normalized_rating: number;
    value_score: number;
    preference_boost: number;
  };
}

/** Reasoning / debug info for Show Your Work panel */
export interface QueryReasoning {
  original_query: string;
  parsed_query: StructuredQuery;
  resolved_query: ResolvedQuery;
  applied_filters: Record<string, string>;
  total_wines: number;
  matched_count: number;
  relaxation_steps: RelaxationStep[];
  assumptions: string[];
  scoring_weights: {
    rating_weight: number;
    value_weight: number;
    preference_weight: number;
  };
  /** Human-readable ranking explanation */
  ranking_explanation: string;
}

/** Final API response */
export interface QueryResponse {
  success: boolean;
  answer: string;
  /** Explanation line shown below the answer */
  explanation: string;
  /** "Why this result?" for the top wine pick */
  top_pick_explanation: string;
  wines: ScoredWine[];
  reasoning: QueryReasoning;
  error?: string;
}
