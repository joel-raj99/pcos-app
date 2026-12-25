import {
  calculateBmi,
  PCOS_SYMPTOMS,
  TRACKING_SYMPTOMS,
  type HealthProfileData,
} from "../Personalinfo/types";

export interface RiskEstimate {
  score: number; // 0-100 screening indicator (not a diagnosis)
  level: "Low" | "Moderate" | "Elevated" | "High";
  factors: string[];
  badgeClass: string;
}

export interface CyclePrediction {
  lastPeriodLabel: string;
  nextPeriodLabel: string;
  daysUntilNext: number | null;
  cycleDay: number | null;
  status: string;
}

export interface PersonalizedSuggestion {
  category: string;
  title: string;
  detail: string;
  priority: "High" | "Medium" | "Habit";
}

export function estimatePcosRisk(profile: HealthProfileData): RiskEstimate {
  let score = 0;
  const factors: string[] = [];

  if (profile.menstrual.periodsRegular === "No") {
    score += 22;
    factors.push("Irregular menstrual cycles");
  } else if (profile.menstrual.periodsRegular === "Sometimes") {
    score += 12;
    factors.push("Occasionally irregular cycles");
  }

  if (profile.menstrual.missPeriods === "Frequently") {
    score += 16;
    factors.push("Frequently missed periods");
  } else if (profile.menstrual.missPeriods === "Sometimes") {
    score += 8;
    factors.push("Sometimes missed periods");
  }

  const cycleLen = Number.parseInt(profile.menstrual.cycleLengthDays, 10);
  if (Number.isFinite(cycleLen) && (cycleLen > 35 || cycleLen < 21)) {
    score += 10;
    factors.push(`Cycle length outside 21–35 days (${cycleLen}d)`);
  }

  const activePcos = PCOS_SYMPTOMS.filter(
    (s) => profile.pcos[s.key].present === "Yes"
  );
  if (activePcos.length > 0) {
    score += Math.min(34, activePcos.length * 4);
    factors.push(`${activePcos.length} of 12 PCOS-linked symptoms noted`);
  }

  const severeCount = activePcos.filter(
    (s) => profile.pcos[s.key].severity === "Severe"
  ).length;
  if (severeCount > 0) {
    score += Math.min(10, severeCount * 4);
    factors.push(`${severeCount} severe symptom${severeCount > 1 ? "s" : ""}`);
  }

  const bmi = Number.parseFloat(
    calculateBmi(
      profile.body.currentWeight || profile.personal.weight,
      profile.body.height || profile.personal.height
    ).value
  );
  if (Number.isFinite(bmi) && bmi >= 25) {
    score += bmi >= 30 ? 8 : 4;
    factors.push(`Elevated BMI (${bmi.toFixed(1)})`);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  if (score >= 65) {
    return {
      score,
      level: "High",
      factors: factors.slice(0, 4),
      badgeClass: "bg-[#9D174D] text-white",
    };
  }
  if (score >= 42) {
    return {
      score,
      level: "Elevated",
      factors: factors.slice(0, 4),
      badgeClass: "bg-[#DB2777] text-white",
    };
  }
  if (score >= 20) {
    return {
      score,
      level: "Moderate",
      factors: factors.slice(0, 4),
      badgeClass: "bg-[#F9A8D4] text-[#5C1030]",
    };
  }
  return {
    score,
    level: "Low",
    factors: factors.length > 0 ? factors.slice(0, 4) : ["No elevated risk markers entered"],
    badgeClass: "bg-[#FCE7F3] text-[#9D174D]",
  };
}

export function predictNextCycle(profile: HealthProfileData): CyclePrediction {
  const lastRaw = profile.menstrual.lastPeriodDate;
  const cycleDays = Number.parseInt(profile.menstrual.cycleLengthDays, 10) || 28;

  if (!lastRaw) {
    return {
      lastPeriodLabel: "Not entered",
      nextPeriodLabel: "Add last period date",
      daysUntilNext: null,
      cycleDay: null,
      status: "Waiting for cycle date",
    };
  }

  const lastDate = new Date(`${lastRaw}T00:00:00`);
  if (Number.isNaN(lastDate.getTime())) {
    return {
      lastPeriodLabel: "Invalid date",
      nextPeriodLabel: "—",
      daysUntilNext: null,
      cycleDay: null,
      status: "Check date format",
    };
  }

  const nextDate = new Date(lastDate);
  nextDate.setDate(lastDate.getDate() + cycleDays);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDaysFromLast = Math.floor(
    (today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  const daysUntilNext = Math.ceil(
    (nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  let status = "Upcoming cycle";
  if (daysUntilNext < 0) status = `${Math.abs(daysUntilNext)}d past estimated date`;
  else if (daysUntilNext === 0) status = "Estimated start today";
  else if (daysUntilNext <= 5) status = "Approaching soon";
  else status = `On track · ${cycleDays}-day cycle`;

  return {
    lastPeriodLabel: fmt(lastDate),
    nextPeriodLabel: fmt(nextDate),
    daysUntilNext,
    cycleDay: diffDaysFromLast >= 0 ? diffDaysFromLast + 1 : null,
    status,
  };
}

export function buildPersonalizedSuggestions(
  profile: HealthProfileData
): PersonalizedSuggestion[] {
  const list: PersonalizedSuggestion[] = [];

  if (
    profile.menstrual.periodsRegular === "No" ||
    profile.menstrual.missPeriods === "Frequently"
  ) {
    list.push({
      category: "Cycle Care",
      title: "Schedule a hormone & cycle review",
      detail:
        "You reported irregular or frequently missed periods. Bring your last 3 cycle dates to discuss thyroid, prolactin, and androgen screening.",
      priority: "High",
    });
  }

  if (profile.nutrition.sugarIntake === "High" || profile.nutrition.foodCravings) {
    list.push({
      category: "Nutrition",
      title: "Steady blood sugar with protein-first meals",
      detail: `Pair complex carbs with protein/fiber to calm ${
        profile.nutrition.foodCravings
          ? `${profile.nutrition.foodCravings.toLowerCase()} cravings`
          : "mid-day sugar dips"
      }.`,
      priority: profile.nutrition.sugarIntake === "High" ? "High" : "Medium",
    });
  }

  if (profile.mentalSleep.stressLevel >= 7) {
    list.push({
      category: "Stress",
      title: "Lower cortisol peaks gently",
      detail: `Your stress level is ${profile.mentalSleep.stressLevel}/10. Try 5 minutes of slow breathing before meals or bed and shorter caffeine windows.`,
      priority: "High",
    });
  }

  const sleepHrs = Number.parseFloat(profile.mentalSleep.sleepDurationHours);
  if (
    profile.mentalSleep.sleepQuality === "Poor" ||
    profile.mentalSleep.sleepQuality === "Fair" ||
    (Number.isFinite(sleepHrs) && sleepHrs < 7)
  ) {
    list.push({
      category: "Sleep",
      title: "Aim for 7–8 restorative hours",
      detail:
        "Consistent sleep timing supports insulin sensitivity, energy levels, and mood regulation.",
      priority: "Medium",
    });
  }

  const steps = Number.parseInt(profile.body.dailySteps, 10);
  if (
    profile.body.activityLevel === "Sedentary" ||
    (Number.isFinite(steps) && steps < 6000)
  ) {
    list.push({
      category: "Movement",
      title: "Add 10-minute post-meal walks",
      detail:
        "Gentle walking after lunch or dinner helps smooth post-meal glucose spikes and boosts daily step count.",
      priority: "Habit",
    });
  }

  if (
    profile.pcos.acneOilySkin.present === "Yes" ||
    profile.pcos.hairThinning.present === "Yes"
  ) {
    list.push({
      category: "Symptoms",
      title: "Track skin & hair shifts monthly",
      detail:
        "Log severity (0–5) across two cycles so your dermatologist or gynecologist can see response to nutrition or treatment.",
      priority: "Medium",
    });
  }

  if (profile.medication.takingMedication === "Yes") {
    list.push({
      category: "Medication",
      title: "Review side effects & refill schedule",
      detail: `Keep notes on ${
        profile.medication.medicationName || "your current medication"
      } alongside any side effects for your prescribing doctor.`,
      priority: "Habit",
    });
  }

  if (list.length === 0) {
    list.push(
      {
        category: "Habit",
        title: "Keep tracking weekly symptoms",
        detail:
          "Consistent cycle, mood, and meal logs give Zenvyra AI better context for personalized insights.",
        priority: "Habit",
      },
      {
        category: "Nutrition",
        title: "Maintain balanced fiber & hydration",
        detail:
          "Whole grains, leafy greens, healthy fats, and steady water intake support hormonal balance.",
        priority: "Habit",
      }
    );
  }

  return list.slice(0, 6);
}

export function getSuggestedSearchTopic(profile: HealthProfileData): string {
  const active = PCOS_SYMPTOMS.find((s) => profile.pcos[s.key].present === "Yes");
  if (profile.fertility.planningPregnancy === "Yes") {
    return "PCOS fertility ovulation";
  }
  if (active) {
    return `PCOS ${active.label.split("(")[0].trim()}`;
  }
  if (profile.nutrition.sugarIntake === "High") {
    return "PCOS insulin resistance diet";
  }
  return "PCOS lifestyle management";
}

export function summarizeProfileForAi(profile: HealthProfileData) {
  const bmi = calculateBmi(
    profile.body.currentWeight || profile.personal.weight,
    profile.body.height || profile.personal.height
  );
  const activeSymptoms = PCOS_SYMPTOMS.filter(
    (s) => profile.pcos[s.key].present === "Yes"
  ).map((s) => s.label);
  const totalScore = TRACKING_SYMPTOMS.reduce(
    (sum, s) => sum + (profile.symptomScale[s.key] ?? 0),
    0
  );

  return {
    fullName: profile.personal.fullName,
    age: profile.personal.age,
    bmi: bmi.value,
    bmiCategory: bmi.category,
    periodsRegular: profile.menstrual.periodsRegular,
    cycleLengthDays: profile.menstrual.cycleLengthDays,
    missPeriods: profile.menstrual.missPeriods,
    heavyBleeding: profile.menstrual.heavyBleeding,
    painfulPeriods: profile.menstrual.painfulPeriods,
    activePcosSymptoms: activeSymptoms,
    pcosCount: activeSymptoms.length,
    dietType: profile.nutrition.dietType,
    sugarIntake: profile.nutrition.sugarIntake,
    waterIntake: profile.nutrition.waterIntake,
    foodCravings: profile.nutrition.foodCravings,
    activityLevel: profile.body.activityLevel,
    dailySteps: profile.body.dailySteps,
    dailyMood: profile.mentalSleep.dailyMood,
    stressLevel: profile.mentalSleep.stressLevel,
    sleepDurationHours: profile.mentalSleep.sleepDurationHours,
    sleepQuality: profile.mentalSleep.sleepQuality,
    takingMedication: profile.medication.takingMedication,
    medicationName: profile.medication.medicationName,
    planningPregnancy: profile.fertility.planningPregnancy,
    trackingScoreTotal: totalScore,
  };
}
