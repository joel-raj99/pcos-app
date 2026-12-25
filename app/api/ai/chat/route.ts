import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  fetchPubMedArticles,
  fetchReferenceSummary,
  type LiveArticle,
  type LiveReferenceSummary,
} from "@/lib/live-health";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ProfileSummary {
  fullName?: string;
  age?: string;
  bmi?: string;
  bmiCategory?: string;
  periodsRegular?: string;
  cycleLengthDays?: string;
  missPeriods?: string;
  heavyBleeding?: string;
  painfulPeriods?: string;
  activePcosSymptoms?: string[];
  pcosCount?: number;
  dietType?: string;
  sugarIntake?: string;
  waterIntake?: string;
  foodCravings?: string;
  activityLevel?: string;
  dailySteps?: string;
  dailyMood?: string;
  stressLevel?: number;
  sleepDurationHours?: string;
  sleepQuality?: string;
  takingMedication?: string;
  medicationName?: string;
  planningPregnancy?: string;
  trackingScoreTotal?: number;
}

function buildSystemPrompt(
  profile: ProfileSummary,
  articles: LiveArticle[],
  reference: LiveReferenceSummary | null
): string {
  const sourceLines = articles
    .map(
      (a, idx) =>
        `[${idx + 1}] ${a.title} (${a.journal}, ${a.publishedDate}) — ${a.url}`
    )
    .join("\n");

  return [
    "You are Zenvyra AI, a warm, evidence-informed PCOS wellness and preventive health assistant.",
    "Personalize suggestions using the user's intake profile below and cite the live PubMed sources when relevant.",
    "Never diagnose disease or prescribe/change medication. Clearly encourage consulting a gynecologist/endocrinologist for medical decisions.",
    "Keep answers well-structured, concise, encouraging, and easy to scan (short paragraphs and bullet points).",
    "",
    `USER PROFILE: ${JSON.stringify(profile)}`,
    reference ? `\nREFERENCE (${reference.source}): ${reference.title} — ${reference.extract}` : "",
    sourceLines ? `\nLIVE PUBMED SOURCES:\n${sourceLines}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function callGemini(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: userMessage }] },
  ];

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function callOpenAI(
  systemPrompt: string,
  history: ChatMessage[],
  userMessage: string
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        model,
        temperature: 0.5,
        max_tokens: 700,
        messages: [
          { role: "system", content: systemPrompt },
          ...history.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          { role: "user", content: userMessage },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}

function buildSmartLocalReply(
  question: string,
  profile: ProfileSummary,
  articles: LiveArticle[],
  reference: LiveReferenceSummary | null
): string {
  const q = question.toLowerCase();
  const points: string[] = [];
  const name = profile.fullName ? `, ${profile.fullName.split(" ")[0]}` : "";

  if (/diet|food|eat|sugar|craving|meal|nutrition|water/.test(q)) {
    points.push(
      `**Nutrition focus:** Since your diet is **${profile.dietType || "not set yet"}** and sugar intake is **${profile.sugarIntake || "unspecified"}**, pairing complex carbs with protein/fiber helps steady blood sugar and lower PCOS cravings.`
    );
    if (profile.sugarIntake === "High" || profile.foodCravings) {
      points.push(
        `Because you noted ${profile.foodCravings ? `${profile.foodCravings.toLowerCase()} cravings` : "higher sugar intake"}, try a protein-rich breakfast within 1 hour of waking and keep roasted nuts, seeds, or Greek yogurt handy.`
      );
    }
    points.push(
      `**Hydration:** You recorded **${profile.waterIntake || "no daily water target yet"}**. Aim for steady sips (~2–2.5 L/day unless your doctor advises otherwise).`
    );
  } else if (/period|cycle|irregular|miss|spotting|pain|bleed/.test(q)) {
    points.push(
      `**Cycle snapshot:** Periods regularity: **${profile.periodsRegular || "not set"}**, average cycle: **${profile.cycleLengthDays ? `${profile.cycleLengthDays} days` : "not set"}**, missed periods: **${profile.missPeriods || "not set"}**.`
    );
    if (profile.painfulPeriods === "Yes" || profile.heavyBleeding === "Yes") {
      points.push(
        `You flagged **${profile.painfulPeriods === "Yes" ? "painful periods" : ""}${profile.painfulPeriods === "Yes" && profile.heavyBleeding === "Yes" ? " and " : ""}${profile.heavyBleeding === "Yes" ? "heavy bleeding" : ""}**. Warm compresses, gentle stretching, iron-rich foods, and discussing cycle patterns with a gynecologist are helpful next steps.`
      );
    }
  } else if (/sleep|stress|mood|anxi|tired|fatigue/.test(q)) {
    points.push(
      `**Rest & stress check:** You reported **${profile.sleepDurationHours ? `${profile.sleepDurationHours} hrs` : "unspecified"}** of sleep (${profile.sleepQuality || "quality unset"}), daily mood **${profile.dailyMood || "unset"}**, and stress level **${profile.stressLevel ? `${profile.stressLevel}/10` : "unset"}**.`
    );
    points.push(
      `Consistent sleep/wake times, 10 minutes of daylight after waking, and a screen-free wind-down can noticeably improve cortisol balance and daytime fatigue in PCOS.`
    );
  } else if (/weight|bmi|exercise|step|walk|workout|gym/.test(q)) {
    points.push(
      `**Body & movement:** Current BMI is **${profile.bmi ? `${profile.bmi} (${profile.bmiCategory || ""})` : "not calculated yet"}**, activity level **${profile.activityLevel || "unset"}**, daily steps **${profile.dailySteps || "unset"}**.`
    );
    points.push(
      `A 10–15 minute walk right after meals plus 2–3 strength sessions per week are widely studied for supporting insulin sensitivity in PCOS.`
    );
  } else if (/acne|hair|skin|hirsutism|bloat/.test(q)) {
    const active = profile.activePcosSymptoms?.length
      ? profile.activePcosSymptoms.slice(0, 5).join(", ")
      : "none selected yet";
    points.push(
      `**Symptom context:** Your active PCOS symptoms include **${active}**. Skin and hair symptoms often link closely with androgen balance, insulin response, sleep, and stress.`
    );
    points.push(
      `Tracking severity monthly (0–5) helps your dermatologist or gynecologist evaluate whether targeted treatments are working.`
    );
  } else if (/doctor|test|lab|medic|treat|diagnos|report|pregnan|fertil/.test(q)) {
    points.push(
      `**Preparing for your visit:** Bring your active symptom list (${profile.pcosCount ?? 0}/12 noted), cycle dates, and current medication (${profile.takingMedication === "Yes" ? profile.medicationName || "listed" : "none recorded"}).`
    );
    if (profile.planningPregnancy === "Yes") {
      points.push(
        `Since you noted planning pregnancy, ask your doctor about ovulation tracking, prenatal nutrients (like folic acid), and timely fertility evaluation.`
      );
    }
    points.push(
      `Common lab panels doctors discuss for PCOS include fasting glucose/HbA1c, insulin, lipid profile, thyroid (TSH), and androgen/hormone markers.`
    );
  } else {
    const active = profile.activePcosSymptoms?.length
      ? profile.activePcosSymptoms.slice(0, 5).join(", ")
      : "none recorded yet";
    points.push(
      `Based on your profile — **BMI:** ${profile.bmi || "—"}, **Cycle:** ${profile.periodsRegular || "—"} (${profile.cycleLengthDays ? `${profile.cycleLengthDays} days` : "—"}), **Active symptoms:** ${active}, **Stress:** ${profile.stressLevel ? `${profile.stressLevel}/10` : "—"}, **Score:** ${profile.trackingScoreTotal ?? 0}/45.`
    );
    points.push(
      `Ask me specifically about **diet & sugar cravings**, **irregular periods**, **sleep & stress**, **exercise & BMI**, **acne & hair fall**, or **questions to ask your doctor**.`
    );
  }

  const lines = [
    `Here is a personalized summary for you${name}:`,
    "",
    ...points.map((p) => `- ${p}`),
  ];

  if (reference) {
    lines.push(
      "",
      `**Quick live reference (${reference.title}):** ${reference.extract}`
    );
  }

  if (articles.length > 0) {
    lines.push("", `I also pulled **${articles.length} live PubMed research ${articles.length === 1 ? "study" : "studies"}** related to your question — see the citation cards below.`);
  }

  lines.push(
    "",
    `*Note: Zenvyra AI provides educational wellness insights from your local profile and live medical literature — not a medical diagnosis.*`
  );

  return lines.join("\n");
}

function buildSearchTopicFromQuestion(
  question: string,
  profile: ProfileSummary
): string {
  const cleaned = question.replace(/[^\w\s]/g, " ").trim();
  const topSymptom = profile.activePcosSymptoms?.[0] || "";
  if (/diet|food|eat|sugar|craving|nutrition/.test(cleaned.toLowerCase())) {
    return "PCOS diet nutrition insulin";
  }
  if (/sleep|stress|mood|anxi|fatigue/.test(cleaned.toLowerCase())) {
    return "PCOS sleep stress mental health";
  }
  if (/period|cycle|bleed|pain|irregular/.test(cleaned.toLowerCase())) {
    return "PCOS menstrual irregularity";
  }
  if (/acne|hair|hirsutism|skin/.test(cleaned.toLowerCase())) {
    return "PCOS acne hirsutism hair loss";
  }
  if (/exercise|step|weight|bmi|walk/.test(cleaned.toLowerCase())) {
    return "PCOS exercise weight management";
  }
  if (/fertility|pregnan|ovulat/.test(cleaned.toLowerCase())) {
    return "PCOS fertility ovulation";
  }
  if (topSymptom) return `PCOS ${topSymptom}`;
  return cleaned.slice(0, 60) || "PCOS management";
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let body: {
    message?: unknown;
    profile?: ProfileSummary;
    history?: ChatMessage[];
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 1200) : "";
  if (!message) {
    return NextResponse.json(
      { error: "Please enter a question." },
      { status: 400 }
    );
  }

  const profile: ProfileSummary = body.profile ?? { fullName: user.fullName };
  const history: ChatMessage[] = Array.isArray(body.history)
    ? body.history.filter(
        (m): m is ChatMessage =>
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string"
      )
    : [];

  const searchTopic = buildSearchTopicFromQuestion(message, profile);
  const [articles, reference] = await Promise.all([
    fetchPubMedArticles(searchTopic, 3),
    fetchReferenceSummary(message),
  ]);

  const systemPrompt = buildSystemPrompt(profile, articles, reference);

  let mode: "gemini" | "openai" | "live-research" = "live-research";
  let reply = await callGemini(systemPrompt, history, message);
  if (reply) {
    mode = "gemini";
  } else {
    reply = await callOpenAI(systemPrompt, history, message);
    if (reply) {
      mode = "openai";
    } else {
      reply = buildSmartLocalReply(message, profile, articles, reference);
    }
  }

  return NextResponse.json(
    {
      reply,
      mode,
      searchTopic,
      reference,
      sources: articles,
      generatedAt: new Date().toISOString(),
    },
    { status: 200 }
  );
}
