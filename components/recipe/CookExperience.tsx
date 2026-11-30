"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Mascot } from "@/components/Logo";
import {
  difficultyLabel,
  formatAmount,
  parseVoiceCommand,
  scaleIngredients,
  spokenDuration,
  type PublicRecipe,
  type VoiceAction,
} from "@/lib/recipe";

type Mode = "overview" | "guided" | "full" | "done";
type VoiceState = "off" | "listening" | "speaking" | "unavailable";

type CookTimer = {
  id: string;
  label: string;
  durationSeconds: number;
  remainingMs: number;
  running: boolean;
  endsAt: number | null;
};

type Progress = {
  mode: Mode;
  stepIndex: number;
  checked: number[];
  servings: number;
  voice: boolean;
  narration: boolean;
  timers: CookTimer[];
  now: number;
  notice: string | null;
  showIngredients: boolean;
  timerMinutes: number | null;
  deducted: string[] | null;
  deductError: string | null;
  voiceState: VoiceState;
};

const cache = new Map<string, Progress>();
const listeners = new Map<string, Set<() => void>>();

function emit(key: string) {
  listeners.get(key)?.forEach((listener) => listener());
}

function subscribe(key: string, listener: () => void) {
  const group = listeners.get(key) ?? new Set<() => void>();
  group.add(listener);
  listeners.set(key, group);
  return () => group.delete(listener);
}

function readProgress(key: string, fallback: Progress, startMode?: Mode): Progress {
  const stored = cache.get(key);
  if (stored) return stored;
  const base = { ...fallback, mode: startMode ?? fallback.mode };
  if (typeof window === "undefined") return base;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null") as Partial<Progress> | null;
    const next = saved ? { ...base, ...saved, voice: false, voiceState: "off" as const, mode: startMode ?? saved.mode ?? base.mode, now: Date.now() } : base;
    cache.set(key, next);
    return next;
  } catch {
    cache.set(key, base);
    return base;
  }
}

function writeProgress(key: string, value: Progress) {
  cache.set(key, value);
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing can reject storage. Progress still stays in memory for this visit.
  }
  emit(key);
}

function liveRemaining(timer: CookTimer, now: number): number {
  if (timer.running && timer.endsAt) return Math.max(0, timer.endsAt - now);
  return Math.max(0, timer.remainingMs);
}

function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function beep() {
  const audio = new AudioContext();
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.frequency.value = 880;
  gain.gain.setValueAtTime(0.0001, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, audio.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.45);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + 0.45);
  window.setTimeout(() => void audio.close(), 700);
}

type NomiSpeech = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: { length: number; [index: number]: { isFinal?: boolean; [index: number]: { transcript: string } } } }) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

const speakingNow = { current: false };
const lastSpoken = { current: "" };
const microphoneWanted = { current: false };

type CookContext = {
  key: string;
  fallback: Progress;
  steps: PublicRecipe["steps"];
  ingredients: PublicRecipe["ingredients"];
};

function patchProgress(ctx: CookContext, partial: Partial<Progress>) {
  writeProgress(ctx.key, { ...readProgress(ctx.key, ctx.fallback), ...partial });
}

