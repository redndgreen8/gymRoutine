import { useState, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { auth, db, googleProvider } from './firebase';
import { signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { 
  DEFAULT_WORKSPACE, JOINT_WORK, DAY_JOINTS, NUTRITION_DATA, 
  NUTRITION_RULES, STRETCH_DYNAMIC_WARMUP, STRETCH_POST_SESSION, 
  STRETCH_FILLER, STRETCH_EVENING, STRETCH_PHASE_MATRIX, 
  POWER_SUBS, POWER_COMPLEXES, HIIT_CIRCUITS, MUSCLE_SUGGESTIONS, LA_ZONES,
  PHASE_THEMES
} from "./defaultWorkspace";

// ─── SVG ICONS ────────────────────────────────────────────────────────────────
const NavIcons = {
  log: (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
    </svg>
  ),
  history: (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>
    </svg>
  ),
  progress: (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  recover: (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  ),
  library: (
    <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
};

// ─── UTILS ────────────────────────────────────────────────────────────────────
export function transitionHelper(updateFn) {
  if (!document.startViewTransition) { updateFn(); }
  else { document.startViewTransition(() => { flushSync(() => { updateFn(); }); }); }
}

function getISOWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - y) / 86400000) + 1) / 7);
}
function todayKey() { return new Date().toISOString().split("T")[0]; }
function fmtDate(d) { return new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"}); }
function getTodayId() { return ["sun","mon","tue","wed","thu","fri","sat"][new Date().getDay()]; }

function useStorage(k, def) { 
  const [v, sv] = useState(() => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } }); 
  useEffect(() => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, [k, v]); 
  return [v, sv]; 
}

