// ============================================================
// Region Info – Static knowledge for informational queries
// ============================================================

import { Wine } from "./types";

/** Static region/country knowledge (no LLM, no hallucination risk) */
const REGION_INFO: Record<string, string> = {
  // French regions
  burgundy:
    "Burgundy wines are primarily known for Pinot Noir (reds) and Chardonnay (whites). The region is celebrated for its terroir-focused winemaking and prestigious appellations like Gevrey-Chambertin and Meursault.",
  bordeaux:
    "Bordeaux is famous for bold red blends of Cabernet Sauvignon and Merlot, along with elegant whites from Sauvignon Blanc and Sémillon. It's home to legendary estates like Château Margaux and Pétrus.",
  champagne:
    "Champagne is the world's most renowned sparkling wine region. Most Champagnes are blends of Chardonnay, Pinot Noir, and Pinot Meunier, made using the traditional méthode champenoise.",
  rhone:
    "The Rhône Valley produces powerful Syrah-based reds in the north (Côte-Rôtie, Hermitage) and Grenache-dominant blends in the south (Châteauneuf-du-Pape).",
  loire:
    "The Loire Valley is known for crisp Sauvignon Blancs (Sancerre, Pouilly-Fumé), Chenin Blancs (Vouvray), and light Cabernet Franc reds.",
  alsace:
    "Alsace specializes in aromatic white wines — Riesling, Gewürztraminer, and Pinot Gris — often in a dry style distinct from German counterparts.",
  provence:
    "Provence is the heartland of rosé, producing pale, dry, refreshing wines primarily from Grenache, Cinsault, and Mourvèdre.",

  // Italian regions
  tuscany:
    "Tuscany is known for Sangiovese-based wines like Chianti, Brunello di Montalcino, and the modern Super Tuscans blending Italian and international grapes.",
  piedmont:
    "Piedmont is home to Nebbiolo-based wines — Barolo and Barbaresco — along with the approachable Barbera and Dolcetto. Also known for sparkling Moscato d'Asti.",
  veneto:
    "The Veneto produces Prosecco, Valpolicella, and the rich Amarone. Pinot Grigio from this region is also widely exported.",

  // Spanish regions
  rioja:
    "Rioja is Spain's most famous wine region, known for Tempranillo-based reds that range from young and fruity (Joven) to complex oak-aged (Reserva, Gran Reserva).",
  "ribera del duero":
    "Ribera del Duero produces intense, structured reds from Tempranillo (locally called Tinto Fino), rivaling Rioja in prestige.",

  // US regions
  "napa valley":
    "Napa Valley is California's premier wine region, renowned for bold Cabernet Sauvignon, rich Chardonnay, and premium winemaking.",
  "sonoma county":
    "Sonoma County offers diverse wines across its sub-regions — Pinot Noir from Russian River Valley, Zinfandel from Dry Creek, and Chardonnay throughout.",
  "willamette valley":
    "Willamette Valley in Oregon is celebrated for elegant, cool-climate Pinot Noir that rivals Burgundy in subtlety and complexity.",

  // Countries (broad)
  france:
    "France is the birthplace of many classic wine styles — from Bordeaux blends and Burgundy Pinot Noir to Champagne and Rhône Syrah.",
  italy:
    "Italy produces more wine varieties than any other country, from Tuscan Sangiovese and Piedmont Nebbiolo to Sicilian Nero d'Avola and Veneto Prosecco.",
  spain:
    "Spain's wine landscape ranges from Rioja Tempranillo to Albariño whites from Rías Baixas, plus Cava sparkling wines from Catalonia.",
  "united states":
    "The US wine scene is led by California (Napa, Sonoma), Oregon (Pinot Noir), and Washington State (Cabernet, Syrah).",
  argentina:
    "Argentina is known for rich, velvety Malbec from Mendoza, along with high-altitude Torrontés whites.",
  chile:
    "Chile produces excellent value wines — Cabernet Sauvignon and Carménère from the Central Valley, and cool-climate Sauvignon Blanc from Casablanca.",
  australia:
    "Australia is famous for bold Shiraz from Barossa Valley, along with Chardonnay from Margaret River and Riesling from Clare Valley.",
  "new zealand":
    "New Zealand excels with vibrant Sauvignon Blanc from Marlborough and elegant Pinot Noir from Central Otago and Martinborough.",
  portugal:
    "Portugal offers diverse wines beyond Port — Touriga Nacional reds, crisp Vinho Verde, and Douro Valley table wines.",
  germany:
    "Germany is the world's finest Riesling producer, ranging from bone-dry to lusciously sweet across regions like Mosel, Rheingau, and Pfalz.",
  "south africa":
    "South Africa's signature grape is Pinotage, alongside excellent Chenin Blanc, Cabernet Sauvignon, and Syrah from Stellenbosch and Swartland.",
};

