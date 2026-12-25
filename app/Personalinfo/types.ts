export type YesNo = "Yes" | "No" | "";
export type YesNoSometimes = "Yes" | "No" | "Sometimes" | "";
export type FreqLevel = "Never" | "Sometimes" | "Frequently" | "";
export type PcosSeverity = "Mild" | "Moderate" | "Severe" | "";
export type PcosFrequency = "Rarely" | "Sometimes" | "Frequently" | "";

export interface PcosSymptomEntry {
  present: YesNo;
  severity: PcosSeverity;
  frequency: PcosFrequency;
  duration: string;
}

export const PCOS_SYMPTOMS = [
  { key: "irregularPeriods", label: "Irregular periods" },
  { key: "hirsutism", label: "Excess facial hair (hirsutism)" },
  { key: "acneOilySkin", label: "Acne and oily skin" },
  { key: "hairThinning", label: "Hair thinning or hair loss" },
  { key: "weightGain", label: "Weight gain" },
  { key: "difficultyLosingWeight", label: "Difficulty losing weight" },
  { key: "darkSkinPatches", label: "Dark patches of skin (acanthosis nigricans)" },
  { key: "skinTags", label: "Skin tags" },
  { key: "bloating", label: "Bloating" },
  { key: "fatigue", label: "Fatigue" },
  { key: "moodChanges", label: "Mood changes" },
  { key: "sleepDifficulties", label: "Sleep difficulties" },
] as const;

export type PcosSymptomKey = (typeof PCOS_SYMPTOMS)[number]["key"];

export const TRACKING_SYMPTOMS = [
  {
    key: "acne",
    label: "Acne",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on Acne & oily skin",
  },
  {
    key: "hairFall",
    label: "Hair fall",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on Hair thinning / hair loss",
  },
  {
    key: "bloating",
    label: "Bloating",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on PCOS bloating symptom",
  },
  {
    key: "abdominalPain",
    label: "Abdominal pain",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on period pain & bleeding",
  },
  {
    key: "fatigue",
    label: "Fatigue",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on PCOS fatigue & daytime tiredness",
  },
  {
    key: "moodChanges",
    label: "Mood changes",
    scaleHint: "0 = None · 5 = Severe",
    sourceLabel: "Based on mood changes & daily mood",
  },
  {
    key: "foodCravings",
    label: "Food cravings",
    scaleHint: "0 = None · 5 = Intense",
    sourceLabel: "Based on sugar intake, cravings & emotional eating",
  },
  {
    key: "stress",
    label: "Stress",
    scaleHint: "0 = None · 5 = Extreme",
    sourceLabel: "Mapped from stress level (1–10)",
  },
  {
    key: "sleepQuality",
    label: "Sleep quality",
    scaleHint: "0 = Very poor · 5 = Excellent",
    sourceLabel: "Based on sleep quality & falling asleep",
  },
] as const;

export type TrackingSymptomKey = (typeof TRACKING_SYMPTOMS)[number]["key"];

export interface HealthProfileData {
  personal: {
    fullName: string;
    dateOfBirth: string;
    age: string;
    height: string;
    weight: string;
    city: string;
    email: string;
    mobileNumber: string;
    preferredLanguage: string;
    maritalStatus: string;
    occupation: string;
  };
  menstrual: {
    periodsRegular: YesNoSometimes;
    cycleLengthDays: string;
    periodDurationDays: string;
    lastPeriodDate: string;
    missPeriods: FreqLevel;
    heavyBleeding: YesNo;
    painfulPeriods: YesNo;
    spotting: YesNo;
  };
  pcos: Record<PcosSymptomKey, PcosSymptomEntry>;
  body: {
    currentWeight: string;
    height: string;
    bmi: string;
    waistCm: string;
    hipCm: string;
    weightChanges: string;
    dailySteps: string;
    exerciseDuration: string;
    activityLevel: string;
    bloodPressure: string;
  };
  nutrition: {
    dietType: "Vegetarian" | "Non-vegetarian" | "Vegan" | "";
    breakfastFood: string;
    breakfastTime: string;
    lunchFood: string;
    lunchTime: string;
    dinnerFood: string;
    dinnerTime: string;
    snacks: string;
    waterIntake: string;
    sugarIntake: "Low" | "Medium" | "High" | "";
    foodCravings: "Sweet" | "Salty" | "Other" | "";
    foodCravingsOther: string;
    dairyIntake: YesNo;
    foodAllergies: string;
  };
  mentalSleep: {
    dailyMood: string;
    stressLevel: number;
    anxietySymptoms: string;
    anxietyDetails: string;
    sleepDurationHours: string;
    sleepQuality: string;
    difficultyFallingAsleep: FreqLevel;
    daytimeTiredness: FreqLevel;
    emotionalEating: FreqLevel;
  };
  medication: {
    takingMedication: YesNo;
    medicationName: string;
    dosage: string;
    frequency: string;
    startDate: string;
    prescribingDoctor: string;
    sideEffects: string;
    missedReminders: YesNo;
  };
  fertility: {
    planningPregnancy: "Yes" | "No" | "Unsure" | "";
    tryingToConceive: YesNo;
    fertilityDifficulties: "Yes" | "No" | "Not applicable" | "";
    consultedSpecialist: YesNo;
    previousPregnancies: YesNo;
    trackingOvulation: YesNo;
    usingFertilityTreatment: YesNo;
  };
  symptomScale: Record<TrackingSymptomKey, number>;
  updatedAt: string;
}