function vibrate(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

function speak(text, isEnabled) {
  if (isEnabled && 'speechSynthesis' in window) {
    const msg = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(msg);
  }
}

const chimeAudio = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
function playChime() {
  try {
    chimeAudio.currentTime = 0;
    chimeAudio.play().catch(e => console.warn("Chime failed", e));
  } catch (e) {}
}

function getPhaseForDate(dateStr, workspace) {
  const d = new Date(dateStr + "T12:00:00");
  const isoW = getISOWeek(d);
  const cycleW = ((isoW - workspace.anchorWeek) % 8 + 8) % 8;
  return workspace.phases.find(p => p.cycleWeeks.includes(cycleW)) || workspace.phases[0];
}

function cleanExName(str) {
  return str.replace(/(?:\s*[×xX]\d+|\s+\d+s|\s+AMRAP|\s+—.*|\s+\d+\s+min|\s+intervals.*)$/i, '').trim();
}

function getGifUrl(exName, gifMap) {
  if (!gifMap || !exName) return null;
  const target = exName.toLowerCase();
  if (gifMap[target]) return gifMap[target];

  // Common mapping overrides
  const overrides = {
    "bench press": "barbell bench press",
    "incline bench press": "dumbbell incline bench press",
    "pec deck flye": "butterfly",
    "triceps pushdown": "cable triceps pushdown",
    "overhead tricep extension": "cable one arm tricep extension",
    "lat pulldown": "cable pulldown",
    "seated cable row": "cable seated row",
    "bicep curl": "dumbbell bicep curl",
    "hammer curl": "dumbbell alternate bicep curl",
    "overhead press": "barbell overhead press",
    "shoulder press": "dumbbell shoulder press",
    "lateral raise": "dumbbell lateral raise",
    "squat": "barbell squat",
    "leg press": "sled leg press",
    "leg extension": "lever leg extension",
    "leg curl": "lever seated leg curl",
    "romanian deadlift": "barbell romanian deadlift",
    "calf raise": "lever standing calf raise",
    "deadlift": "barbell deadlift",
    "pull-up": "pull-up",
    "hip adductor": "lever seated hip adduction",
    "hip abductor": "lever seated hip abduction",
    "dead bugs": "dead bug",
    "supermans": "superman",
    "tibialis raise": "smith reverse calf raises",
    "copenhagen plank": "side plank hip adduction",
    "thread the needle": "spine twist",
    "neck curl": "side push neck stretch",
    "neck extension": "neck side stretch",
    "powell raise": "dumbbell side lying one hand raise",
    "couch stretch": "intermediate hip flexor and quad stretch",
    "pigeon": "seated glute stretch",
    "child's pose": "kneeling lat stretch",
    "brettzel": "world greatest stretch",
    "cat/cow": "spine stretch",
    "open book": "spine twist",
    "90/90": "seated glute stretch",
    "v-ups": "v-up",
    "bicycle crunches": "bicycle crunch",
    "russian twists": "russian twist",
    "leg raises": "lying leg raise",
    "mountain climbers": "mountain climber",
    "plank jacks": "plank jack",
    "plank": "front plank",
    "front pull down": "cable front pulldown",
    "flyes machine": "butterfly",
    "dip machine": "assisted triceps dip (kneeling)"
  };
  if (overrides[target] && gifMap[overrides[target]]) return gifMap[overrides[target]];

  // Fallback fuzzy search: find first key containing all words (>2 chars)
  const words = target.replace(/[^a-z0-9\s]/g, "").split(" ").filter(w => w.length > 2);
  if (words.length > 0) {
    const match = Object.keys(gifMap).find(k => words.every(w => k.includes(w)));
    if (match) return gifMap[match];
  }
  return null;
}

// ─── REST TIMER RING ──────────────────────────────────────────────────────────
function RestTimerRing({ progress }) {
  const r = 15;
  const circumference = 2 * Math.PI * r;
  const dashoffset = circumference * (1 - progress);
  return (
    <svg className="rest-timer-ring" viewBox="0 0 36 36">
      <circle className="rest-timer-ring-bg" cx="18" cy="18" r={r} />
      <circle className="rest-timer-ring-progress" cx="18" cy="18" r={r}
        strokeDasharray={circumference} strokeDashoffset={dashoffset} />
    </svg>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export function MainApp({ user }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [workspaces, setWorkspaces] = useStorage("gt5_workspaces_v2", [DEFAULT_WORKSPACE]);
  const [activeWkId, setActiveWkId] = useStorage("gt5_active_wk", DEFAULT_WORKSPACE.id);
  
  const [logs,    setLogs]    = useStorage("gt5_logs",    {}); // Global PRs & Logs
  const [customs, setCustoms] = useStorage("gt5_customs", {});
  const [prs,     setPrs]     = useStorage("gt5_prs",     {});
  const [notes,   setNotes]   = useStorage("gt5_notes",   {});
  const [sessionTime, setSessionTime] = useStorage("gt5_session_time", "evening");
  const [voiceCoaching, setVoiceCoaching] = useStorage("gt5_voice", false);
  const [darkMode, setDarkMode] = useStorage("gt5_dark_mode", true);
  const [phaseTheme, setPhaseTheme] = useStorage("gt5_phase_theme", "heatmap");

  const [view,        setView]        = useState("log");
  const [activeDay,   setActiveDay]   = useState(()=>{ const t=getTodayId(); return DEFAULT_WORKSPACE.days.find(d=>d.id===t)?.id||"mon"; });
  const [expandedEx,  setExpandedEx]  = useState(null);
  const [progressEx,  setProgressEx]  = useState("Bench Press");
  const [toast,       setToast]       = useState(null);
  const [newPR,       setNewPR]       = useState(null);
  const [showBrowser, setShowBrowser] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [showJoints,  setShowJoints]  = useState(false);
  const [showPhase,   setShowPhase]   = useState(false);
  const [browserZone, setBrowserZone] = useState("Free Weights");
  const [browserEq,   setBrowserEq]   = useState(null);
  const [expandJoint, setExpandJoint] = useState(null);
  const [restTimer,   setRestTimer]   = useState(null);
  const [restActive,  setRestActive]  = useState(false);
  const [restTotal,   setRestTotal]   = useState(0);
  const [stretchCat,  setStretchCat]  = useState("warmup");
  const [showImport,  setShowImport]  = useState(false);
  const [importText,  setImportText]  = useState("");
  const [importError, setImportError] = useState("");
  const [gifMap,      setGifMap]      = useState(null);
  const [activeGif,   setActiveGif]   = useState(null);
  const [showSummary, setShowSummary] = useState(null);
  const [profile, setProfile] = useState(() => { try { return JSON.parse(localStorage.getItem("lifts_profile")) || {weight:"", height:"", age:""}; } catch { return {weight:"", height:"", age:""}; } });
  useEffect(() => { localStorage.setItem("lifts_profile", JSON.stringify(profile)); }, [profile]);
  const [fillerCardioMin, setFillerCardioMin] = useStorage("gt5_filler_cardio", {}); // {"YYYY-Wn__dayId": mins}

  useEffect(() => {
    if (!user) return;
    const timeout = setTimeout(() => {
      const data = {
        gt5_workspaces_v2: workspaces,
        gt5_active_wk: activeWkId,
        gt5_logs: logs,
        gt5_customs: customs,
        gt5_prs: prs,
        gt5_notes: notes,
        gt5_session_time: sessionTime,
        gt5_voice: voiceCoaching,
        gt5_dark_mode: darkMode,
        gt5_phase_theme: phaseTheme,
        gt5_filler_cardio: fillerCardioMin
      };
      setDoc(doc(db, "users", user.uid), data).catch(console.error);
    }, 3000);
    return () => clearTimeout(timeout);
  }, [user, workspaces, activeWkId, logs, customs, prs, notes, sessionTime, voiceCoaching, darkMode, phaseTheme, fillerCardioMin]);

  useEffect(() => {
    async function loadGifs() {
      try {
        const cached = localStorage.getItem("gt5_gifmap_v2");
        if (cached) {
          setGifMap(JSON.parse(cached));
          return;
        }
        const res = await fetch("https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json");
        const data = await res.json();
        const map = {};
        for (const ex of data) {
          if (ex.name && ex.gif_url) {
            map[ex.name.toLowerCase().trim()] = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/" + ex.gif_url;
          }
        }
        localStorage.setItem("gt5_gifmap_v2", JSON.stringify(map));
        setGifMap(map);
      } catch(e) {
        console.error("Failed to load GIF map", e);
      }
    }
    loadGifs();
  }, []);

  const timerRef = useRef(null);
  const toastRef = useRef(null);

  const [showPhaseOverride, setShowPhaseOverride] = useState(false);

  // ── Universal Timer ────────────────────────────────────────────────────────
  const [showTimer,  setShowTimer]  = useState(false);
  const [timerTab,   setTimerTab]   = useState("stopwatch"); // "stopwatch" | "countdown" | "interval"
  // Stopwatch
  const [swRunning, setSwRunning] = useState(false);
  const [swMs,      setSwMs]      = useState(0);
  const [swLaps,    setSwLaps]    = useState([]);
  const swIntRef   = useRef(null);
  const swBaseRef  = useRef(0);
  const swAccRef   = useRef(0);
  // Countdown
  const [cdRunning,   setCdRunning]   = useState(false);
  const [cdTarget,    setCdTarget]    = useState(120);
  const [cdRemaining, setCdRemaining] = useState(120);
  const cdIntRef = useRef(null);
  // Interval
  const [ivRunning,   setIvRunning]   = useState(false);
  const [ivWork,      setIvWork]      = useState(45);
  const [ivRest,      setIvRest]      = useState(30);
  const [ivRounds,    setIvRounds]    = useState(4);
  const [ivRound,     setIvRound]     = useState(1);
  const [ivPhaseT,    setIvPhaseT]    = useState("work");
  const [ivRemaining, setIvRemaining] = useState(45);
  const ivIntRef     = useRef(null);
  const ivEndTimeRef = useRef(0);
  const ivPhaseRef   = useRef("work");
  const ivRoundRef   = useRef(1);
  const ivWorkRef    = useRef(45);
  const ivRestRef    = useRef(30);
  const ivRoundsRef  = useRef(4);

  const wk = workspaces.find(w => w.id === activeWkId) || workspaces[0];
  const currentISOWeek = getISOWeek();

  // Resolve active phase — manual currentPhaseId, with legacy anchorWeek fallback
  const phase = (() => {
    const pid = wk.currentPhaseId;
    if (pid) return wk.phases.find(p => p.id === pid) || wk.phases[0];
    // legacy: compute from anchorWeek
    const cycleWeek = ((currentISOWeek - (wk.anchorWeek || 21)) % 8 + 8) % 8;
    return wk.phases.find(p => p.cycleWeeks.includes(cycleWeek)) || wk.phases[0];
  })();

  // Phase is "new week" when no phase has been set for the current ISO week
  const phaseIsNewWeek = (wk.phaseWeek || 0) !== currentISOWeek;

  // Active day set
  const DAYS = wk.days5 || wk.days || [];

  const themeColors = PHASE_THEMES[phaseTheme]?.colors || PHASE_THEMES.heatmap.colors;
  const PC = themeColors[phase.id] || phase.color;

  const isRest = phase.id === "rst";
  const isPeak = phase.id === "peak";
  const isPwr  = phase.id === "pwr";
  const isHIT  = phase.id === "hit";

  useEffect(() => {
    if (restActive && restTimer > 0) { 
      timerRef.current = setTimeout(() => setRestTimer(t => t - 1), 1000); 
    } else if (restTimer === 0 && restActive) { 
      setRestActive(false); 
      vibrate([100, 100, 100]);
      playChime();
      speak("Rest timer complete. Let's go.", voiceCoaching);
      showToast("⏱ Rest done — go!"); 
    }
    return () => clearTimeout(timerRef.current);
  }, [restActive, restTimer, voiceCoaching]);

  function startRest(s) { setRestTotal(s); setRestTimer(s); setRestActive(true); }
  function stopRest() { setRestActive(false); setRestTimer(null); }
  function showToast(msg) { setToast(msg); clearTimeout(toastRef.current); toastRef.current=setTimeout(()=>setToast(null), 2500); }

  function launchCoreCircuit(workSecs, restSecs, rounds) {
    // Pre-load interval timer with circuit settings, then open the sheet on interval tab
    ivWorkRef.current   = workSecs;
    ivRestRef.current   = restSecs;
    ivRoundsRef.current = rounds;
    setIvWork(workSecs); setIvRest(restSecs); setIvRounds(rounds);
    setIvRound(1); setIvPhaseT("work"); setIvRemaining(workSecs); setIvRunning(false);
    setTimerTab("interval");
    setShowTimer(true);
    vibrate(30);
  }

  function launchCardioStopwatch() {
    swReset();
    setTimerTab("stopwatch");
    setShowTimer(true);
    setTimeout(() => swStart(), 120); // small delay so sheet animates first
    vibrate(20);
  }

  const fillerKey = () => {
    const d = new Date();
    const yr = d.getFullYear();
    const wn = getISOWeek();
    return `${yr}-W${wn}__${activeDay}`;
  };

  function logSet(exercise, weight, reps, note) {
    const k=`${todayKey()}__${exercise}`; const w=parseFloat(weight)||0;
    setLogs(prev=>({...prev,[k]:[...(prev[k]||[]),{weight:w,reps:parseInt(reps)||0,note,ts:Date.now(),phaseId:phase.id}]}));
    vibrate(40);
    if(w>0) { 
      const prev = prs[exercise]||0; 
      if(w>prev) { 
        setPrs(p=>({...p,[exercise]:w})); 
        if(prev>0) {
          vibrate([100, 50, 100, 50, 200]);
          speak(`Congratulations! New personal record on ${exercise}, ${w} pounds.`, voiceCoaching);
          setNewPR({exercise, weight:w, prev});
          setTimeout(()=>setNewPR(null), 4000);
        } 
      } 
    }
    startRest(phase.restSecs);
    showToast("Set logged ✓");
  }

  function deleteSet(key, idx){ setLogs(prev=>{ const u=[...(prev[key]||[])]; u.splice(idx,1); if(!u.length){const n={...prev};delete n[key];return n;} return{...prev,[key]:u}; }); }
  function addCustom(dayId, name){ setCustoms(prev=>{ const ex=prev[dayId]||[]; if(ex.find(e=>e.name===name)) return prev; return{...prev,[dayId]:[...ex,{name,ref:"—",sets:3,custom:true}]}; }); setShowBrowser(false); showToast(`Added ${name}`); }
  function removeCustom(dayId, name){ setCustoms(prev=>({...prev,[dayId]:(prev[dayId]||[]).filter(e=>e.name!==name)})); }

  const day = DAYS.find(d=>d.id===activeDay) || DAYS[0] || {};
  const allEx = [...(day?.exercises||[]), ...(customs[activeDay]||[])];

  useEffect(() => {
    if (DAYS.length > 0 && !DAYS.some(d => d.id === activeDay)) {
      transitionHelper(() => setActiveDay(DAYS[0].id));
    }
  }, [DAYS, activeDay]);

  function getPhaseEx(ex) {
    if (isPwr && POWER_SUBS[ex.name]) return {...ex, phaseSwap: POWER_SUBS[ex.name]};
    if (phase.id === "str" && ["Flyes Machine","Dip Machine","Leg Extension","Hip Adductor","Hip Abductor"].includes(ex.name)) return {...ex, strDrop:true};
    return ex;
  }

  function todaySets(ex) { return logs[`${todayKey()}__${ex}`] || []; }
  function sessionVolume(dayId, date) { const d=DAYS.find(x=>x.id===dayId); return [...(d?.exercises||[]),...(customs[dayId]||[])].reduce((s,e)=>{ const sets=logs[`${date}__${e.name}`]||[]; return s+sets.reduce((a,x)=>a+(x.weight*x.reps),0); },0); }
  const todayVolume = sessionVolume(activeDay, todayKey());

  function getSuggestions(muscles){ const seen=new Set(),cur=new Set(allEx.map(e=>e.name)); return muscles.flatMap(m=>MUSCLE_SUGGESTIONS[m]||[]).filter(s=>{ if(seen.has(s.name)||cur.has(s.name)) return false; seen.add(s.name); return true; }).slice(0,7); }

  function progressData(ex) { const bd={}; Object.entries(logs).forEach(([k,sets])=>{ const[d,...ep]=k.split("__"); const n=ep.join("__"); if(n!==ex) return; const mx=Math.max(...sets.map(s=>s.weight)); if(!bd[d]||bd[d]<mx) bd[d]=mx; }); return Object.entries(bd).sort((a,b)=>a[0].localeCompare(b[0])); }
  const allExNames = [...new Set([...DAYS.flatMap(d=>d.exercises.map(e=>e.name)),...Object.values(customs).flat().map(e=>e.name)])];
  const pd = progressData(progressEx);
  const pdMax = pd.length?Math.max(...pd.map(([,v])=>v)):100;
  const pdMin = pd.length?Math.max(0,Math.min(...pd.map(([,v])=>v))-10):0;

  const allLogEntries = Object.entries(logs).flatMap(([k,sets])=>{ const[date,...ep]=k.split("__"); const ex=ep.join("__"); return sets.map((s,i)=>({date,exercise:ex,...s,key:k,idx:i})); }).sort((a,b)=>b.ts-a.ts);
  const grouped = {}; allLogEntries.forEach(e=>{ if(!grouped[e.date])grouped[e.date]={}; if(!grouped[e.date][e.exercise])grouped[e.date][e.exercise]=[]; grouped[e.date][e.exercise].push(e); });

  const dayJointKeys = DAY_JOINTS[activeDay] || ["all_warmup"];
  const visibleJoints = isPwr ? ["all_warmup"] : dayJointKeys;
  const dayStretchType = day?.label?.includes("Push") ? "push" : day?.label?.includes("Pull") ? "pull" : day?.label?.includes("Leg") ? "legs" : "filler";

  const PEAK_SESSIONS = {
    mon: { primaryLift:"Bench Press", goal:"Work to heavy single or 3RM", warmupSets:["bar×10","95×5","115×3","135×2","145×1"], ref:"PR attempt" },
    wed: { primaryLift:"Deadlift", goal:"Work to heavy single or 3RM", warmupSets:["135×5","185×3","205×2","225×1"], ref:"PR attempt" },
    fri: { primaryLift:"Squat", goal:"Work to heavy single or 3RM", warmupSets:["bar×10","95×5","135×3","155×2","165×1"], ref:"PR attempt" },
  };

  // ── Timer helpers ──────────────────────────────────────────────────────────
  function fmtMs(ms) {
    const s   = Math.floor(ms / 1000);
    const min = Math.floor(s / 60);
    const sec = s % 60;
    const cs  = Math.floor((ms % 1000) / 10);
    return `${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${String(cs).padStart(2,'0')}`;
  }
  function fmtSecs(s) {
    const m = Math.floor(Math.abs(s) / 60);
    const r = Math.abs(s) % 60;
    return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
  }
  // Stopwatch
  function swStart() {
    if (swRunning) return;
    swBaseRef.current = Date.now();
    swIntRef.current = setInterval(() => setSwMs(swAccRef.current + (Date.now() - swBaseRef.current)), 47);
    setSwRunning(true);
  }
  function swPause() {
    clearInterval(swIntRef.current);
    swAccRef.current += Date.now() - swBaseRef.current;
    setSwRunning(false);
  }
  function swReset() {
    clearInterval(swIntRef.current);
    swAccRef.current = 0; swBaseRef.current = 0;
    setSwMs(0); setSwLaps([]); setSwRunning(false);
  }
  function swLap() { if (swRunning) setSwLaps(p => [...p, swMs]); }
  // Countdown
  function cdStart(targetOverride) {
    if (cdRunning) return;
    const t = targetOverride ?? cdTarget;
    if (cdRemaining <= 0) setCdRemaining(t);
    cdIntRef.current = setInterval(() => {
      setCdRemaining(prev => {
        if (prev <= 1) {
          clearInterval(cdIntRef.current);
          setCdRunning(false);
          vibrate([100,50,100]); playChime(); speak("Timer done.", voiceCoaching);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setCdRunning(true);
  }
  function cdPause() { clearInterval(cdIntRef.current); setCdRunning(false); }
  function cdSetTarget(secs) {
    clearInterval(cdIntRef.current);
    setCdRunning(false); setCdTarget(secs); setCdRemaining(secs);
  }
  // Interval
  function ivStart() {
    if (ivRunning) return;
    ivWorkRef.current   = ivWork;
    ivRestRef.current   = ivRest;
    ivRoundsRef.current = ivRounds;
    ivPhaseRef.current  = "work";
    ivRoundRef.current  = 1;
    ivEndTimeRef.current = Date.now() + ivWork * 1000;
    setIvPhaseT("work"); setIvRound(1); setIvRemaining(ivWork); setIvRunning(true);
    ivIntRef.current = setInterval(() => {
      const rem = Math.ceil((ivEndTimeRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        if (ivPhaseRef.current === "work") {
          ivPhaseRef.current = "rest";
          ivEndTimeRef.current = Date.now() + ivRestRef.current * 1000;
          setIvPhaseT("rest"); setIvRemaining(ivRestRef.current);
          vibrate([50,30,50]);
        } else {
          const next = ivRoundRef.current + 1;
          if (next > ivRoundsRef.current) {
            clearInterval(ivIntRef.current); setIvRunning(false);
            playChime(); speak("All rounds complete. Good work.", voiceCoaching); vibrate([100,50,100,50,200]);
          } else {
            ivPhaseRef.current = "work"; ivRoundRef.current = next;
            ivEndTimeRef.current = Date.now() + ivWorkRef.current * 1000;
            setIvPhaseT("work"); setIvRound(next); setIvRemaining(ivWorkRef.current);
            vibrate([100]);
          }
        }
      } else { setIvRemaining(rem); }
    }, 250);
  }
  function ivPause() { clearInterval(ivIntRef.current); setIvRunning(false); }
  function ivReset() {
    clearInterval(ivIntRef.current);
    setIvRunning(false); setIvRound(1); setIvPhaseT("work"); setIvRemaining(ivWork);
  }
  function ivSkip() {
    if (!ivRunning) return;
    clearInterval(ivIntRef.current);
    if (ivPhaseRef.current === "work") {
      ivPhaseRef.current = "rest";
      ivEndTimeRef.current = Date.now() + ivRestRef.current * 1000;
      setIvPhaseT("rest"); setIvRemaining(ivRestRef.current);
    } else {
      const next = ivRoundRef.current + 1;
      if (next > ivRoundsRef.current) { clearInterval(ivIntRef.current); setIvRunning(false); }
      else {
        ivPhaseRef.current = "work"; ivRoundRef.current = next;
        ivEndTimeRef.current = Date.now() + ivWorkRef.current * 1000;
        setIvPhaseT("work"); setIvRound(next); setIvRemaining(ivWorkRef.current);
      }
    }
    ivIntRef.current = setInterval(() => {
      const rem = Math.ceil((ivEndTimeRef.current - Date.now()) / 1000);
      if (rem <= 0) { ivSkip(); } else { setIvRemaining(rem); }
    }, 250);
  }
  // Phase-aware cd presets: HYP=120s STR=240s PWR=210s HIT=40s RST=0 PEAK=300s
  const PHASE_PRESETS = { hyp:120, str:240, pwr:210, hit:40, rst:0, peak:300 };
  const timerIsActive = swRunning || cdRunning || ivRunning;

  const NAV_ITEMS = [
    { id: "log", icon: "log", label: "LOG" },
    { id: "history", icon: "history", label: "HISTORY" },
    { id: "progress", icon: "progress", label: "PROGRESS" },
    { id: "stretch", icon: "recover", label: "RECOVER" },
    { id: "library", icon: "library", label: "LIBRARY" }
  ];

  return (
    <div className="app-shell" data-theme={darkMode ? "dark" : "light"} style={{"--phase-color": PC, "--phase-color-90":`${PC}e6`, "--phase-color-60":`${PC}99`, "--phase-color-40":`${PC}66`, "--phase-color-20":`${PC}33`, "--phase-color-12":`${PC}1f`, "--phase-color-08":`${PC}14`, "--phase-color-05":`${PC}0d`, "--phase-glow":`0 0 20px ${PC}26`}}>

      {/* HEADER */}
      <div className="header">
        <div className="header-row">
          <div className="header-brand">
            <span className="header-title">
              <span style={{ color: "#39FF14" }}>Pump</span>
              <span style={{ color: "#FF003C" }}>It</span>
            </span>
            <span className="header-version">v5</span>
          </div>
          <div className="header-controls">
            <a href="https://music.youtube.com/" target="_blank" rel="noopener noreferrer" className="music-quick-btn" title="Open YouTube Music">
              🎵
            </a>
            <button className={`time-toggle-btn ${sessionTime}`} onClick={()=>setSessionTime(t=>t==="morning"?"evening":"morning")}>
              {sessionTime==="morning"?"☀️":"🌙"}
              <span className="time-toggle-label">{sessionTime==="morning"?"AM":"PM"}</span>
            </button>
            {user ? (
              <button className="time-toggle-btn" onClick={() => signOut(auth)} style={{background:'#e74c3c22', color:'#e74c3c', marginLeft:'0.5rem', fontWeight:'bold'}}>
                OUT
              </button>
            ) : null}
            <div className="phase-badge" onClick={()=>setShowPhase(!showPhase)}>
              <span className="phase-badge-icon">{phase.icon}</span>
              <span className="phase-badge-text">{phase.short} W{phase.weeks}</span>
            </div>
          </div>
        </div>

        {showPhase&&(
          <div className="phase-panel">
            <div className="phase-panel-title">{phase.name}</div>
            <div className="phase-panel-desc">{phase.description}</div>
            <div className="phase-stats-grid">
              {[["Reps",phase.repRange],["Sets",phase.sets],["Rest",phase.rest],["Intensity",phase.intensity]].map(([l,v])=>(
                <div key={l} className="phase-stat">
                  <div className="phase-stat-label">{l}</div>
                  <div className="phase-stat-value">{v}</div>
                </div>
              ))}
            </div>
            <div className="phase-cue">"{phase.cue}"</div>
          </div>
        )}
      </div>

      {newPR&&(
        <div className="pr-banner">
          <span>🏆</span>
          <div>
            <div className="pr-banner-title">NEW PR</div>
            <div className="pr-banner-detail">{newPR.exercise} — {newPR.weight}lbs <span style={{color:"var(--text-tertiary)"}}>(was {newPR.prev})</span></div>
          </div>
        </div>
      )}

      {/* ══ LOG ══════════════════════════════════════════════════════════════ */}
      {view==="log"&&(
        <div className="view-container">

          {/* ── REST WEEK ADVISORY BANNER ────────────────────────── */}
          {isRest && (
            <div className="rest-week-banner">
              <span className="rest-week-banner-icon">🧘</span>
              <div>
                <div className="rest-week-banner-title">REST WEEK</div>
                <div className="rest-week-banner-sub">Log light work below — no heavy lifting</div>
              </div>
            </div>
          )}
          {isPeak ? (
            /* ── WEEK 8: PEAK / TEST ──────────────────────────────────── */
            <div>
              <div className="peak-card">
                <div className="peak-icon">🏆</div>
                <div className="peak-title">PEAK WEEK — PR ATTEMPTS</div>
                <div className="peak-desc">Fresh body from full rest. New PRs reset all baselines.</div>
              </div>

              {/* Day pills */}
              <div className="day-pills">
                {DAYS.filter(d=>["mon","wed","fri"].includes(d.id)).map(d=>{ const a=activeDay===d.id;
                  return(<button key={d.id} onClick={()=>{transitionHelper(() => {setActiveDay(d.id);setExpandedEx(null);});}}
                    className={`day-pill ${a?"active":""}`}
                    style={a?{"--phase-color":"#F1C40F","--phase-color-40":"rgba(241,196,15,0.4)","--phase-color-12":"rgba(241,196,15,0.12)","--phase-color-08":"rgba(241,196,15,0.08)"}:{}}>
                    {`Day ${DAYS.findIndex(x=>x.id===d.id)+1}`}
                  </button>);
                })}
              </div>

              {/* Peak session */}
              {PEAK_SESSIONS[activeDay] ? (
                <div className="peak-session">
                  <div className="peak-session-header">
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.2rem"}}>
                      <span className="peak-lift-name">{PEAK_SESSIONS[activeDay].primaryLift}</span>
                      <span className="peak-lift-rest">REST: 5–6 MIN</span>
                    </div>
                    <div className="peak-goal">{PEAK_SESSIONS[activeDay].goal}</div>
                  </div>
                  <div style={{padding:"0.9rem 1rem"}}>
                    <div className="peak-warmup-label">WARMUP RAMP</div>
                    <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap",marginBottom:"0.85rem"}}>
                      {PEAK_SESSIONS[activeDay].warmupSets.map((s,i)=>(
                        <span key={i} className="warmup-chip">{s}</span>
                      ))}
                    </div>
                    <PeakLogArea exercise={PEAK_SESSIONS[activeDay].primaryLift} phase={phase} onLog={logSet} todaySets={todaySets(PEAK_SESSIONS[activeDay].primaryLift)} onDelete={deleteSet} logs={logs} prs={prs} />
                  </div>
                </div>
              ) : (
                <div className="empty-state">Recovery day — no session</div>
              )}
            </div>
          ) : (
            /* ── NORMAL WEEKS ─────────────────────────────────────────── */
            <>
              {/* Day pills */}
              <div className="day-pills">
                {DAYS.map(d=>{ const a=activeDay===d.id; const isFiller=d.type!=="intense";
                  return(<button key={d.id} onClick={()=>{transitionHelper(() => {setActiveDay(d.id);setExpandedEx(null);setShowBrowser(false);setShowSuggest(false);setShowJoints(false);});vibrate(20);}}
                    className={`day-pill ${a?(isFiller?"filler-active":"active"):""}`}>
                    {`Day ${DAYS.findIndex(x=>x.id===d.id)+1}`}
                  </button>);
                })}
              </div>

              {/* Info bar */}
              <div className="info-bar">
                <div className="info-bar-left">
                  <span className="info-bar-label">{day?.label}</span>
                  <span className="info-bar-muscles">· {day?.muscles?.join(", ")}</span>
                </div>
                <div className="info-bar-right">
                  {todayVolume>0&&<span className="info-bar-volume">{todayVolume.toLocaleString()}lbs</span>}
                  <span className="info-bar-phase">{phase.short}</span>
                </div>
              </div>

              {/* Session note */}
              <textarea className="session-note" placeholder="Session notes…" value={notes[todayKey()]||""} onChange={e=>setNotes(p=>({...p,[todayKey()]:e.target.value}))} rows={1}/>

              {/* ── FILLER / CARDIO DAY ────────────────────────────────── */}
              {day?.type !== "intense" ? (
                <div className="filler-day-panel">

                  {/* ── Cardio section ─────────────────────────────────── */}
                  <div className="filler-section">
                    <div className="filler-section-header">
                      <span className="filler-section-icon">🏃</span>
                      <span className="filler-section-title">CARDIO</span>
                      <button className="filler-track-btn" onClick={launchCardioStopwatch} title="Open stopwatch">
                        ⏱ TRACK
                      </button>
                    </div>
                    <div className="filler-cardio-list">
                      {allEx.filter(e => /min/.test(e.ref||"")||/swimming|stair|cardio|row|bike/i.test(e.name)).map(rawEx => {
                        const ex = getPhaseEx(rawEx);
                        const fk = fillerKey();
                        const saved = fillerCardioMin[`${fk}__${ex.name}`];
                        return (
                          <div key={ex.name} className="filler-cardio-row">
                            <div className="filler-cardio-info">
                              <span className="filler-cardio-name">{ex.name}</span>
                              <span className="filler-cardio-ref">{ex.ref}</span>
                            </div>
                            <div className="filler-cardio-log">
                              {saved ? (
                                <span className="filler-cardio-done">✓ {saved} min</span>
                              ) : (
                                <div className="filler-dur-row">
                                  {[15,20,30,40,45].map(m => (
                                    <button key={m} className="filler-dur-btn" onClick={() => {
                                      setFillerCardioMin(p => ({...p, [`${fk}__${ex.name}`]: m}));
                                      showToast(`✓ ${ex.name} — ${m} min logged`);
                                      vibrate(30);
                                    }}>{m}</button>
                                  ))}
                                  <span className="filler-dur-unit">min</span>
                                </div>
                              )}
                              {saved && (
                                <button className="filler-dur-undo" onClick={() => setFillerCardioMin(p => { const n={...p}; delete n[`${fk}__${ex.name}`]; return n; })}>undo</button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ── Accessory lifts section (non-cardio) ─────────────── */}
                  {allEx.filter(e => !/min/.test(e.ref||"")||!/swimming|stair|cardio|row|bike/i.test(e.name)).filter(e => !/min/.test(e.ref||"")).length > 0 && (
                    <div className="filler-section">
                      <div className="filler-section-header">
                        <span className="filler-section-icon">🏋️</span>
                        <span className="filler-section-title">ACCESSORIES</span>
                      </div>
                      <div className="exercise-list">
                        {allEx.filter(e => !/min/.test(e.ref||"")).map(rawEx => {
                          const ex = getPhaseEx(rawEx);
                          const gifUrl = getGifUrl(ex.name, gifMap);
                          return (<ExCard key={ex.name} ex={ex} phase={phase} isOpen={expandedEx===ex.name}
                            onToggle={() => { transitionHelper(() => setExpandedEx(expandedEx===ex.name?null:ex.name)); vibrate(20); }}
                            onLog={(w,r,n) => logSet(ex.phaseSwap?ex.phaseSwap.name:ex.name,w,r,n)}
                            onDelete={deleteSet} todaySets={todaySets(ex.phaseSwap?ex.phaseSwap.name:ex.name)}
                            logs={logs} prs={prs} onRemoveCustom={ex.custom?()=>removeCustom(activeDay,ex.name):null}
                            isCardio={false}
                            onPlayGif={()=>{setImageFailed(false); setActiveGif({name:ex.name,url:gifUrl});}}/>);
                        })}
                      </div>
                    </div>
                  )}

                  {/* ── Core circuit section ───────────────────────────── */}
                  {day.core && (
                    <div className="filler-section">
                      <div className="filler-section-header">
                        <span className="filler-section-icon">💪</span>
                        <span className="filler-section-title">{day.core.label.toUpperCase()} · {day.core.rounds} ROUNDS</span>
                        <button className="filler-circuit-btn" onClick={() => {
                          // Parse work secs from core rest string (e.g. "45s")
                          const restS = parseInt(day.core.rest) || 15;
                          launchCoreCircuit(45, restS, day.core.rounds);
                        }}>
                          ▶ RUN CIRCUIT
                        </button>
                      </div>
                      <div className="filler-circuit-meta">{day.core.rest} rest between rounds</div>
                      <div className="filler-circuit-moves">
                        {day.core.moves.map((m, i) => {
                          const cName = cleanExName(m);
                          const gUrl = getGifUrl(cName, gifMap);
                          return (
                            <div key={m} className="filler-circuit-move">
                              <span className="filler-circuit-step">{i+1}</span>
                              <span className="filler-circuit-name">{m}</span>
                              <button className="gif-btn" onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}} title="See GIF">📺</button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* ── Filler finish / stretch CTA ───────────────────── */}
                  <button className="filler-finish-btn" onClick={() => {
                    transitionHelper(() => setView("stretch"));
                    setStretchCat("filler");
                    vibrate([30,20,30]);
                    showToast("📋 Filler stretches loaded");
                  }}>
                    📋 → TODAY'S STRETCHES
                  </button>

                </div>
              ) : (
                /* ── INTENSE DAY ─────────────────────────────────────── */
                <>
                  {/* Power complex */}
                  {isPwr&&POWER_COMPLEXES[activeDay]&&(
                    <div className="circuit-block power">
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.45rem"}}>
                        <span className="circuit-title" style={{color:"#E74C3C",marginBottom:0}}>{POWER_COMPLEXES[activeDay].name}</span>
                        <span className="circuit-subtitle" style={{color:"#888",marginBottom:0}}>{POWER_COMPLEXES[activeDay].sets}</span>
                      </div>
                      <div className="circuit-subtitle" style={{color:"#b06060"}}>{POWER_COMPLEXES[activeDay].load}</div>
                      {POWER_COMPLEXES[activeDay].steps.map((s,i)=>{
                        const cName = cleanExName(s);
                        const gUrl = getGifUrl(cName, gifMap);
                        return (
                          <div key={i} className="circuit-item">
                            <span><span className="circuit-step-num">{i+1}.</span>{s}</span>
                            <button className="gif-btn" onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}}>📺</button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Exercises */}
                  <div className="exercise-list">
                    {allEx.map(rawEx=>{
                      const ex=getPhaseEx(rawEx);
                      const gifUrl = getGifUrl(ex.name, gifMap);
                      if(ex.strDrop) return(
                        <div key={ex.name} className="ex-skipped">
                          <span className="ex-skipped-name">{ex.name}</span>
                          <span className="ex-skipped-badge">str: skip</span>
                        </div>
                      );
                      return(<ExCard key={ex.name} ex={ex} phase={phase} isOpen={expandedEx===ex.name}
                        onToggle={()=>{transitionHelper(() => setExpandedEx(expandedEx===ex.name?null:ex.name)); vibrate(20);}}
                        onLog={(w,r,n)=>logSet(ex.phaseSwap?ex.phaseSwap.name:ex.name,w,r,n)}
                        onDelete={deleteSet} todaySets={todaySets(ex.phaseSwap?ex.phaseSwap.name:ex.name)}
                        logs={logs} prs={prs} onRemoveCustom={ex.custom?()=>removeCustom(activeDay,ex.name):null}
                        isCardio={/\d+.*min/.test(ex.ref||"")}
                        onPlayGif={()=>{setImageFailed(false); setActiveGif({name:ex.name,url:gifUrl});}}/>);
                    })}
                  </div>

                  {/* HIIT circuit */}
                  {isHIT&&(
                    <div className="circuit-block hiit">
                      <div className="circuit-title" style={{color:"#8E44AD"}}>🔥 DELOAD CIRCUIT</div>
                      {(HIIT_CIRCUITS[activeDay]||[]).map(m=>{
                        const cName = cleanExName(m);
                        const gUrl = getGifUrl(cName, gifMap);
                        return (
                          <div key={m} className="circuit-item">
                            <span>· {m}</span>
                            {!m.startsWith("—") && <button className="gif-btn" onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}}>📺</button>}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Core (non-HIT intense days) */}
                  {day.core&&!isHIT&&(
                    <div className="circuit-block core">
                      <div className="circuit-meta">{day.core.label} · {day.core.rounds} rounds · {day.core.rest} rest</div>
                      {day.core.moves.map(m=>{
                        const cName = cleanExName(m);
                        const gUrl = getGifUrl(cName, gifMap);
                        return (
                          <div key={m} className="circuit-item">
                            <span>· {m}</span>
                            <button className="gif-btn" onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}}>📺</button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="action-grid">
                    <button className={`action-btn ${showSuggest?"active-suggest":""}`} onClick={()=>{setShowSuggest(!showSuggest);setShowBrowser(false);setShowJoints(false);}}>⚡ SUGGEST</button>
                    <button className={`action-btn ${showBrowser?"active-add":""}`} onClick={()=>{setShowBrowser(!showBrowser);setShowSuggest(false);setShowJoints(false);}}>🏋️ ADD</button>
                    <button className={`action-btn ${showJoints?"active-prehab":""}`} onClick={()=>{setShowJoints(!showJoints);setShowSuggest(false);setShowBrowser(false);}}>🦴 PREHAB</button>
                  </div>

                  {/* Finish session */}
                  {todayVolume>0&&(
                    <button className="finish-session-btn" style={{borderColor:`${PC}30`,color:PC}} onClick={()=>{
                      const done=allEx.filter(e=>{const n=e.phaseSwap?e.phaseSwap.name:e.name;return todaySets(n).length>0;});
                      const skipped=allEx.filter(e=>{const n=e.phaseSwap?e.phaseSwap.name:e.name;return todaySets(n).length===0;}).map(e=>e.name);
                      const prsHitArr=done.filter(e=>{const n=e.phaseSwap?e.phaseSwap.name:e.name;const sets=todaySets(n);const mx=sets.length?Math.max(...sets.map(s=>s.weight)):0;return mx>0&&prs[n]&&mx>=prs[n];}).map(e=>{const n=e.phaseSwap?e.phaseSwap.name:e.name;return{name:n,weight:Math.max(...todaySets(n).map(s=>s.weight))};});
                      setShowSummary({volume:todayVolume,exercises:{done:done.length,total:allEx.length,skipped},prsHit:prsHitArr,phaseCue:phase.cue,phaseColor:phase.color,phaseShort:phase.short,phaseIcon:phase.icon});
                      vibrate([50,30,50]);
                    }}>⚡ FINISH SESSION</button>
                  )}
                </>
              )}

              {/* Suggestions drawer */}
              {showSuggest&&(
                <div className="drawer" style={{borderColor:"var(--phase-color-20)"}}>
                  <div className="drawer-header" style={{color:"var(--phase-color-60)"}}>FOR {day.muscles.join(" + ").toUpperCase()} · {phase.short} PHASE</div>
                  <div style={{padding:"0.6rem 0.8rem"}}>
                    {getSuggestions(day.muscles).map(s=>(
                      <div key={s.name} className="suggest-card" onClick={()=>addCustom(activeDay,s.name)}>
                        <div>
                          <div className="suggest-name">{s.name}</div>
                          <div className="suggest-meta">{s.zone} · {s.equipment}</div>
                        </div>
                        <span className="suggest-add">+</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* LA Fitness browser */}
              {showBrowser&&(
                <div className="drawer">
                  <div className="drawer-header" style={{color:"#5a4a80"}}>LA FITNESS EQUIPMENT</div>
                  <div style={{display:"flex",gap:0,borderBottom:"1px solid var(--border-subtle)",overflowX:"auto"}}>
                    {Object.entries(LA_ZONES).map(([z,zd])=>(
                      <button key={z} onClick={()=>{setBrowserZone(z);setBrowserEq(null);}}
                        className={`equip-zone-tab ${browserZone===z?"active":""}`}
                        style={{color:browserZone===z?zd.color:"var(--text-tertiary)"}}>
                        {zd.icon} {z}
                      </button>
                    ))}
                  </div>
                  <div style={{maxHeight:"300px",overflowY:"auto"}}>
                    {LA_ZONES[browserZone].equipment.map(eq=>(
                      <div key={eq.name}>
                        <div className="equip-row" onClick={()=>setBrowserEq(browserEq===eq.name?null:eq.name)}>
                          <span className="equip-name">{eq.name}</span>
                          <span className={`equip-chevron ${browserEq===eq.name?"open":""}`}>▾</span>
                        </div>
                        {browserEq===eq.name&&(
                          <div style={{background:"var(--bg-input)",borderBottom:"1px solid var(--border-subtle)"}}>
                            {eq.ex.map(n=>{ const has=allEx.some(e=>e.name===n); return(
                              <div key={n} className={`equip-ex-item ${has?"added":""}`} onClick={()=>!has&&addCustom(activeDay,n)}>
                                <span className="equip-ex-name">{n}</span>
                                <span className="equip-ex-action">{has?"✓":"+"}</span>
                              </div>
                            );})}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Joint / Prehab panel */}
              {showJoints&&(
                <div className="joint-panel">
                  <div className="joint-header">
                    <span>🦴 JOINT & PREHAB · {day?.name}</span>
                    {isPwr&&<span style={{fontSize:"0.5rem",color:"var(--text-tertiary)"}}>warmup only on power week</span>}
                  </div>
                  {visibleJoints.map(jk=>{
                    const j=JOINT_WORK[jk]; if(!j) return null;
                    const isExp=expandJoint===jk;
                    return(
                      <div key={jk}>
                        <div className="joint-row" onClick={()=>setExpandJoint(isExp?null:jk)}>
                          <div className="joint-row-left">
                            <div className="joint-accent" style={{background:j.color}}/>
                            <span className="joint-label" style={{color:j.color}}>{j.label}</span>
                          </div>
                          <span className={`equip-chevron ${isExp?"open":""}`}>▾</span>
                        </div>
                        {isExp&&(
                          <div style={{background:"var(--bg-input)",borderBottom:"1px solid var(--border-subtle)"}}>
                            {j.exercises.map((e,i)=>{
                              const setsVal = typeof e.sets === "object" ? (e.sets[phase.id] || "—") : e.sets;
                              const cName = cleanExName(e.name);
                              const gUrl = getGifUrl(cName, gifMap);
                              return(
                                <div key={e.name} className="joint-ex-item">
                                  <div className="joint-ex-header">
                                    <span className="joint-ex-name">
                                      {e.name}
                                      <button className="gif-btn" onClick={ev=>{ev.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}} style={{marginLeft:"0.4rem"}}>📺</button>
                                    </span>
                                    <span className="joint-ex-sets" style={{color:setsVal==="Drop"?"var(--text-tertiary)":j.color}}>{setsVal}</span>
                                  </div>
                                  <div className="joint-ex-note">{e.note}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ══ HISTORY ══════════════════════════════════════════════════════════ */}
      {view==="history"&&(
        <div className="view-container">
          <div className="section-label">ALL SESSIONS</div>
          {Object.keys(grouped).length===0&&<div className="empty-state">No sessions logged yet</div>}
          {Object.entries(grouped).map(([date,exMap])=>(
            <div key={date} className="history-day">
              <div className="history-day-header">
                <span className="history-day-date">{fmtDate(date)}</span>
                {(()=>{
                  const firstSet = Object.values(exMap)[0]?.[0];
                  const pid = firstSet?.phaseId;
                  const ph = pid ? (wk.phases.find(p=>p.id===pid)||getPhaseForDate(date,wk)) : getPhaseForDate(date,wk);
                  return(<span className="history-phase-tag" style={{background:`${ph.color}18`,border:`1px solid ${ph.color}30`,color:ph.color}}>{ph.icon} {ph.short}</span>);
                })()}
                <span className="history-day-volume">{Object.entries(exMap).reduce((s,[,sets])=>s+sets.reduce((t,x)=>t+(x.weight*x.reps),0),0).toLocaleString()} lbs</span>
              </div>
              {notes[date]&&<div className="history-note">📝 {notes[date]}</div>}
              {Object.entries(exMap).map(([ex,sets])=>(
                <div key={ex} className="history-exercise">
                  <div className="history-ex-header">
                    <span className="history-ex-name">{ex}</span>
                    {prs[ex]&&<span className="history-ex-pr">🏆{prs[ex]}lb</span>}
                  </div>
                  <div className="history-sets">
                    {sets.map((s,i)=>(
                      <div key={i} className="history-set-row">
                        <span className="history-set-text"><span className="history-set-num">#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span className="history-set-note"> · {s.note}</span>}</span>
                        <button className="del-btn" onClick={()=>deleteSet(s.key,s.idx)}>✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* ══ PROGRESS ═════════════════════════════════════════════════════════ */}
      {view==="progress"&&(
        <div className="view-container">
          <div className="section-label">PROGRESS TRACKER</div>
          <select className="progress-select" value={progressEx} onChange={e=>setProgressEx(e.target.value)}>
            {allExNames.map(n=><option key={n} value={n}>{n}</option>)}
          </select>
          <div className="stat-grid">
            {[["BEST",prs[progressEx]?`${prs[progressEx]}lb`:"—"],["SESSIONS",pd.length],["TREND",pd.length>=2?(pd[pd.length-1][1]>=pd[0][1]?"↑ UP":"↓ DOWN"):"—"]].map(([l,v])=>(
              <div key={l} className="stat-card">
                <div className="stat-label">{l}</div>
                <div className="stat-value">{v}</div>
              </div>
            ))}
          </div>
          {pd.length===0?<div className="empty-state">No data for {progressEx} yet</div>:(
            <div className="chart-container">
              <svg width="100%" height="150" viewBox="0 0 300 150" style={{overflow:"visible"}}>
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PC} stopOpacity="0.15"/>
                    <stop offset="100%" stopColor={PC} stopOpacity="0"/>
                  </linearGradient>
                  <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={PC} stopOpacity="0.5"/>
                    <stop offset="100%" stopColor={PC} stopOpacity="1"/>
                  </linearGradient>
                </defs>
                {[0,.25,.5,.75,1].map(t=>(<line key={t} x1="0" y1={120-t*100} x2="300" y2={120-t*100} stroke="rgba(255,255,255,0.03)" strokeWidth="1"/>))}
                {pd.length>1&&(<polygon points={[...pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return`${x},${y}`; }),`${280+10},120`,`10,120`].join(" ")} fill="url(#chartGrad)"/>)}
                {pd.length>1&&(<polyline points={pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return`${x},${y}`;}).join(" ")} fill="none" stroke="url(#lineGrad)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>)}
                {pd.map(([,v],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return(
                  <g key={i}>
                    <circle cx={x} cy={y} r="5" fill="var(--bg-root)" stroke={PC} strokeWidth="2"/>
                    <text x={x} y={y-10} textAnchor="middle" fill="var(--text-primary)" fontSize="9" fontFamily="DM Mono" fontWeight="500">{v}</text>
                  </g>
                );})}
                {pd.map(([d],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; return(<text key={i} x={x} y={140} textAnchor="middle" fill="var(--text-tertiary)" fontSize="8" fontFamily="DM Mono">{fmtDate(d)}</text>);})}
              </svg>
            </div>
          )}
          {Object.keys(prs).length>0&&(
            <div className="pr-list">
              <div className="section-label">ALL PRs 🏆</div>
              {Object.entries(prs).sort((a,b)=>b[1]-a[1]).map(([ex,w])=>(
                <div key={ex} className="pr-item">
                  <span className="pr-item-name">{ex}</span>
                  <span className="pr-item-value">{w} lbs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ LIBRARY & WORKSPACES ═══════════════════════════════════════════ */}
      {view==="library"&&(
        <div className="view-container">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"1rem"}}>
            <div className="library-title">WORKSPACE LIBRARY</div>
          </div>
          
          {/* THIS WEEK'S REGIME */}
          <div className="section-label">THIS WEEK'S REGIME</div>
          <div className="regime-card">
            {phaseIsNewWeek ? (
              <div className="regime-new-week-prompt">
                <span className="regime-prompt-icon">📅</span>
                <span>New week — set your regime:</span>
              </div>
            ) : (
              <div className="regime-locked-row">
                <span className="regime-locked-label">Week {currentISOWeek} · Locked</span>
                {!showPhaseOverride && (
                  <button className="regime-override-btn" onClick={()=>setShowPhaseOverride(true)}>
                    Override ↗
                  </button>
                )}
              </div>
            )}
            <div className="regime-pills">
              {wk.phases.map(p => {
                const isActive = phase.id === p.id;
                const canChange = phaseIsNewWeek || showPhaseOverride;
                return (
                  <button
                    key={p.id}
                    className={`regime-pill ${isActive ? "active" : ""} ${!canChange ? "locked" : ""}`}
                    style={isActive ? {borderColor:p.color, color:p.color, background:`${p.color}15`} : {}}
                    onClick={() => {
                      if (!canChange) return;
                      setWorkspaces(prev => prev.map(w => w.id === wk.id
                        ? {...w, currentPhaseId: p.id, phaseWeek: currentISOWeek}
                        : w
                      ));
                      setShowPhaseOverride(false);
                      showToast(`${p.icon} ${p.name} set for week ${currentISOWeek}`);
                    }}
                  >
                    {p.icon} {p.short}
                  </button>
                );
              })}
            </div>
            {showPhaseOverride && (
              <div className="regime-override-warning">
                ⚠ Overriding mid-week — new phase applies immediately
                <button className="regime-cancel-btn" onClick={()=>setShowPhaseOverride(false)}>Cancel</button>
              </div>
            )}
            <div className="regime-phase-desc">{phase.description}</div>
          </div>

          {/* PROFILE */}
          <div className="section-label" style={{marginTop:"1.1rem", display:"flex", justifyContent:"space-between", alignItems:"center"}}>
            <span>PROFILE (FOR RECOVERY ADVICE)</span>
            <div style={{display:"flex", gap:"4px", background:"var(--surface)", padding:"2px", borderRadius:"6px"}}>
              <button onClick={() => setProfile({...profile, unit:"metric"})} style={{background: (profile.unit || "metric") === "metric" ? "var(--border)" : "transparent", color:"var(--text-primary)", border:"none", borderRadius:"4px", padding:"2px 6px", fontSize:"0.7rem", cursor:"pointer"}}>Metric</button>
              <button onClick={() => setProfile({...profile, unit:"imperial"})} style={{background: profile.unit === "imperial" ? "var(--border)" : "transparent", color:"var(--text-primary)", border:"none", borderRadius:"4px", padding:"2px 6px", fontSize:"0.7rem", cursor:"pointer"}}>Imperial</button>
            </div>
          </div>
          <div className="settings-card" style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem",marginBottom:"0.5rem",padding:"0.8rem"}}>
            <div>
              <div className="settings-label" style={{fontSize:"0.75rem",marginBottom:"4px"}}>Weight ({(profile.unit||"metric")==="metric"?"kg":"lbs"})</div>
              <input type="number" inputMode="decimal" style={{width:"100%",background:"transparent",border:"1px solid var(--border)",color:"var(--text-primary)",padding:"0.4rem",borderRadius:"6px",boxSizing:"border-box"}} value={profile.weight} onChange={e=>setProfile({...profile,weight:e.target.value})} placeholder={(profile.unit||"metric")==="metric"?"e.g. 80":"e.g. 175"}/>
            </div>
            <div>
              <div className="settings-label" style={{fontSize:"0.75rem",marginBottom:"4px"}}>Height ({(profile.unit||"metric")==="metric"?"cm":"in"})</div>
              <input type="number" inputMode="decimal" style={{width:"100%",background:"transparent",border:"1px solid var(--border)",color:"var(--text-primary)",padding:"0.4rem",borderRadius:"6px",boxSizing:"border-box"}} value={profile.height} onChange={e=>setProfile({...profile,height:e.target.value})} placeholder={(profile.unit||"metric")==="metric"?"e.g. 180":"e.g. 70"}/>
            </div>
            <div>
              <div className="settings-label" style={{fontSize:"0.75rem",marginBottom:"4px"}}>Age</div>
              <input type="number" inputMode="decimal" style={{width:"100%",background:"transparent",border:"1px solid var(--border)",color:"var(--text-primary)",padding:"0.4rem",borderRadius:"6px",boxSizing:"border-box"}} value={profile.age} onChange={e=>setProfile({...profile,age:e.target.value})} placeholder="e.g. 30"/>
            </div>
          </div>

          <div className="section-label" style={{marginTop:"1.1rem"}}>APP SETTINGS</div>
          <div className="settings-card" style={{marginBottom:"0.5rem"}}>
            <div>
              <div className="settings-label">Theme</div>
              <div className="settings-desc">{darkMode ? "Dark mode — easy on the eyes" : "Light mode — bright gym conditions"}</div>
            </div>
            <button
              id="theme-toggle-btn"
              className="theme-toggle-btn"
              onClick={() => setDarkMode(d => !d)}
              aria-label="Toggle dark/light mode"
            >
              <span className="theme-toggle-icon">{darkMode ? "🌙" : "☀️"}</span>
              <span className="theme-toggle-track">
                <span className={`theme-toggle-thumb ${darkMode ? "dark" : "light"}`} />
              </span>
            </button>
          </div>
          <div className="settings-card" style={{marginBottom:"0.5rem", flexDirection:"column", alignItems:"flex-start", gap:"0.8rem"}}>
            <div>
              <div className="settings-label">Phase Colors</div>
              <div className="settings-desc">Choose the color palette for your training phases</div>
            </div>
            <div className="theme-selector-pills">
              {Object.keys(PHASE_THEMES).map(themeKey => (
                <button 
                  key={themeKey}
                  className={`theme-pill ${phaseTheme === themeKey ? "active" : ""}`}
                  onClick={() => setPhaseTheme(themeKey)}
                >
                  {PHASE_THEMES[themeKey].label}
                </button>
              ))}
            </div>
          </div>
          <div className="settings-card">
            <div>
              <div className="settings-label">Audio Coaching</div>
              <div className="settings-desc">Speaks rest timers and PRs aloud via device TTS</div>
            </div>
            <button className={`toggle-switch ${voiceCoaching?"on":"off"}`} onClick={()=>{
              setVoiceCoaching(!voiceCoaching);
              if(!voiceCoaching) speak("Audio coaching enabled. Let's get to work.", true);
            }}>
              <div className="toggle-knob"/>
            </button>
          </div>

          <div className="section-label">YOUR ROUTINES</div>
          {workspaces.map(w => (
            <div key={w.id} className={`workspace-card ${w.id===activeWkId?"active":""}`} onClick={()=>setActiveWkId(w.id)}>
              {w.id===activeWkId && <div className="workspace-accent"/>}
              <div className="workspace-header" style={{ alignItems: 'center' }}>
                <span 
                  className={`workspace-name ${w.id===activeWkId?"active":"inactive"}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    const newName = window.prompt("Rename cycle:", w.name);
                    if (newName && newName.trim() !== "") {
                      setWorkspaces(prev => prev.map(wk => wk.id === w.id ? {...wk, name: newName.trim()} : wk));
                    }
                  }}
                  title="Click to rename"
                  style={{ cursor: "pointer" }}
                >
                  {w.name}
                </span>
                <div className="workspace-actions">
                  {w.id===activeWkId && <span className="active-badge">ACTIVE</span>}
                  {workspaces.length > 1 && (
                    <button 
                      className="workspace-del-btn" 
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Are you sure you want to delete "${w.name}"?`)) {
                          setWorkspaces(prev => prev.filter(wk => wk.id !== w.id));
                          if (activeWkId === w.id) {
                            setActiveWkId(workspaces.find(wk => wk.id !== w.id).id);
                          }
                          showToast("Cycle deleted");
                        }
                      }}
                      title="Delete cycle"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
              <div className="workspace-desc">{w.description}</div>
              <div className="workspace-tags">
                <span className="workspace-tag">{w.days.length} Days</span>
                <span className="workspace-tag">{w.phases.length} Phases</span>
              </div>
            </div>
          ))}
          
          <div className="library-actions">
            <button className="library-action-btn" onClick={()=>{
              const clone = JSON.parse(JSON.stringify(wk));
              const name = window.prompt("Enter name for duplicated cycle:", clone.name + " (Copy)");
              if (!name) return;
              clone.id = "wk_" + Date.now();
              clone.name = name;
              setWorkspaces(prev => [...prev, clone]);
              setActiveWkId(clone.id);
              showToast("Workspace duplicated");
            }}>⎘ CLONE</button>
            <button className="library-action-btn" onClick={()=>{
              const name = window.prompt("Enter a name for the new cycle:", "New 8-Week Cycle");
              if (!name) return;
              const fresh = JSON.parse(JSON.stringify(DEFAULT_WORKSPACE));
              fresh.id = "wk_" + Date.now();
              fresh.name = name;
              fresh.anchorWeek = getISOWeek();
              setWorkspaces(prev => [...prev, fresh]);
              setActiveWkId(fresh.id);
              showToast("New cycle started!");
            }}>🔄 NEW CYCLE</button>
            <button className="library-action-btn import" onClick={()=>setShowImport(true)}>+ IMPORT</button>
            <button className="library-action-btn export" onClick={()=>{
              const payload={exportedAt:new Date().toISOString(),logs,prs,notes,workspaces};
              const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
              const url=URL.createObjectURL(blob);
              const a=document.createElement("a");
              a.href=url;
              a.download=`lifts_backup_${new Date().toISOString().split("T")[0]}.json`;
              document.body.appendChild(a); a.click(); document.body.removeChild(a);
              URL.revokeObjectURL(url);
              showToast("📁 Backup downloaded");
            }}>⬇ EXPORT</button>
          </div>

          {showImport && (
            <div className="import-panel">
              <div className="import-label">PASTE WORKSPACE OR BACKUP JSON</div>
              <textarea className="import-textarea" placeholder='{"id": "...", "days": []} or full backup JSON' value={importText} onChange={e=>setImportText(e.target.value)} rows={4}/>
              {importError && <div className="import-error">{importError}</div>}
              <div className="import-actions">
                <button className="import-cancel-btn" onClick={()=>{setShowImport(false);setImportError("");setImportText("");}}>CANCEL</button>
                <button className="import-confirm-btn" onClick={async ()=>{
                  try {
                    let textToParse = importText;
                    if (importText.trim() === "TEST") {
                      const res = await fetch("/simulated_backup.json");
                      textToParse = await res.text();
                    }
                    const parsed = JSON.parse(textToParse);
                    if (parsed.workspaces && parsed.logs) {
                      setWorkspaces(parsed.workspaces);
                      if (parsed.workspaces.length > 0) setActiveWkId(parsed.workspaces[0].id);
                      setLogs(parsed.logs || {});
                      setPrs(parsed.prs || {});
                      setNotes(parsed.notes || {});
                      showToast("Full backup restored!");
                    } else if (parsed.id && parsed.days) {
                      setWorkspaces(prev => [...prev, parsed]);
                      setActiveWkId(parsed.id);
                      showToast("Workspace imported!");
                    } else {
                      throw new Error("Invalid format");
                    }
                    setShowImport(false);
                    setImportText("");
                    setImportError("");
                  } catch(e) {
                    setImportError("Error: " + e.message);
                  }
                }}>IMPORT</button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ══ RECOVER (STRETCH & NUTRITION) ════════════════════════════════════ */}
      {view==="stretch"&&(
        <div className="view-container">
          {/* NUTRITION SECTION */}
          <div className="recover-header">
            <div className="section-label" style={{marginBottom:0}}>NUTRITION TIMING</div>
            <button className={`time-toggle-btn ${sessionTime}`} onClick={()=>setSessionTime(t=>t==="morning"?"evening":"morning")}>
              {sessionTime==="morning"?"☀️ Morning":"🌙 Evening"}
            </button>
          </div>
          {(()=>{
            const nd = NUTRITION_DATA[phase.id];
            
            // Compute baseline metrics
            let maintenance = null, targetProtein = null, targetWater = null;
            let deficitStr = nd.deficit, trainingDaysStr = nd.trainingDays;

            if (profile.weight && profile.height && profile.age) {
              let w = parseFloat(profile.weight);
              let h = parseFloat(profile.height);
              const a = parseFloat(profile.age);
              const u = profile.unit || "metric";
              
              if (u === "imperial") {
                w = w * 0.453592; // lbs to kg
                h = h * 2.54;     // in to cm
              }
              const bmr = (10 * w) + (6.25 * h) - (5 * a) + 5;
              maintenance = Math.round(bmr * 1.55);
              targetProtein = Math.round(w * 2.2);
              targetWater = Math.round(w * 35 / 1000 * 10) / 10;
              
              // Adjust strings based on phase
              if (phase.id === "hyp") {
                deficitStr += `  → Target: ~${maintenance + 150} kcal`;
              } else if (phase.id === "hit") {
                deficitStr += `  → Target: ~${maintenance - 450} kcal`;
              } else {
                deficitStr += `  → Target: ~${maintenance} kcal`;
              }
              
              trainingDaysStr += `  → Protein Target: ${targetProtein}g/day`;
            }

            return(
              <div className="nutrition-card" style={{background:`${nd.color}0a`,border:`1px solid ${nd.color}33`}}>
                <div style={{position:"absolute",top:0,left:0,right:0,height:"3px",background:`linear-gradient(90deg,${nd.color},transparent)`}}/>
                <div className="nutrition-title" style={{color:nd.color}}>{nd.phase}</div>
                <div style={{display:"grid",gap:"0.45rem"}}>
                  {[
                    ["DEFICIT", deficitStr],
                    ["TRAINING DAYS", trainingDaysStr],
                    [`PRE (${sessionTime.toUpperCase()})`, nd.preWorkout[sessionTime]],
                    ["POST", nd.postWorkout]
                  ].map(([l,v])=>(
                    <div key={l} className="nutrition-item">
                      <div className="nutrition-item-label" style={{color:`${nd.color}88`}}>{l}</div>
                      <div className="nutrition-item-value">{v}</div>
                    </div>
                  ))}
                  {targetWater && (
                    <div className="nutrition-item" style={{background: "rgba(255,255,255,0.03)", marginTop: "0.2rem"}}>
                      <div className="nutrition-item-label" style={{color:`${nd.color}88`}}>HYDRATION BASELINE</div>
                      <div className="nutrition-item-value" style={{fontSize:"0.85rem", marginTop:"6px"}}>💧 {targetWater}L / day</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* STRETCHING SECTION */}
          <div className="section-label">STRETCHING PROTOCOL</div>
          <div className="stretch-pills">
            {[["warmup","🔥 WARMUP"],["post","🧊 POST"],["filler","🧘 FILLER"],["evening","🌙 EVENING"]].map(([k,l])=>(
              <button key={k} className={`stretch-pill ${stretchCat===k?"active":""}`} onClick={()=>setStretchCat(k)}>{l}</button>
            ))}
          </div>

          {/* WARMUP */}
          {stretchCat==="warmup"&&(
            <div>
              <div className="section-label" style={{fontSize:"0.48rem"}}>UNIVERSAL (ALL SESSIONS)</div>
              {STRETCH_DYNAMIC_WARMUP.universal.map(s=>(<StretchRow key={s.name} s={s} onPlayGif={()=>{const cn=cleanExName(s.name); setImageFailed(false); setActiveGif({name:cn,url:getGifUrl(cn,gifMap)});}}/>))}
            </div>
          )}

          {/* POST-SESSION */}
          {stretchCat==="post"&&(
            <div>
              <div style={{display:"flex",gap:"0.4rem",marginBottom:"0.85rem"}}>
                {[["push","Push"],["pull","Pull"],["legs","Legs"]].map(([k,l])=>(
                  <button key={k} className={`stretch-pill ${dayStretchType===k?"active":""}`} onClick={()=>transitionHelper(() => setActiveDay(k==="push"?"mon":k==="pull"?"wed":"fri"))} style={{flex:1}}>{l}</button>
                ))}
              </div>
              {STRETCH_POST_SESSION[dayStretchType]&&(
                <>
                  <div className="section-label" style={{fontSize:"0.48rem"}}>{STRETCH_POST_SESSION[dayStretchType].label.toUpperCase()}</div>
                  {STRETCH_POST_SESSION[dayStretchType].stretches.map(s=>(<StretchRow key={s.name} s={s} showHold onPlayGif={()=>{const cn=cleanExName(s.name); setImageFailed(false); setActiveGif({name:cn,url:getGifUrl(cn,gifMap)});}}/>))}
                </>
              )}
            </div>
          )}

          {stretchCat==="filler"&&(<div>{STRETCH_FILLER.stretches.map(s=>(<StretchRow key={s.name} s={s} showHold onPlayGif={()=>{const cn=cleanExName(s.name); setImageFailed(false); setActiveGif({name:cn,url:getGifUrl(cn,gifMap)});}}/>))}</div>)}
          {stretchCat==="evening"&&(<div>{STRETCH_EVENING.stretches.map(s=>(<StretchRow key={s.name} s={s} showHold onPlayGif={()=>{const cn=cleanExName(s.name); setImageFailed(false); setActiveGif({name:cn,url:getGifUrl(cn,gifMap)});}}/>))}</div>)}
        </div>
      )}

      {/* ══ STICKY REST TIMER & BOTTOM NAV ═══════════════════════════════════ */}
      {restActive&&restTimer!==null&&(
        <div className="rest-timer-overlay" onClick={stopRest}>
          <RestTimerRing progress={restTotal > 0 ? restTimer / restTotal : 0} />
          <span className="rest-timer-text">⏱ {Math.floor(restTimer/60)}:{String(restTimer%60).padStart(2,"0")}</span>
          <div className="rest-preset-row" onClick={e=>e.stopPropagation()}>
            <button className="rest-preset-btn" onClick={()=>setRestTimer(t=>Math.max(0,t-30))}>−30s</button>
            <button className="rest-preset-btn" onClick={()=>setRestTimer(t=>t+30)}>+30s</button>
            <button className="rest-preset-btn" onClick={()=>setRestTimer(t=>t+60)}>+60s</button>
          </div>
          <span className="rest-timer-hint">TAP TO SKIP</span>
        </div>
      )}

      {toast&&<div className="toast">{toast}</div>}

      {/* BOTTOM NAVIGATION BAR */}
      <div className="bottom-nav">
        {NAV_ITEMS.map(nav => (
          <button key={nav.id} onClick={()=>{transitionHelper(() => {setView(nav.id); setShowPhase(false);}); vibrate(10);}} className={`nav-btn ${view===nav.id?"active":""}`}>
            {NavIcons[nav.icon]}
            <span className="nav-label">{nav.label}</span>
          </button>
        ))}
      </div>

      {showSummary&&(<SessionSummary data={showSummary} onClose={()=>setShowSummary(null)}/>)}

      {/* GIF Modal */}
      {activeGif && (
        <div className="gif-modal-backdrop" onClick={() => setActiveGif(null)}>
          <div className="gif-modal-title">{activeGif.name}</div>
          
          {activeGif.url && !imageFailed ? (
            <img className="gif-modal-img" src={activeGif.url} alt={activeGif.name} onError={() => setImageFailed(true)} />
          ) : (
            <div className="gif-modal-fallback">
              <div className="gif-modal-fallback-icon">🤷‍♂️</div>
              <div className="gif-modal-fallback-text">No GIF found in the dataset for this exercise.</div>
            </div>
          )}

          <div className="gif-modal-actions">
            <a className="gif-modal-link google" href={`https://www.google.com/search?q=${encodeURIComponent(activeGif.name + " exercise gif")}&tbm=isch`} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>GOOGLE GIF</a>
            <a className="gif-modal-link youtube" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeGif.name + " exercise form")}`} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}>YOUTUBE</a>
          </div>

          <div className="gif-modal-close-hint">TAP ANYWHERE TO CLOSE</div>
        </div>
      )}

      {/* ══ UNIVERSAL TIMER FAB ══════════════════════════════════════════════════ */}
      <button
        id="universal-timer-fab"
        className={`timer-fab ${timerIsActive ? "active" : ""} ${showTimer ? "open" : ""}`}
        onClick={() => setShowTimer(v => !v)}
        aria-label="Universal timer"
        style={{"--phase-color": PC}}
      >
        {timerIsActive ? (
          <span className="timer-fab-live">
            {swRunning ? fmtMs(swMs).slice(0,5) :
             cdRunning ? fmtSecs(cdRemaining) :
             ivRunning ? fmtSecs(ivRemaining) : "⏱"}
          </span>
        ) : (
          <svg className="timer-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9"/>
            <polyline points="12 7 12 12 15 15"/>
            <line x1="9" y1="2" x2="15" y2="2"/>
          </svg>
        )}
      </button>

      {/* ══ UNIVERSAL TIMER SHEET ════════════════════════════════════════════════ */}
      {showTimer && (
        <div className="timer-sheet-overlay" onClick={e => { if(e.target===e.currentTarget) setShowTimer(false); }}>
          <div className="timer-sheet">
            <div className="timer-sheet-handle"/>

            {/* Mode tabs */}
            <div className="timer-tabs">
              {[["stopwatch","STOPWATCH"],["countdown","COUNTDOWN"],["interval","INTERVAL"]].map(([id,lbl]) => (
                <button key={id} className={`timer-tab ${timerTab===id?"active":""}`} onClick={() => setTimerTab(id)}>{lbl}</button>
              ))}
            </div>

            {/* ── STOPWATCH ─────────────────────────── */}
            {timerTab === "stopwatch" && (
              <div className="timer-panel">
                <div className="timer-display">{fmtMs(swMs)}</div>
                <div className="timer-actions">
                  <button className="timer-btn secondary" onClick={swRunning ? swPause : swStart}>
                    {swRunning ? "⏸ PAUSE" : swMs > 0 ? "▶ RESUME" : "▶ START"}
                  </button>
                  {swRunning && <button className="timer-btn ghost" onClick={swLap}>LAP</button>}
                  {!swRunning && swMs > 0 && <button className="timer-btn ghost" onClick={swReset}>RESET</button>}
                </div>
                {swLaps.length > 0 && (
                  <div className="timer-laps">
                    {[...swLaps].reverse().map((lap, i) => {
                      const idx = swLaps.length - i;
                      const prev = swLaps[swLaps.length - i - 2] ?? 0;
                      return (
                        <div key={i} className="timer-lap-row">
                          <span className="timer-lap-num">Lap {idx}</span>
                          <span className="timer-lap-split">{fmtMs(lap - prev)}</span>
                          <span className="timer-lap-total">{fmtMs(lap)}</span>
                        </div>
                      );
                    })}
                    {swMs > (swLaps[swLaps.length-1]??0) && (
                      <div className="timer-lap-row current">
                        <span className="timer-lap-num">Lap {swLaps.length+1} ·</span>
                        <span className="timer-lap-split">{fmtMs(swMs - (swLaps[swLaps.length-1]??0))}</span>
                        <span className="timer-lap-total">{fmtMs(swMs)}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── COUNTDOWN ─────────────────────────── */}
            {timerTab === "countdown" && (
              <div className="timer-panel">
                <div className={`timer-display ${cdRemaining <= 10 && cdRunning ? "urgent" : ""}`}>
                  {fmtSecs(cdRemaining)}
                </div>
                {/* Progress arc */}
                <div className="timer-cd-progress">
                  <svg viewBox="0 0 100 6" className="timer-cd-bar">
                    <rect x="0" y="1" width="100" height="4" rx="2" className="timer-cd-bar-bg"/>
                    <rect x="0" y="1" width={cdTarget > 0 ? (cdRemaining/cdTarget)*100 : 0} height="4" rx="2" className="timer-cd-bar-fill"/>
                  </svg>
                </div>
                {/* Phase preset */}
                {PHASE_PRESETS[phase.id] > 0 && (
                  <button className="timer-phase-preset" onClick={() => cdSetTarget(PHASE_PRESETS[phase.id])}>
                    {phase.icon} {phase.short} rest · {fmtSecs(PHASE_PRESETS[phase.id])}
                  </button>
                )}
                {/* Quick presets */}
                <div className="timer-presets">
                  {[30,60,90,120,180,240,300,600,1200].map(s => (
                    <button key={s} className={`timer-preset-btn ${cdTarget===s && !cdRunning ? "active" : ""}`} onClick={() => cdSetTarget(s)}>
                      {s < 60 ? `${s}s` : `${s/60}m`}
                    </button>
                  ))}
                </div>
                <div className="timer-actions">
                  <button className="timer-btn secondary" onClick={() => cdRunning ? cdPause() : cdStart()}>
                    {cdRunning ? "⏸ PAUSE" : cdRemaining <= 0 ? "↩ RESTART" : cdRemaining < cdTarget ? "▶ RESUME" : "▶ START"}
                  </button>
                  {!cdRunning && <button className="timer-btn ghost" onClick={() => cdSetTarget(cdTarget)}>RESET</button>}
                </div>
              </div>
            )}

            {/* ── INTERVAL ──────────────────────────── */}
            {timerTab === "interval" && (
              <div className="timer-panel">
                {/* Phase label + time */}
                <div className={`timer-iv-phase-label ${ivPhaseT}`}>{ivRunning || ivRound > 1 ? ivPhaseT.toUpperCase() : "READY"}</div>
                <div className="timer-display">{fmtSecs(ivRemaining)}</div>
                <div className="timer-iv-round">Round {ivRound} / {ivRounds}</div>
                {/* Round dots */}
                <div className="timer-iv-dots">
                  {Array.from({length: ivRounds}).map((_,i) => (
                    <div key={i} className={`timer-iv-dot ${i < ivRound-1 ? "done" : i === ivRound-1 ? "current" : ""}`}/>
                  ))}
                </div>
                {/* Config (only when stopped) */}
                {!ivRunning && (
                  <div className="timer-iv-config">
                    <div className="timer-iv-cfg-row">
                      <span className="timer-iv-cfg-lbl">WORK</span>
                      <div className="timer-iv-cfg-ctrl">
                        <button onClick={() => { const v=Math.max(5,ivWork-5); setIvWork(v); setIvRemaining(v); }}>–</button>
                        <span>{fmtSecs(ivWork)}</span>
                        <button onClick={() => setIvWork(v => Math.min(300,v+5))}>+</button>
                      </div>
                    </div>
                    <div className="timer-iv-cfg-row">
                      <span className="timer-iv-cfg-lbl">REST</span>
                      <div className="timer-iv-cfg-ctrl">
                        <button onClick={() => setIvRest(v => Math.max(5,v-5))}>–</button>
                        <span>{fmtSecs(ivRest)}</span>
                        <button onClick={() => setIvRest(v => Math.min(300,v+5))}>+</button>
                      </div>
                    </div>
                    <div className="timer-iv-cfg-row">
                      <span className="timer-iv-cfg-lbl">ROUNDS</span>
                      <div className="timer-iv-cfg-ctrl">
                        <button onClick={() => setIvRounds(v => Math.max(1,v-1))}>–</button>
                        <span>{ivRounds}</span>
                        <button onClick={() => setIvRounds(v => Math.min(20,v+1))}>+</button>
                      </div>
                    </div>
                    {/* HIIT presets */}
                    <div className="timer-presets" style={{marginTop:"0.5rem"}}>
                      {[
                        {label:"Tabata",w:20,r:10,n:8},
                        {label:"AMRAP",w:45,r:15,n:4},
                        {label:"Classic",w:45,r:30,n:4},
                        {label:"Cardio",w:60,r:30,n:6},
                      ].map(p => (
                        <button key={p.label} className="timer-preset-btn" onClick={() => { setIvWork(p.w); setIvRest(p.r); setIvRounds(p.n); setIvRemaining(p.w); setIvRound(1); setIvPhaseT("work"); }}>
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="timer-actions">
                  <button className="timer-btn secondary" onClick={ivRunning ? ivPause : ivStart}>
                    {ivRunning ? "⏸ PAUSE" : ivRound > 1 ? "▶ RESUME" : "▶ START"}
                  </button>
                  {ivRunning && <button className="timer-btn ghost" onClick={ivSkip}>SKIP ⏭</button>}
                  {!ivRunning && ivRound > 1 && <button className="timer-btn ghost" onClick={ivReset}>RESET</button>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── STRETCH ROW ──────────────────────────────────────────────────────────────
function StretchRow({ s, showHold, onPlayGif }) {
  return(
    <div className="stretch-row">
      <div className="stretch-row-header">
        <span className="stretch-row-name">
          {s.name}
          {onPlayGif && <button className="gif-btn" onClick={onPlayGif} style={{marginLeft:"0.4rem"}}>📺</button>}
        </span>
        <span className="stretch-row-time">{showHold&&s.hold?s.hold:s.time||""}</span>
      </div>
      <div className="stretch-row-target">{s.target}</div>
      <div className="stretch-row-how">{s.how}</div>
    </div>
  );
}

// ─── PEAK LOG AREA ────────────────────────────────────────────────────────────
function PeakLogArea({ exercise, phase, onLog, todaySets, onDelete, logs, prs }) {
  const [weight,setWeight]=useState(""); const [reps,setReps]=useState(""); const [note,setNote]=useState("");
  const today=todayKey(); const logKey=`${today}__${exercise}`; const pr=prs[exercise];
  const todayMax=todaySets.length?Math.max(...todaySets.map(s=>s.weight)):0;
  function submit(){ if(!weight) return; onLog(exercise,weight,reps||0,note); setWeight(""); setReps(""); setNote(""); }
  return(
    <div>
      {pr&&<div className="pr-indicator">🏆 Current PR: {pr} lbs {todayMax>=pr&&todayMax>0?"— MATCHED! Go heavier!":""}</div>}
      {todaySets.length>0&&(
        <div className="logged-sets">
          {todaySets.map((s,i)=>(
            <div key={i} className="logged-set-row">
              <span className="logged-set-text" style={{color:"#b8a060"}}><span className="logged-set-num">#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#4a3a20"}}> · {s.note}</span>}</span>
              <button className="del-btn" style={{opacity:0}} onClick={()=>onDelete(logKey,i)}>✕</button>
            </div>
          ))}
        </div>
      )}
      <div className="log-input-grid">
        <input className="log-input" type="number" placeholder="Weight (lbs)" value={weight} onChange={e=>setWeight(e.target.value)} style={{color:"#d4b840"}}/>
        <input className="log-input" type="number" placeholder="×1–3" value={reps} onChange={e=>setReps(e.target.value)} style={{color:"#d4b840"}}/>
      </div>
      <input className="log-note-input" type="text" placeholder="Note (optional)" value={note} onChange={e=>setNote(e.target.value)} style={{color:"#8a7a30"}}/>
      <button className={`log-submit-btn ${weight?"ready":""}`} onClick={submit} style={weight?{background:"rgba(241,196,15,0.1)",borderColor:"rgba(241,196,15,0.3)",color:"#F1C40F"}:{}}>🏆 LOG PR ATTEMPT</button>
    </div>
  );
}

// ─── EXERCISE CARD ────────────────────────────────────────────────────────────
function ExCard({ ex, phase, isOpen, onToggle, onLog, onDelete, todaySets, logs, prs, onRemoveCustom, onPlayGif }) {
  const [weight,setWeight]=useState(""); const [reps,setReps]=useState(""); const [note,setNote]=useState("");
  const today=todayKey(); const displayName=ex.phaseSwap?ex.phaseSwap.name:ex.name;
  const logKey=`${today}__${displayName}`; const lastKey=Object.keys(logs).filter(k=>k.endsWith(`__${displayName}`)&&!k.startsWith(today)).sort().reverse()[0];
  const lastSets=lastKey?logs[lastKey]:null; const pr=prs[displayName];
  const todayMax=todaySets.length?Math.max(...todaySets.map(s=>s.weight)):0; const PC=phase.color;

  // ── Feature 1: seed weight/reps from last session when card opens ──────────
  const prevBest = lastSets ? lastSets.reduce((best,s) => s.weight > best.weight ? s : best, lastSets[0]) : null;
  useEffect(() => {
    if (isOpen && prevBest && !weight) {
      setWeight(String(prevBest.weight));
      setReps(String(prevBest.reps));
    }
    if (!isOpen) { setWeight(""); setReps(""); setNote(""); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // ── Feature 2: target sets & completion ──────────────────────────────────
  const targetSets = ex.sets || 3;
  const isDone = todaySets.length >= targetSets;

  function submit() {
    if (!weight) return;
    const newCount = todaySets.length + 1;
    onLog(weight, reps||0, note);
    setNote("");
    // Suggest a nudge for next set (keep weight, clear reps for quick re-entry)
    // If this was the last set, auto-collapse
    if (newCount >= targetSets) {
      setTimeout(() => onToggle && onToggle(), 600);
    }
  }

  return(
    <div className={`ex-card ${isOpen?"open":""} ${isDone?"done":""}`}>
      <div className="ex-card-header" onClick={onToggle}>
        <div className="ex-card-info">
          {ex.phaseSwap&&<span className="swap-badge">SWAP</span>}
          <span className={`ex-card-name ${todaySets.length?"logged":""} ${isDone?"name-done":""}`}>{displayName}</span>
          {onPlayGif&&<button className="gif-btn" onClick={e=>{e.preventDefault(); e.stopPropagation(); onPlayGif();}}>📺</button>}
          {ex.phaseSwap&&<span className="ref-text">← {ex.name}</span>}
          {!ex.phaseSwap&&ex.ref&&ex.ref!=="—"&&<span className="ref-text">ref:{ex.ref}</span>}
          {ex.custom&&<span className="custom-badge">+</span>}
          {pr&&todayMax>=pr&&todayMax>0&&<span style={{fontSize:"0.75rem"}}>🏆</span>}
        </div>
        <div className="ex-card-right">
          {/* Set progress dots */}
          <div className="set-dots" title={`${todaySets.length}/${targetSets} sets`}>
            {Array.from({length:targetSets}).map((_,i) => (
              <span key={i} className={`set-dot ${i < todaySets.length ? "filled" : ""} ${isDone ? "done" : ""}`}/>
            ))}
          </div>
          {isDone && <span className="done-badge">✓ DONE</span>}
          {onRemoveCustom&&<span className="remove-btn" onClick={e=>{e.stopPropagation();onRemoveCustom();}}>✕</span>}
          <span className={`chevron ${isOpen?"open":""}`}>▾</span>
        </div>
      </div>
      {!isOpen&&todaySets.length>0&&(
        <div className="collapsed-sets">
          {todaySets.map((s,i)=><span key={i} className="collapsed-set-chip">{s.weight}×{s.reps}</span>)}
        </div>
      )}
      {isOpen&&(
        <div className="ex-card-body">
          <div className="phase-info-box" style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div className="phase-info-text">{phase.short} · {phase.repRange} reps · rest {phase.restSecs}s</div>
            <div className="sets-progress-label">{todaySets.length}<span style={{color:"var(--text-muted)"}}> / {targetSets}</span></div>
            {ex.phaseSwap&&<div className="phase-swap-cue">{ex.phaseSwap.cue}</div>}
          </div>

          {/* Feature 1: Last session with quick-fill chip */}
          {lastSets&&(
            <div className="last-session-box">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.2rem"}}>
                <div className="last-session-label">LAST SESSION</div>
                {prevBest&&(
                  <button className="quick-fill-btn" onClick={()=>{ setWeight(String(prevBest.weight)); setReps(String(prevBest.reps)); }} title="Fill with last session's best">
                    ↩ {prevBest.weight}×{prevBest.reps}
                  </button>
                )}
              </div>
              <div className="last-session-sets">{lastSets.map((s,i)=><span key={i} className="last-session-set">{s.weight}×{s.reps}</span>)}</div>
            </div>
          )}

          {pr&&<div className="pr-indicator">🏆 PR: {pr} lbs</div>}
          {todaySets.length>0&&(
            <div className="logged-sets">
              {todaySets.map((s,i)=>(
                <div key={i} className="logged-set-row">
                  <span className="logged-set-text"><span className="logged-set-num">#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span className="logged-set-note"> · {s.note}</span>}</span>
                  <button className="del-btn" onClick={()=>onDelete(logKey,i)}>✕</button>
                </div>
              ))}
            </div>
          )}

          {/* Feature 1: weight input + ±2.5 nudge buttons */}
          <div className="weight-input-row">
            <button className="nudge-btn" onClick={()=>setWeight(w=>w?String(Math.max(0,parseFloat(w)-2.5)):"0")} tabIndex={-1}>−2.5</button>
            <input className="log-input" type="number" placeholder="Weight (lbs)" value={weight} onChange={e=>setWeight(e.target.value)}/>
            <button className="nudge-btn nudge-plus" onClick={()=>setWeight(w=>w?String(parseFloat(w)+2.5):"2.5")} tabIndex={-1}>+2.5</button>
          </div>
          <div className="log-input-grid" style={{marginBottom:"0.45rem"}}>
            <input className="log-input" type="number" placeholder={phase.repsHint} value={reps} onChange={e=>setReps(e.target.value)}/>
            <input className="log-note-input" style={{margin:0}} type="text" placeholder="Note" value={note} onChange={e=>setNote(e.target.value)}/>
          </div>
          <button className={`log-submit-btn ${weight?"ready":""} ${isDone?"done-submit":""}`} onClick={submit}>
            {isDone ? "+ LOG BONUS SET" : `+ LOG SET ${todaySets.length+1} / ${targetSets}`}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── SESSION SUMMARY ──────────────────────────────────────────────────────────
function SessionSummary({ data, onClose }) {
  const { volume, exercises, prsHit, phaseCue, phaseColor, phaseShort, phaseIcon } = data;
  return (
    <div className="summary-overlay" onClick={onClose}>
      <div className="summary-card" onClick={e=>e.stopPropagation()}>
        <div className="summary-glow" style={{background:phaseColor}}/>
        <div className="summary-phase-badge" style={{color:phaseColor,borderColor:`${phaseColor}40`,background:`${phaseColor}12`}}>
          {phaseIcon} {phaseShort}
        </div>
        <div className="summary-title">SESSION COMPLETE</div>
        <div className="summary-volume">
          {volume.toLocaleString()}
          <span className="summary-volume-unit"> lbs</span>
        </div>
        <div className="summary-stats-row">
          <div className="summary-stat">
            <div className="summary-stat-val" style={{color:phaseColor}}>{exercises.done}</div>
            <div className="summary-stat-lbl">DONE</div>
          </div>
          <div className="summary-stat">
            <div className="summary-stat-val">{exercises.total}</div>
            <div className="summary-stat-lbl">TOTAL</div>
          </div>
          {prsHit.length>0&&(
            <div className="summary-stat">
              <div className="summary-stat-val" style={{color:phaseColor}}>🏆 {prsHit.length}</div>
              <div className="summary-stat-lbl">NEW PRS</div>
            </div>
          )}
          {exercises.skipped.length>0&&(
            <div className="summary-stat">
              <div className="summary-stat-val" style={{color:"#887744"}}>{exercises.skipped.length}</div>
              <div className="summary-stat-lbl">SKIPPED</div>
            </div>
          )}
        </div>
        {prsHit.length>0&&(
          <div className="summary-pr-list">
            {prsHit.map(p=>(
              <div key={p.name} className="summary-pr-row">
                <span>{p.name}</span>
                <span style={{color:phaseColor,fontWeight:600}}>{p.weight} lb</span>
              </div>
            ))}
          </div>
        )}
        {exercises.skipped.length>0&&(
          <div className="summary-skipped">
            Skipped: {exercises.skipped.join(", ")}
          </div>
        )}
        <div className="summary-cue">"{phaseCue}"</div>
        <button className="summary-close-btn" style={{borderColor:`${phaseColor}40`,color:phaseColor}} onClick={onClose}>
          DONE ✓
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [guestMode, setGuestMode] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (u) {
        try {
          const snap = await getDoc(doc(db, "users", u.uid));
          const cloudData = snap.exists() ? snap.data() : {};
          for (const k of Object.keys(cloudData)) {
            if (["gt5_logs", "gt5_customs", "gt5_prs", "gt5_notes", "gt5_filler_cardio"].includes(k)) {
              try {
                const local = JSON.parse(localStorage.getItem(k) || "{}");
                const merged = { ...cloudData[k], ...local };
                localStorage.setItem(k, JSON.stringify(merged));
              } catch(e) {}
            } else {
              if (cloudData[k] !== undefined) {
                localStorage.setItem(k, JSON.stringify(cloudData[k]));
              }
            }
          }
        } catch(e) { console.error("Cloud sync error:", e); }
        setUser(u);
        setCloudSynced(true);
      } else {
        setUser(null);
      }
    });
  }, []);

  if (user === undefined) {
    return <div className="app-shell" style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'white',background:'black'}}>Loading...</div>;
  }

  if (!user && !guestMode) {
    return (
      <div className="app-shell" style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'black',padding:'1rem'}}>
         <div style={{textAlign:'center', background:'#111', padding:'3rem 2rem', borderRadius:'20px', border:'1px solid #333', width:'100%', maxWidth:'400px'}}>
            <h1 style={{color:'white', fontSize:'2.5rem', marginBottom:'1rem', letterSpacing:'4px'}}>PumpIt</h1>
            <p style={{color:'#888', marginBottom:'2.5rem', lineHeight:'1.5'}}>Your workouts, synced everywhere.<br/>Login to persist your PRs across devices.</p>
            <button onClick={() => signInWithPopup(auth, googleProvider)} style={{display:'flex', alignItems:'center', justifyContent:'center', width:'100%', padding:'1rem', fontSize:'1.1rem', fontWeight:'bold', background:'white', color:'black', border:'none', borderRadius:'10px', marginBottom:'1rem', cursor:'pointer'}}>
              <svg viewBox="0 0 24 24" width="24" height="24" style={{marginRight:'10px'}}><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/><path fill="none" d="M1 1h22v22H1z"/></svg>
              Login with Google
            </button>
            <button onClick={() => setGuestMode(true)} style={{display:'block', width:'100%', padding:'1rem', fontSize:'1.1rem', fontWeight:'bold', background:'transparent', color:'#888', border:'1px solid #444', borderRadius:'10px', cursor:'pointer'}}>
              Continue as Guest
            </button>
         </div>
      </div>
    );
  }

  if (user && !cloudSynced) {
    return <div className="app-shell" style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'white',background:'black'}}>Syncing Cloud Data...</div>;
  }

  return <MainApp user={user} />;
}

