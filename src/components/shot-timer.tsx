import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Crosshair,
  Download,
  Flag,
  History,
  Mic,
  Play,
  Plus,
  Settings2,
  Square,
  Trash2,
  Users,
} from "lucide-react";
import {
  formatTime,
  hitFactor,
  pointsOf,
  tally,
  countsToHits,
  type DrillRep,
  type EventKind,
  type Phase,
  type Power,
  type Session,
  type SplitEvent,
  type Zone,
} from "@/lib/score";

type Tab = "timer" | "shooters" | "setup" | "history";

interface Settings {
  shotLimit: number;
  timeLimit: number;
  markLimit: number;
  delayMin: number;
  delayMax: number;
  threshold: number;
  cooldownMs: number;
  startHz: number;
  endHz: number;
  startMs: number;
  endMs: number;
  loudness: number;
  startVoice: "buzz" | "beep";
  endVoice: "buzz" | "beep";
  power: Power;
  shooter: string;
  drillMode: "free" | "single" | "other" | "multi";
  drillId: DrillId;
  runMode: "once" | "repeat";
  restSec: number;
  multiCount: number;
}

type DrillId = "single" | "double" | "triple" | "failure" | "bill";

const DRILLS: { id: DrillId; name: string; shots: number }[] = [
  { id: "single", name: "1 draw", shots: 1 },
  { id: "double", name: "Double", shots: 2 },
  { id: "triple", name: "Triple", shots: 3 },
  { id: "failure", name: "Failure drill", shots: 3 },
  { id: "bill", name: "Bill drill", shots: 6 },
];

function drillShots(cfg: { drillMode: "free" | "single" | "other" | "multi"; drillId: DrillId }) {
  if (cfg.drillMode === "single") return 1;
  if (cfg.drillMode === "other" || cfg.drillMode === "multi") return DRILLS.find((drill) => drill.id === cfg.drillId)?.shots ?? 1;
  return 0;
}

const DEFAULTS: Settings = {
  shotLimit: 6,
  timeLimit: 0,
  markLimit: 0,
  delayMin: 1,
  delayMax: 4,
  threshold: 0.28,
  cooldownMs: 180,
  startHz: 680,
  endHz: 2100,
  startMs: 500,
  endMs: 300,
  loudness: 0.85,
  startVoice: "buzz",
  endVoice: "buzz",
  power: "minor",
  shooter: "",
  drillMode: "free",
  drillId: "single",
  runMode: "repeat",
  restSec: 3,
  multiCount: 8,
};