export const STEP_META = [
  { id: 0, short: "Personal", title: "Personal information", subtitle: "Basic profile details to personalize your Zenvyra health workspace." },
  { id: 1, short: "Menstrual", title: "Menstrual symptoms", subtitle: "Share your cycle regularity, duration, and bleeding patterns." },
  { id: 2, short: "PCOS", title: "Common PCOS symptoms", subtitle: "Indicate whether you experience each symptom, plus severity and duration." },
  { id: 3, short: "Body", title: "Body & activity metrics", subtitle: "Track measurements, automatic BMI, and daily movement." },
  { id: 4, short: "Nutrition", title: "Food and nutrition", subtitle: "Record your diet type, meal timing, water intake, and cravings." },
  { id: 5, short: "Mental & Sleep", title: "Mental health and sleep tracking", subtitle: "Understand mood, stress, anxiety, and restorative sleep." },
  { id: 6, short: "Medication", title: "Medication and treatment tracking", subtitle: "Keep a clear record of current prescriptions and reminders." },
  { id: 7, short: "Fertility", title: "Fertility and reproductive health", subtitle: "Optional context about pregnancy plans and reproductive care." },
  { id: 8, short: "Score", title: "Symptom tracking scale (0–5)", subtitle: "Points are calculated automatically from your previous answers. You can fine-tune any score." },
] as const;

function emptyPcosEntry(): PcosSymptomEntry {
  return { present: "", severity: "", frequency: "", duration: "" };
}

export function createInitialHealthProfile(prefill?: {
  fullName?: string;
  email?: string;
}): HealthProfileData {
  const pcos = {} as Record<PcosSymptomKey, PcosSymptomEntry>;
  for (const s of PCOS_SYMPTOMS) {
    pcos[s.key] = emptyPcosEntry();
  }

  return {
    personal: {
      fullName: prefill?.fullName ?? "",
      dateOfBirth: "",
      age: "",
      height: "",
      weight: "",
      city: "",
      email: prefill?.email ?? "",
      mobileNumber: "",
      preferredLanguage: "English",
      maritalStatus: "",
      occupation: "",
    },
    menstrual: {
      periodsRegular: "",
      cycleLengthDays: "",
      periodDurationDays: "",
      lastPeriodDate: "",
      missPeriods: "",
      heavyBleeding: "",
      painfulPeriods: "",
      spotting: "",
    },
    pcos,
    body: {
      currentWeight: "",
      height: "",
      bmi: "",
      waistCm: "",
      hipCm: "",
      weightChanges: "",
      dailySteps: "",
      exerciseDuration: "",
      activityLevel: "",
      bloodPressure: "",
    },
    nutrition: {
      dietType: "",
      breakfastFood: "",
      breakfastTime: "",
      lunchFood: "",
      lunchTime: "",
      dinnerFood: "",
      dinnerTime: "",
      snacks: "",
      waterIntake: "",
      sugarIntake: "",
      foodCravings: "",
      foodCravingsOther: "",
      dairyIntake: "",
      foodAllergies: "",
    },
    mentalSleep: {
      dailyMood: "",
      stressLevel: 5,
      anxietySymptoms: "",
      anxietyDetails: "",
      sleepDurationHours: "",
      sleepQuality: "",
      difficultyFallingAsleep: "",
      daytimeTiredness: "",
      emotionalEating: "",
    },
    medication: {
      takingMedication: "",
      medicationName: "",
      dosage: "",
      frequency: "",
      startDate: "",
      prescribingDoctor: "",
      sideEffects: "",
      missedReminders: "",
    },
    fertility: {
      planningPregnancy: "",
      tryingToConceive: "",
      fertilityDifficulties: "",
      consultedSpecialist: "",
      previousPregnancies: "",
      trackingOvulation: "",
      usingFertilityTreatment: "",
    },
    symptomScale: {
      acne: 0,
      hairFall: 0,
      bloating: 0,
      abdominalPain: 0,
      fatigue: 0,
      moodChanges: 0,
      foodCravings: 0,
      stress: 2,
      sleepQuality: 3,
    },
    updatedAt: "",
  };
}

