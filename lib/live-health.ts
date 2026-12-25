export interface LiveArticle {
  id: string;
  title: string;
  journal: string;
  publishedDate: string;
  authors: string;
  url: string;
  source: "PubMed";
  topic: string;
}

export interface LiveReferenceSummary {
  title: string;
  extract: string;
  url: string;
  source: "Wikipedia";
}

interface PubMedSearchResponse {
  esearchresult?: {
    idlist?: string[];
  };
}

interface PubMedSummaryAuthor {
  name?: string;
}

interface PubMedSummaryItem {
  uid?: string;
  title?: string;
  source?: string;
  fulljournalname?: string;
  pubdate?: string;
  authors?: PubMedSummaryAuthor[];
}

interface PubMedSummaryResponse {
  result?: Record<string, PubMedSummaryItem | string[]>;
}

const PUBMED_BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

function cleanQuery(raw: string): string {
  return raw.replace(/[^\w\s-]/g, " ").trim().slice(0, 80);
}

export async function fetchPubMedArticles(
  topic: string,
  limit = 6
): Promise<LiveArticle[]> {
  const safeTopic = cleanQuery(topic) || "polycystic ovary syndrome management";
  const query = safeTopic.toLowerCase().includes("pcos") ||
    safeTopic.toLowerCase().includes("polycystic")
    ? safeTopic
    : `PCOS ${safeTopic}`;

  try {
    const searchUrl = new URL(`${PUBMED_BASE}/esearch.fcgi`);
    searchUrl.searchParams.set("db", "pubmed");
    searchUrl.searchParams.set("term", `${query} AND (humans[mh])`);
    searchUrl.searchParams.set("retmode", "json");
    searchUrl.searchParams.set("sort", "pub_date");
    searchUrl.searchParams.set("retmax", String(Math.min(Math.max(limit, 1), 10)));

    const searchRes = await fetch(searchUrl.toString(), {
      signal: AbortSignal.timeout(5500),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!searchRes.ok) return [];

    const searchData = (await searchRes.json()) as PubMedSearchResponse;
    const ids = searchData.esearchresult?.idlist ?? [];
    if (ids.length === 0) return [];

    const sumUrl = new URL(`${PUBMED_BASE}/esummary.fcgi`);
    sumUrl.searchParams.set("db", "pubmed");
    sumUrl.searchParams.set("id", ids.join(","));
    sumUrl.searchParams.set("retmode", "json");

    const sumRes = await fetch(sumUrl.toString(), {
      signal: AbortSignal.timeout(5500),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!sumRes.ok) return [];

    const sumData = (await sumRes.json()) as PubMedSummaryResponse;
    const result = sumData.result;
    if (!result) return [];

    const articles: LiveArticle[] = [];
    for (const id of ids) {
      const entry = result[id];
      if (!entry || Array.isArray(entry) || !entry.title) continue;
      const authorNames = (entry.authors ?? [])
        .slice(0, 3)
        .map((a) => a.name)
        .filter(Boolean)
        .join(", ");

      articles.push({
        id,
        title: entry.title.replace(/\.$/, ""),
        journal: entry.fulljournalname || entry.source || "PubMed Journal",
        publishedDate: entry.pubdate || "Recent",
        authors: authorNames || "Clinical research group",
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        source: "PubMed",
        topic: safeTopic,
      });
    }
    return articles;
  } catch {
    return [];
  }
}

const WIKI_TOPIC_MAP: Array<{ match: RegExp; page: string }> = [
  { match: /insulin|sugar|diet|carb|gi|glycemic|nutrition/i, page: "Insulin_resistance" },
  { match: /acne|skin|oily/i, page: "Acne" },
  { match: /hair|hirsutism|facial hair|alopecia/i, page: "Hirsutism" },
  { match: /sleep|insomnia|tired|fatigue/i, page: "Sleep_hygiene" },
  { match: /stress|anxiety|mood|mental/i, page: "Psychological_stress" },
  { match: /fertility|pregnan|ovulat|conceive/i, page: "Ovulation" },
  { match: /metformin/i, page: "Metformin" },
  { match: /inositol/i, page: "Inositol" },
  { match: /bmi|weight|waist/i, page: "Body_mass_index" },
];

export async function fetchReferenceSummary(
  text: string
): Promise<LiveReferenceSummary | null> {
  const matched = WIKI_TOPIC_MAP.find((item) => item.match.test(text));
  const pageTitle = matched?.page ?? "Polycystic_ovary_syndrome";

  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        pageTitle
      )}`,
      {
        signal: AbortSignal.timeout(4500),
        headers: {
          Accept: "application/json",
          "User-Agent": "ZenvyraHealthApp/1.0 (educational PCOS assistant)",
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as {
      title?: string;
      extract?: string;
      content_urls?: { desktop?: { page?: string } };
    };
    if (!data.title || !data.extract) return null;

    return {
      title: data.title,
      extract:
        data.extract.length > 360
          ? `${data.extract.slice(0, 357).trimEnd()}…`
          : data.extract,
      url:
        data.content_urls?.desktop?.page ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle)}`,
      source: "Wikipedia",
    };
  } catch {
    return null;
  }
}