/** Varietal knowledge */
const VARIETAL_INFO: Record<string, string> = {
  "pinot noir":
    "Pinot Noir is a delicate red grape producing elegant, lighter-bodied wines with flavors of red fruit, earth, and spice. Its spiritual home is Burgundy.",
  "cabernet sauvignon":
    "Cabernet Sauvignon is the world's most widely planted red grape — bold, tannic, and full-bodied, with flavors of blackcurrant, cedar, and dark fruit.",
  merlot:
    "Merlot produces soft, plummy, approachable reds. It's a key component in Bordeaux blends and a popular single-varietal wine from California and Chile.",
  chardonnay:
    "Chardonnay is a versatile white grape — from crisp, unoaked Chablis to rich, buttery California styles. It also forms the backbone of many Champagnes.",
  "sauvignon blanc":
    "Sauvignon Blanc is known for its zesty acidity, citrus, and herbaceous character. Key regions include Loire Valley, Marlborough, and Napa Valley.",
  syrah:
    "Syrah (Shiraz in Australia) produces powerful, peppery reds. Northern Rhône Syrah is elegant and structured; Australian Shiraz is bold and fruit-forward.",
  riesling:
    "Riesling is one of the world's great white grapes, ranging from bone-dry to intensely sweet, always with high acidity and aromatic complexity.",
  malbec:
    "Malbec thrives in Argentina's Mendoza region, producing deeply colored, plush reds with flavors of dark plum, violet, and chocolate.",
  tempranillo:
    "Tempranillo is Spain's noble red grape, central to Rioja and Ribera del Duero, producing wines with cherry fruit, leather, and tobacco character.",
  sangiovese:
    "Sangiovese is the soul of Tuscan wine — tart cherry, dried herb, and earthy flavors define Chianti, Brunello, and Vino Nobile.",
  nebbiolo:
    "Nebbiolo produces Barolo and Barbaresco — powerful wines with tar, rose, and truffle notes that often improve for decades.",
  zinfandel:
    "Zinfandel is California's heritage red grape, producing bold, jammy wines high in alcohol, with flavors of blackberry, pepper, and spice.",
};

/**
 * Extract a region, country, or varietal from a user query.
 * Returns the matched term and its info, or null.
 */
export function matchRegionInfo(
  query: string
): { term: string; info: string; type: "region" | "country" | "varietal" } | null {
  const normalized = query.toLowerCase().replace(/[^a-z\s]/g, "").trim();

  // Try longest keys first (e.g. "ribera del duero" before "del")
  const regionKeys = Object.keys(REGION_INFO).sort(
    (a, b) => b.length - a.length
  );
  for (const key of regionKeys) {
    if (normalized.includes(key)) {
      const isCountry = [
        "france", "italy", "spain", "united states", "argentina",
        "chile", "australia", "new zealand", "portugal", "germany", "south africa",
      ].includes(key);
      return {
        term: key.split(" ").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "),
        info: REGION_INFO[key],
        type: isCountry ? "country" : "region",
      };
    }
  }

  // Try varietals
  const varietalKeys = Object.keys(VARIETAL_INFO).sort(
    (a, b) => b.length - a.length
  );
  for (const key of varietalKeys) {
    if (normalized.includes(key)) {
      return {
        term: key.split(" ").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "),
        info: VARIETAL_INFO[key],
        type: "varietal",
      };
    }
  }

  return null;
}

/**
 * Get top wines from a region/country/varietal, sorted by rating.
 */
export function getTopWinesForTerm(
  wines: Wine[],
  term: string,
  type: "region" | "country" | "varietal",
  limit: number = 3
): Wine[] {
  const normalized = term.toLowerCase();

  const filtered = wines.filter((w) => {
    if (type === "region") return w._region_lower.includes(normalized);
    if (type === "country") return w._country_lower.includes(normalized);
    if (type === "varietal") return w._varietal_lower.includes(normalized);
    return false;
  });

  // Sort by rating descending
  return filtered
    .sort((a, b) => (b.max_rating_score ?? 0) - (a.max_rating_score ?? 0))
    .slice(0, limit);
}
