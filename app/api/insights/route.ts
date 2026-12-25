import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { fetchPubMedArticles, fetchReferenceSummary } from "@/lib/live-health";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const topic = searchParams.get("topic")?.trim() || "PCOS lifestyle nutrition";
  const limitRaw = Number(searchParams.get("limit") || 6);
  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(Math.round(limitRaw), 1), 8)
    : 6;

  const [articles, reference] = await Promise.all([
    fetchPubMedArticles(topic, limit),
    fetchReferenceSummary(topic),
  ]);

  return NextResponse.json(
    {
      topic,
      fetchedAt: new Date().toISOString(),
      online: articles.length > 0 || reference !== null,
      reference,
      articles,
    },
    { status: 200 }
  );
}