function say(text: string, narration: boolean) {
  if (!narration || typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  speakingNow.current = true;
  lastSpoken.current = text.toLowerCase();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.onend = () => {
    speakingNow.current = false;
  };
  window.speechSynthesis.speak(utterance);
}

function applyVoice(ctx: CookContext, action: VoiceAction) {
  const current = readProgress(ctx.key, ctx.fallback);
  const index = current.stepIndex;
  const currentStep = ctx.steps[index];
  const clockNow = Date.now();
  if (action.type === "next") {
    if (index >= ctx.steps.length - 1) patchProgress(ctx, { mode: "done" });
    else patchProgress(ctx, { mode: "guided", stepIndex: index + 1 });
    return;
  }
  if (action.type === "previous") {
    patchProgress(ctx, { mode: "guided", stepIndex: Math.max(0, index - 1) });
    return;
  }
  if (action.type === "repeat" && currentStep) {
    say(`Step ${index + 1}. ${currentStep.instruction}`, current.narration);
    return;
  }
  if (action.type === "ingredients") {
    const lines = (currentStep?.ingredients.length ? currentStep.ingredients : ctx.ingredients).map((item) => `${formatAmount(item.quantity, item.unit)} ${item.name}`.trim());
    say(lines.length ? `You need ${lines.join(", ")}.` : "This step does not list separate ingredients.", current.narration);
    patchProgress(ctx, { showIngredients: true });
    return;
  }
  if (action.type === "progress") {
    say(`You are on step ${index + 1} of ${ctx.steps.length}. ${currentStep?.title ?? ""}`, current.narration);
    return;
  }
  const timer = [...current.timers].reverse().find((item) => item.running || item.remainingMs > 0) ?? current.timers.at(-1) ?? null;
  if (action.type === "time-left") {
    say(timer && (timer.running || timer.remainingMs > 0) ? `You have ${spokenDuration(liveRemaining(timer, clockNow) / 1000)} remaining.` : "There is no active timer.", current.narration);
    return;
  }
  if (action.type === "start-timer") {
    const seconds = action.seconds ?? currentStep?.timerSeconds ?? null;
    if (!seconds) {
      say("This step does not have a timer. Tell me how long, like five minutes.", current.narration);
      return;
    }
    say(`Starting your ${spokenDuration(seconds)} timer.`, current.narration);
    patchProgress(ctx, {
      timers: [...current.timers, {
        id: `${currentStep?.id ?? "timer"}-${clockNow}`,
        label: currentStep?.title ?? "Timer",
        durationSeconds: seconds,
        remainingMs: seconds * 1000,
        running: true,
        endsAt: clockNow + seconds * 1000,
      }],
    });
    return;
  }
  if (!timer) {
    say("There is no timer yet.", current.narration);
    return;
  }
  const update = (next: CookTimer) => patchProgress(ctx, { timers: current.timers.map((item) => item.id === timer.id ? next : item) });
  if (action.type === "pause") {
    say("Timer paused.", current.narration);
    update({ ...timer, running: false, remainingMs: liveRemaining(timer, clockNow), endsAt: null });
  } else if (action.type === "resume") {
    const remaining = liveRemaining(timer, clockNow);
    say("Timer resumed.", current.narration);
    update({ ...timer, running: true, remainingMs: remaining, endsAt: clockNow + remaining });
  } else if (action.type === "stop") {
    say("Timer stopped.", current.narration);
    update({ ...timer, running: false, remainingMs: 0, endsAt: null });
  } else if (action.type === "reset") {
    say("Timer reset.", current.narration);
    update({ ...timer, running: false, remainingMs: timer.durationSeconds * 1000, endsAt: null });
  } else if (action.type === "add") {
    const remaining = liveRemaining(timer, clockNow) + action.seconds * 1000;
    say(`Added ${spokenDuration(action.seconds)}.`, current.narration);
    update({ ...timer, durationSeconds: timer.durationSeconds + action.seconds, remainingMs: remaining, endsAt: timer.running ? clockNow + remaining : null });
  }
}

declare global {
  interface Window {
    SpeechRecognition?: new () => NomiSpeech;
    webkitSpeechRecognition?: new () => NomiSpeech;
  }
}

export function CookExperience({ recipe, canDeduct, alreadyDeducted = false, startMode = "full" }: { recipe: PublicRecipe; canDeduct: boolean; alreadyDeducted?: boolean; startMode?: Mode }) {
  const storageKey = `nomi-cook:${recipe.token}`;
  const fallback = useMemo<Progress>(() => ({
    mode: "overview",
    stepIndex: 0,
    checked: [],
    servings: recipe.servings,
    voice: false,
    narration: true,
    timers: [],
    now: 0,
    notice: null,
    showIngredients: false,
    timerMinutes: null,
    deducted: null,
    deductError: null,
    voiceState: "off",
  }), [recipe.servings]);
  const progress = useSyncExternalStore(
    (listener) => subscribe(storageKey, listener),
    () => readProgress(storageKey, fallback, startMode),
    () => ({ ...fallback, mode: startMode }),
  );
  const [used, setUsed] = useState(recipe.ingredients.map((item) => ({ name: item.name, quantity: item.quantity ?? 0, unit: item.unit })));
  const ingredients = useMemo(() => scaleIngredients(recipe.ingredients, recipe.servings, progress.servings), [recipe, progress.servings]);
  const steps = useMemo(() => recipe.steps.map((item) => ({ ...item, ingredients: scaleIngredients(item.ingredients, recipe.servings, progress.servings) })), [recipe, progress.servings]);
  const step = steps[Math.min(progress.stepIndex, Math.max(steps.length - 1, 0))];
  const totalMinutes = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0) || recipe.minutes;
  const ctx = useMemo<CookContext>(() => ({ key: storageKey, fallback, steps, ingredients }), [storageKey, fallback, steps, ingredients]);
  const ctxRef = useRef(ctx);
  const recognition = useRef<NomiSpeech | null>(null);

  useEffect(() => {
    ctxRef.current = ctx;
  }, [ctx]);

  function patch(partial: Partial<Progress>) {
    patchProgress(ctx, partial);
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = readProgress(storageKey, fallback);
      const now = Date.now();
      let finished: CookTimer | null = null;
      if (!current.timers.some((item) => item.running)) return;
      const timers = current.timers.map((item) => {
        const remaining = liveRemaining(item, now);
        if (item.running && remaining <= 0) {
          finished = item;
          return { ...item, running: false, remainingMs: 0, endsAt: null };
        }
        return item.running ? { ...item, remainingMs: remaining } : item;
      });
      const partial: Partial<Progress> = { now, timers };
      if (finished) {
        const done = finished as CookTimer;
        partial.notice = `Your ${spokenDuration(done.durationSeconds)} timer is finished. Check ${done.label.toLowerCase()} before moving to the next step.`;
        beep();
        if (current.narration) {
          window.setTimeout(() => {
            const utterance = new SpeechSynthesisUtterance(partial.notice ?? "");
            utterance.lang = "en-US";
            window.speechSynthesis?.speak(utterance);
          }, 0);
        }
      }
      writeProgress(storageKey, { ...current, ...partial });
    }, 250);
    return () => window.clearInterval(timer);
  }, [fallback, storageKey]);

  useEffect(() => {
    if (progress.mode !== "guided" || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    void navigator.wakeLock.request("screen").then((sentinel) => {
      lock = sentinel;
    }).catch(() => undefined);
    return () => {
      void lock?.release();
    };
  }, [progress.mode]);

  useEffect(() => {
    if (progress.mode !== "guided" || !progress.narration || !step || !window.speechSynthesis) return;
    const spoken = `Step ${progress.stepIndex + 1}. ${step.instruction}`;
    lastSpoken.current = spoken.toLowerCase();
    speakingNow.current = true;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = "en-US";
    utterance.onstart = () => {
      const current = readProgress(storageKey, fallback);
      writeProgress(storageKey, { ...current, voiceState: current.voice ? "speaking" : "off" });
    };
    utterance.onend = () => {
      speakingNow.current = false;
      const current = readProgress(storageKey, fallback);
      writeProgress(storageKey, { ...current, voiceState: microphoneWanted.current ? "listening" : "off" });
      if (microphoneWanted.current) {
        try {
          recognition.current?.start();
        } catch {
          /* The microphone is already listening. */
        }
      }
    };
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.speak(utterance);
    // Reading the new step is the point of this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.stepIndex, progress.mode]);

  useEffect(() => () => {
    microphoneWanted.current = false;
    try {
      recognition.current?.stop();
    } catch {
      /* The microphone was not listening. */
    }
  }, []);

  function listen() {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) {
      microphoneWanted.current = false;
      patch({ voice: false, voiceState: "unavailable", notice: "Microphone is off. This browser cannot listen." });
      return;
    }
    if (!recognition.current) {
      const listener = new Speech();
      listener.continuous = true;
      listener.interimResults = false;
      listener.lang = "en-US";
      listener.onstart = () => {
        const current = readProgress(storageKey, fallback);
        writeProgress(storageKey, { ...current, voice: true, voiceState: "listening", notice: "Microphone is on." });
      };
      listener.onresult = (event) => {
        const result = event.results[event.results.length - 1];
        if (result?.isFinal === false) return;
        const said = result?.[0]?.transcript ?? "";
        const heard = said.toLowerCase().trim();
        if (!heard || speakingNow.current || (lastSpoken.current && lastSpoken.current.includes(heard))) return;
        const action = parseVoiceCommand(said);
        if (!action) return;
        const current = readProgress(storageKey, fallback);
        writeProgress(storageKey, { ...current, notice: `Heard “${said.trim()}”.` });
        applyVoice(ctxRef.current, action);
      };
      listener.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          microphoneWanted.current = false;
          const current = readProgress(storageKey, fallback);
          writeProgress(storageKey, { ...current, voice: false, voiceState: "unavailable", notice: "Microphone is off. Allow the microphone for this page, then tap again." });
        }
      };
      listener.onend = () => {
        if (!microphoneWanted.current) {
          const current = readProgress(storageKey, fallback);
          writeProgress(storageKey, { ...current, voice: false, voiceState: "off", notice: "Microphone is off." });
          return;
        }
        window.setTimeout(() => {
          if (!microphoneWanted.current || speakingNow.current) return;
          try {
            listener.start();
          } catch {
            /* The microphone is already listening. */
          }
        }, 250);
      };
      recognition.current = listener;
    }
    if (microphoneWanted.current) {
      microphoneWanted.current = false;
      try {
        recognition.current.stop();
      } catch {
        /* The microphone was already off. */
      }
      patch({ voice: false, voiceState: "off", notice: "Microphone is off." });
      return;
    }
    microphoneWanted.current = true;
    patch({ voice: true, voiceState: "listening", notice: "Microphone is on." });
    try {
      recognition.current.start();
    } catch {
      /* The microphone is already listening. */
    }
  }

  async function deduct() {
    patch({ deductError: null });
    const response = await fetch(`/api/recipes/${recipe.token}/deduct`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: used }),
    });
    const body = (await response.json()) as { ok?: boolean; changed?: string[]; error?: string };
    if (!response.ok || !body.ok) {
      patch({ deductError: body.error || "I couldn't update the fridge." });
      return;
    }
    patch({ deducted: body.changed ?? [] });
  }

  const activeTimers = progress.timers.filter((timer) => timer.running || timer.remainingMs > 0);

  return (
    <div className="mx-auto min-h-dvh w-full max-w-lg overflow-x-hidden px-4 pb-[calc(12rem+env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header className="mb-6 flex items-center gap-3">
        <Mascot className="h-12" />
        <p className="font-display text-2xl text-cocoa">Nomi</p>
      </header>

      {activeTimers.length > 0 && (
        <section className="sticky top-3 z-10 mb-4 space-y-2 rounded-3xl bg-cocoa px-4 py-3 text-cream shadow-lg">
          {activeTimers.map((timer) => (
            <div key={timer.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-butter">{timer.label}</p>
                <p className="font-display text-4xl tabular-nums">{clock(liveRemaining(timer, progress.now || timer.remainingMs))}</p>
              </div>
              <button className="rounded-full bg-butter px-4 py-3 text-base font-bold text-cocoa" type="button" onClick={() => applyVoice(ctx, timer.running ? { type: "pause" } : { type: "resume" })}>
                {timer.running ? "Pause" : "Resume"}
              </button>
            </div>
          ))}
        </section>
      )}

      {progress.notice && <p className="mb-4 rounded-3xl bg-butter px-4 py-4 text-lg font-bold" role="status">{progress.notice}</p>}

      {progress.mode === "overview" && (
        <section className="space-y-5">
          {recipe.imageUrl && (
            // Recipe photos can come from any saved URL, so they stay outside the image optimizer.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={recipe.imageUrl} alt={recipe.title} className="h-56 w-full rounded-3xl object-cover" />
          )}
          <div>
            <h1 className="font-display text-4xl leading-tight">{recipe.title}</h1>
            {recipe.description && <p className="mt-2 text-lg text-cocoa-soft">{recipe.description}</p>}
          </div>
          <dl className="grid grid-cols-2 gap-3 text-base">
            <Stat label="Prep" value={recipe.prepMinutes ? `${recipe.prepMinutes} min` : "—"} />
            <Stat label="Cook" value={recipe.cookMinutes ? `${recipe.cookMinutes} min` : "—"} />
            <Stat label="Total" value={totalMinutes ? `${totalMinutes} min` : "—"} />
            <Stat label="Difficulty" value={difficultyLabel(recipe.difficulty) ?? "—"} />
          </dl>
          <Servings servings={progress.servings} onChange={(servings) => patch({ servings })} />
          <IngredientList items={ingredients} checked={progress.checked} onToggle={(index) => patch({ checked: progress.checked.includes(index) ? progress.checked.filter((item) => item !== index) : [...progress.checked, index] })} />
          {recipe.equipment.length > 0 && (
            <div>
              <h2 className="font-display text-2xl">Equipment</h2>
              <ul className="mt-2 list-disc pl-5 text-lg">{recipe.equipment.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          )}
          <div className="grid gap-3">
            <button className="rounded-full bg-cocoa px-5 py-4 text-lg font-bold text-cream" type="button" onClick={() => patch({ mode: "guided" })}>Start guided cooking</button>
            <button className="rounded-full bg-peach px-5 py-4 text-lg font-bold" type="button" onClick={() => patch({ mode: "full" })}>View full recipe</button>
            <button className="rounded-full bg-white px-5 py-4 text-lg font-bold" type="button" onClick={() => patch({ narration: !progress.narration })}>{progress.narration ? "Narration on" : "Narration off"}</button>
          </div>
        </section>
      )}

      {progress.mode === "full" && (
        <section className="space-y-6">
          <h1 className="font-display text-4xl">{recipe.title}</h1>
          {recipe.description && <p className="text-lg text-cocoa-soft">{recipe.description}</p>}
          <dl className="grid grid-cols-2 gap-3 text-base">
            <Stat label="Prep" value={recipe.prepMinutes ? `${recipe.prepMinutes} min` : "—"} />
            <Stat label="Cook" value={recipe.cookMinutes ? `${recipe.cookMinutes} min` : "—"} />
            <Stat label="Total" value={totalMinutes ? `${totalMinutes} min` : "—"} />
            <Stat label="Difficulty" value={difficultyLabel(recipe.difficulty) ?? "—"} />
          </dl>
          {recipe.equipment.length > 0 && (
            <div>
              <h2 className="font-display text-2xl">Equipment</h2>
              <ul className="mt-2 list-disc pl-5 text-lg">{recipe.equipment.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
          )}
          {recipe.availability && recipe.availability.length > 0 && (
            <ul className="space-y-2">
              {recipe.availability.map((line) => (
                <li key={line.name} className="rounded-3xl bg-white px-4 py-3">
                  <p className="font-display text-xl">{line.name}</p>
                  <p className="text-sm font-bold uppercase tracking-wide text-cocoa-soft">{line.status === "owned" ? "Already have" : line.status === "short" ? "Not enough" : line.status === "missing" ? "Need to buy" : line.status === "optional" ? "Optional" : "Amount unclear"}</p>
                  <p className="text-base">{line.note}</p>
                </li>
              ))}
            </ul>
          )}
          {recipe.substitutions && <p className="rounded-3xl bg-peach px-4 py-3 text-lg">{recipe.substitutions}</p>}
          <Servings servings={progress.servings} onChange={(servings) => patch({ servings })} />
          <IngredientList items={ingredients} checked={progress.checked} onToggle={(index) => patch({ checked: progress.checked.includes(index) ? progress.checked.filter((item) => item !== index) : [...progress.checked, index] })} />
          <ol className="space-y-4">
            {steps.map((item, index) => (
              <li key={item.id} className="rounded-3xl bg-white p-4">
                <p className="font-display text-xl">{index + 1}. {item.title}</p>
                <p className="mt-1 text-lg">{item.instruction}</p>
                {item.timerSeconds ? <p className="mt-2 text-cocoa-soft">About {spokenDuration(item.timerSeconds)}</p> : null}
                {item.tip && <p className="mt-2 text-base">{item.tip}</p>}
              </li>
            ))}
          </ol>
          <button className="rounded-full bg-cocoa px-5 py-4 text-lg font-bold text-cream" type="button" onClick={() => patch({ mode: "guided" })}>Start guided cooking</button>
        </section>
      )}

      {progress.mode === "guided" && step && (
        <section className="space-y-5">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-cocoa-soft">Step {progress.stepIndex + 1} of {steps.length}</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-peach">
              <div className="h-full rounded-full bg-sage transition-all duration-300" style={{ width: `${((progress.stepIndex + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
          <h1 className="font-display text-4xl leading-tight">{step.title}</h1>
          <p className="text-2xl leading-snug">{step.instruction}</p>
          {step.ingredients.length > 0 && (
            <div>
              <h2 className="font-display text-2xl">Ingredients needed</h2>
              <ul className="mt-2 space-y-1 text-xl">
                {step.ingredients.map((item) => <li key={`${item.name}-${item.unit}`}>{formatAmount(item.quantity, item.unit)} {item.name}</li>)}
              </ul>
            </div>
          )}
          {step.tip && <p className="rounded-3xl bg-peach px-4 py-3 text-lg">{step.tip}</p>}
          {step.timerSeconds ? (
            <TimerControls
              minutes={progress.timerMinutes ?? Math.max(1, Math.round(step.timerSeconds / 60))}
              onShorter={() => patch({ timerMinutes: Math.max(1, (progress.timerMinutes ?? Math.max(1, Math.round((step.timerSeconds ?? 60) / 60))) - 1) })}
              onLonger={() => patch({ timerMinutes: (progress.timerMinutes ?? Math.max(1, Math.round((step.timerSeconds ?? 60) / 60))) + 1 })}
              onStart={() => applyVoice(ctx, { type: "start-timer", seconds: (progress.timerMinutes ?? Math.max(1, Math.round((step.timerSeconds ?? 60) / 60))) * 60 })}
              onAction={(action) => applyVoice(ctx, action)}
            />
          ) : null}
          <p className="text-base font-bold text-cocoa" role="status">
            {progress.voice
              ? progress.voiceState === "speaking"
                ? "Microphone is on. Nomi is speaking."
                : "Microphone is on. Say “next step”, “go back”, or “repeat”."
              : progress.voiceState === "unavailable"
                ? "Microphone is off. This browser cannot listen."
                : "Microphone is off."}
          </p>
        </section>
      )}

      {progress.mode === "done" && (
        <section className="space-y-4 text-center">
          <Mascot className="mx-auto h-28" animated />
          <h1 className="font-display text-4xl">You made {recipe.title}.</h1>
          <p className="text-xl">Cooking is finished. Nice work.</p>
          {canDeduct && progress.deducted === null && !alreadyDeducted && (
            <div className="rounded-3xl bg-white p-4 text-left">
              <p className="text-lg">What did you actually use? I will only update the fridge after you confirm.</p>
              <ul className="mt-3 space-y-2">
                {used.map((item, index) => (
                  <li key={item.name} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">{item.name}</span>
                    <input className="w-20 rounded-2xl bg-peach px-3 py-3 text-lg" inputMode="decimal" aria-label={`${item.name} amount`} value={item.quantity} onChange={(event) => setUsed((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, quantity: Number(event.target.value) } : row))} />
                    <span>{item.unit}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid gap-2">
                <button className="min-h-12 rounded-full bg-cocoa px-4 py-3 font-bold text-cream" type="button" onClick={() => void deduct()}>Yes, update my fridge</button>
                <button className="min-h-12 rounded-full bg-peach px-4 py-3 font-bold" type="button" onClick={() => patch({ deducted: [] })}>No, leave it</button>
              </div>
              {progress.deductError && <p className="mt-2 text-cocoa-soft">{progress.deductError}</p>}
            </div>
          )}
          {progress.deducted && progress.deducted.length > 0 && <p>Updated: {progress.deducted.join(", ")}. Your fridge is saved, and I will text you the new list.</p>}
          {progress.deducted && progress.deducted.length === 0 && <p>Your fridge is unchanged.</p>}
          <button className="rounded-full bg-butter px-5 py-4 text-lg font-bold" type="button" onClick={() => patch({ mode: "overview", stepIndex: 0 })}>View the recipe again</button>
        </section>
      )}

      {progress.showIngredients && progress.mode === "guided" && (
        <div className="fixed inset-0 z-20 flex items-end bg-cocoa/40 p-4">
          <div className="max-h-[70dvh] w-full overflow-auto rounded-3xl bg-cream p-4">
            <IngredientList items={ingredients} checked={progress.checked} onToggle={(index) => patch({ checked: progress.checked.includes(index) ? progress.checked.filter((item) => item !== index) : [...progress.checked, index] })} />
            <button className="mt-3 w-full rounded-full bg-cocoa py-3 font-bold text-cream" type="button" onClick={() => patch({ showIngredients: false })}>Close</button>
          </div>
        </div>
      )}

      {progress.mode === "guided" && (
        <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-peach bg-cream/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
            {progress.mode === "guided" && (
              <>
                <button className="rounded-full bg-peach py-4 text-lg font-bold disabled:opacity-40" type="button" disabled={progress.stepIndex === 0} onClick={() => applyVoice(ctx, { type: "previous" })}>Previous step</button>
                {progress.stepIndex >= steps.length - 1 ? (
                  <button className="rounded-full bg-cocoa py-4 text-lg font-bold text-cream" type="button" onClick={() => patch({ mode: "done" })}>Finish cooking</button>
                ) : (
                  <button className="rounded-full bg-cocoa py-4 text-lg font-bold text-cream" type="button" onClick={() => applyVoice(ctx, { type: "next" })}>Next step</button>
                )}
                <button className="min-h-12 rounded-full bg-white py-3 font-bold" type="button" onClick={() => applyVoice(ctx, { type: "repeat" })}>Repeat instruction</button>
                <button className="min-h-12 rounded-full bg-white py-3 font-bold" type="button" onClick={() => patch({ mode: "full" })}>View full recipe</button>
                <button className="rounded-full bg-white py-3 font-bold" type="button" onClick={() => patch({ showIngredients: true })}>View ingredients</button>
                <button className="rounded-full bg-white py-3 font-bold" type="button" onClick={() => patch({ mode: "overview" })}>Exit guided cooking</button>
                <button className="rounded-full bg-white py-3 font-bold" type="button" onClick={() => patch({ narration: !progress.narration })}>{progress.narration ? "Mute Nomi" : "Unmute Nomi"}</button>
                <button className="col-span-2 rounded-full bg-butter py-3 font-bold" type="button" aria-pressed={progress.voice} onClick={listen}>
                  {progress.voice ? "Microphone is on" : "Microphone is off"}
                </button>
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

function TimerControls({ minutes, onShorter, onLonger, onStart, onAction }: { minutes: number; onShorter: () => void; onLonger: () => void; onStart: () => void; onAction: (action: VoiceAction) => void }) {
  return (
    <div className="rounded-3xl bg-white p-4">
      <p className="text-sm font-bold uppercase tracking-wide text-cocoa-soft">Recommended timer</p>
      <p className="font-display text-5xl tabular-nums">{clock(minutes * 60 * 1000)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="rounded-full bg-peach px-4 py-3 text-lg font-bold" type="button" onClick={onShorter}>−1 min</button>
        <button className="rounded-full bg-butter px-4 py-3 text-lg font-bold" type="button" onClick={onStart}>Start timer</button>
        <button className="rounded-full bg-peach px-4 py-3 text-lg font-bold" type="button" onClick={onLonger}>+1 min</button>
        <button className="rounded-full bg-white px-4 py-3 text-lg font-bold" type="button" onClick={() => onAction({ type: "pause" })}>Pause</button>
        <button className="rounded-full bg-white px-4 py-3 text-lg font-bold" type="button" onClick={() => onAction({ type: "resume" })}>Resume</button>
        <button className="rounded-full bg-white px-4 py-3 text-lg font-bold" type="button" onClick={() => onAction({ type: "stop" })}>Stop</button>
        <button className="rounded-full bg-white px-4 py-3 text-lg font-bold" type="button" onClick={() => onAction({ type: "reset" })}>Reset</button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl bg-white px-4 py-3">
      <dt className="text-sm text-cocoa-soft">{label}</dt>
      <dd className="font-display text-2xl">{value}</dd>
    </div>
  );
}

function Servings({ servings, onChange }: { servings: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-3xl bg-white px-4 py-3">
      <p className="font-display text-2xl">Servings</p>
      <div className="flex items-center gap-3">
        <button className="h-12 w-12 rounded-full bg-peach text-2xl font-bold" type="button" onClick={() => onChange(Math.max(1, servings - 1))} aria-label="Fewer servings">−</button>
        <span className="w-8 text-center font-display text-3xl">{servings}</span>
        <button className="h-12 w-12 rounded-full bg-peach text-2xl font-bold" type="button" onClick={() => onChange(Math.min(24, servings + 1))} aria-label="More servings">+</button>
      </div>
    </div>
  );
}

function IngredientList({ items, checked, onToggle }: { items: PublicRecipe["ingredients"]; checked: number[]; onToggle: (index: number) => void }) {
  return (
    <div>
      <h2 className="font-display text-2xl">Ingredients</h2>
      <ul className="mt-2 space-y-2">
        {items.map((item, index) => (
          <li key={`${item.name}-${index}`}>
            <label className="flex items-center gap-3 text-lg">
              <input className="h-6 w-6 accent-cocoa" type="checkbox" checked={checked.includes(index)} onChange={() => onToggle(index)} />
              <span className={checked.includes(index) ? "text-cocoa-soft line-through" : ""}>
                {formatAmount(item.quantity, item.unit)} {item.name}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