const KEYS = {
  settings: "snapsplit.settings",
  shooters: "snapsplit.shooters",
  history: "snapsplit.history",
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function ShotTimer() {
  const [tab, setTab] = useState<Tab>("timer");
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [shooters, setShooters] = useState<string[]>([]);
  const [history, setHistory] = useState<Session[]>([]);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [events, setEvents] = useState<SplitEvent[]>([]);
  const [hits, setHits] = useState<Zone[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const [status, setStatus] = useState("Ready");
  const [level, setLevel] = useState(0);
  const [micOn, setMicOn] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [calStep, setCalStep] = useState<"idle" | "clap" | "shot">("idle");
  const [whatIfId, setWhatIfId] = useState<number | null>(null);
  const [openLogId, setOpenLogId] = useState<number | null>(null);
  const [reps, setReps] = useState<DrillRep[]>([]);

  const settingsRef = useRef(settings);
  const phaseRef = useRef(phase);
  const eventsRef = useRef(events);
  const hitsRef = useRef(hits);
  const startAt = useRef(0);
  const lastPeak = useRef(0);
  const audio = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const armTimer = useRef(0);
  const drillLive = useRef(false);
  const bagRef = useRef<DrillRep[]>([]);
  const bagId = useRef(0);
  const drillStart = useRef(0);

  settingsRef.current = settings;
  phaseRef.current = phase;
  eventsRef.current = events;
  hitsRef.current = hits;

  useEffect(() => {
    const stored = readJson<Partial<Settings> & { drill?: number }>(KEYS.settings, {});
    const next: Settings = { ...DEFAULTS, ...stored, drillMode: stored.drillMode ?? DEFAULTS.drillMode, drillId: stored.drillId ?? DEFAULTS.drillId };
    if (stored.drill === 1) next.drillMode = "single";
    if (stored.drill === 2) {
      next.drillMode = "other";
      next.drillId = "double";
    }
    setSettings(next);
    setShooters(readJson<string[]>(KEYS.shooters, []));
    setHistory(readJson<Session[]>(KEYS.history, []));
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  }, [settings, ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEYS.shooters, JSON.stringify(shooters));
  }, [shooters, ready]);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(KEYS.history, JSON.stringify(history.slice(0, 200)));
  }, [history, ready]);

  useEffect(() => {
    const unlock = () => {
      const ctx = ensureAudio();
      if (!ctx) return;
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
    };
    window.addEventListener("pointerdown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      cancelAnimationFrame(raf.current);
      window.clearTimeout(armTimer.current);
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function patch(partial: Partial<Settings>) {
    setSettings((current) => ({ ...current, ...partial }));
  }

  function ensureAudio() {
    if (!audio.current) {
      const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audio.current = new Ctx();
    }
    if (audio.current.state === "suspended") void audio.current.resume();
    return audio.current;
  }

  function tone(hz: number, ms: number, peak: number) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = hz;
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.03);
  }

  function harshTone(hz: number, ms: number, peak: number) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const mix = ctx.createGain();
    mix.gain.value = peak;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(64);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 16);
    }
    shaper.curve = curve;
    shaper.oversample = "4x";
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    const seconds = ms / 1000;
    gain.gain.setValueAtTime(1, t);
    gain.gain.setValueAtTime(1, t + Math.max(0.01, seconds - 0.015));
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    for (const factor of [1, 2, 3, 4]) {
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.value = hz * factor;
      osc.connect(mix);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    }
    mix.connect(shaper).connect(gain).connect(ctx.destination);
  }

  function clampMs(value: number, fallback: number) {
    if (!Number.isFinite(value)) return fallback;
    return Math.min(2000, Math.max(40, value));
  }

  function startBeep() {
    const hz = settingsRef.current.startHz;
    const ms = clampMs(settingsRef.current.startMs, 500);
    const peak = Math.min(1, Math.max(0.15, settingsRef.current.loudness || 0.85));
    if (settingsRef.current.startVoice === "beep") tone(hz, ms, peak);
    else harshTone(hz, ms, peak);
  }

  function endBeep() {
    const hz = settingsRef.current.endHz;
    const ms = clampMs(settingsRef.current.endMs, 300);
    const peak = Math.min(1, Math.max(0.15, settingsRef.current.loudness || 0.85));
    if (settingsRef.current.endVoice === "beep") tone(hz, ms, peak);
    else harshTone(hz, ms, peak);
  }

  function rms() {
    const node = analyser.current;
    if (!node) return 0;
    const data = new Uint8Array(node.fftSize);
    node.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const value = (data[i] - 128) / 128;
      sum += value * value;
    }
    return Math.sqrt(sum / data.length);
  }

  function pushEvent(type: EventKind) {
    if (phaseRef.current !== "running") return;
    const t = (performance.now() - startAt.current) / 1000;
    const next = [...eventsRef.current, { type, t }];
    eventsRef.current = next;
    setEvents(next);
    maybeFinish(next, t);
  }

  function maybeFinish(list: SplitEvent[], seconds: number) {
    const cfg = settingsRef.current;
    if (cfg.runMode === "once") return;
    const shotLimit = drillShots(cfg) > 0 ? drillShots(cfg) : cfg.shotLimit;
    const shots = list.filter((event) => event.type === "shot").length;
    const marks = list.filter((event) => event.type === "mark").length;
    const any = shotLimit > 0 || cfg.timeLimit > 0 || cfg.markLimit > 0;
    const hit =
      (shotLimit > 0 && shots >= shotLimit) ||
      (cfg.timeLimit > 0 && seconds >= cfg.timeLimit) ||
      (cfg.markLimit > 0 && marks >= cfg.markLimit);
    if (any && hit) finish(seconds, drillLive.current);
  }

  function repTitle() {
    const cfg = settingsRef.current;
    if (cfg.drillMode === "single") return "1 draw";
    return DRILLS.find((drill) => drill.id === cfg.drillId)?.name ?? "Drill";
  }

  function publishDrill() {
    const repsNow = bagRef.current;
    if (repsNow.length === 0) return;
    const shooting = repsNow.reduce((sum, rep) => sum + rep.duration, 0);
    const pts = pointsOf(hitsRef.current, settingsRef.current.power);
    const name = repTitle();
    const label = settingsRef.current.drillMode === "multi" ? `Multi · ${name}` : name;
    const session: Session = {
      id: bagId.current,
      when: new Date().toISOString(),
      shooter: settingsRef.current.shooter || "Unnamed",
      power: settingsRef.current.power,
      hits: [...hitsRef.current],
      points: pts,
      hitFactor: hitFactor(pts, shooting),
      events: repsNow.flatMap((rep) => rep.shots.map((t) => ({ type: "shot" as const, t }))),
      duration: shooting,
      drill: `${label} × ${repsNow.length}`,
      reps: repsNow.map((rep) => ({ shots: [...rep.shots], duration: rep.duration })),
      span: drillStart.current ? (performance.now() - drillStart.current) / 1000 : shooting,
    };
    setHistory((list) => {
      const index = list.findIndex((item) => item.id === session.id);
      if (index < 0) return [session, ...list].slice(0, 200);
      const next = [...list];
      next[index] = session;
      return next;
    });
    setReps(session.reps ?? []);
  }

  function pauseBeep() {
    const peak = Math.min(1, Math.max(0.15, settingsRef.current.loudness || 0.85));
    tone(1100, 160, peak);
  }

  function finish(seconds: number, saveLoop: boolean) {
    if (phaseRef.current !== "running") return;
    const cfg = settingsRef.current;
    const last = [...eventsRef.current].reverse().find((event) => event.type === "shot");
    const timed = last ? last.t : seconds;
    if (cfg.drillMode === "free" || cfg.runMode === "once") {
      endBeep();
      phaseRef.current = "review";
      setPhase("review");
      setElapsed(timed);
      setStatus(last ? `Time ${formatTime(timed)} — stopped on the last shot` : "String complete — score the paper, then save");
      return;
    }
    const shots = eventsRef.current.filter((event) => event.type === "shot").map((event) => event.t);
    if (shots.length > 0 || timed >= 0.05) {
      bagRef.current = [...bagRef.current, { shots, duration: timed }];
      publishDrill();
    }
    const target = Math.max(1, Math.round(cfg.multiCount) || 1);
    const more = saveLoop && drillLive.current && (cfg.drillMode !== "multi" || bagRef.current.length < target);
    if (!more) {
      endBeep();
      drillLive.current = false;
      const total = bagRef.current.reduce((sum, rep) => sum + rep.duration, 0);
      const shotCount = bagRef.current.reduce((sum, rep) => sum + rep.shots.length, 0);
      setElapsed(total);
      phaseRef.current = "review";
      setPhase("review");
      setStatus(`Score the paper · ${shotCount} shots · ${formatTime(total)} total · last shot`);
      publishDrill();
      return;
    }
    const rest = Math.max(0.5, cfg.restSec);
    window.clearTimeout(armTimer.current);
    if (cfg.drillMode === "multi") {
      phaseRef.current = "pause";
      setPhase("pause");
      setElapsed(timed);
      setStatus(`Pause · ${bagRef.current.length} of ${target} · next in ${rest.toFixed(1)}s`);
      armTimer.current = window.setTimeout(() => {
        if (!drillLive.current || phaseRef.current !== "pause") return;
        pauseBeep();
        eventsRef.current = [];
        setEvents([]);
        setElapsed(0);
        startAt.current = performance.now();
        lastPeak.current = performance.now() + Math.max(0, 160 - settingsRef.current.cooldownMs);
        phaseRef.current = "running";
        setPhase("running");
        setStatus(`Go · ${bagRef.current.length + 1} of ${target}`);
      }, rest * 1000);
      return;
    }
    endBeep();
    phaseRef.current = "idle";
    setPhase("idle");
    setElapsed(timed);
    setStatus(`Saved in this drill. Next rep in ${rest.toFixed(1)}s`);
    armTimer.current = window.setTimeout(() => {
      if (!drillLive.current) return;
      void beginString();
    }, rest * 1000);
  }

  function loop() {
    const nodeLevel = rms();
    setLevel(nodeLevel);
    if (phaseRef.current === "running") {
      const seconds = (performance.now() - startAt.current) / 1000;
      setElapsed(seconds);
      const now = performance.now();
      if (nodeLevel >= settingsRef.current.threshold && now - lastPeak.current > settingsRef.current.cooldownMs) {
        lastPeak.current = now;
        pushEvent("shot");
      } else {
        maybeFinish(eventsRef.current, seconds);
      }
    }
    raf.current = requestAnimationFrame(loop);
  }

  async function listen() {
    if (stream.current) return true;
    const attempts: MediaStreamConstraints[] = [
      { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } },
      { audio: true },
    ];
    let media: MediaStream | null = null;
    for (const constraints of attempts) {
      try {
        media = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch {
        media = null;
      }
    }
    if (!media) {
      setStatus("Microphone blocked — you can still log shots by hand");
      return false;
    }
    try {
      const ctx = ensureAudio();
      if (!ctx) throw new Error("Audio unavailable");
      if (ctx.state === "suspended") await ctx.resume();
      const source = ctx.createMediaStreamSource(media);
      const node = ctx.createAnalyser();
      node.fftSize = 1024;
      source.connect(node);
      stream.current = media;
      analyser.current = node;
      setMicOn(true);
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(loop);
      return true;
    } catch {
      media.getTracks().forEach((track) => track.stop());
      setStatus("Microphone blocked — you can still log shots by hand");
      return false;
    }
  }

  function saveCurrent() {
    if (phaseRef.current !== "review" && eventsRef.current.length === 0 && hitsRef.current.length === 0) return;
    if (phase === "running" || phase === "armed" || phase === "pause") return;
    const duration = elapsed;
    const scored = hitsRef.current;
    const pts = pointsOf(scored, settingsRef.current.power);
    const session: Session = {
      id: Date.now(),
      when: new Date().toISOString(),
      shooter: settingsRef.current.shooter || "Unnamed",
      power: settingsRef.current.power,
      hits: [...scored],
      points: pts,
      hitFactor: hitFactor(pts, duration),
      events: [...eventsRef.current],
      duration,
    };
    if (session.events.length === 0 && session.hits.length === 0) return;
    setHistory((list) => [session, ...list].slice(0, 200));
  }

  async function beginString() {
    if (phaseRef.current === "armed" || phaseRef.current === "running") return;
    window.clearTimeout(armTimer.current);
    await listen();
    const min = Math.max(0, settingsRef.current.delayMin);
    const max = Math.max(min, settingsRef.current.delayMax);
    const delay = min + Math.random() * (max - min);
    setEvents([]);
    eventsRef.current = [];
    if (bagRef.current.length === 0) {
      setHits([]);
      hitsRef.current = [];
    }
    setElapsed(0);
    phaseRef.current = "armed";
    setPhase("armed");
    const name = repTitle();
    const label = settingsRef.current.drillMode === "free" ? "" : `${name} · `;
    setStatus(`${label}Stand by ${delay.toFixed(1)}s`);
    if (!raf.current) raf.current = requestAnimationFrame(loop);
    armTimer.current = window.setTimeout(() => {
      if (phaseRef.current !== "armed") return;
      startBeep();
      const now = performance.now();
      if (!drillStart.current) drillStart.current = now;
      startAt.current = now;
      const beepMs = clampMs(settingsRef.current.startMs, 500);
      lastPeak.current = now + Math.max(0, beepMs - settingsRef.current.cooldownMs);
      phaseRef.current = "running";
      setPhase("running");
      setStatus(drillShots(settingsRef.current) > 0 ? "Go — shoot" : "Go");
      if (!raf.current) raf.current = requestAnimationFrame(loop);
    }, delay * 1000);
  }

  async function start() {
    if (phase === "armed" || phase === "running" || phase === "pause") return;
    if (phase === "review") {
      if (bagRef.current.length) publishDrill();
      else saveCurrent();
    }
    ensureAudio();
    bagRef.current = [];
    bagId.current = Date.now();
    drillStart.current = 0;
    setReps([]);
    drillLive.current = settings.drillMode !== "free" && settings.runMode === "repeat";
    await beginString();
  }

  function stop() {
    drillLive.current = false;
    window.clearTimeout(armTimer.current);
    if (phaseRef.current === "running") {
      const now = (performance.now() - startAt.current) / 1000;
      const lastShot = [...eventsRef.current].reverse().find((event) => event.type === "shot");
      finish(lastShot ? lastShot.t : now, false);
      return;
    }
    if (phaseRef.current === "pause" || phaseRef.current === "armed") {
      if (bagRef.current.length) {
        const total = bagRef.current.reduce((sum, rep) => sum + rep.duration, 0);
        const shotCount = bagRef.current.reduce((sum, rep) => sum + rep.shots.length, 0);
        setElapsed(total);
        phaseRef.current = "review";
        setPhase("review");
        setStatus(`Score the paper · ${shotCount} shots · ${formatTime(total)} total`);
        publishDrill();
        return;
      }
      phaseRef.current = "idle";
      setPhase("idle");
      setStatus("Stopped");
      return;
    }
    phaseRef.current = "idle";
    setPhase("idle");
    setStatus("Stopped");
  }

  function addHit(zone: Zone) {
    const next = [...hitsRef.current, zone];
    hitsRef.current = next;
    setHits(next);
    if (bagRef.current.length) publishDrill();
  }

  function removeHit(zone: Zone) {
    const index = hitsRef.current.lastIndexOf(zone);
    if (index < 0) return;
    const next = hitsRef.current.filter((_, i) => i !== index);
    hitsRef.current = next;
    setHits(next);
    if (bagRef.current.length) publishDrill();
  }

  function collectPeak(ms: number) {
    return new Promise<number>((resolve) => {
      const samples: number[] = [];
      const started = performance.now();
      const tick = () => {
        samples.push(rms());
        if (performance.now() - started < ms) requestAnimationFrame(tick);
        else resolve(samples.length ? Math.max(...samples) : 0);
      };
      tick();
    });
  }

  async function calibrate() {
    if (phaseRef.current === "running" || phaseRef.current === "armed") {
      setStatus("Stop the string before calibrating");
      return;
    }
    const ok = await listen();
    if (!ok) return;
    setCalStep("clap");
    setStatus("Stay quiet for a moment");
    const ambient = await collectPeak(800);
    tone(880, 140, 0.35);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
    setStatus("Clap once, close to the phone");
    const clap = await collectPeak(2800);
    if (clap < Math.max(0.07, ambient * 1.7)) {
      setCalStep("idle");
      setStatus("Didn't catch the clap. Try again, louder and closer.");
      return;
    }
    setCalStep("shot");
    setStatus(`Clap heard. Now fire one shot.`);
    const shot = await collectPeak(5000);
    if (shot < Math.max(0.07, ambient * 1.7)) {
      setCalStep("idle");
      setStatus("Clap was fine. Didn't catch the shot — try the shot again.");
      return;
    }
    const quieter = Math.min(clap, shot);
    const threshold = Math.min(0.85, Math.max(0.08, ambient + (quieter - ambient) * 0.45));
    patch({ threshold: Number(threshold.toFixed(2)) });
    setCalStep("idle");
    setStatus(`Set. Clap ${clap.toFixed(2)}, shot ${shot.toFixed(2)}, threshold ${threshold.toFixed(2)}`);
  }

  function addShooter() {
    const name = nameDraft.trim().slice(0, 40);
    if (!name) return;
    setShooters((list) => (list.includes(name) ? list : [...list, name]));
    patch({ shooter: name });
    setNameDraft("");
    setTab("timer");
  }

  function exportCsv() {
    const rows = [
      ["when", "shooter", "power", "points", "hit_factor", "duration", "index", "type", "time", "split", "hits"],
    ];
    for (const session of history) {
      let prev = 0;
      const hitList = session.hits.join(" ");
      if (session.events.length === 0) {
        rows.push([
          session.when,
          session.shooter,
          session.power,
          String(session.points),
          session.hitFactor.toFixed(3),
          session.duration.toFixed(3),
          "",
          "",
          "",
          "",
          hitList,
        ]);
      }
      session.events.forEach((event, index) => {
        rows.push([
          session.when,
          session.shooter,
          session.power,
          String(session.points),
          session.hitFactor.toFixed(3),
          session.duration.toFixed(3),
          String(index + 1),
          event.type,
          event.t.toFixed(3),
          (event.t - prev).toFixed(3),
          hitList,
        ]);
        prev = event.t;
      });
    }
    const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "snapsplit.csv";
    link.click();
  }

  const counts = tally(hits);
  const points = pointsOf(hits, settings.power);
  const priorTime = reps.reduce((sum, rep) => sum + rep.duration, 0);
  const priorShots = reps.reduce((sum, rep) => sum + rep.shots.length, 0);
  const liveShots = events.filter((event) => event.type === "shot").length;
  const totalShots = phase === "running" ? priorShots + liveShots : priorShots || liveShots;
  const totalTime = phase === "running" ? priorTime + elapsed : priorTime || elapsed;
  const hf = hitFactor(points, totalTime);
  const shots = totalShots;
  const marks = events.filter((event) => event.type === "mark").length;
  const last = events.at(-1);
  const prev = events.at(-2);
  const split = last && prev ? formatTime(last.t - prev.t) : "—";

  return (
    <main className="mx-auto min-h-screen w-full max-w-lg px-4 pb-10 pt-5">
      {phase === "armed" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-4 text-center">
          <p className="font-display text-[22vw] leading-[0.82] font-bold tracking-tight text-fg uppercase">
            Stand
            <br />
            By
          </p>
          <p className="mt-8 text-xl text-brass">{status}</p>
          <button type="button" className="absolute right-4 bottom-8 left-4 h-14 rounded-xl bg-stop font-semibold text-stop-ink" onClick={stop}>
            Stop
          </button>
        </div>
      )}
      {phase === "pause" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-4 text-center">
          <p className="font-display text-[22vw] leading-none font-bold tracking-tight text-fg uppercase">Pause</p>
          <p className="mt-8 text-xl text-brass">{status}</p>
          <button type="button" className="absolute right-4 bottom-8 left-4 h-14 rounded-xl bg-stop font-semibold text-stop-ink" onClick={stop}>
            Stop
          </button>
        </div>
      )}
      <header className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-sm tracking-[0.22em] text-brass uppercase">Range practice</p>
          <h1 className="font-display text-4xl leading-none font-bold tracking-wide text-fg">SnapSplit</h1>
        </div>
        <Mic className={micOn ? "size-5 text-go" : "size-5 text-muted"} aria-hidden />
      </header>

      <nav className="mb-4 grid grid-cols-4 gap-1 rounded-2xl bg-surface p-1">
        <TabButton active={tab === "timer"} onClick={() => setTab("timer")} icon={<Crosshair className="size-4" />} label="Timer" />
        <TabButton active={tab === "shooters"} onClick={() => setTab("shooters")} icon={<Users className="size-4" />} label="Names" />
        <TabButton active={tab === "setup"} onClick={() => setTab("setup")} icon={<Settings2 className="size-4" />} label="Setup" />
        <TabButton active={tab === "history"} onClick={() => setTab("history")} icon={<History className="size-4" />} label="Log" />
      </nav>

      {tab === "timer" && (
        <section className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <label className="mb-1 block text-xs tracking-wide text-muted uppercase" htmlFor="shooter">
              Shooter
            </label>
            <select
              id="shooter"
              className="mb-3 h-11 w-full rounded-xl border border-line bg-raised px-3 text-fg"
              value={settings.shooter}
              onChange={(event) => patch({ shooter: event.target.value })}
            >
              <option value="">Unnamed</option>
              {shooters.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`h-11 rounded-xl font-semibold ${settings.power === "minor" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
                onClick={() => patch({ power: "minor" })}
              >
                Minor
              </button>
              <button
                type="button"
                className={`h-11 rounded-xl font-semibold ${settings.power === "major" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
                onClick={() => patch({ power: "major" })}
              >
                Major
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface px-4 py-5 text-center">
            <p className="font-display text-7xl leading-tight font-bold tabular-nums tracking-tight">{formatTime(phase === "review" && priorTime > 0 ? priorTime : elapsed)}</p>
            {priorTime > 0 && phase !== "review" && (
              <p className="mt-1 text-sm tabular-nums text-fg">String {formatTime(totalTime)} · {totalShots} shots</p>
            )}
            <p className="mt-2 min-h-5 text-sm text-brass">{status}</p>
            <dl className="mt-4 grid grid-cols-4 gap-2 text-xs text-muted">
              <Stat label="Shots" value={String(shots)} />
              <Stat label="Marks" value={String(marks)} />
              <Stat label="Split" value={split} />
              <Stat label="HF" value={events.length || hits.length ? hf.toFixed(2) : "—"} />
            </dl>
            <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-bg">
              <div className="h-full bg-brass" style={{ width: `${Math.min(100, level * 220)}%` }} />
              <span
                className="absolute top-0 bottom-0 w-0.5 bg-fg"
                style={{ left: `${Math.min(98, settings.threshold * 100)}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`h-11 rounded-xl text-sm font-semibold ${settings.runMode === "once" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
              onClick={() => {
                drillLive.current = false;
                patch({ runMode: "once" });
              }}
            >
              Once
            </button>
            <button
              type="button"
              className={`h-11 rounded-xl text-sm font-semibold ${settings.runMode === "repeat" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
              onClick={() => patch({ runMode: "repeat" })}
            >
              Repeat
            </button>
          </div>
          {settings.runMode === "repeat" && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              className={`h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "single" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
              onClick={() => {
                if (settings.drillMode === "single") {
                  drillLive.current = false;
                  patch({ drillMode: "free" });
                  return;
                }
                patch({ drillMode: "single", drillId: "single" });
              }}
            >
              1 draw
            </button>
            <button
              type="button"
              className={`h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "other" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
              onClick={() => {
                if (settings.drillMode === "other") {
                  drillLive.current = false;
                  patch({ drillMode: "free" });
                  return;
                }
                patch({ drillMode: "other" });
              }}
            >
              Other
            </button>
            <button
              type="button"
              className={`h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "multi" ? "bg-brass text-ink" : "bg-raised text-fg"}`}
              onClick={() => {
                if (settings.drillMode === "multi") {
                  drillLive.current = false;
                  patch({ drillMode: "free" });
                  return;
                }
                patch({ drillMode: "multi" });
              }}
            >
              Multi
            </button>
          </div>
          )}
          {settings.runMode === "repeat" && (settings.drillMode === "other" || settings.drillMode === "multi") && (
            <div className="grid grid-cols-2 gap-2">
              {DRILLS.map((drill) => (
                <button
                  key={drill.id}
                  type="button"
                  className={`h-11 rounded-xl text-sm font-semibold ${settings.drillId === drill.id ? "bg-brass text-ink" : "bg-raised text-fg"}`}
                  onClick={() => patch({ drillId: drill.id })}
                >
                  {drill.name}
                  <span className="ml-1 text-xs font-medium opacity-80">{drill.shots}</span>
                </button>
              ))}
            </div>
          )}
          {settings.runMode === "repeat" && settings.drillMode === "multi" && (
            <label className="block text-xs tracking-wide text-muted uppercase">
              How many times
              <input
                type="number"
                min={1}
                step={1}
                value={settings.multiCount}
                onChange={(event) => patch({ multiCount: Math.max(1, Number(event.target.value) || 1) })}
                className="mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
              />
            </label>
          )}
          {settings.runMode === "repeat" && settings.drillMode !== "free" && (
            <label className="block text-xs tracking-wide text-muted uppercase">
              {settings.drillMode === "multi" ? "Pause between reps (s)" : "Seconds between beeps"}
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={settings.restSec}
                onChange={(event) => patch({ restSec: Number(event.target.value) })}
                className="mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
              />
            </label>
          )}
          {settings.runMode === "once" && (
            <p className="text-center text-xs text-muted">
              Shoot the stage, then press End. The clock stops on the last shot, not when you press the button.
            </p>
          )}
          {settings.runMode === "repeat" && settings.drillMode === "multi" && (
            <p className="text-center text-xs text-muted">
              One start, a pause between reps, one end. All {settings.multiCount} reps are one string. Score the hits once. Hit factor uses the total time.
            </p>
          )}
          {settings.runMode === "repeat" && settings.drillMode !== "free" && settings.drillMode !== "multi" && (
            <p className="text-center text-xs text-muted">
              Keeps going until you stop. Every rep stays in one string. Score the hits once. Hit factor is those points divided by the total time.
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <button type="button" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-go font-semibold text-go-ink" onClick={() => void start()} disabled={phase === "armed" || phase === "running" || phase === "pause"}>
              <Play className="size-4" /> Start
            </button>
            <button type="button" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-mark font-semibold text-mark-ink disabled:opacity-40" disabled={phase !== "running"} onClick={() => pushEvent("shot")}>
              <Crosshair className="size-4" /> Shot
            </button>
            <button type="button" className="flex h-14 items-center justify-center gap-2 rounded-xl bg-stop font-semibold text-stop-ink" onClick={stop}>
              <Square className="size-4" /> {settings.runMode === "once" ? "End" : "Stop"}
            </button>
          </div>
          <button type="button" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-raised font-semibold disabled:opacity-40" disabled={phase !== "running"} onClick={() => pushEvent("mark")}>
            <Flag className="size-4" /> Mark
          </button>

          <div className="grid grid-cols-5 gap-1">
            <ZoneStack zone="A" label="A" className="bg-go text-go-ink" count={counts.A} onAdd={() => addHit("A")} onRemove={() => removeHit("A")} />
            <ZoneStack zone="C" label="C" className="bg-zone-c text-fg" count={counts.C} onAdd={() => addHit("C")} onRemove={() => removeHit("C")} />
            <ZoneStack zone="D" label="D" className="bg-zone-d text-ink" count={counts.D} onAdd={() => addHit("D")} onRemove={() => removeHit("D")} />
            <ZoneStack zone="M" label="M" className="bg-stop text-stop-ink" count={counts.M} onAdd={() => addHit("M")} onRemove={() => removeHit("M")} />
            <ZoneStack zone="NS" label="NS" className="bg-ns text-fg" count={counts.NS} onAdd={() => addHit("NS")} onRemove={() => removeHit("NS")} />
          </div>
          {(phase === "review" || hits.length > 0) && totalTime > 0 && (
            <div className="rounded-2xl border border-brass/50 bg-surface px-4 py-4 text-center">
              <p className="text-xs tracking-[0.18em] text-muted uppercase">Hit factor</p>
              <p className="font-display text-6xl leading-none font-bold tabular-nums text-brass">{hf.toFixed(2)}</p>
              <p className="mt-2 text-sm text-muted">{points} pts · {formatTime(totalTime)} · {settings.power}</p>
            </div>
          )}
          {phase === "review" && (
            <button type="button" className="h-12 w-full rounded-xl bg-brass font-semibold text-ink" onClick={() => {
              if (bagRef.current.length) publishDrill();
              else saveCurrent();
              setStatus("Saved");
              setPhase("idle");
              phaseRef.current = "idle";
            }}>
              Save string
            </button>
          )}

          <div className="overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-left text-sm tabular-nums">
              <thead className="bg-raised text-xs tracking-wide text-muted uppercase">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Time</th>
                  <th className="px-3 py-2 font-medium">Split</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 && (
                  <tr>
                    <td className="px-3 py-4 text-muted" colSpan={4}>
                      Splits show up after the buzzer.
                    </td>
                  </tr>
                )}
                {events.map((event, index) => {
                  const previous = index === 0 ? 0 : events[index - 1].t;
                  return (
                    <tr key={`${event.t}-${index}`} className="border-t border-line">
                      <td className="px-3 py-2">{index + 1}</td>
                      <td className="px-3 py-2 capitalize">{event.type}</td>
                      <td className="px-3 py-2">{formatTime(event.t)}</td>
                      <td className="px-3 py-2">{formatTime(event.t - previous)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {reps.length > 0 && <RepSummary reps={reps} />}
        </section>
      )}

      {tab === "shooters" && (
        <section className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-sm text-muted">Add the squad once. Pick the name on the timer before you beep.</p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addShooter();
            }}
          >
            <input
              className="h-11 flex-1 rounded-xl border border-line bg-raised px-3"
              placeholder="Shooter name"
              value={nameDraft}
              maxLength={40}
              onChange={(event) => setNameDraft(event.target.value)}
            />
            <button type="submit" className="flex h-11 items-center gap-1 rounded-xl bg-brass px-4 font-semibold text-ink">
              <Plus className="size-4" /> Add
            </button>
          </form>
          <ul className="mt-4 space-y-2">
            {shooters.length === 0 && <li className="text-sm text-muted">No names yet.</li>}
            {shooters.map((name) => (
              <li key={name} className="flex items-center justify-between rounded-xl bg-raised px-3 py-2">
                <span>{name}</span>
                <button
                  type="button"
                  className="flex size-11 items-center justify-center text-muted"
                  aria-label={`Remove ${name}`}
                  onClick={() => {
                    setShooters((list) => list.filter((item) => item !== name));
                    if (settings.shooter === name) patch({ shooter: "" });
                  }}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === "setup" && (
        <section className="space-y-3">
          <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
            <NumberField label="Stop after shots (0 = off)" value={settings.shotLimit} min={0} step={1} onChange={(value) => patch({ shotLimit: value })} />
            <NumberField label="Stop after seconds (0 = off)" value={settings.timeLimit} min={0} step={0.1} onChange={(value) => patch({ timeLimit: value })} />
            <NumberField label="Stop after marks (0 = off)" value={settings.markLimit} min={0} step={1} onChange={(value) => patch({ markLimit: value })} />
            <NumberField label="Seconds between beeps" value={settings.restSec} min={0.5} step={0.5} onChange={(value) => patch({ restSec: value })} />
            <NumberField label="Start delay min (s)" value={settings.delayMin} min={0} step={0.1} onChange={(value) => patch({ delayMin: value })} />
            <NumberField label="Start delay max (s)" value={settings.delayMax} min={0} step={0.1} onChange={(value) => patch({ delayMax: value })} />
          </div>
          <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
            <label className="block text-xs tracking-wide text-muted uppercase" htmlFor="threshold">
              Mic {settings.threshold.toFixed(2)}
            </label>
            <input
              id="threshold"
              type="range"
              min={0.05}
              max={0.85}
              step={0.01}
              value={settings.threshold}
              onChange={(event) => patch({ threshold: Number(event.target.value) })}
              className="w-full accent-brass"
            />
            <div className="flex justify-between text-xs text-muted">
              <span>Picks up more</span>
              <span>Ignores more</span>
            </div>
            <NumberField label="Shot cooldown (ms)" value={settings.cooldownMs} min={60} step={10} onChange={(value) => patch({ cooldownMs: value })} />
            <p className="text-xs tracking-wide text-muted uppercase">Start</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`h-11 rounded-xl font-semibold ${settings.startVoice === "buzz" ? "bg-brass text-ink" : "bg-raised"}`} onClick={() => patch({ startVoice: "buzz" })}>
                Buzz
              </button>
              <button type="button" className={`h-11 rounded-xl font-semibold ${settings.startVoice === "beep" ? "bg-brass text-ink" : "bg-raised"}`} onClick={() => patch({ startVoice: "beep" })}>
                Beep
              </button>
            </div>
            <NumberField label="Start length (ms)" value={settings.startMs} min={40} step={10} onChange={(value) => patch({ startMs: value })} />
            <label className="block text-xs tracking-wide text-muted uppercase" htmlFor="startHz">
              Start pitch {settings.startHz} Hz
            </label>
            <input id="startHz" type="range" min={180} max={2000} step={10} value={settings.startHz} onChange={(event) => patch({ startHz: Number(event.target.value) })} className="w-full accent-brass" />
            <p className="text-xs tracking-wide text-muted uppercase">End</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={`h-11 rounded-xl font-semibold ${settings.endVoice === "buzz" ? "bg-brass text-ink" : "bg-raised"}`} onClick={() => patch({ endVoice: "buzz" })}>
                Buzz
              </button>
              <button type="button" className={`h-11 rounded-xl font-semibold ${settings.endVoice === "beep" ? "bg-brass text-ink" : "bg-raised"}`} onClick={() => patch({ endVoice: "beep" })}>
                Beep
              </button>
            </div>
            <NumberField label="End length (ms)" value={settings.endMs} min={40} step={10} onChange={(value) => patch({ endMs: value })} />
            <label className="block text-xs tracking-wide text-muted uppercase" htmlFor="endHz">
              End pitch {settings.endHz} Hz
            </label>
            <input id="endHz" type="range" min={400} max={4000} step={10} value={settings.endHz} onChange={(event) => patch({ endHz: Number(event.target.value) })} className="w-full accent-brass" />
            <label className="block text-xs tracking-wide text-muted uppercase" htmlFor="loudness">
              Loudness {Math.round(settings.loudness * 100)}%
            </label>
            <input id="loudness" type="range" min={0.2} max={1} step={0.05} value={settings.loudness} onChange={(event) => patch({ loudness: Number(event.target.value) })} className="w-full accent-brass" />
            <p className="text-sm text-brass">{status}</p>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <p className={`rounded-xl py-2 ${calStep === "clap" ? "bg-brass text-ink" : "bg-raised text-muted"}`}>1. Clap</p>
              <p className={`rounded-xl py-2 ${calStep === "shot" ? "bg-brass text-ink" : "bg-raised text-muted"}`}>2. One shot</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="h-11 rounded-xl bg-raised font-semibold" onClick={() => void calibrate()} disabled={calStep !== "idle"}>
                {calStep === "idle" ? "Calibrate" : "Listening…"}
              </button>
              <button type="button" className="h-11 rounded-xl bg-raised font-semibold" onClick={() => startBeep()}>
                Test start
              </button>
              <button type="button" className="h-11 rounded-xl bg-raised font-semibold" onClick={() => endBeep()}>
                Test end
              </button>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              Calibration listens for a clap, then one shot, and sets the line between room noise and the quieter of the two. Drill mode on the timer restarts itself. Practice only — not for match timing.
            </p>
          </div>
        </section>
      )}

      {tab === "history" && (
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brass font-semibold text-ink" onClick={exportCsv}>
              <Download className="size-4" /> CSV
            </button>
            <button
              type="button"
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-raised"
              onClick={() => {
                if (window.confirm("Clear the local log?")) setHistory([]);
              }}
            >
              <Trash2 className="size-4" /> Clear
            </button>
          </div>
          {history.length === 0 && (
            <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-muted">Nothing saved yet.</p>
          )}
          {history.map((session) => {
            const zone = tally(session.hits);
            const open = openLogId === session.id;
            const what = whatIfId === session.id;
            const stats = session.reps && session.reps.length > 0 ? summarize(session.reps) : null;
            return (
              <article key={session.id} className="rounded-2xl border border-line bg-surface p-4">
                <h2 className="font-semibold">{session.drill ? `${session.drill} · ` : ""}{session.shooter}</h2>
                <p className="text-xs text-muted">{new Date(session.when).toLocaleString()}</p>
                {stats ? (
                  <div className="mt-2 space-y-1 text-sm">
                    <p>
                      {session.events.filter((event) => event.type === "shot").length} shots · {formatTime(session.duration)} · {session.points} pts · HF {session.hitFactor.toFixed(2)}
                    </p>
                    <p className="text-muted">
                      {stats.count} reps
                      {session.span ? ` · span ${formatTime(session.span)}` : ""} · best {formatTime(stats.best)} · avg {formatTime(stats.avg)} · worst {formatTime(stats.worst)}
                    </p>
                    <p className="text-muted">Spread {formatTime(stats.spread)} · first-shot avg {formatTime(stats.firstAvg)}</p>
                  </div>
                ) : (
                  <>
                    <p className="mt-2 text-sm">
                      {formatTime(session.duration)} · {session.points} pts · HF {session.hitFactor.toFixed(2)} · {session.power}
                    </p>
                    <p className="text-sm text-muted">
                      A{zone.A} C{zone.C} D{zone.D} M{zone.M} NS{zone.NS} · {session.events.filter((event) => event.type === "shot").length} shots
                    </p>
                    <SplitList events={session.events} />
                  </>
                )}
                {stats && (
                  <button type="button" className="mt-3 h-11 w-full rounded-xl bg-raised text-sm font-semibold" onClick={() => setOpenLogId(open ? null : session.id)}>
                    {open ? "Hide reps" : "Open reps"}
                  </button>
                )}
                {stats && open && <RepSummary reps={session.reps ?? []} />}
                {stats && (
                  <p className="mt-2 text-sm text-muted">
                    {session.points} pts · HF {session.hitFactor.toFixed(2)} · {session.power} · A{zone.A} C{zone.C} D{zone.D} M{zone.M} NS{zone.NS}
                  </p>
                )}
                <button
                  type="button"
                  className="mt-3 h-11 w-full rounded-xl bg-raised text-sm font-semibold"
                  onClick={() => setWhatIfId(what ? null : session.id)}
                >
                  {what ? "Hide what if" : "What if"}
                </button>
                {what && <WhatIf session={session} />}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

function summarize(reps: DrillRep[]) {
  const times = reps.map((rep) => rep.duration);
  const firsts = reps.map((rep) => rep.shots[0] ?? rep.duration);
  const best = Math.min(...times);
  const worst = Math.max(...times);
  const avg = times.reduce((sum, time) => sum + time, 0) / times.length;
  const firstAvg = firsts.reduce((sum, time) => sum + time, 0) / firsts.length;
  return { count: reps.length, best, worst, avg, spread: worst - best, firstAvg };
}

function RepSummary({ reps }: { reps: DrillRep[] }) {
  if (reps.length === 0) return null;
  const stats = summarize(reps);
  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm tabular-nums">
        Best {formatTime(stats.best)} · Avg {formatTime(stats.avg)} · Worst {formatTime(stats.worst)} · Spread {formatTime(stats.spread)}
      </p>
      {reps.map((rep, index) => {
        const delta = rep.duration - stats.avg;
        const fastest = rep.duration === stats.best;
        const slowest = stats.count > 1 && rep.duration === stats.worst;
        const splits = rep.shots.map((time, shot) => formatTime(time - (shot === 0 ? 0 : rep.shots[shot - 1])));
        return (
          <div key={`${rep.duration}-${index}`} className="rounded-xl bg-raised px-3 py-2 text-sm">
            <p className="flex justify-between gap-2 font-semibold tabular-nums">
              <span>
                Rep {index + 1}
                {fastest ? " · fastest" : ""}
                {slowest && !fastest ? " · slowest" : ""}
              </span>
              <span>{formatTime(rep.duration)}</span>
            </p>
            <p className="text-xs text-muted tabular-nums">
              {delta >= 0 ? "+" : ""}
              {delta.toFixed(2)}s vs avg
              {splits.length > 0 ? ` · ${splits.join(" · ")}` : ""}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function SplitList({ events }: { events: SplitEvent[] }) {
  const shots = events.filter((event) => event.type === "shot");
  if (shots.length === 0) return <p className="mt-1 text-xs text-muted">No splits heard.</p>;
  return (
    <ol className="mt-2 space-y-1 text-sm tabular-nums">
      {shots.map((event, index) => {
        const previous = index === 0 ? 0 : shots[index - 1].t;
        return (
          <li key={`${event.t}-${index}`} className="flex justify-between gap-3">
            <span className="text-muted">Shot {index + 1}</span>
            <span>{formatTime(event.t)}</span>
            <span className="text-brass">{formatTime(event.t - previous)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <button type="button" onClick={onClick} className={`flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold tracking-wide uppercase ${active ? "bg-brass text-ink" : "text-muted"}`}>
      {icon}
      {label}
    </button>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="font-display text-2xl leading-none text-fg">{value}</dd>
    </div>
  );
}

function ZoneStack({
  zone,
  label,
  className,
  count,
  onAdd,
  onRemove,
}: {
  zone: Zone;
  label: string;
  className: string;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <button type="button" aria-label={`Add ${zone}`} className="h-8 rounded-lg bg-raised text-lg leading-none font-semibold" onClick={onAdd}>
        +
      </button>
      <button type="button" className={`flex h-14 flex-col items-center justify-center rounded-xl font-display text-xl leading-none font-bold ${className}`} onClick={onAdd}>
        {label}
        <span className="mt-1 rounded-md bg-bg px-1.5 py-0.5 font-sans text-xs font-semibold text-fg tabular-nums">{count}</span>
      </button>
      <button
        type="button"
        aria-label={`Remove ${zone}`}
        className="h-8 rounded-lg bg-raised text-lg leading-none font-semibold disabled:opacity-30"
        onClick={onRemove}
        disabled={count === 0}
      >
        −
      </button>
    </div>
  );
}

const WHAT_ZONES: { zone: Zone; name: string }[] = [
  { zone: "A", name: "Alpha" },
  { zone: "C", name: "Charlie" },
  { zone: "D", name: "Delta" },
  { zone: "M", name: "Miss" },
  { zone: "NS", name: "No-shoot" },
];

function WhatIf({ session }: { session: Session }) {
  const actualCounts = tally(session.hits);
  const [counts, setCounts] = useState(actualCounts);
  const [seconds, setSeconds] = useState(session.duration);
  const actualPoints = pointsOf(session.hits, session.power);
  const actualFactor = hitFactor(actualPoints, session.duration);
  const points = pointsOf(countsToHits(counts), session.power);
  const factor = hitFactor(points, seconds);
  const deltaFactor = factor - actualFactor;
  const deltaTime = seconds - session.duration;
  const same = Math.abs(deltaFactor) < 0.005;
  const better = deltaFactor > 0 && !same;
  const verdict = same ? "Same" : better ? "Better than actual" : "Worse than actual";
  const note = whatIfNote(actualPoints, points, factor, actualFactor, deltaTime);

  function bump(zone: Zone, dir: 1 | -1) {
    setCounts((current) => ({ ...current, [zone]: Math.max(0, current[zone] + dir) }));
  }

  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      <p className="text-xs tracking-wide text-muted uppercase">What if · starts from this run</p>
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="One second faster" className="h-11 w-11 rounded-xl bg-raised text-xl" onClick={() => setSeconds((value) => Math.max(0.01, value - 1))}>
          −
        </button>
        <div className="text-center">
          <p className="font-display text-3xl leading-none tabular-nums">{formatTime(seconds)}</p>
          <p className="mt-1 text-xs text-muted">
            {deltaTime >= 0 ? "+" : ""}
            {deltaTime.toFixed(2)} s vs actual
          </p>
        </div>
        <button type="button" aria-label="One second slower" className="h-11 w-11 rounded-xl bg-raised text-xl" onClick={() => setSeconds((value) => value + 1)}>
          +
        </button>
      </div>
      {WHAT_ZONES.map(({ zone, name }) => (
        <div key={zone} className="flex items-center justify-between gap-2">
          <span className="text-sm">
            {zone} {name}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label={`Fewer ${name}`} className="h-11 w-11 rounded-xl bg-raised text-xl disabled:opacity-30" disabled={counts[zone] === 0} onClick={() => bump(zone, -1)}>
              −
            </button>
            <span className="w-6 text-center font-display text-2xl tabular-nums">{counts[zone]}</span>
            <button type="button" aria-label={`More ${name}`} className="h-11 w-11 rounded-xl bg-raised text-xl" onClick={() => bump(zone, 1)}>
              +
            </button>
          </div>
        </div>
      ))}
      <p className={`rounded-xl px-3 py-2 text-center text-sm font-semibold ${same ? "bg-raised text-fg" : better ? "bg-go text-go-ink" : "bg-stop text-stop-ink"}`}>
        {verdict}
      </p>
      <p className="text-center text-sm text-muted">{note}</p>
      <p className="text-center text-sm tabular-nums">
        Actual {actualFactor.toFixed(2)} · What if {factor.toFixed(2)} · {deltaFactor >= 0 ? "+" : ""}
        {deltaFactor.toFixed(2)}
      </p>
      <button
        type="button"
        className="w-full text-center text-sm text-brass underline"
        onClick={() => {
          setCounts(actualCounts);
          setSeconds(session.duration);
        }}
      >
        Reset what if to actual
      </button>
      <p className="text-center text-xs text-muted">{points} pts · real run stays {session.points} pts</p>
    </div>
  );
}

function whatIfNote(actualPoints: number, points: number, factor: number, actualFactor: number, deltaTime: number) {
  if (Math.abs(factor - actualFactor) < 0.005) return "Same factor as the real run.";
  const slower = `${deltaTime >= 0 ? "+" : ""}${deltaTime.toFixed(2)} seconds`;
  if (factor < actualFactor && deltaTime > 0 && points > actualPoints) return `Cleaning the hits does not pay for ${slower}.`;
  if (factor < actualFactor && deltaTime > 0 && points === actualPoints) return `${slower} drops the factor.`;
  if (factor < actualFactor && deltaTime > 0) return "The hits and the extra time both cost factor.";
  if (factor > actualFactor && deltaTime > 0 && points > actualPoints) return "The extra points pay for the slower time.";
  if (factor > actualFactor && deltaTime < 0) return "The faster time lifts the factor.";
  if (factor < actualFactor && deltaTime < 0) return "Faster, but the hits cost more than the time saved.";
  if (factor > actualFactor) return "Cleaner hits at the same time.";
  return "The hits alone drop the factor.";
}

function NumberField({
  label,
  value,
  min,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-xs tracking-wide text-muted uppercase">
      {label}
      <input
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
      />
    </label>
  );
}
