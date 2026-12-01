import { i as __toESM } from "../_runtime.mjs";
import { K as require_react, b as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Settings2, c as Mic, d as Download, f as Crosshair, i as Square, l as History, o as Plus, r as Trash2, s as Play, t as Users, u as Flag } from "../_libs/lucide-react.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BDU6EOWB.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ZONE_POINTS = {
	minor: {
		A: 5,
		C: 3,
		D: 1,
		M: -10,
		NS: -10
	},
	major: {
		A: 5,
		C: 4,
		D: 2,
		M: -10,
		NS: -10
	}
};
function tally(hits) {
	const counts = {
		A: 0,
		C: 0,
		D: 0,
		M: 0,
		NS: 0
	};
	for (const hit of hits) counts[hit] += 1;
	return counts;
}
function countsToHits(counts) {
	const hits = [];
	for (const zone of [
		"A",
		"C",
		"D",
		"M",
		"NS"
	]) for (let i = 0; i < counts[zone]; i++) hits.push(zone);
	return hits;
}
function pointsOf(hits, power) {
	const table = ZONE_POINTS[power];
	return hits.reduce((sum, zone) => sum + table[zone], 0);
}
function hitFactor(points, seconds) {
	if (seconds <= 0) return 0;
	return points / seconds;
}
function formatTime(seconds) {
	const safe = Math.max(0, seconds);
	const minutes = Math.floor(safe / 60);
	const rest = safe - minutes * 60;
	if (minutes > 0) return `${minutes}:${rest.toFixed(2).padStart(5, "0")}`;
	return rest.toFixed(2);
}
var DRILLS = [
	{
		id: "single",
		name: "1 draw",
		shots: 1
	},
	{
		id: "double",
		name: "Double",
		shots: 2
	},
	{
		id: "triple",
		name: "Triple",
		shots: 3
	},
	{
		id: "failure",
		name: "Failure drill",
		shots: 3
	},
	{
		id: "bill",
		name: "Bill drill",
		shots: 6
	}
];
function drillShots(cfg) {
	if (cfg.drillMode === "single") return 1;
	if (cfg.drillMode === "other" || cfg.drillMode === "multi") return DRILLS.find((drill) => drill.id === cfg.drillId)?.shots ?? 1;
	return 0;
}
var DEFAULTS = {
	shotLimit: 6,
	timeLimit: 0,
	markLimit: 0,
	delayMin: 1,
	delayMax: 4,
	threshold: .28,
	cooldownMs: 180,
	startHz: 680,
	endHz: 2100,
	startMs: 500,
	endMs: 300,
	loudness: .85,
	startVoice: "buzz",
	endVoice: "buzz",
	power: "minor",
	shooter: "",
	drillMode: "free",
	drillId: "single",
	runMode: "repeat",
	restSec: 3,
	multiCount: 8
};
var KEYS = {
	settings: "snapsplit.settings",
	shooters: "snapsplit.shooters",
	history: "snapsplit.history"
};
function readJson(key, fallback) {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return fallback;
		return JSON.parse(raw);
	} catch {
		return fallback;
	}
}
function ShotTimer() {
	const [tab, setTab] = (0, import_react.useState)("timer");
	const [settings, setSettings] = (0, import_react.useState)(DEFAULTS);
	const [shooters, setShooters] = (0, import_react.useState)([]);
	const [history, setHistory] = (0, import_react.useState)([]);
	const [ready, setReady] = (0, import_react.useState)(false);
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [events, setEvents] = (0, import_react.useState)([]);
	const [hits, setHits] = (0, import_react.useState)([]);
	const [elapsed, setElapsed] = (0, import_react.useState)(0);
	const [status, setStatus] = (0, import_react.useState)("Ready");
	const [level, setLevel] = (0, import_react.useState)(0);
	const [micOn, setMicOn] = (0, import_react.useState)(false);
	const [nameDraft, setNameDraft] = (0, import_react.useState)("");
	const [calStep, setCalStep] = (0, import_react.useState)("idle");
	const [whatIfId, setWhatIfId] = (0, import_react.useState)(null);
	const [openLogId, setOpenLogId] = (0, import_react.useState)(null);
	const [reps, setReps] = (0, import_react.useState)([]);
	const settingsRef = (0, import_react.useRef)(settings);
	const phaseRef = (0, import_react.useRef)(phase);
	const eventsRef = (0, import_react.useRef)(events);
	const hitsRef = (0, import_react.useRef)(hits);
	const startAt = (0, import_react.useRef)(0);
	const lastPeak = (0, import_react.useRef)(0);
	const audio = (0, import_react.useRef)(null);
	const analyser = (0, import_react.useRef)(null);
	const stream = (0, import_react.useRef)(null);
	const raf = (0, import_react.useRef)(0);
	const armTimer = (0, import_react.useRef)(0);
	const drillLive = (0, import_react.useRef)(false);
	const bagRef = (0, import_react.useRef)([]);
	const bagId = (0, import_react.useRef)(0);
	const drillStart = (0, import_react.useRef)(0);
	settingsRef.current = settings;
	phaseRef.current = phase;
	eventsRef.current = events;
	hitsRef.current = hits;
	(0, import_react.useEffect)(() => {
		const stored = readJson(KEYS.settings, {});
		const next = {
			...DEFAULTS,
			...stored,
			drillMode: stored.drillMode ?? DEFAULTS.drillMode,
			drillId: stored.drillId ?? DEFAULTS.drillId
		};
		if (stored.drill === 1) next.drillMode = "single";
		if (stored.drill === 2) {
			next.drillMode = "other";
			next.drillId = "double";
		}
		setSettings(next);
		setShooters(readJson(KEYS.shooters, []));
		setHistory(readJson(KEYS.history, []));
		setReady(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		localStorage.setItem(KEYS.settings, JSON.stringify(settings));
	}, [settings, ready]);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		localStorage.setItem(KEYS.shooters, JSON.stringify(shooters));
	}, [shooters, ready]);
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		localStorage.setItem(KEYS.history, JSON.stringify(history.slice(0, 200)));
	}, [history, ready]);
	(0, import_react.useEffect)(() => {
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
	function patch(partial) {
		setSettings((current) => ({
			...current,
			...partial
		}));
	}
	function ensureAudio() {
		if (!audio.current) {
			const Ctx = window.AudioContext || window.webkitAudioContext;
			if (!Ctx) return null;
			audio.current = new Ctx();
		}
		if (audio.current.state === "suspended") audio.current.resume();
		return audio.current;
	}
	function tone(hz, ms, peak) {
		const ctx = ensureAudio();
		if (!ctx) return;
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = "square";
		osc.frequency.value = hz;
		const t = ctx.currentTime;
		gain.gain.setValueAtTime(1e-4, t);
		gain.gain.exponentialRampToValueAtTime(peak, t + .01);
		gain.gain.exponentialRampToValueAtTime(1e-4, t + ms / 1e3);
		osc.connect(gain).connect(ctx.destination);
		osc.start(t);
		osc.stop(t + ms / 1e3 + .03);
	}
	function harshTone(hz, ms, peak) {
		const ctx = ensureAudio();
		if (!ctx) return;
		const mix = ctx.createGain();
		mix.gain.value = peak;
		const shaper = ctx.createWaveShaper();
		const curve = /* @__PURE__ */ new Float32Array(64);
		for (let i = 0; i < curve.length; i++) {
			const x = i / (curve.length - 1) * 2 - 1;
			curve[i] = Math.tanh(x * 16);
		}
		shaper.curve = curve;
		shaper.oversample = "4x";
		const gain = ctx.createGain();
		const t = ctx.currentTime;
		const seconds = ms / 1e3;
		gain.gain.setValueAtTime(1, t);
		gain.gain.setValueAtTime(1, t + Math.max(.01, seconds - .015));
		gain.gain.linearRampToValueAtTime(1e-4, t + seconds);
		for (const factor of [
			1,
			2,
			3,
			4
		]) {
			const osc = ctx.createOscillator();
			osc.type = "square";
			osc.frequency.value = hz * factor;
			osc.connect(mix);
			osc.start(t);
			osc.stop(t + seconds + .02);
		}
		mix.connect(shaper).connect(gain).connect(ctx.destination);
	}
	function clampMs(value, fallback) {
		if (!Number.isFinite(value)) return fallback;
		return Math.min(2e3, Math.max(40, value));
	}
	function startBeep() {
		const hz = settingsRef.current.startHz;
		const ms = clampMs(settingsRef.current.startMs, 500);
		const peak = Math.min(1, Math.max(.15, settingsRef.current.loudness || .85));
		if (settingsRef.current.startVoice === "beep") tone(hz, ms, peak);
		else harshTone(hz, ms, peak);
	}
	function endBeep() {
		const hz = settingsRef.current.endHz;
		const ms = clampMs(settingsRef.current.endMs, 300);
		const peak = Math.min(1, Math.max(.15, settingsRef.current.loudness || .85));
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
	function pushEvent(type) {
		if (phaseRef.current !== "running") return;
		const t = (performance.now() - startAt.current) / 1e3;
		const next = [...eventsRef.current, {
			type,
			t
		}];
		eventsRef.current = next;
		setEvents(next);
		maybeFinish(next, t);
	}
	function maybeFinish(list, seconds) {
		const cfg = settingsRef.current;
		const shotLimit = drillShots(cfg) > 0 ? drillShots(cfg) : cfg.shotLimit;
		const shots = list.filter((event) => event.type === "shot").length;
		const marks = list.filter((event) => event.type === "mark").length;
		const any = shotLimit > 0 || cfg.timeLimit > 0 || cfg.markLimit > 0;
		const hit = shotLimit > 0 && shots >= shotLimit || cfg.timeLimit > 0 && seconds >= cfg.timeLimit || cfg.markLimit > 0 && marks >= cfg.markLimit;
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
		const session = {
			id: bagId.current,
			when: (/* @__PURE__ */ new Date()).toISOString(),
			shooter: settingsRef.current.shooter || "Unnamed",
			power: settingsRef.current.power,
			hits: [...hitsRef.current],
			points: pts,
			hitFactor: hitFactor(pts, shooting),
			events: repsNow.flatMap((rep) => rep.shots.map((t) => ({
				type: "shot",
				t
			}))),
			duration: shooting,
			drill: `${label} × ${repsNow.length}`,
			reps: repsNow.map((rep) => ({
				shots: [...rep.shots],
				duration: rep.duration
			})),
			span: drillStart.current ? (performance.now() - drillStart.current) / 1e3 : shooting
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
		tone(1100, 160, Math.min(1, Math.max(.15, settingsRef.current.loudness || .85)));
	}
	function finish(seconds, saveLoop) {
		if (phaseRef.current !== "running") return;
		const cfg = settingsRef.current;
		if (cfg.drillMode === "free") {
			endBeep();
			phaseRef.current = "review";
			setPhase("review");
			setElapsed(seconds);
			setStatus("String complete — score the paper, then save");
			return;
		}
		const shots = eventsRef.current.filter((event) => event.type === "shot").map((event) => event.t);
		if (shots.length > 0 || seconds >= .05) {
			bagRef.current = [...bagRef.current, {
				shots,
				duration: seconds
			}];
			publishDrill();
		}
		const target = Math.max(1, Math.round(cfg.multiCount) || 1);
		if (!(cfg.runMode !== "once" && saveLoop && drillLive.current && (cfg.drillMode !== "multi" || bagRef.current.length < target))) {
			endBeep();
			drillLive.current = false;
			const total = bagRef.current.reduce((sum, rep) => sum + rep.duration, 0);
			const shotCount = bagRef.current.reduce((sum, rep) => sum + rep.shots.length, 0);
			setElapsed(total);
			phaseRef.current = "review";
			setPhase("review");
			setStatus(`Score the paper · ${shotCount} shots · ${formatTime(total)} total`);
			publishDrill();
			return;
		}
		const rest = Math.max(.5, cfg.restSec);
		window.clearTimeout(armTimer.current);
		if (cfg.drillMode === "multi") {
			phaseRef.current = "pause";
			setPhase("pause");
			setElapsed(seconds);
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
			}, rest * 1e3);
			return;
		}
		endBeep();
		phaseRef.current = "idle";
		setPhase("idle");
		setElapsed(seconds);
		setStatus(`Saved in this drill. Next rep in ${rest.toFixed(1)}s`);
		armTimer.current = window.setTimeout(() => {
			if (!drillLive.current) return;
			beginString();
		}, rest * 1e3);
	}
	function loop() {
		const nodeLevel = rms();
		setLevel(nodeLevel);
		if (phaseRef.current === "running") {
			const seconds = (performance.now() - startAt.current) / 1e3;
			setElapsed(seconds);
			const now = performance.now();
			if (nodeLevel >= settingsRef.current.threshold && now - lastPeak.current > settingsRef.current.cooldownMs) {
				lastPeak.current = now;
				pushEvent("shot");
			} else maybeFinish(eventsRef.current, seconds);
		}
		raf.current = requestAnimationFrame(loop);
	}
	async function listen() {
		if (stream.current) return true;
		const attempts = [{ audio: {
			echoCancellation: false,
			noiseSuppression: false,
			autoGainControl: false
		} }, { audio: true }];
		let media = null;
		for (const constraints of attempts) try {
			media = await navigator.mediaDevices.getUserMedia(constraints);
			break;
		} catch {
			media = null;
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
		const session = {
			id: Date.now(),
			when: (/* @__PURE__ */ new Date()).toISOString(),
			shooter: settingsRef.current.shooter || "Unnamed",
			power: settingsRef.current.power,
			hits: [...scored],
			points: pts,
			hitFactor: hitFactor(pts, duration),
			events: [...eventsRef.current],
			duration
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
		}, delay * 1e3);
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
			finish((performance.now() - startAt.current) / 1e3, false);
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
	function addHit(zone) {
		const next = [...hitsRef.current, zone];
		hitsRef.current = next;
		setHits(next);
		if (bagRef.current.length) publishDrill();
	}
	function removeHit(zone) {
		const index = hitsRef.current.lastIndexOf(zone);
		if (index < 0) return;
		const next = hitsRef.current.filter((_, i) => i !== index);
		hitsRef.current = next;
		setHits(next);
		if (bagRef.current.length) publishDrill();
	}
	function collectPeak(ms) {
		return new Promise((resolve) => {
			const samples = [];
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
		if (!await listen()) return;
		setCalStep("clap");
		setStatus("Stay quiet for a moment");
		const ambient = await collectPeak(800);
		tone(880, 140, .35);
		await new Promise((resolve) => window.setTimeout(resolve, 400));
		setStatus("Clap once, close to the phone");
		const clap = await collectPeak(2800);
		if (clap < Math.max(.07, ambient * 1.7)) {
			setCalStep("idle");
			setStatus("Didn't catch the clap. Try again, louder and closer.");
			return;
		}
		setCalStep("shot");
		setStatus(`Clap heard. Now fire one shot.`);
		const shot = await collectPeak(5e3);
		if (shot < Math.max(.07, ambient * 1.7)) {
			setCalStep("idle");
			setStatus("Clap was fine. Didn't catch the shot — try the shot again.");
			return;
		}
		const threshold = Math.min(.85, Math.max(.08, ambient + (Math.min(clap, shot) - ambient) * .45));
		patch({ threshold: Number(threshold.toFixed(2)) });
		setCalStep("idle");
		setStatus(`Set. Clap ${clap.toFixed(2)}, shot ${shot.toFixed(2)}, threshold ${threshold.toFixed(2)}`);
	}
	function addShooter() {
		const name = nameDraft.trim().slice(0, 40);
		if (!name) return;
		setShooters((list) => list.includes(name) ? list : [...list, name]);
		patch({ shooter: name });
		setNameDraft("");
		setTab("timer");
	}
	function exportCsv() {
		const rows = [[
			"when",
			"shooter",
			"power",
			"points",
			"hit_factor",
			"duration",
			"index",
			"type",
			"time",
			"split",
			"hits"
		]];
		for (const session of history) {
			let prev = 0;
			const hitList = session.hits.join(" ");
			if (session.events.length === 0) rows.push([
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
				hitList
			]);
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
					hitList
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto min-h-screen w-full max-w-lg px-4 pb-10 pt-5",
		children: [
			phase === "armed" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-4 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-display text-[22vw] leading-[0.82] font-bold tracking-tight text-fg uppercase",
						children: [
							"Stand",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
							"By"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-8 text-xl text-brass",
						children: status
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "absolute right-4 bottom-8 left-4 h-14 rounded-xl bg-stop font-semibold text-stop-ink",
						onClick: stop,
						children: "Stop"
					})
				]
			}),
			phase === "pause" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg px-4 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-display text-[22vw] leading-none font-bold tracking-tight text-fg uppercase",
						children: "Pause"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-8 text-xl text-brass",
						children: status
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "absolute right-4 bottom-8 left-4 h-14 rounded-xl bg-stop font-semibold text-stop-ink",
						onClick: stop,
						children: "Stop"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mb-4 flex items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-display text-sm tracking-[0.22em] text-brass uppercase",
					children: "Range practice"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-4xl leading-none font-bold tracking-wide text-fg",
					children: "SnapSplit"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mic, {
					className: micOn ? "size-5 text-go" : "size-5 text-muted",
					"aria-hidden": true
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "mb-4 grid grid-cols-4 gap-1 rounded-2xl bg-surface p-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
						active: tab === "timer",
						onClick: () => setTab("timer"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "size-4" }),
						label: "Timer"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
						active: tab === "shooters",
						onClick: () => setTab("shooters"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-4" }),
						label: "Names"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
						active: tab === "setup",
						onClick: () => setTab("setup"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-4" }),
						label: "Setup"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabButton, {
						active: tab === "history",
						onClick: () => setTab("history"),
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-4" }),
						label: "Log"
					})
				]
			}),
			tab === "timer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-line bg-surface p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "mb-1 block text-xs tracking-wide text-muted uppercase",
								htmlFor: "shooter",
								children: "Shooter"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								id: "shooter",
								className: "mb-3 h-11 w-full rounded-xl border border-line bg-raised px-3 text-fg",
								value: settings.shooter,
								onChange: (event) => patch({ shooter: event.target.value }),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Unnamed"
								}), shooters.map((name) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: name,
									children: name
								}, name))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: `h-11 rounded-xl font-semibold ${settings.power === "minor" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
									onClick: () => patch({ power: "minor" }),
									children: "Minor"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: `h-11 rounded-xl font-semibold ${settings.power === "major" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
									onClick: () => patch({ power: "major" }),
									children: "Major"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-line bg-surface px-4 py-5 text-center",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-display text-7xl leading-tight font-bold tabular-nums tracking-tight",
								children: formatTime(phase === "review" && priorTime > 0 ? priorTime : elapsed)
							}),
							priorTime > 0 && phase !== "review" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-sm tabular-nums text-fg",
								children: [
									"String ",
									formatTime(totalTime),
									" · ",
									totalShots,
									" shots"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 min-h-5 text-sm text-brass",
								children: status
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
								className: "mt-4 grid grid-cols-4 gap-2 text-xs text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Shots",
										value: String(shots)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Marks",
										value: String(marks)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "Split",
										value: split
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
										label: "HF",
										value: events.length || hits.length ? hf.toFixed(2) : "—"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative mt-4 h-2 overflow-hidden rounded-full bg-bg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-brass",
									style: { width: `${Math.min(100, level * 220)}%` }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute top-0 bottom-0 w-0.5 bg-fg",
									style: { left: `${Math.min(98, settings.threshold * 100)}%` }
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: `h-11 rounded-xl text-sm font-semibold ${settings.runMode === "once" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
							onClick: () => {
								drillLive.current = false;
								patch({ runMode: "once" });
							},
							children: "Once"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: `h-11 rounded-xl text-sm font-semibold ${settings.runMode === "repeat" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
							onClick: () => patch({ runMode: "repeat" }),
							children: "Repeat"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "single" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
								onClick: () => {
									if (settings.drillMode === "single") {
										drillLive.current = false;
										patch({ drillMode: "free" });
										return;
									}
									patch({
										drillMode: "single",
										drillId: "single"
									});
								},
								children: "1 draw"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "other" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
								onClick: () => {
									if (settings.drillMode === "other") {
										drillLive.current = false;
										patch({ drillMode: "free" });
										return;
									}
									patch({ drillMode: "other" });
								},
								children: "Other"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl text-sm font-semibold ${settings.drillMode === "multi" ? "bg-brass text-ink" : "bg-raised text-fg"}`,
								onClick: () => {
									if (settings.drillMode === "multi") {
										drillLive.current = false;
										patch({ drillMode: "free" });
										return;
									}
									patch({ drillMode: "multi" });
								},
								children: "Multi"
							})
						]
					}),
					(settings.drillMode === "other" || settings.drillMode === "multi") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 gap-2",
						children: DRILLS.map((drill) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `h-11 rounded-xl text-sm font-semibold ${settings.drillId === drill.id ? "bg-brass text-ink" : "bg-raised text-fg"}`,
							onClick: () => patch({ drillId: drill.id }),
							children: [drill.name, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-1 text-xs font-medium opacity-80",
								children: drill.shots
							})]
						}, drill.id))
					}),
					settings.runMode === "repeat" && settings.drillMode === "multi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs tracking-wide text-muted uppercase",
						children: ["How many times", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 1,
							step: 1,
							value: settings.multiCount,
							onChange: (event) => patch({ multiCount: Math.max(1, Number(event.target.value) || 1) }),
							className: "mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
						})]
					}),
					settings.runMode === "repeat" && settings.drillMode !== "free" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-xs tracking-wide text-muted uppercase",
						children: [settings.drillMode === "multi" ? "Pause between reps (s)" : "Seconds between beeps", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: .5,
							step: .5,
							value: settings.restSec,
							onChange: (event) => patch({ restSec: Number(event.target.value) }),
							className: "mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
						})]
					}),
					settings.runMode === "once" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-xs text-muted",
						children: "One stage, then you score it. Pick 1 draw or Other to stop after those shots, or leave them off and press Stop when the stage is done."
					}),
					settings.runMode === "repeat" && settings.drillMode === "multi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-center text-xs text-muted",
						children: [
							"One start, a pause between reps, one end. All ",
							settings.multiCount,
							" reps are one string. Score the hits once. Hit factor uses the total time."
						]
					}),
					settings.runMode === "repeat" && settings.drillMode !== "free" && settings.drillMode !== "multi" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-xs text-muted",
						children: "Keeps going until you stop. Every rep stays in one string. Score the hits once. Hit factor is those points divided by the total time."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-14 items-center justify-center gap-2 rounded-xl bg-go font-semibold text-go-ink",
								onClick: () => void start(),
								disabled: phase === "armed" || phase === "running" || phase === "pause",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-4" }), " Start"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-14 items-center justify-center gap-2 rounded-xl bg-mark font-semibold text-mark-ink disabled:opacity-40",
								disabled: phase !== "running",
								onClick: () => pushEvent("shot"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crosshair, { className: "size-4" }), " Shot"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "flex h-14 items-center justify-center gap-2 rounded-xl bg-stop font-semibold text-stop-ink",
								onClick: stop,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Square, { className: "size-4" }), " Stop"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-raised font-semibold disabled:opacity-40",
						disabled: phase !== "running",
						onClick: () => pushEvent("mark"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "size-4" }), " Mark"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-5 gap-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoneStack, {
								zone: "A",
								label: "A",
								className: "bg-go text-go-ink",
								count: counts.A,
								onAdd: () => addHit("A"),
								onRemove: () => removeHit("A")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoneStack, {
								zone: "C",
								label: "C",
								className: "bg-zone-c text-fg",
								count: counts.C,
								onAdd: () => addHit("C"),
								onRemove: () => removeHit("C")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoneStack, {
								zone: "D",
								label: "D",
								className: "bg-zone-d text-ink",
								count: counts.D,
								onAdd: () => addHit("D"),
								onRemove: () => removeHit("D")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoneStack, {
								zone: "M",
								label: "M",
								className: "bg-stop text-stop-ink",
								count: counts.M,
								onAdd: () => addHit("M"),
								onRemove: () => removeHit("M")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoneStack, {
								zone: "NS",
								label: "NS",
								className: "bg-ns text-fg",
								count: counts.NS,
								onAdd: () => addHit("NS"),
								onRemove: () => removeHit("NS")
							})
						]
					}),
					phase === "review" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "h-12 w-full rounded-xl bg-brass font-semibold text-ink",
						onClick: () => {
							if (bagRef.current.length) publishDrill();
							else saveCurrent();
							setStatus("Saved");
							setPhase("idle");
							phaseRef.current = "idle";
						},
						children: "Save string"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden rounded-2xl border border-line",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-sm tabular-nums",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-raised text-xs tracking-wide text-muted uppercase",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-medium",
										children: "#"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-medium",
										children: "Type"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-medium",
										children: "Time"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2 font-medium",
										children: "Split"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [events.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-3 py-4 text-muted",
								colSpan: 4,
								children: "Splits show up after the buzzer."
							}) }), events.map((event, index) => {
								const previous = index === 0 ? 0 : events[index - 1].t;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-t border-line",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: index + 1
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2 capitalize",
											children: event.type
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: formatTime(event.t)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: formatTime(event.t - previous)
										})
									]
								}, `${event.t}-${index}`);
							})] })]
						})
					}),
					reps.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepSummary, { reps })
				]
			}),
			tab === "shooters" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-line bg-surface p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted",
						children: "Add the squad once. Pick the name on the timer before you beep."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						className: "mt-3 flex gap-2",
						onSubmit: (event) => {
							event.preventDefault();
							addShooter();
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "h-11 flex-1 rounded-xl border border-line bg-raised px-3",
							placeholder: "Shooter name",
							value: nameDraft,
							maxLength: 40,
							onChange: (event) => setNameDraft(event.target.value)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							className: "flex h-11 items-center gap-1 rounded-xl bg-brass px-4 font-semibold text-ink",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Add"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
						className: "mt-4 space-y-2",
						children: [shooters.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "text-sm text-muted",
							children: "No names yet."
						}), shooters.map((name) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center justify-between rounded-xl bg-raised px-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "flex size-11 items-center justify-center text-muted",
								"aria-label": `Remove ${name}`,
								onClick: () => {
									setShooters((list) => list.filter((item) => item !== name));
									if (settings.shooter === name) patch({ shooter: "" });
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" })
							})]
						}, name))]
					})
				]
			}),
			tab === "setup" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 rounded-2xl border border-line bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Stop after shots (0 = off)",
							value: settings.shotLimit,
							min: 0,
							step: 1,
							onChange: (value) => patch({ shotLimit: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Stop after seconds (0 = off)",
							value: settings.timeLimit,
							min: 0,
							step: .1,
							onChange: (value) => patch({ timeLimit: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Stop after marks (0 = off)",
							value: settings.markLimit,
							min: 0,
							step: 1,
							onChange: (value) => patch({ markLimit: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Seconds between beeps",
							value: settings.restSec,
							min: .5,
							step: .5,
							onChange: (value) => patch({ restSec: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Start delay min (s)",
							value: settings.delayMin,
							min: 0,
							step: .1,
							onChange: (value) => patch({ delayMin: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Start delay max (s)",
							value: settings.delayMax,
							min: 0,
							step: .1,
							onChange: (value) => patch({ delayMax: value })
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 rounded-2xl border border-line bg-surface p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs tracking-wide text-muted uppercase",
							htmlFor: "threshold",
							children: ["Mic ", settings.threshold.toFixed(2)]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "threshold",
							type: "range",
							min: .05,
							max: .85,
							step: .01,
							value: settings.threshold,
							onChange: (event) => patch({ threshold: Number(event.target.value) }),
							className: "w-full accent-brass"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-between text-xs text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Picks up more" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Ignores more" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Shot cooldown (ms)",
							value: settings.cooldownMs,
							min: 60,
							step: 10,
							onChange: (value) => patch({ cooldownMs: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs tracking-wide text-muted uppercase",
							children: "Start"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl font-semibold ${settings.startVoice === "buzz" ? "bg-brass text-ink" : "bg-raised"}`,
								onClick: () => patch({ startVoice: "buzz" }),
								children: "Buzz"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl font-semibold ${settings.startVoice === "beep" ? "bg-brass text-ink" : "bg-raised"}`,
								onClick: () => patch({ startVoice: "beep" }),
								children: "Beep"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "Start length (ms)",
							value: settings.startMs,
							min: 40,
							step: 10,
							onChange: (value) => patch({ startMs: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs tracking-wide text-muted uppercase",
							htmlFor: "startHz",
							children: [
								"Start pitch ",
								settings.startHz,
								" Hz"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "startHz",
							type: "range",
							min: 180,
							max: 2e3,
							step: 10,
							value: settings.startHz,
							onChange: (event) => patch({ startHz: Number(event.target.value) }),
							className: "w-full accent-brass"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs tracking-wide text-muted uppercase",
							children: "End"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl font-semibold ${settings.endVoice === "buzz" ? "bg-brass text-ink" : "bg-raised"}`,
								onClick: () => patch({ endVoice: "buzz" }),
								children: "Buzz"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: `h-11 rounded-xl font-semibold ${settings.endVoice === "beep" ? "bg-brass text-ink" : "bg-raised"}`,
								onClick: () => patch({ endVoice: "beep" }),
								children: "Beep"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumberField, {
							label: "End length (ms)",
							value: settings.endMs,
							min: 40,
							step: 10,
							onChange: (value) => patch({ endMs: value })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs tracking-wide text-muted uppercase",
							htmlFor: "endHz",
							children: [
								"End pitch ",
								settings.endHz,
								" Hz"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "endHz",
							type: "range",
							min: 400,
							max: 4e3,
							step: 10,
							value: settings.endHz,
							onChange: (event) => patch({ endHz: Number(event.target.value) }),
							className: "w-full accent-brass"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs tracking-wide text-muted uppercase",
							htmlFor: "loudness",
							children: [
								"Loudness ",
								Math.round(settings.loudness * 100),
								"%"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "loudness",
							type: "range",
							min: .2,
							max: 1,
							step: .05,
							value: settings.loudness,
							onChange: (event) => patch({ loudness: Number(event.target.value) }),
							className: "w-full accent-brass"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-brass",
							children: status
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2 text-center text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `rounded-xl py-2 ${calStep === "clap" ? "bg-brass text-ink" : "bg-raised text-muted"}`,
								children: "1. Clap"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `rounded-xl py-2 ${calStep === "shot" ? "bg-brass text-ink" : "bg-raised text-muted"}`,
								children: "2. One shot"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-xl bg-raised font-semibold",
									onClick: () => void calibrate(),
									disabled: calStep !== "idle",
									children: calStep === "idle" ? "Calibrate" : "Listening…"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-xl bg-raised font-semibold",
									onClick: () => startBeep(),
									children: "Test start"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "h-11 rounded-xl bg-raised font-semibold",
									onClick: () => endBeep(),
									children: "Test end"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted",
							children: "Calibration listens for a clap, then one shot, and sets the line between room noise and the quieter of the two. Drill mode on the timer restarts itself. Practice only — not for match timing."
						})
					]
				})]
			}),
			tab === "history" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "flex h-11 items-center justify-center gap-2 rounded-xl bg-brass font-semibold text-ink",
							onClick: exportCsv,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-4" }), " CSV"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "flex h-11 items-center justify-center gap-2 rounded-xl bg-raised",
							onClick: () => {
								if (window.confirm("Clear the local log?")) setHistory([]);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), " Clear"]
						})]
					}),
					history.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-2xl border border-line bg-surface p-4 text-sm text-muted",
						children: "Nothing saved yet."
					}),
					history.map((session) => {
						const zone = tally(session.hits);
						const open = openLogId === session.id;
						const what = whatIfId === session.id;
						const stats = session.reps && session.reps.length > 0 ? summarize(session.reps) : null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
							className: "rounded-2xl border border-line bg-surface p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "font-semibold",
									children: [session.drill ? `${session.drill} · ` : "", session.shooter]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted",
									children: new Date(session.when).toLocaleString()
								}),
								stats ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-2 space-y-1 text-sm",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
											session.events.filter((event) => event.type === "shot").length,
											" shots · ",
											formatTime(session.duration),
											" · ",
											session.points,
											" pts · HF ",
											session.hitFactor.toFixed(2)
										] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted",
											children: [
												stats.count,
												" reps",
												session.span ? ` · span ${formatTime(session.span)}` : "",
												" · best ",
												formatTime(stats.best),
												" · avg ",
												formatTime(stats.avg),
												" · worst ",
												formatTime(stats.worst)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-muted",
											children: [
												"Spread ",
												formatTime(stats.spread),
												" · first-shot avg ",
												formatTime(stats.firstAvg)
											]
										})
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-2 text-sm",
										children: [
											formatTime(session.duration),
											" · ",
											session.points,
											" pts · HF ",
											session.hitFactor.toFixed(2),
											" · ",
											session.power
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-muted",
										children: [
											"A",
											zone.A,
											" C",
											zone.C,
											" D",
											zone.D,
											" M",
											zone.M,
											" NS",
											zone.NS,
											" · ",
											session.events.filter((event) => event.type === "shot").length,
											" shots"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SplitList, { events: session.events })
								] }),
								stats && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "mt-3 h-11 w-full rounded-xl bg-raised text-sm font-semibold",
									onClick: () => setOpenLogId(open ? null : session.id),
									children: open ? "Hide reps" : "Open reps"
								}),
								stats && open && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepSummary, { reps: session.reps ?? [] }),
								stats && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-2 text-sm text-muted",
									children: [
										session.points,
										" pts · HF ",
										session.hitFactor.toFixed(2),
										" · ",
										session.power,
										" · A",
										zone.A,
										" C",
										zone.C,
										" D",
										zone.D,
										" M",
										zone.M,
										" NS",
										zone.NS
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "mt-3 h-11 w-full rounded-xl bg-raised text-sm font-semibold",
									onClick: () => setWhatIfId(what ? null : session.id),
									children: what ? "Hide what if" : "What if"
								}),
								what && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatIf, { session })
							]
						}, session.id);
					})
				]
			})
		]
	});
}
function summarize(reps) {
	const times = reps.map((rep) => rep.duration);
	const firsts = reps.map((rep) => rep.shots[0] ?? rep.duration);
	const best = Math.min(...times);
	const worst = Math.max(...times);
	const avg = times.reduce((sum, time) => sum + time, 0) / times.length;
	const firstAvg = firsts.reduce((sum, time) => sum + time, 0) / firsts.length;
	return {
		count: reps.length,
		best,
		worst,
		avg,
		spread: worst - best,
		firstAvg
	};
}
function RepSummary({ reps }) {
	if (reps.length === 0) return null;
	const stats = summarize(reps);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 space-y-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-sm tabular-nums",
			children: [
				"Best ",
				formatTime(stats.best),
				" · Avg ",
				formatTime(stats.avg),
				" · Worst ",
				formatTime(stats.worst),
				" · Spread ",
				formatTime(stats.spread)
			]
		}), reps.map((rep, index) => {
			const delta = rep.duration - stats.avg;
			const fastest = rep.duration === stats.best;
			const slowest = stats.count > 1 && rep.duration === stats.worst;
			const splits = rep.shots.map((time, shot) => formatTime(time - (shot === 0 ? 0 : rep.shots[shot - 1])));
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl bg-raised px-3 py-2 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "flex justify-between gap-2 font-semibold tabular-nums",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Rep ",
						index + 1,
						fastest ? " · fastest" : "",
						slowest && !fastest ? " · slowest" : ""
					] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTime(rep.duration) })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted tabular-nums",
					children: [
						delta >= 0 ? "+" : "",
						delta.toFixed(2),
						"s vs avg",
						splits.length > 0 ? ` · ${splits.join(" · ")}` : ""
					]
				})]
			}, `${rep.duration}-${index}`);
		})]
	});
}
function SplitList({ events }) {
	const shots = events.filter((event) => event.type === "shot");
	if (shots.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-1 text-xs text-muted",
		children: "No splits heard."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
		className: "mt-2 space-y-1 text-sm tabular-nums",
		children: shots.map((event, index) => {
			const previous = index === 0 ? 0 : shots[index - 1].t;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex justify-between gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-muted",
						children: ["Shot ", index + 1]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTime(event.t) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-brass",
						children: formatTime(event.t - previous)
					})
				]
			}, `${event.t}-${index}`);
		})
	});
}
function TabButton({ active, onClick, icon, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: `flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold tracking-wide uppercase ${active ? "bg-brass text-ink" : "text-muted"}`,
		children: [icon, label]
	});
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
		className: "font-display text-2xl leading-none text-fg",
		children: value
	})] });
}
function ZoneStack({ zone, label, className, count, onAdd, onRemove }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-1",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": `Add ${zone}`,
				className: "h-8 rounded-lg bg-raised text-lg leading-none font-semibold",
				onClick: onAdd,
				children: "+"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: `flex h-14 flex-col items-center justify-center rounded-xl font-display text-xl leading-none font-bold ${className}`,
				onClick: onAdd,
				children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-1 rounded-md bg-bg px-1.5 py-0.5 font-sans text-xs font-semibold text-fg tabular-nums",
					children: count
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-label": `Remove ${zone}`,
				className: "h-8 rounded-lg bg-raised text-lg leading-none font-semibold disabled:opacity-30",
				onClick: onRemove,
				disabled: count === 0,
				children: "−"
			})
		]
	});
}
var WHAT_ZONES = [
	{
		zone: "A",
		name: "Alpha"
	},
	{
		zone: "C",
		name: "Charlie"
	},
	{
		zone: "D",
		name: "Delta"
	},
	{
		zone: "M",
		name: "Miss"
	},
	{
		zone: "NS",
		name: "No-shoot"
	}
];
function WhatIf({ session }) {
	const actualCounts = tally(session.hits);
	const [counts, setCounts] = (0, import_react.useState)(actualCounts);
	const [seconds, setSeconds] = (0, import_react.useState)(session.duration);
	const actualPoints = pointsOf(session.hits, session.power);
	const actualFactor = hitFactor(actualPoints, session.duration);
	const points = pointsOf(countsToHits(counts), session.power);
	const factor = hitFactor(points, seconds);
	const deltaFactor = factor - actualFactor;
	const deltaTime = seconds - session.duration;
	const same = Math.abs(deltaFactor) < .005;
	const better = deltaFactor > 0 && !same;
	const verdict = same ? "Same" : better ? "Better than actual" : "Worse than actual";
	const note = whatIfNote(actualPoints, points, factor, actualFactor, deltaTime);
	function bump(zone, dir) {
		setCounts((current) => ({
			...current,
			[zone]: Math.max(0, current[zone] + dir)
		}));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-3 space-y-3 border-t border-line pt-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs tracking-wide text-muted uppercase",
				children: "What if · starts from this run"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "One second faster",
						className: "h-11 w-11 rounded-xl bg-raised text-xl",
						onClick: () => setSeconds((value) => Math.max(.01, value - 1)),
						children: "−"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-3xl leading-none tabular-nums",
							children: formatTime(seconds)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-xs text-muted",
							children: [
								deltaTime >= 0 ? "+" : "",
								deltaTime.toFixed(2),
								" s vs actual"
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": "One second slower",
						className: "h-11 w-11 rounded-xl bg-raised text-xl",
						onClick: () => setSeconds((value) => value + 1),
						children: "+"
					})
				]
			}),
			WHAT_ZONES.map(({ zone, name }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-sm",
					children: [
						zone,
						" ",
						name
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": `Fewer ${name}`,
							className: "h-11 w-11 rounded-xl bg-raised text-xl disabled:opacity-30",
							disabled: counts[zone] === 0,
							onClick: () => bump(zone, -1),
							children: "−"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-6 text-center font-display text-2xl tabular-nums",
							children: counts[zone]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": `More ${name}`,
							className: "h-11 w-11 rounded-xl bg-raised text-xl",
							onClick: () => bump(zone, 1),
							children: "+"
						})
					]
				})]
			}, zone)),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: `rounded-xl px-3 py-2 text-center text-sm font-semibold ${same ? "bg-raised text-fg" : better ? "bg-go text-go-ink" : "bg-stop text-stop-ink"}`,
				children: verdict
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-center text-sm text-muted",
				children: note
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-center text-sm tabular-nums",
				children: [
					"Actual ",
					actualFactor.toFixed(2),
					" · What if ",
					factor.toFixed(2),
					" · ",
					deltaFactor >= 0 ? "+" : "",
					deltaFactor.toFixed(2)
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "w-full text-center text-sm text-brass underline",
				onClick: () => {
					setCounts(actualCounts);
					setSeconds(session.duration);
				},
				children: "Reset what if to actual"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-center text-xs text-muted",
				children: [
					points,
					" pts · real run stays ",
					session.points,
					" pts"
				]
			})
		]
	});
}
function whatIfNote(actualPoints, points, factor, actualFactor, deltaTime) {
	if (Math.abs(factor - actualFactor) < .005) return "Same factor as the real run.";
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
function NumberField({ label, value, min, step, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block text-xs tracking-wide text-muted uppercase",
		children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "number",
			min,
			step,
			value,
			onChange: (event) => onChange(Number(event.target.value)),
			className: "mt-1 h-11 w-full rounded-xl border border-line bg-raised px-3 text-base text-fg normal-case"
		})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShotTimer, {});
}
//#endregion
export { Home as component };
