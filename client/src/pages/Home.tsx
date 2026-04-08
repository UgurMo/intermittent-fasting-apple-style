/*
Design reminder: Neo-Apple Editorial Calm.
Mobile-first wellness interface met asymmetrische compositie, glasachtige panelen,
royale witruimte, 24-uurs tijdnotatie en rustige premium typografie.
*/
import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarClock,
  Clock3,
  Gauge,
  MoonStar,
  Sparkles,
  Target,
  TimerReset,
  Waves,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type FastingMode = "16:8" | "18:6" | "20:4" | "24" | "36" | "72";
type DayKey =
  | "maandag"
  | "dinsdag"
  | "woensdag"
  | "donderdag"
  | "vrijdag"
  | "zaterdag"
  | "zondag";

type DayPlan = {
  dayKey: DayKey;
  label: string;
  mode: FastingMode;
  startTime: string;
};

type SavedState = {
  currentWeight: string;
  targetWeight: string;
  bulkMode: FastingMode;
  bulkTime: string;
  plans: DayPlan[];
};

type FastingPreset = {
  mode: FastingMode;
  fastHours: number;
  eatingHours: number;
  title: string;
  subtitle: string;
};

type Occurrence = {
  dayLabel: string;
  mode: FastingMode;
  startTime: string;
  start: Date;
  fastEnd: Date;
  eatingEnd: Date;
  fastHours: number;
  eatingHours: number;
};

const STORAGE_KEY = "intermittent-fasting-apple-style-v1";
const HERO_IMAGE_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663503766255/EpY4pWWaXA3BmJ2QgWqCHJ/fasting-hero-editorial-calm-SXfWZacktmJgRhxhQT5PN5.webp";

const FASTING_OPTIONS: FastingPreset[] = [
  {
    mode: "16:8",
    fastHours: 16,
    eatingHours: 8,
    title: "16:8",
    subtitle: "Gebalanceerd dagelijks ritme",
  },
  {
    mode: "18:6",
    fastHours: 18,
    eatingHours: 6,
    title: "18:6",
    subtitle: "Strakker venster met meer focus",
  },
  {
    mode: "20:4",
    fastHours: 20,
    eatingHours: 4,
    title: "20:4",
    subtitle: "Compact eetvenster",
  },
  {
    mode: "24",
    fastHours: 24,
    eatingHours: 0,
    title: "24 uur",
    subtitle: "Eéndaagse fast",
  },
  {
    mode: "36",
    fastHours: 36,
    eatingHours: 0,
    title: "36 uur",
    subtitle: "Verdiepte herstelperiode",
  },
  {
    mode: "72",
    fastHours: 72,
    eatingHours: 0,
    title: "72 uur",
    subtitle: "Meerdaagse planning",
  },
];

const DAY_ORDER: Array<{ key: DayKey; label: string }> = [
  { key: "maandag", label: "Maandag" },
  { key: "dinsdag", label: "Dinsdag" },
  { key: "woensdag", label: "Woensdag" },
  { key: "donderdag", label: "Donderdag" },
  { key: "vrijdag", label: "Vrijdag" },
  { key: "zaterdag", label: "Zaterdag" },
  { key: "zondag", label: "Zondag" },
];

const DEFAULT_PLANS: DayPlan[] = DAY_ORDER.map((day) => ({
  dayKey: day.key,
  label: day.label,
  mode: "16:8",
  startTime: "20:00",
}));

const PRESET_MAP = Object.fromEntries(
  FASTING_OPTIONS.map((option) => [option.mode, option]),
) as Record<FastingMode, FastingPreset>;

function loadInitialState(): SavedState {
  if (typeof window === "undefined") {
    return {
      currentWeight: "84",
      targetWeight: "76",
      bulkMode: "16:8",
      bulkTime: "20:00",
      plans: DEFAULT_PLANS,
    };
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      currentWeight: "84",
      targetWeight: "76",
      bulkMode: "16:8",
      bulkTime: "20:00",
      plans: DEFAULT_PLANS,
    };
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SavedState>;

    return {
      currentWeight: parsed.currentWeight ?? "84",
      targetWeight: parsed.targetWeight ?? "76",
      bulkMode: parsed.bulkMode ?? "16:8",
      bulkTime: parsed.bulkTime ?? "20:00",
      plans:
        parsed.plans && parsed.plans.length === 7
          ? parsed.plans.map((plan, index) => ({
              dayKey: plan.dayKey ?? DAY_ORDER[index].key,
              label: plan.label ?? DAY_ORDER[index].label,
              mode: plan.mode ?? "16:8",
              startTime: plan.startTime ?? "20:00",
            }))
          : DEFAULT_PLANS,
    };
  } catch {
    return {
      currentWeight: "84",
      targetWeight: "76",
      bulkMode: "16:8",
      bulkTime: "20:00",
      plans: DEFAULT_PLANS,
    };
  }
}

function parseTimeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function minutesToTime(totalMinutes: number) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor(normalized % 60)
    .toString()
    .padStart(2, "0");
  return `${hours}:${minutes}`;
}

function addHoursToTime(time: string, hoursToAdd: number) {
  const totalMinutes = parseTimeToMinutes(time) + hoursToAdd * 60;
  const dayOffset = Math.floor(totalMinutes / 1440);
  return {
    time: minutesToTime(totalMinutes),
    dayOffset,
  };
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("nl-NL", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}u`;
  }

  if (hours === 0) {
    return `${minutes}m`;
  }

  return `${hours}u ${minutes.toString().padStart(2, "0")}m`;
}

function getStartOfWeek(referenceDate: Date, weekOffset = 0) {
  const start = new Date(referenceDate);
  start.setHours(0, 0, 0, 0);
  const mondayIndex = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - mondayIndex + weekOffset * 7);
  return start;
}

function createOccurrence(
  plan: DayPlan,
  referenceDate: Date,
  weekOffset: number,
): Occurrence {
  const preset = PRESET_MAP[plan.mode];
  const startOfWeek = getStartOfWeek(referenceDate, weekOffset);
  const planIndex = DAY_ORDER.findIndex((day) => day.key === plan.dayKey);
  const [hours, minutes] = plan.startTime.split(":").map(Number);

  const start = new Date(startOfWeek);
  start.setDate(startOfWeek.getDate() + planIndex);
  start.setHours(hours || 0, minutes || 0, 0, 0);

  const fastEnd = new Date(start.getTime() + preset.fastHours * 60 * 60 * 1000);
  const eatingEnd = new Date(
    fastEnd.getTime() + preset.eatingHours * 60 * 60 * 1000,
  );

  return {
    dayLabel: plan.label,
    mode: plan.mode,
    startTime: plan.startTime,
    start,
    fastEnd,
    eatingEnd,
    fastHours: preset.fastHours,
    eatingHours: preset.eatingHours,
  };
}

function getDayNarrative(mode: FastingMode, startTime: string) {
  const preset = PRESET_MAP[mode];
  const fastEnd = addHoursToTime(startTime, preset.fastHours);
  const eatingStart = fastEnd.time;
  const eatingEnd = addHoursToTime(eatingStart, preset.eatingHours);
  const fastLabel =
    fastEnd.dayOffset > 0
      ? `Vasten eindigt over +${fastEnd.dayOffset} dag${fastEnd.dayOffset > 1 ? "en" : ""} om ${fastEnd.time}`
      : `Vasten eindigt om ${fastEnd.time}`;

  if (preset.eatingHours === 0) {
    return `${fastLabel}`;
  }

  const eatingLabel =
    eatingEnd.dayOffset > fastEnd.dayOffset
      ? `Eetvenster: ${eatingStart} → ${eatingEnd.time} (+${eatingEnd.dayOffset - fastEnd.dayOffset} dag)`
      : `Eetvenster: ${eatingStart} → ${eatingEnd.time}`;

  return `${fastLabel} · ${eatingLabel}`;
}

function getStateTone(state: "fasting" | "eating" | "waiting") {
  if (state === "fasting") {
    return "bg-[linear-gradient(145deg,rgba(15,23,42,0.97),rgba(30,41,59,0.94),rgba(51,65,85,0.9))] text-white shadow-[0_20px_80px_rgba(15,23,42,0.26)]";
  }

  if (state === "eating") {
    return "bg-[linear-gradient(145deg,rgba(236,253,245,0.96),rgba(255,255,255,0.9),rgba(236,254,255,0.94))] text-slate-900 shadow-[0_20px_80px_rgba(16,185,129,0.14)]";
  }

  return "bg-[linear-gradient(145deg,rgba(255,255,255,0.95),rgba(241,245,249,0.92),rgba(226,232,240,0.92))] text-slate-900 shadow-[0_20px_80px_rgba(148,163,184,0.16)]";
}

function MetricCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <div className="rounded-[1.6rem] border border-white/60 bg-white/72 p-4 shadow-[0_18px_50px_rgba(148,163,184,0.14)] backdrop-blur-xl">
      <div className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-slate-500">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-slate-700 shadow-sm">
          {icon}
        </span>
        {label}
      </div>
      <p className="mt-4 text-2xl font-semibold text-slate-950 sm:text-[1.9rem]">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{helper}</p>
    </div>
  );
}

export default function Home() {
  const initialState = useMemo(() => loadInitialState(), []);
  const [currentWeight, setCurrentWeight] = useState(initialState.currentWeight);
  const [targetWeight, setTargetWeight] = useState(initialState.targetWeight);
  const [bulkMode, setBulkMode] = useState<FastingMode>(initialState.bulkMode);
  const [bulkTime, setBulkTime] = useState(initialState.bulkTime);
  const [plans, setPlans] = useState<DayPlan[]>(initialState.plans);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(new Date());
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const payload: SavedState = {
      currentWeight,
      targetWeight,
      bulkMode,
      bulkTime,
      plans,
    };

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [bulkMode, bulkTime, currentWeight, plans, targetWeight]);

  const currentWeightValue = Number(currentWeight);
  const targetWeightValue = Number(targetWeight);
  const weightDifference =
    Number.isFinite(currentWeightValue) && Number.isFinite(targetWeightValue)
      ? currentWeightValue - targetWeightValue
      : null;

  const totalWeeklyFastHours = useMemo(
    () => plans.reduce((sum, plan) => sum + PRESET_MAP[plan.mode].fastHours, 0),
    [plans],
  );

  const averageDailyFastHours = totalWeeklyFastHours / 7;

  const occurrences = useMemo(() => {
    return plans
      .flatMap((plan) =>
        [-1, 0, 1, 2].map((weekOffset) => createOccurrence(plan, now, weekOffset)),
      )
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [now, plans]);

  const activeFast = useMemo(() => {
    return (
      [...occurrences]
        .reverse()
        .find((occurrence) => now >= occurrence.start && now < occurrence.fastEnd) ??
      null
    );
  }, [now, occurrences]);

  const activeEating = useMemo(() => {
    if (activeFast) {
      return null;
    }

    return (
      [...occurrences]
        .reverse()
        .find(
          (occurrence) =>
            occurrence.eatingHours > 0 &&
            now >= occurrence.fastEnd &&
            now < occurrence.eatingEnd,
        ) ?? null
    );
  }, [activeFast, now, occurrences]);

  const nextOccurrence = useMemo(() => {
    return occurrences.find((occurrence) => occurrence.start > now) ?? null;
  }, [now, occurrences]);

  const dashboardState = useMemo(() => {
    if (activeFast) {
      const elapsed = now.getTime() - activeFast.start.getTime();
      const total = activeFast.fastEnd.getTime() - activeFast.start.getTime();
      return {
        phase: "fasting" as const,
        label: "Je bent nu aan het vasten",
        accent: activeFast.mode,
        remaining: formatDuration(activeFast.fastEnd.getTime() - now.getTime()),
        endsAt: `Tot ${formatDateTime(activeFast.fastEnd)}`,
        helper: `Startte ${formatDateTime(activeFast.start)}`,
        progress: Math.min(100, Math.max(0, (elapsed / total) * 100)),
      };
    }

    if (activeEating) {
      const elapsed = now.getTime() - activeEating.fastEnd.getTime();
      const total = activeEating.eatingEnd.getTime() - activeEating.fastEnd.getTime();
      return {
        phase: "eating" as const,
        label: "Je zit in je eetvenster",
        accent: activeEating.mode,
        remaining: formatDuration(activeEating.eatingEnd.getTime() - now.getTime()),
        endsAt: `Venster sluit ${formatDateTime(activeEating.eatingEnd)}`,
        helper: `Vasten afgerond om ${formatTime(activeEating.fastEnd)}`,
        progress: Math.min(100, Math.max(0, (elapsed / total) * 100)),
      };
    }

    return {
      phase: "waiting" as const,
      label: "Volgende sessie komt eraan",
      accent: nextOccurrence?.mode ?? "16:8",
      remaining: nextOccurrence
        ? formatDuration(nextOccurrence.start.getTime() - now.getTime())
        : "–",
      endsAt: nextOccurrence
        ? `Start ${formatDateTime(nextOccurrence.start)}`
        : "Plan je eerste sessie",
      helper: nextOccurrence
        ? `${nextOccurrence.dayLabel} · ${nextOccurrence.startTime}`
        : "Gebruik de weekplanner hieronder",
      progress: nextOccurrence ? 24 : 0,
    };
  }, [activeEating, activeFast, nextOccurrence, now]);

  const upcomingSessions = useMemo(() => {
    return occurrences.filter((occurrence) => occurrence.start > now).slice(0, 3);
  }, [now, occurrences]);

  const currentMondayIndex = (now.getDay() + 6) % 7;
  const todayPlan = plans[currentMondayIndex];
  const goalSummary =
    weightDifference === null
      ? "Vul je gewichten in om direct je verschil te zien."
      : weightDifference > 0
        ? `Nog ${weightDifference.toFixed(1)} kg tot je streefgewicht.`
        : weightDifference < 0
          ? `Je zit ${Math.abs(weightDifference).toFixed(1)} kg onder je streefgewicht.`
          : "Je huidige gewicht is gelijk aan je streefgewicht.";

  const ringProgress = Math.min(100, Math.max(0, dashboardState.progress));
  const ringCircumference = 2 * Math.PI * 54;
  const ringOffset = ringCircumference - (ringProgress / 100) * ringCircumference;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#eef2f7] text-slate-950">
      <div className="pointer-events-none fixed inset-0 opacity-80">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.95),_rgba(229,236,245,0.72)_38%,_rgba(222,230,238,0.92)_100%)]" />
        <div className="absolute left-[-14%] top-[-8%] h-[28rem] w-[28rem] rounded-full bg-[radial-gradient(circle,_rgba(255,255,255,0.9),_rgba(226,234,242,0.12)_70%,_transparent_72%)] blur-2xl" />
        <div className="absolute bottom-[-12%] right-[-6%] h-[26rem] w-[26rem] rounded-full bg-[radial-gradient(circle,_rgba(208,255,241,0.25),_rgba(255,255,255,0)_65%)] blur-3xl" />
      </div>

      <main className="relative mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <section className="overflow-hidden rounded-[2rem] border border-white/60 bg-white/55 shadow-[0_30px_100px_rgba(148,163,184,0.22)] backdrop-blur-2xl">
          <div className="grid gap-0 xl:grid-cols-[1.08fr_0.92fr]">
            <div className="relative p-5 sm:p-7 lg:p-10 xl:pr-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/72 px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-slate-600 shadow-sm backdrop-blur">
                <Sparkles className="h-3.5 w-3.5 text-cyan-700" />
                Neo-Apple Editorial Calm
              </div>

              <div className="mt-6 max-w-2xl">
                <p className="text-sm font-medium uppercase tracking-[0.22em] text-slate-500">
                  Intermittent fasting planner
                </p>
                <h1 className="mt-3 font-display text-[2.6rem] leading-[0.96] tracking-[-0.05em] text-slate-950 sm:text-[4rem] lg:text-[4.8rem]">
                  Plan je week.
                  <span className="block text-slate-500">Houd je ritme helder.</span>
                </h1>
                <p className="mt-5 max-w-xl text-[1.02rem] leading-8 text-slate-600 sm:text-lg">
                  Stel je volledige fasting-schema in, pas elke dag afzonderlijk aan en
                  volg in één dashboard hoeveel tijd er nog over is — volledig in
                  24-uurs notatie en geoptimaliseerd voor mobiel gebruik.
                </p>
              </div>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[1.4rem] border border-white/70 bg-white/72 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.14)] backdrop-blur-lg">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Nu
                  </p>
                  <p className="mt-3 text-2xl font-semibold text-slate-950">{formatTime(now)}</p>
                  <p className="mt-2 text-sm text-slate-600">{formatDate(now)}</p>
                </div>
                <div className="rounded-[1.4rem] border border-white/70 bg-white/72 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.14)] backdrop-blur-lg">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Vandaag
                  </p>
                  <p className="mt-3 text-2xl font-semibold text-slate-950">{todayPlan.mode}</p>
                  <p className="mt-2 text-sm text-slate-600">Start om {todayPlan.startTime}</p>
                </div>
                <div className="rounded-[1.4rem] border border-white/70 bg-white/72 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.14)] backdrop-blur-lg">
                  <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Weektotaal
                  </p>
                  <p className="mt-3 text-2xl font-semibold text-slate-950">{totalWeeklyFastHours}u</p>
                  <p className="mt-2 text-sm text-slate-600">Gemiddeld {averageDailyFastHours.toFixed(1)}u per dag</p>
                </div>
              </div>
            </div>

            <div className="relative min-h-[18rem] overflow-hidden border-t border-white/40 xl:min-h-full xl:border-l xl:border-t-0">
              <img
                src={HERO_IMAGE_URL}
                alt="Abstracte premium wellness visual"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(238,242,247,0.06),rgba(238,242,247,0.34)_50%,rgba(238,242,247,0.82)_100%)] xl:bg-[linear-gradient(90deg,rgba(238,242,247,0.05),rgba(238,242,247,0.0)_30%,rgba(238,242,247,0.16)_65%,rgba(238,242,247,0.74)_100%)]" />
              <div className="absolute bottom-4 left-4 right-4 rounded-[1.6rem] border border-white/60 bg-white/60 p-4 shadow-[0_20px_70px_rgba(148,163,184,0.22)] backdrop-blur-2xl sm:bottom-6 sm:left-6 sm:right-6 sm:p-5">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.25em] text-slate-500">
                  Productgedachte
                </p>
                <p className="mt-3 font-display text-2xl leading-tight text-slate-950 sm:text-[2rem]">
                  Rustige planning, precieze timing,
                  <span className="block text-slate-500">een dashboard dat direct antwoord geeft.</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
          <div className="space-y-6">
            <div className="rounded-[2rem] border border-white/65 bg-white/62 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-2xl sm:p-6 lg:p-7">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Gewicht & doel
                  </p>
                  <h2 className="mt-2 font-display text-[2rem] tracking-[-0.04em] text-slate-950 sm:text-[2.5rem]">
                    Maak je voortgang concreet.
                  </h2>
                </div>
                <div className="rounded-full border border-emerald-200/80 bg-emerald-50/70 px-4 py-2 text-sm font-medium text-emerald-800 backdrop-blur">
                  {goalSummary}
                </div>
              </div>

              <div className="mt-6 grid gap-4 xl:grid-cols-[1.12fr_0.88fr] xl:items-start">
                <div className="grid gap-4 md:grid-cols-2 self-start">
                  <label className="block rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)] backdrop-blur-lg">
                    <span className="text-sm font-medium text-slate-600">Huidig gewicht (kg)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={currentWeight}
                      onChange={(event) => setCurrentWeight(event.target.value)}
                      className="mt-3 h-14 w-full rounded-[1rem] border border-slate-200/80 bg-white/85 px-4 text-xl font-semibold text-slate-950 outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                    />
                  </label>

                  <label className="block rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)] backdrop-blur-lg">
                    <span className="text-sm font-medium text-slate-600">Streefgewicht (kg)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={targetWeight}
                      onChange={(event) => setTargetWeight(event.target.value)}
                      className="mt-3 h-14 w-full rounded-[1rem] border border-slate-200/80 bg-white/85 px-4 text-xl font-semibold text-slate-950 outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                    />
                  </label>
                </div>

                <div className="flex h-full flex-col justify-between rounded-[1.5rem] border border-slate-900/6 bg-[linear-gradient(145deg,rgba(255,255,255,0.85),rgba(243,247,251,0.92))] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_18px_50px_rgba(148,163,184,0.16)]">
                  <p className="text-sm font-medium text-slate-600">Resultaatweergave</p>
                  <div className="mt-5">
                    <p className="text-4xl font-semibold tracking-[-0.05em] text-slate-950">
                      {weightDifference === null ? "–" : `${Math.abs(weightDifference).toFixed(1)} kg`}
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {weightDifference === null
                        ? "Voer beide waardes in."
                        : weightDifference > 0
                          ? "Nog te gaan tot je doel."
                          : weightDifference < 0
                            ? "Onder je doelgewicht."
                            : "Je zit exact op je doel."}
                    </p>
                  </div>
                  <p className="mt-6 text-sm leading-6 text-slate-500 xl:max-w-[15rem]">
                    Je verschil wordt direct bijgewerkt zodra je een waarde wijzigt.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/65 bg-white/62 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-2xl sm:p-6 lg:p-7">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Bulk weekinstelling
                  </p>
                  <h2 className="mt-2 font-display text-[2rem] tracking-[-0.04em] text-slate-950 sm:text-[2.5rem]">
                    Zet je hele week in één beweging klaar.
                  </h2>
                </div>
                <p className="max-w-md text-sm leading-6 text-slate-600">
                  Kies een fasting-model en starttijd. Daarna kun je iedere dag
                  afzonderlijk verfijnen in de planner hieronder.
                </p>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {FASTING_OPTIONS.map((option) => {
                  const selected = bulkMode === option.mode;
                  return (
                    <button
                      key={option.mode}
                      type="button"
                      onClick={() => setBulkMode(option.mode)}
                      className={`group rounded-[1.5rem] border p-4 text-left transition duration-300 ${
                        selected
                          ? "border-slate-900/10 bg-slate-950 text-white shadow-[0_20px_55px_rgba(15,23,42,0.24)]"
                          : "border-white/70 bg-white/76 text-slate-900 shadow-[0_12px_35px_rgba(148,163,184,0.12)] hover:-translate-y-0.5 hover:border-cyan-200 hover:shadow-[0_18px_45px_rgba(148,163,184,0.16)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl font-semibold tracking-[-0.04em]">{option.title}</span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em] ${
                            selected ? "bg-white/12 text-white/80" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {option.fastHours}u vasten
                        </span>
                      </div>
                      <p className={`mt-3 text-sm leading-6 ${selected ? "text-white/78" : "text-slate-600"}`}>
                        {option.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-[0.9fr_1.1fr] xl:grid-cols-[0.8fr_1fr_auto] xl:items-end">
                <label className="block rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)] backdrop-blur-lg">
                  <span className="text-sm font-medium text-slate-600">Starttijd voor alle dagen</span>
                  <input
                    type="time"
                    value={bulkTime}
                    onChange={(event) => setBulkTime(event.target.value)}
                    className="mt-3 h-14 w-full rounded-[1rem] border border-slate-200/80 bg-white/85 px-4 text-xl font-semibold text-slate-950 outline-none transition focus:border-cyan-300 focus:ring-4 focus:ring-cyan-100"
                  />
                </label>

                <div className="rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)] backdrop-blur-lg">
                  <p className="text-sm font-medium text-slate-600">Wat wordt toegepast?</p>
                  <p className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                    {bulkMode} vanaf {bulkTime}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Alle tijden blijven zichtbaar in 24-uurs weergave en zijn daarna per dag nog aan te passen.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={() => {
                    setPlans((previous) =>
                      previous.map((plan) => ({
                        ...plan,
                        mode: bulkMode,
                        startTime: bulkTime,
                      })),
                    );
                  }}
                  className="h-14 rounded-full bg-slate-950 px-7 text-sm font-semibold tracking-[0.12em] text-white uppercase shadow-[0_16px_40px_rgba(15,23,42,0.24)] hover:bg-slate-800"
                >
                  Hele week toepassen
                </Button>
              </div>
            </div>

            <div className="rounded-[2rem] border border-white/65 bg-white/62 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-2xl sm:p-6 lg:p-7">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
                    Dagplanner
                  </p>
                  <h2 className="mt-2 font-display text-[2rem] tracking-[-0.04em] text-slate-950 sm:text-[2.5rem]">
                    Pas iedere dag afzonderlijk aan.
                  </h2>
                </div>
                <div className="rounded-full border border-white/70 bg-white/76 px-4 py-2 text-sm text-slate-600 shadow-sm backdrop-blur">
                  Mobile-first · 24-uurs tijd · weekherhaling
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {plans.map((plan) => {
                  const preset = PRESET_MAP[plan.mode];
                  const fastShare = Math.min(100, (preset.fastHours / 72) * 100);

                  return (
                    <article
                      key={plan.dayKey}
                      className="rounded-[1.7rem] border border-white/70 bg-white/78 p-4 shadow-[0_14px_40px_rgba(148,163,184,0.12)] backdrop-blur-lg sm:p-5"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xl font-semibold tracking-[-0.04em] text-slate-950">{plan.label}</p>
                          <p className="mt-1 text-sm text-slate-600">{getDayNarrative(plan.mode, plan.startTime)}</p>
                        </div>
                        <div className="rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          {plan.mode}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_0.9fr]">
                        <label className="block rounded-[1.2rem] border border-slate-200/80 bg-white/88 px-4 py-3">
                          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Fasting-model</span>
                          <select
                            value={plan.mode}
                            onChange={(event) => {
                              const value = event.target.value as FastingMode;
                              setPlans((previous) =>
                                previous.map((item) =>
                                  item.dayKey === plan.dayKey ? { ...item, mode: value } : item,
                                ),
                              );
                            }}
                            className="mt-2 h-11 w-full bg-transparent text-base font-semibold text-slate-950 outline-none"
                          >
                            {FASTING_OPTIONS.map((option) => (
                              <option key={option.mode} value={option.mode}>
                                {option.title}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block rounded-[1.2rem] border border-slate-200/80 bg-white/88 px-4 py-3">
                          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Starttijd</span>
                          <input
                            type="time"
                            value={plan.startTime}
                            onChange={(event) => {
                              const value = event.target.value;
                              setPlans((previous) =>
                                previous.map((item) =>
                                  item.dayKey === plan.dayKey
                                    ? { ...item, startTime: value }
                                    : item,
                                ),
                              );
                            }}
                            className="mt-2 h-11 w-full bg-transparent text-base font-semibold text-slate-950 outline-none"
                          />
                        </label>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          <span>Fasting-intensiteit</span>
                          <span>{preset.fastHours} van 72 uur</span>
                        </div>
                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200/80">
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,rgba(14,165,233,0.48),rgba(15,23,42,0.92))]"
                            style={{ width: `${fastShare}%` }}
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>

          <aside className="xl:sticky xl:top-6 xl:self-start">
            <div className="space-y-6">
              <section
                className={`overflow-hidden rounded-[2rem] border border-white/65 p-5 backdrop-blur-2xl sm:p-6 ${getStateTone(
                  dashboardState.phase,
                )}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] opacity-70">
                      Live dashboard
                    </p>
                    <h2 className="mt-2 font-display text-[2rem] leading-none tracking-[-0.05em] sm:text-[2.5rem]">
                      {dashboardState.label}
                    </h2>
                  </div>
                  <div className="rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] backdrop-blur">
                    {dashboardState.accent}
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] xl:grid-cols-1 2xl:grid-cols-[0.95fr_1.05fr]">
                  <div className="flex items-center justify-center">
                    <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-white/12 backdrop-blur-xl">
                      <svg viewBox="0 0 140 140" className="absolute inset-0 h-full w-full -rotate-90">
                        <circle
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke="rgba(255,255,255,0.18)"
                          strokeWidth="10"
                        />
                        <circle
                          cx="70"
                          cy="70"
                          r="54"
                          fill="none"
                          stroke="url(#fastingRing)"
                          strokeLinecap="round"
                          strokeWidth="10"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                        />
                        <defs>
                          <linearGradient id="fastingRing" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
                            <stop offset="100%" stopColor="rgba(110,231,255,0.95)" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="text-center">
                        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] opacity-70">Nog</p>
                        <p className="mt-2 text-3xl font-semibold tracking-[-0.05em]">{dashboardState.remaining}</p>
                        <p className="mt-2 text-sm opacity-80">{dashboardState.endsAt}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-[1.5rem] border border-white/20 bg-white/10 p-4 backdrop-blur-xl">
                      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] opacity-70">Status</p>
                      <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">{dashboardState.accent}</p>
                      <p className="mt-2 text-sm leading-6 opacity-80">{dashboardState.helper}</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-2">
                      <div className="rounded-[1.5rem] border border-white/20 bg-white/10 p-4 backdrop-blur-xl">
                        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] opacity-70">Nu</p>
                        <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">{formatTime(now)}</p>
                        <p className="mt-2 text-sm opacity-80">Live ververst</p>
                      </div>
                      <div className="rounded-[1.5rem] border border-white/20 bg-white/10 p-4 backdrop-blur-xl">
                        <p className="text-[0.72rem] font-semibold uppercase tracking-[0.2em] opacity-70">Vandaag</p>
                        <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">{todayPlan.mode}</p>
                        <p className="mt-2 text-sm opacity-80">Start om {todayPlan.startTime}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                <MetricCard
                  icon={<Target className="h-4 w-4" />}
                  label="Doelverschil"
                  value={weightDifference === null ? "–" : `${Math.abs(weightDifference).toFixed(1)} kg`}
                  helper={goalSummary}
                />
                <MetricCard
                  icon={<MoonStar className="h-4 w-4" />}
                  label="Gemiddelde"
                  value={`${averageDailyFastHours.toFixed(1)}u`}
                  helper="Gemiddeld aantal geplande fasting-uren per dag in deze week."
                />
                <MetricCard
                  icon={<Gauge className="h-4 w-4" />}
                  label="Weektotaal"
                  value={`${totalWeeklyFastHours}u`}
                  helper="Totaal aantal fasting-uren op basis van je huidige weekplanning."
                />
                <MetricCard
                  icon={<Clock3 className="h-4 w-4" />}
                  label="24-uurs notatie"
                  value={bulkTime}
                  helper="Alle start- en eindtijden worden consequent in 24-uurs formaat getoond."
                />
              </section>

              <section className="rounded-[2rem] border border-white/65 bg-white/62 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-2xl sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
                      Komende sessies
                    </p>
                    <h3 className="mt-2 font-display text-[1.9rem] tracking-[-0.04em] text-slate-950">
                      Wat komt hierna?
                    </h3>
                  </div>
                  <CalendarClock className="h-5 w-5 text-slate-400" />
                </div>

                <div className="mt-5 space-y-3">
                  {upcomingSessions.map((session) => (
                    <div
                      key={`${session.dayLabel}-${session.start.toISOString()}`}
                      className="rounded-[1.4rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_30px_rgba(148,163,184,0.12)]"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-base font-semibold text-slate-950">{session.dayLabel}</p>
                          <p className="mt-1 text-sm text-slate-600">{formatDateTime(session.start)}</p>
                        </div>
                        <div className="rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          {session.mode}
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-6 text-slate-600">
                        Nog {formatDuration(session.start.getTime() - now.getTime())} · duur {session.fastHours} uur
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[2rem] border border-white/65 bg-white/62 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.16)] backdrop-blur-2xl sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">
                      Weekprofiel
                    </p>
                    <h3 className="mt-2 font-display text-[1.9rem] tracking-[-0.04em] text-slate-950">
                      Verdeling over de week
                    </h3>
                  </div>
                  <Waves className="h-5 w-5 text-slate-400" />
                </div>

                <div className="mt-5 space-y-4">
                  {plans.map((plan) => {
                    const preset = PRESET_MAP[plan.mode];
                    const ratio = Math.min(100, (preset.fastHours / 72) * 100);
                    return (
                      <div key={plan.dayKey}>
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="font-medium text-slate-700">{plan.label}</span>
                          <span className="text-slate-500">
                            {plan.mode} · {plan.startTime}
                          </span>
                        </div>
                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200/75">
                          <div
                            className="h-full rounded-full bg-[linear-gradient(90deg,rgba(125,211,252,0.62),rgba(15,23,42,0.92))]"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-[1.5rem] border border-slate-900/6 bg-slate-50/80 p-4 text-sm leading-6 text-slate-600">
                  <p className="font-medium text-slate-700">Praktische tip</p>
                  <p className="mt-2">
                    Gebruik eerst de bulk weekinstelling om je basisritme te kiezen en verfijn
                    daarna alleen de uitzonderingsdagen. Zo blijft de app snel en prettig te gebruiken op mobiel.
                  </p>
                </div>
              </section>
            </div>
          </aside>
        </section>

        <section className="mt-6 rounded-[2rem] border border-white/65 bg-white/55 p-5 shadow-[0_24px_70px_rgba(148,163,184,0.14)] backdrop-blur-2xl sm:p-6 lg:p-7">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)]">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-800">
                  <Activity className="h-4 w-4" />
                </div>
                <p className="text-lg font-semibold text-slate-950">Direct inzicht</p>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                Zie onmiddellijk of je aan het vasten bent, in je eetvenster zit of wacht op de volgende sessie.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)]">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-800">
                  <TimerReset className="h-4 w-4" />
                </div>
                <p className="text-lg font-semibold text-slate-950">Volledig flexibel</p>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                Geef in één keer de hele week op of pas losse dagen aan wanneer je planning verandert.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-white/70 bg-white/76 p-4 shadow-[0_12px_35px_rgba(148,163,184,0.12)]">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-800">
                  <Clock3 className="h-4 w-4" />
                </div>
                <p className="text-lg font-semibold text-slate-950">Mobiel ontworpen</p>
              </div>
              <p className="mt-4 text-sm leading-6 text-slate-600">
                Grote touch-doelen, compacte kaarten en een duidelijke hiërarchie voor gebruik op telefoon, tablet en desktop.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