export function calculateAgeFromDob(dob: string): string {
  if (!dob) return "";
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? String(age) : "";
}

export function calculateBmi(
  weightKgRaw: string,
  heightCmRaw: string
): { value: string; category: string } {
  const weight = Number.parseFloat(weightKgRaw);
  const heightCm = Number.parseFloat(heightCmRaw);
  if (!Number.isFinite(weight) || !Number.isFinite(heightCm) || weight <= 0 || heightCm <= 0) {
    return { value: "", category: "" };
  }
  const heightM = heightCm / 100;
  const bmi = weight / (heightM * heightM);
  if (!Number.isFinite(bmi) || bmi <= 0) return { value: "", category: "" };

  let category = "Healthy range";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Healthy range";
  else if (bmi < 30) category = "Overweight";
  else category = "Obese";

  return { value: bmi.toFixed(1), category };
}

function clamp05(n: number): number {
  return Math.max(0, Math.min(5, Math.round(n)));
}

function scorePcosEntry(entry: PcosSymptomEntry): number {
  if (entry.present !== "Yes") return 0;
  let score = 2;
  if (entry.severity === "Mild") score = 2;
  else if (entry.severity === "Moderate") score = 3;
  else if (entry.severity === "Severe") score = 4;

  if (entry.frequency === "Rarely") score -= 1;
  else if (entry.frequency === "Frequently") score += 1;

  return clamp05(score);
}

export function calculateTrackingScores(
  data: HealthProfileData
): Record<TrackingSymptomKey, number> {
  const acne = scorePcosEntry(data.pcos.acneOilySkin);
  const hairFall = scorePcosEntry(data.pcos.hairThinning);
  const bloating = scorePcosEntry(data.pcos.bloating);

  let abdominalPain = 0;
  if (data.menstrual.painfulPeriods === "Yes") abdominalPain += 3;
  if (data.menstrual.heavyBleeding === "Yes") abdominalPain += 1;
  if (data.menstrual.spotting === "Yes") abdominalPain += 1;
  abdominalPain = clamp05(abdominalPain);

  const pcosFatigue = scorePcosEntry(data.pcos.fatigue);
  const daytimeScore =
    data.mentalSleep.daytimeTiredness === "Frequently"
      ? 4
      : data.mentalSleep.daytimeTiredness === "Sometimes"
      ? 2
      : 0;
  const fatigue = clamp05(Math.max(pcosFatigue, daytimeScore));

  const pcosMood = scorePcosEntry(data.pcos.moodChanges);
  const moodBoost = ["Low", "Anxious", "Irritable"].includes(
    data.mentalSleep.dailyMood
  )
    ? 3
    : data.mentalSleep.dailyMood === "Neutral"
    ? 1
    : 0;
  const moodChanges = clamp05(Math.max(pcosMood, moodBoost));

  let foodCravings =
    data.nutrition.sugarIntake === "High"
      ? 4
      : data.nutrition.sugarIntake === "Medium"
      ? 2
      : data.nutrition.sugarIntake === "Low"
      ? 1
      : 0;
  if (data.nutrition.foodCravings) foodCravings += 1;
  if (data.mentalSleep.emotionalEating === "Frequently") foodCravings += 1;
  foodCravings = clamp05(foodCravings);

  const stress = clamp05(((data.mentalSleep.stressLevel - 1) / 9) * 5);

  const sleepMap: Record<string, number> = {
    Poor: 1,
    Fair: 2,
    Good: 3,
    "Very good": 4,
    Excellent: 5,
  };
  let sleepQuality = sleepMap[data.mentalSleep.sleepQuality] ?? 3;
  if (data.mentalSleep.difficultyFallingAsleep === "Frequently") {
    sleepQuality -= 1;
  }
  if (data.pcos.sleepDifficulties.present === "Yes") {
    sleepQuality -= 1;
  }
  sleepQuality = clamp05(sleepQuality);

  return {
    acne,
    hairFall,
    bloating,
    abdominalPain,
    fatigue,
    moodChanges,
    foodCravings,
    stress,
    sleepQuality,
  };
}
