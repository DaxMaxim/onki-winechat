// ============================================================
// Query Parser – LLM-based query → structured JSON
// ============================================================

import OpenAI from "openai";
import { StructuredQuery, DatasetMetadata } from "./types";

let _openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (!_openai) {
    _openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return _openai;
}

/**
 * Build the system prompt for query parsing, including dataset metadata.
 */
function buildSystemPrompt(metadata: DatasetMetadata): string {
  return `You are a wine query parser. Convert natural language wine queries into structured JSON.

AVAILABLE DATA:
- Countries: ${metadata.countries.join(", ")}
- Regions: ${metadata.regions.join(", ")}
- Colors: ${metadata.colors.join(", ")}
- Varietals: ${metadata.varietals.slice(0, 30).join(", ")}
- Price range: $${metadata.priceRange.min} – $${metadata.priceRange.max}
- Vintages: ${metadata.vintageRange.min} – ${metadata.vintageRange.max}

OUTPUT FORMAT (strict JSON):
{
  "query_type": "lookup" | "filter" | "recommendation",
  "hard_filters": {
    "max_price": number | null,
    "min_price": number | null,
    "region": string | null,
    "country": string | null,
    "color": string | null,
    "varietal": string | null,
    "vintage": number | null
  },
  "price_descriptor": "cheap" | "moderate" | "expensive" | null,
  "soft_preferences": string[],
  "needs_clarification": boolean,
  "clarifying_question": string | null
}

RULES:
1. Use ONLY values from the available data lists above for region, country, color, varietal.
2. For price queries like "under $50", set max_price=50. For "around $30", set min_price=20 and max_price=40.
3. Map descriptors: "cheap"/"budget"/"affordable" → price_descriptor="cheap". "expensive"/"premium"/"luxury" → price_descriptor="expensive". "mid-range"/"moderate" → price_descriptor="moderate".
4. Soft preferences capture intent: "gift", "everyday", "celebration", "date night", "premium", "budget", etc.
5. query_type: use "lookup" for specific wine searches, "filter" for constraint-based searches, "recommendation" for subjective or open-ended queries.
6. If the query is completely unrelated to wine, set needs_clarification=true and provide a clarifying_question.
7. For "best" or "top" queries, set query_type to "recommendation".
8. Always prefer explicit numeric prices over descriptors.
9. If a user mentions a grape/varietal name, match it to the closest available varietal.
10. Color values must be one of: ${metadata.colors.join(", ")}.

EXAMPLES:
Query: "best red wines under $50"
→ {"query_type":"recommendation","hard_filters":{"max_price":50,"min_price":null,"region":null,"country":null,"color":"red","varietal":null,"vintage":null},"price_descriptor":null,"soft_preferences":["best","highly-rated"],"needs_clarification":false,"clarifying_question":null}

Query: "good wine for gifting"
→ {"query_type":"recommendation","hard_filters":{"max_price":null,"min_price":null,"region":null,"country":null,"color":null,"varietal":null,"vintage":null},"price_descriptor":null,"soft_preferences":["gift","impressive","well-rated"],"needs_clarification":false,"clarifying_question":null}

Query: "cheap sparkling wine"
→ {"query_type":"filter","hard_filters":{"max_price":null,"min_price":null,"region":null,"country":null,"color":"sparkling","varietal":null,"vintage":null},"price_descriptor":"cheap","soft_preferences":["budget"],"needs_clarification":false,"clarifying_question":null}

Query: "Italian Barolo from Piedmont"
→ {"query_type":"filter","hard_filters":{"max_price":null,"min_price":null,"region":"Piedmont","country":"Italy","color":null,"varietal":"Nebbiolo","vintage":null},"price_descriptor":null,"soft_preferences":[],"needs_clarification":false,"clarifying_question":null}`;
}

/**
 * Parse a user query into a StructuredQuery using the LLM.
 */
export async function parseQuery(
  userQuery: string,
  metadata: DatasetMetadata
): Promise<StructuredQuery> {
  const systemPrompt = buildSystemPrompt(metadata);

  const response = await getOpenAI().chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userQuery },
    ],
    max_tokens: 500,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("LLM returned empty response");
  }

  const parsed = JSON.parse(content) as StructuredQuery;

  // Ensure required fields exist with defaults
  return {
    query_type: parsed.query_type || "recommendation",
    hard_filters: {
      max_price: parsed.hard_filters?.max_price ?? null,
      min_price: parsed.hard_filters?.min_price ?? null,
      region: parsed.hard_filters?.region ?? null,
      country: parsed.hard_filters?.country ?? null,
      color: parsed.hard_filters?.color ?? null,
      varietal: parsed.hard_filters?.varietal ?? null,
      vintage: parsed.hard_filters?.vintage ?? null,
    },
    price_descriptor: parsed.price_descriptor ?? null,
    soft_preferences: Array.isArray(parsed.soft_preferences)
      ? parsed.soft_preferences
      : [],
    needs_clarification: Boolean(parsed.needs_clarification),
    clarifying_question: parsed.clarifying_question ?? null,
  };
}
