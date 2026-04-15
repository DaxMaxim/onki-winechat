// ============================================================
// API Route – Query orchestration endpoint
// ============================================================

import { NextRequest, NextResponse } from "next/server";
import { loadDataset } from "@/lib/dataset";
import { parseQuery } from "@/lib/parseQuery";
import { validateQuery } from "@/lib/validateQuery";
import { processQuery } from "@/lib/processQuery";
import { filterData, describeFilters } from "@/lib/filterData";
import { relaxFilters } from "@/lib/relaxFilters";
import { rankResults } from "@/lib/rankResults";
import {
  generateResponse,
  generateExplanation,
  generateTopPickExplanation,
  generateRankingExplanation,
} from "@/lib/generateResponse";
import { lookupWineByName, generateWineSummary } from "@/lib/wineLookup";
import { matchRegionInfo, getTopWinesForTerm } from "@/lib/regionInfo";
import {
  QueryResponse,
  QueryReasoning,
  StructuredQuery,
  RelaxationStep,
} from "@/lib/types";

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const body = await request.json();
    const userQuery = body.query as string;

    if (!userQuery || typeof userQuery !== "string" || userQuery.trim() === "") {
      return NextResponse.json(
        { success: false, error: "Query is required" },
        { status: 400 }
      );
    }

    // 1. Load dataset
    const { wines, metadata } = await loadDataset();
    console.log(`[api] Dataset loaded: ${wines.length} wines`);

    // 1.5. Pre-LLM wine name lookup — short-circuit for direct name queries
    const directMatch = lookupWineByName(userQuery.trim(), wines);
    if (directMatch) {
      const elapsed = Date.now() - startTime;
      console.log(`[api] Direct name match: "${directMatch.name}" in ${elapsed}ms`);

      const summary = generateWineSummary(directMatch);
      const scoredWine = {
        ...directMatch,
        score: 1.0,
        score_breakdown: {
          normalized_rating: directMatch.max_rating_score
            ? directMatch.max_rating_score / 100
            : 0,
          value_score: 0,
          preference_boost: 0,
        },
      };

      const reasoning: QueryReasoning = {
        original_query: userQuery,
        parsed_query: {
          query_type: "lookup",
          hard_filters: {
            max_price: null,
            min_price: null,
            region: null,
            country: null,
            color: null,
            varietal: null,
            vintage: null,
          },
          price_descriptor: null,
          soft_preferences: [],
          needs_clarification: false,
          clarifying_question: null,
        },
        resolved_query: {
          query_type: "lookup",
          hard_filters: {
            max_price: null,
            min_price: null,
            region: null,
            country: null,
            color: null,
            varietal: null,
            vintage: null,
          },
          price_descriptor: null,
          soft_preferences: [],
          needs_clarification: false,
          clarifying_question: null,
          resolved_filters: {
            max_price: null,
            min_price: null,
            region: null,
            country: null,
            color: null,
            varietal: null,
            vintage: null,
          },
          assumptions: ["Direct name match — LLM parsing skipped"],
        },
        applied_filters: { "Wine Name": directMatch.name },
        total_wines: wines.length,
        matched_count: 1,
        relaxation_steps: [],
        assumptions: ["Direct name match — LLM parsing skipped"],
        scoring_weights: {
          rating_weight: 0,
          value_weight: 0,
          preference_weight: 0,
        },
        ranking_explanation:
          "Exact wine identified by name — no ranking applied.",
      };

      const response: QueryResponse = {
        success: true,
        answer: summary,
        explanation: "Matched directly by wine name from the dataset.",
        top_pick_explanation: "",
        wines: [scoredWine],
        reasoning,
      };

      return NextResponse.json(response);
    }

    // 2. Parse query via LLM
    let parsedQuery: StructuredQuery;
    try {
      parsedQuery = await parseQuery(userQuery.trim(), metadata);
      console.log("[api] Parsed query:", JSON.stringify(parsedQuery));
    } catch (parseError) {
      console.error("[api] Parse error:", parseError);
      return NextResponse.json(
        {
          success: false,
          error:
            "I had trouble understanding your question. Could you try rephrasing it?",
        },
        { status: 200 }
      );
    }

    // 3. Handle clarification — try to enrich with region info if possible
    if (parsedQuery.needs_clarification && parsedQuery.clarifying_question) {
      const regionMatch = matchRegionInfo(userQuery);

      if (regionMatch) {
        // We can provide immediate value + optionally ask for more
        const topWines = getTopWinesForTerm(
          wines,
          regionMatch.term,
          regionMatch.type,
          3
        );

        const scoredTopWines = topWines.map((w) => ({
          ...w,
          score: 1.0,
          score_breakdown: {
            normalized_rating: w.max_rating_score
              ? w.max_rating_score / 100
              : 0,
            value_score: 0,
            preference_boost: 0,
          },
        }));

        const wineListStr =
          topWines.length > 0
            ? ` Here are the top-rated ${regionMatch.term} wines in our collection.`
            : "";

        const answer = `${regionMatch.info}${wineListStr} I can also show more specific recommendations — are you looking for a particular price range, style, or occasion?`;

        const elapsed = Date.now() - startTime;
        console.log(
          `[api] Informational query enriched: "${regionMatch.term}" (${regionMatch.type}) with ${topWines.length} wines in ${elapsed}ms`
        );

        const infoResponse: QueryResponse = {
          success: true,
          answer,
          explanation: `Showing general information about ${regionMatch.term} with top-rated wines from the dataset.`,
          top_pick_explanation: "",
          wines: scoredTopWines,
          reasoning: {
            original_query: userQuery,
            parsed_query: parsedQuery,
            resolved_query: {
              ...parsedQuery,
              resolved_filters: parsedQuery.hard_filters,
              assumptions: [
                `Detected informational query about ${regionMatch.term}`,
                "Provided static region knowledge + top-rated wines",
              ],
            },
            applied_filters: {
              [regionMatch.type === "country"
                ? "Country"
                : regionMatch.type === "varietal"
                ? "Varietal"
                : "Region"]: regionMatch.term,
            },
            total_wines: wines.length,
            matched_count: topWines.length,
            relaxation_steps: [],
            assumptions: [
              `Detected informational query about ${regionMatch.term}`,
              "Provided static region knowledge + top-rated wines",
            ],
            scoring_weights: {
              rating_weight: 1,
              value_weight: 0,
              preference_weight: 0,
            },
            ranking_explanation:
              "Top wines from the region sorted by highest critic rating.",
          },
        };

        return NextResponse.json(infoResponse);
      }

      // No region match — fall back to bare clarification
      const clarificationResponse: QueryResponse = {
        success: true,
        answer: parsedQuery.clarifying_question,
        explanation: "",
        top_pick_explanation: "",
        wines: [],
        reasoning: {
          original_query: userQuery,
          parsed_query: parsedQuery,
          resolved_query: {
            ...parsedQuery,
            resolved_filters: parsedQuery.hard_filters,
            assumptions: ["Query requires clarification"],
          },
          applied_filters: {},
          total_wines: wines.length,
          matched_count: 0,
          relaxation_steps: [],
          assumptions: ["Query requires clarification"],
          scoring_weights: {
            rating_weight: 0.5,
            value_weight: 0.15,
            preference_weight: 0.35,
          },
          ranking_explanation: "",
        },
      };
      return NextResponse.json(clarificationResponse);
    }

    // 4. Validate query
    let validatedQuery = parsedQuery;
    const validation = validateQuery(parsedQuery, metadata);
    if (!validation.valid) {
      console.log("[api] Validation errors:", validation.errors);
      if (validation.corrected_query) {
        validatedQuery = validation.corrected_query;
        console.log("[api] Using corrected query");
      } else {
        // Retry once with error feedback
        try {
          const retryPrompt = `${userQuery}\n\nPrevious attempt had errors: ${validation.errors.join(". ")}. Please fix these issues.`;
          const retried = await parseQuery(retryPrompt, metadata);
          const retryValidation = validateQuery(retried, metadata);
          validatedQuery = retryValidation.corrected_query || retried;
        } catch {
          console.log("[api] Retry failed, using corrected original");
        }
      }
    }

    // 5. Process query (resolve descriptors)
    const resolvedQuery = processQuery(validatedQuery);
    console.log(
      "[api] Resolved filters:",
      JSON.stringify(resolvedQuery.resolved_filters)
    );

    // 6. Filter data
    let filtered = filterData(wines, resolvedQuery.resolved_filters);
    console.log(`[api] Filtered results: ${filtered.length}`);

    // 7. Handle empty results
    let relaxationSteps: RelaxationStep[] = [];
    if (filtered.length === 0) {
      console.log("[api] No results, relaxing filters...");
      const relaxed = relaxFilters(wines, resolvedQuery.resolved_filters);
      filtered = relaxed.results;
      relaxationSteps = relaxed.steps;
      console.log(
        `[api] After relaxation: ${filtered.length} results, ${relaxationSteps.length} steps`
      );
    }

    // 8. Rank results
    const ranked = rankResults(filtered, resolvedQuery.soft_preferences, 5);
    console.log(`[api] Top ${ranked.length} ranked results`);

    // 9. Generate response
    const answer = generateResponse(
      ranked,
      resolvedQuery,
      filtered.length,
      relaxationSteps
    );

    // 10. Generate explanation and top pick context
    const explanation = generateExplanation(
      resolvedQuery,
      filtered.length,
      relaxationSteps
    );
    const topPickExplanation =
      ranked.length > 0
        ? generateTopPickExplanation(ranked[0], resolvedQuery)
        : "";
    const rankingExplanation = generateRankingExplanation(resolvedQuery);

    // 11. Build reasoning
    const reasoning: QueryReasoning = {
      original_query: userQuery,
      parsed_query: parsedQuery,
      resolved_query: resolvedQuery,
      applied_filters: describeFilters(resolvedQuery.resolved_filters),
      total_wines: wines.length,
      matched_count: filtered.length,
      relaxation_steps: relaxationSteps,
      assumptions: [
        ...resolvedQuery.assumptions,
        ...(validation.errors.length > 0
          ? [`Corrected: ${validation.errors.join("; ")}`]
          : []),
      ],
      scoring_weights: {
        rating_weight: 0.5,
        value_weight: 0.15,
        preference_weight: 0.35,
      },
      ranking_explanation: rankingExplanation,
    };

    const elapsed = Date.now() - startTime;
    console.log(`[api] Completed in ${elapsed}ms`);

    const response: QueryResponse = {
      success: true,
      answer,
      explanation,
      top_pick_explanation: topPickExplanation,
      wines: ranked,
      reasoning,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("[api] Unhandled error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          "Something went wrong while processing your query. Please try again.",
      },
      { status: 500 }
    );
  }
}
