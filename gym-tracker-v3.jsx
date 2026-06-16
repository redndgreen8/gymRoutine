import { useState, useEffect, useRef } from "react";

// ─── PERIODIZATION ────────────────────────────────────────────────────────────
// 6-week cycle anchored to ISO week 21 of 2026 = Week 1 (Hypertrophy block start)
const ANCHOR_WEEK = 21;
function getISOWeek(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - y) / 86400000) + 1) / 7);
}
function getCycleWeek() { return ((getISOWeek() - ANCHOR_WEEK) % 6 + 6) % 6; } // 0–5

const PHASES = [
  { id:"hyp", weeks:"1–2", cycleWeeks:[0,1], name:"HYPERTROPHY", short:"HYP", color:"#27AE60",
    repRange:"8–10", sets:"3–4", rest:"2 min", restSecs:120, intensity:"~70% 1RM", repsHint:"×10",
    cue:"Controlled tempo. Feel the muscle. 2s down, 1s squeeze.",
    description:"Volume week. Chase the pump. Add reps before adding weight.", icon:"📈" },
  { id:"str", weeks:"3–4", cycleWeeks:[2,3], name:"STRENGTH",    short:"STR", color:"#E67E22",
    repRange:"3–5", sets:"4–5", rest:"3–4 min", restSecs:240, intensity:"85–92% 1RM", repsHint:"×4",
    cue:"Brace hard. Drive through the floor. Every rep max intent.",
    description:"Heavy compounds only. Machines and isolation drop out.", icon:"💪" },
  { id:"pwr", weeks:"5",   cycleWeeks:[4],   name:"POWER",       short:"PWR", color:"#E74C3C",
    repRange:"2–4", sets:"4–6", rest:"3–4 min", restSecs:210, intensity:"70–75% explosive", repsHint:"×3",
    cue:"FAST off the floor. Triple extension. Bar speed is the metric.",
    description:"Barbell complexes only. No machines. No isolation. Speed is the load.", icon:"⚡" },
  { id:"hit", weeks:"6",   cycleWeeks:[5],   name:"HIIT / DELOAD",short:"HIT",color:"#8E44AD",
    repRange:"15–20", sets:"2–3 circuits", rest:"30–45s", restSecs:40, intensity:"50–55% 1RM", repsHint:"×15",
    cue:"Keep moving. Minimal rest. Flush the muscles. Recover.",
    description:"Circuits, conditioning. Drop volume 40%. Joint work becomes the main focus.", icon:"🔥" },
];

function getCurrentPhase() {
  const w = getCycleWeek();
  return PHASES.find(p => p.cycleWeeks.includes(w)) || PHASES[0];
}

// ─── JOINT & PREHAB DATA ──────────────────────────────────────────────────────
const JOINT_WORK = {
  all_warmup: {
    label: "Universal Warmup", color: "#2980B9",
    exercises: [
      { name:"Chin Tucks",            sets:"2×10",   note:"Posture reset before any session" },
      { name:"Wrist Circles",         sets:"2×10",   note:"Both directions" },
      { name:"Band External Rotation",sets:"2×20",   note:"Elbow at 90°, rotate out. Every push day." },
      { name:"TKE Band",              sets:"2×15",   note:"Each leg. Trains VMO, protects knee" },
    ]
  },
  wrists: {
    label: "Wrists & Forearms", color: "#1ABC9C",
    exercises: [
      { name:"Barbell Wrist Curl",        sets:"3×15–20", note:"Seated, forearms on bench. Light 20–30 lbs" },
      { name:"Reverse Wrist Curl",        sets:"3×15",    note:"Pronated grip. Balances flexor dominance" },
      { name:"Behind-Back Barbell Hold",  sets:"3×45s",   note:"Static grip @95–115 lbs. Deadlift carryover" },
      { name:"Barbell Finger Roll",       sets:"3×12",    note:"Bar rolls to fingertips, rolls back" },
    ],
    days: ["mon","wed"], phases: ["hyp","str","hit"]
  },
  neck: {
    label: "Neck", color: "#3498DB",
    exercises: [
      { name:"Plate Neck Flexion",    sets:"3×15", note:"5–10 lb plate on forehead, chin to chest" },
      { name:"Plate Neck Extension",  sets:"3×15", note:"Face down on bench, plate on back of head" },
      { name:"Lateral Neck Flexion",  sets:"3×12", note:"Each side. Plate on side of head" },
      { name:"Isometric Neck Hold",   sets:"5×10s",note:"Each direction (front/back/sides). No equipment" },
    ],
    days: ["mon","wed","fri"], phases: ["hyp","str","hit"]
  },
  knees: {
    label: "Knees & VMO", color: "#E67E22",
    exercises: [
      { name:"TKE Band",           sets:"3×15", note:"Each leg. Last 15° of extension = VMO" },
      { name:"Spanish Squat",      sets:"3×20", note:"Band around rack. Full quad range, decompresses joint" },
      { name:"Eccentric Step-Down",sets:"3×10", note:"Each leg, 3s lowering. Patellar tendon builder" },
      { name:"Copenhagen Plank",   sets:"3×20s",note:"Each side. Protects knee from valgus under load" },
      { name:"Tibialis Raise",     sets:"3×20", note:"Back to wall, raise toes. Balances calf-shin ratio" },
    ],
    days: ["fri","thu"], phases: ["hyp","str","hit"]
  },
  rotator_cuff: {
    label: "Rotator Cuff & Shoulder", color: "#9B59B6",
    exercises: [
      { name:"Band External Rotation",    sets:"3×20", note:"Elbow at 90°. Do before every pressing session" },
      { name:"Face Pull",                 sets:"3×20", note:"Cable at head height, 30–40 lbs. Staple, not optional" },
      { name:"Prone Y-T-W Raises",        sets:"3×12", note:"Incline bench, 5–10 lb DBs each letter" },
      { name:"Serratus Push-Up Plus",     sets:"3×15", note:"End of push-up, protract scapula hard. Anti-impingement" },
      { name:"Side-Lying External Rotation",sets:"3×15",note:"DB 5–8 lbs. Small movement, enormous protective value" },
    ],
    days: ["mon","wed"], phases: ["hyp","str","hit"]
  },
  elbows: {
    label: "Elbows & Forearms", color: "#E74C3C",
    exercises: [
      { name:"Reverse Barbell Curl",    sets:"3×12", note:"25–30 lbs. Trains brachialis under elbow stability" },
      { name:"Wrist Roller",            sets:"3×up+down", note:"Full forearm-elbow complex" },
      { name:"Eccentric Barbell Curl",  sets:"3×8",  note:"4s lowering. Tendon adaptation. Good for lateral tightness" },
      { name:"Supination/Pronation DB", sets:"3×15", note:"Hold DB vertically, rotate forearm fully each way" },
    ],
    days: ["wed"], phases: ["hyp","str","hit"]
  },
  lower_back: {
    label: "Lower Back & Spine", color: "#27AE60",
    exercises: [
      { name:"McGill Bird Dog",     sets:"3×10", note:"Each side. Spine stability before any hinge" },
      { name:"McGill Modified Curl-Up",sets:"3×10",note:"Elbows to mat, one knee bent. NOT a crunch" },
      { name:"McGill Side Plank",   sets:"3×30s",note:"Each side. Lateral spine stability" },
      { name:"Reverse Hyperextension",sets:"3×15",note:"Hips at bench edge, legs hang and raise. Decompresses lumbar" },
      { name:"Pallof Press",        sets:"3×12", note:"Cable at belly height, resist rotation. Anti-rotation strength" },
      { name:"Suitcase Carry",      sets:"3×20 steps",note:"Each side, 40–50 lb DB. Lateral spine stability" },
    ],
    days: ["wed","thu"], phases: ["hyp","str","hit"]
  },
  hips: {
    label: "Hip Flexors & Groin", color: "#F39C12",
    exercises: [
      { name:"Banded Hip Flexion",  sets:"3×15", note:"Each leg. Band at ankle, drive knee to 90°. Active psoas" },
      { name:"Cossack Squat",       sets:"3×10", note:"Each side. Best single hip mobility under load exercise" },
      { name:"Adductor Squeeze",    sets:"3×20s",note:"Ball/roller between knees. Isometric" },
      { name:"Hip 90/90 Stretch",   sets:"2×60s",note:"Each side. Daily if possible" },
      { name:"Pigeon Pose",         sets:"2×60s",note:"Each side before leg day" },
    ],
    days: ["fri","thu"], phases: ["hyp","str","hit"]
  },
};

// Map of which joint sections appear on which day
const DAY_JOINTS = {
  mon: ["all_warmup","rotator_cuff","wrists","neck"],
  tue: ["all_warmup","knees","hips"],
  wed: ["all_warmup","lower_back","wrists","elbows","neck"],
  thu: ["all_warmup","lower_back","knees","hips"],
  fri: ["all_warmup","knees","hips","neck"],
};

// ─── OLYMPIC SWAPS (power week) ───────────────────────────────────────────────
const POWER_SUBS = {
  "Deadlift":           { name:"Power Clean",    cue:"Pull from floor, shrug violently, catch in quarter-squat. Reset each rep." },
  "Barbell Row":        { name:"Pendlay Row",    cue:"Dead-stop each rep from floor. Explosive pull, controlled lower." },
  "Squat":              { name:"Clean & Jerk",   cue:"Full clean to front rack, push-jerk overhead. Control the descent." },
  "Romanian Deadlift":  { name:"Snatch Pull",    cue:"Bar stays close. Explosive hip extension. Shrug at top." },
  "Bench Press":        { name:"Push Press",     cue:"Dip and drive from legs. Lock out overhead. Lower controlled." },
  "Shoulder Press":     { name:"Power Jerk",     cue:"Dip, drive, drop under bar. Catch overhead arms locked." },
  "Hack Squat":         { name:"Front Squat",    cue:"Clean grip or crossed arms. Elbows high, chest up." },
  "Incline Bench Press":{ name:"Incline Push Press", cue:"Slight dip, drive DBs overhead explosively. Control down." },
};

const POWER_COMPLEXES = {
  wed: { name:"Pull Complex", sets:"4 rounds · 3 min rest",
    steps:["Deadlift ×3","Barbell Row ×5","Barbell Shrug ×8","Barbell Curl ×8"],
    load:"95–115 lbs · row governs weight" },
  mon: { name:"Push Complex", sets:"4 rounds · 3 min rest",
    steps:["Clean to Front Rack","Push Press ×3","Behind-Neck Press ×3","Good Morning ×5"],
    load:"65–75 lbs · overhead governs weight" },
  fri: { name:"Leg Complex", sets:"4 rounds · 4 min rest",
    steps:["Power Clean ×3","Front Squat ×3","Push Press ×3","RDL ×5"],
    load:"95–105 lbs · bar never leaves hands" },
};

const HIIT_CIRCUITS = {
  mon: ["Push-Up ×20","DB Shoulder Press ×15","Tricep Pushdown ×15","Cable Fly ×15","Dips AMRAP","— Rest 30s, repeat 3×"],
  tue: ["Stair Master 10 min","Rowing Machine 10 min","Assault Bike 5 min","Mobility 10 min"],
  wed: ["Pendlay Row ×15","Lat Pulldown ×15","Cable Curl ×15","Face Pull ×20","Hammer Curl ×15","— Rest 30s, repeat 3×"],
  thu: ["Swimming 20 min","Stair Master intervals 15 min","Full joint & prehab circuit"],
  fri: ["Box Jump ×10","Goblet Squat ×15","Leg Press ×20","Leg Curl ×15","Calf Raise ×25","— Rest 30s, repeat 3×"],
};

// ─── MUSCLE SUGGESTIONS ───────────────────────────────────────────────────────
const MUSCLE_SUGGESTIONS = {
  chest:    [{ name:"Cable Crossover Fly",zone:"Cables",equipment:"Cable Crossover" },{ name:"Pec Deck Fly",zone:"Machines",equipment:"Pec Deck" },{ name:"Pause Bench",zone:"Free Weights",equipment:"Flat Bench" },{ name:"Decline Bench",zone:"Free Weights",equipment:"Decline Bench" }],
  shoulders:[{ name:"DB Lateral Raise",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Cable Face Pull",zone:"Cables",equipment:"Cable High" },{ name:"Reverse Pec Deck",zone:"Machines",equipment:"Pec Deck" },{ name:"Machine Lateral Raise",zone:"Machines",equipment:"Lateral Machine" }],
  triceps:  [{ name:"Rope Pushdown",zone:"Cables",equipment:"Tricep Station" },{ name:"Overhead Tricep Ext",zone:"Cables",equipment:"Tricep Station" },{ name:"EZ Skull Crusher",zone:"Free Weights",equipment:"EZ Bar" },{ name:"Dips",zone:"Free Weights",equipment:"Dip Station" }],
  back:     [{ name:"Seated Cable Row",zone:"Cables",equipment:"Cable Row" },{ name:"Close-Grip Pulldown",zone:"Cables",equipment:"Lat Pulldown" },{ name:"Single-Arm DB Row",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Rack Pull",zone:"Free Weights",equipment:"Deadlift Platform" }],
  biceps:   [{ name:"Preacher Curl",zone:"Free Weights",equipment:"Preacher Bench" },{ name:"Cable Curl",zone:"Cables",equipment:"Cable Low" },{ name:"DB Incline Curl",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Reverse Curl",zone:"Free Weights",equipment:"EZ Bar" }],
  quads:    [{ name:"Leg Press",zone:"Machines",equipment:"Leg Press" },{ name:"DB Lunge",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Front Squat",zone:"Free Weights",equipment:"Squat Rack" },{ name:"Single-Leg Extension",zone:"Machines",equipment:"Leg Extension" }],
  hamstrings:[{ name:"Lying Leg Curl",zone:"Machines",equipment:"Leg Curl Lying" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"DB RDL",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Good Morning",zone:"Free Weights",equipment:"Squat Rack" }],
  glutes:   [{ name:"Smith Hip Thrust",zone:"Machines",equipment:"Smith Machine" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"High-Foot Leg Press",zone:"Machines",equipment:"Leg Press" }],
  calves:   [{ name:"Seated Calf Raise",zone:"Machines",equipment:"Calf Machine" },{ name:"Single-Leg Calf Raise",zone:"Machines",equipment:"Calf Machine" }],
  cardio:   [{ name:"Rowing Machine",zone:"Cardio",equipment:"Rowing" },{ name:"Assault Bike",zone:"Cardio",equipment:"Assault Bike" },{ name:"Ski Erg",zone:"Cardio",equipment:"Ski Erg" }],
  "posterior chain":[{ name:"Machine Hyperextension",zone:"Machines",equipment:"Back Extension" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"Seated Leg Curl",zone:"Machines",equipment:"Leg Curl" }],
  mobility: [{ name:"Hip Adductor",zone:"Machines",equipment:"Hip Adductor" },{ name:"Hip Abductor",zone:"Machines",equipment:"Hip Abductor" }],
  "rear delts":[{ name:"Reverse Pec Deck",zone:"Machines",equipment:"Pec Deck" },{ name:"Cable Face Pull",zone:"Cables",equipment:"Cable High" },{ name:"DB Rear Delt Fly",zone:"Free Weights",equipment:"Dumbbells" }],
};

const LA_ZONES = {
  "Free Weights":{ icon:"🏋️", color:"#f5a442", equipment:[
    { name:"Barbell – Flat Bench",       ex:["Bench Press","Close-Grip Bench","Pause Bench","Push Press"] },
    { name:"Barbell – Incline Bench",    ex:["Incline Bench Press","Incline Push Press"] },
    { name:"Barbell – Squat Rack",       ex:["Squat","Front Squat","Box Squat","Good Morning","Overhead Press","Power Snatch"] },
    { name:"Barbell – Deadlift Platform",ex:["Deadlift","Power Clean","Snatch Pull","Romanian Deadlift","Rack Pull","Clean & Jerk","Pendlay Row"] },
    { name:"EZ Curl Bar",                ex:["EZ Bar Curl","EZ Bar Skull Crusher","Reverse Curl"] },
    { name:"Dumbbells",                  ex:["DB Curl","DB Hammer Curl","DB Shoulder Press","DB Lateral Raise","DB Fly","DB Row","DB RDL","DB Lunge","DB Goblet Squat","DB Incline Curl","Concentration Curl"] },
    { name:"Preacher Curl Bench",        ex:["Preacher Curl","EZ Bar Preacher Curl"] },
    { name:"Hyperextension Bench",       ex:["Hyperextension","Weighted Hyperextension","Nordic Curl"] },
    { name:"Dip / Chin-Up Station",      ex:["Dips","Chin-Ups","Pull-Ups","Hanging Leg Raise","Box Jump"] },
  ]},
  "Cable Machines":{ icon:"🔗", color:"#5af0b4", equipment:[
    { name:"Lat Pulldown",    ex:["Lat Pulldown","Wide-Grip Pulldown","Close-Grip Pulldown","Front Pulldown"] },
    { name:"Seated Cable Row",ex:["Seated Cable Row","Wide-Grip Row","V-Bar Row"] },
    { name:"Cable High Tower",ex:["Cable Fly (high-low)","Cable Face Pull","Cable Overhead Tricep"] },
    { name:"Cable Low Tower", ex:["Cable Curl","Cable Fly (low-high)","Cable Pull-Through","Cable Crunch"] },
    { name:"Cable Crossover", ex:["Cable Crossover Fly","Cable Chest Press","Cable Front Raise"] },
    { name:"Tricep Station",  ex:["Tricep Pushdown","Rope Pushdown","Overhead Tricep Extension","Reverse Pushdown"] },
  ]},
  "Machines":{ icon:"⚙️", color:"#b4a0ff", equipment:[
    { name:"Chest Press",       ex:["Machine Chest Press","Machine Incline Press"] },
    { name:"Pec Deck",          ex:["Pec Deck Fly","Reverse Pec Deck"] },
    { name:"Shoulder Press",    ex:["Machine Shoulder Press"] },
    { name:"Lateral Raise",     ex:["Machine Lateral Raise"] },
    { name:"Leg Press",         ex:["Leg Press","Single-Leg Press","High-Foot Leg Press","Narrow Leg Press"] },
    { name:"Leg Extension",     ex:["Leg Extension","Single-Leg Extension"] },
    { name:"Leg Curl (Seated)", ex:["Seated Leg Curl"] },
    { name:"Leg Curl (Lying)",  ex:["Lying Leg Curl"] },
    { name:"Hip Adductor",      ex:["Hip Adductor"] },
    { name:"Hip Abductor",      ex:["Hip Abductor"] },
    { name:"Calf Raise Machine",ex:["Seated Calf Raise","Standing Calf Raise","Single-Leg Calf Raise"] },
    { name:"Hack Squat Machine",ex:["Hack Squat","Narrow Hack Squat"] },
    { name:"Smith Machine",     ex:["Smith Squat","Smith Bench","Smith RDL","Smith Hip Thrust","Smith Shrug"] },
    { name:"High Row Machine",  ex:["High Row","Single-Arm High Row"] },
    { name:"Assisted Dip/Pull", ex:["Assisted Dip","Assisted Pull-Up","Dip Machine"] },
    { name:"Shrug Machine",     ex:["Shrug Machine"] },
    { name:"Back Extension",    ex:["Machine Hyperextension"] },
  ]},
  "Cardio":{ icon:"🏃", color:"#f5426c", equipment:[
    { name:"Treadmill",       ex:["Treadmill Run","Incline Walk","Sprint Intervals"] },
    { name:"Stair Master",    ex:["Stair Master","Stair Master Intervals"] },
    { name:"Rowing Machine",  ex:["Steady State Row","Rowing Intervals"] },
    { name:"Swimming Pool",   ex:["Swimming","Lap Swimming"] },
    { name:"Assault Bike",    ex:["Assault Bike","Assault Bike Intervals"] },
    { name:"Ski Erg",         ex:["Ski Erg","Ski Erg Intervals"] },
  ]},
};

const DAYS = [
  { id:"mon", name:"MON", label:"Push", type:"intense", muscles:["chest","shoulders","triceps"],
    exercises:[
      {name:"Bench Press",        ref:"105/125lbs", sets:3},
      {name:"Incline Bench Press",ref:"65/30db",    sets:3},
      {name:"Shoulder Press",     ref:"55/20db",    sets:3},
      {name:"Triceps Pushdown",   ref:"27.5–42.5",  sets:3},
      {name:"Dip Machine",        ref:"45lbs",      sets:3},
      {name:"Flyes Machine",      ref:"70/20db",    sets:3},
    ],
    core:{label:"Core B",rounds:4,rest:"45s",moves:["Hollow Body Hold 30s","Dead Bugs ×20","Supermans ×15","V-Ups ×12","Plank Jacks ×20"]}
  },
  { id:"tue", name:"TUE", label:"Filler / Cardio", type:"filler", muscles:["cardio","mobility"],
    exercises:[
      {name:"Swimming",     ref:"20–40 min",sets:1},
      {name:"Stair Master", ref:"20–30 min",sets:1},
      {name:"Hip Adductor", ref:"150lbs",   sets:2},
      {name:"Hip Abductor", ref:"160lbs",   sets:2},
      {name:"Calf Raise",   ref:"50/55",    sets:3},
    ]
  },
  { id:"wed", name:"WED", label:"Pull", type:"intense", muscles:["back","biceps","rear delts"],
    exercises:[
      {name:"Deadlift",         ref:"185lbs",   sets:3},
      {name:"Lat Pulldown",     ref:"70/85/100",sets:3},
      {name:"Barbell Row",      ref:"35/42.5",  sets:3},
      {name:"High Row Machine", ref:"70/85",    sets:3},
      {name:"Front Pull Down",  ref:"60lbs",    sets:3},
      {name:"EZ Bar Curl",      ref:"40/50/60", sets:3},
      {name:"Hammer Curl",      ref:"22/25",    sets:2},
      {name:"Shrug Machine",    ref:"—",        sets:3},
    ]
  },
  { id:"thu", name:"THU", label:"Filler / Cardio", type:"filler", muscles:["cardio","posterior chain"],
    exercises:[
      {name:"Swimming",      ref:"20–40 min",sets:1},
      {name:"Stair Master",  ref:"20–30 min",sets:1},
      {name:"Hyperextension",ref:"25lbs",    sets:3},
      {name:"Leg Curl",      ref:"80lbs",    sets:3},
      {name:"Calf Raise",    ref:"50/55",    sets:3},
    ]
  },
  { id:"fri", name:"FRI", label:"Legs", type:"intense", muscles:["quads","hamstrings","glutes","calves"],
    exercises:[
      {name:"Squat",            ref:"135/145",sets:4},
      {name:"Romanian Deadlift",ref:"135/145",sets:3},
      {name:"Hack Squat",       ref:"50/70",  sets:3},
      {name:"Leg Extension",    ref:"50lbs",  sets:3},
      {name:"Leg Curl",         ref:"80lbs",  sets:3},
      {name:"Hip Adductor",     ref:"150",    sets:2},
      {name:"Hip Abductor",     ref:"160",    sets:2},
      {name:"Calf Raise",       ref:"50/55",  sets:4},
    ],
    core:{label:"Core A",rounds:4,rest:"45s",moves:["Plank 45s","Bicycle Crunches ×20","Russian Twists ×30","Leg Raises ×15","Mountain Climbers 30s"]}
  },
];

function todayKey() { return new Date().toISOString().split("T")[0]; }
function fmtDate(d) { return new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"}); }
function getTodayId() { return ["sun","mon","tue","wed","thu","fri","sat"][new Date().getDay()]; }
function useStorage(k,def){ const[v,sv]=useState(()=>{try{return JSON.parse(localStorage.getItem(k))??def;}catch{return def;}}); useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}},[k,v]); return[v,sv]; }

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [logs,    setLogs]    = useStorage("gt4_logs",    {});
  const [customs, setCustoms] = useStorage("gt4_customs", {});
  const [prs,     setPrs]     = useStorage("gt4_prs",     {});
  const [notes,   setNotes]   = useStorage("gt4_notes",   {});

  const [view,        setView]        = useState("log");
  const [activeDay,   setActiveDay]   = useState(()=>{ const t=getTodayId(); return DAYS.find(d=>d.id===t)?.id||"mon"; });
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

  const timerRef = useRef(null);
  const toastRef = useRef(null);
  const phase = getCurrentPhase();
  const PC = phase.color;

  useEffect(()=>{
    if(restActive && restTimer > 0){ timerRef.current=setTimeout(()=>setRestTimer(t=>t-1),1000); }
    else if(restTimer===0 && restActive){ setRestActive(false); showToast("⏱ Rest done — go!"); }
    return()=>clearTimeout(timerRef.current);
  },[restActive,restTimer]);

  function startRest(s){ setRestTimer(s); setRestActive(true); }
  function stopRest(){ setRestActive(false); setRestTimer(null); }
  function showToast(msg){ setToast(msg); clearTimeout(toastRef.current); toastRef.current=setTimeout(()=>setToast(null),2200); }

  function logSet(exercise,weight,reps,note){
    const k=`${todayKey()}__${exercise}`; const w=parseFloat(weight)||0;
    setLogs(prev=>({...prev,[k]:[...(prev[k]||[]),{weight:w,reps:parseInt(reps)||0,note,ts:Date.now()}]}));
    if(w>0){ const prev=prs[exercise]||0; if(w>prev){ setPrs(p=>({...p,[exercise]:w})); if(prev>0){setNewPR({exercise,weight:w,prev});setTimeout(()=>setNewPR(null),4000);} } }
    startRest(phase.restSecs);
    showToast("Set logged ✓");
  }

  function deleteSet(key,idx){ setLogs(prev=>{ const u=[...(prev[key]||[])]; u.splice(idx,1); if(!u.length){const n={...prev};delete n[key];return n;} return{...prev,[key]:u}; }); }
  function addCustom(dayId,name){ setCustoms(prev=>{ const ex=prev[dayId]||[]; if(ex.find(e=>e.name===name)) return prev; return{...prev,[dayId]:[...ex,{name,ref:"—",sets:3,custom:true}]}; }); setShowBrowser(false); showToast(`Added ${name}`); }
  function removeCustom(dayId,name){ setCustoms(prev=>({...prev,[dayId]:(prev[dayId]||[]).filter(e=>e.name!==name)})); }

  const day = DAYS.find(d=>d.id===activeDay);
  const allEx = [...(day?.exercises||[]),...(customs[activeDay]||[])];
  const isPwr = phase.id==="pwr";
  const isHIT = phase.id==="hit";

  function getPhaseEx(ex){
    if(isPwr && POWER_SUBS[ex.name]) return{...ex,phaseSwap:POWER_SUBS[ex.name]};
    // In strength, drop machines/isolation flags
    if(phase.id==="str" && ["Flyes Machine","Dip Machine","Leg Extension","Hip Adductor","Hip Abductor"].includes(ex.name))
      return{...ex,strDrop:true};
    return ex;
  }

  function todaySets(ex){ return logs[`${todayKey()}__${ex}`]||[]; }
  function sessionVolume(dayId,date){ const d=DAYS.find(x=>x.id===dayId); return [...(d?.exercises||[]),...(customs[dayId]||[])].reduce((s,e)=>{ const sets=logs[`${date}__${e.name}`]||[]; return s+sets.reduce((a,x)=>a+(x.weight*x.reps),0); },0); }
  const todayVolume=sessionVolume(activeDay,todayKey());

  function getSuggestions(muscles){ const seen=new Set(),cur=new Set(allEx.map(e=>e.name)); return muscles.flatMap(m=>MUSCLE_SUGGESTIONS[m]||[]).filter(s=>{ if(seen.has(s.name)||cur.has(s.name)) return false; seen.add(s.name); return true; }).slice(0,7); }

  function progressData(ex){ const bd={}; Object.entries(logs).forEach(([k,sets])=>{ const[d,...ep]=k.split("__"); const n=ep.join("__"); if(n!==ex) return; const mx=Math.max(...sets.map(s=>s.weight)); if(!bd[d]||bd[d]<mx) bd[d]=mx; }); return Object.entries(bd).sort((a,b)=>a[0].localeCompare(b[0])); }
  const allExNames=[...new Set([...DAYS.flatMap(d=>d.exercises.map(e=>e.name)),...Object.values(customs).flat().map(e=>e.name)])];
  const pd=progressData(progressEx);
  const pdMax=pd.length?Math.max(...pd.map(([,v])=>v)):100;
  const pdMin=pd.length?Math.max(0,Math.min(...pd.map(([,v])=>v))-10):0;

  const allLogEntries=Object.entries(logs).flatMap(([k,sets])=>{ const[date,...ep]=k.split("__"); const ex=ep.join("__"); return sets.map((s,i)=>({date,exercise:ex,...s,key:k,idx:i})); }).sort((a,b)=>b.ts-a.ts);
  const grouped={}; allLogEntries.forEach(e=>{ if(!grouped[e.date])grouped[e.date]={}; if(!grouped[e.date][e.exercise])grouped[e.date][e.exercise]=[]; grouped[e.date][e.exercise].push(e); });

  const dayJointKeys = DAY_JOINTS[activeDay] || ["all_warmup"];
  // On power week, only show warmup joints
  const visibleJoints = isPwr ? ["all_warmup"] : dayJointKeys;

  return (
    <div style={{minHeight:"100vh",background:"#080c0f",fontFamily:"'DM Sans',sans-serif",color:"#e0e8f0",paddingBottom:"80px"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@300;400;600&display=swap');
        *{box-sizing:border-box;} input,select,textarea{outline:none;} button{cursor:pointer;}
        ::-webkit-scrollbar{width:3px;height:3px;} ::-webkit-scrollbar-track{background:#0d1318;} ::-webkit-scrollbar-thumb{background:#1e2830;border-radius:2px;}
        @keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pr{0%{transform:scale(1)}50%{transform:scale(1.03)}100%{transform:scale(1)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        .toast{animation:fadein 0.2s ease;} .pr-banner{animation:pr 0.5s ease;}
        .rest-pulse{animation:pulse 1s infinite;}
        .ex-row:hover .del-btn{opacity:1!important;}
        .suggest-card:hover{border-color:rgba(90,240,180,0.35)!important;background:rgba(90,240,180,0.05)!important;}
        .equip-row:hover{background:#111820!important;}
        .nav-btn{transition:all 0.15s;} .nav-btn:hover{opacity:0.8;}
        .joint-row:hover{background:#111820!important;}
      `}</style>

      {/* HEADER */}
      <div style={{background:"linear-gradient(180deg,#0c1218,#080c0f)",borderBottom:`1px solid ${PC}22`,padding:"1rem 1rem 0"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.9rem"}}>
          <div style={{display:"flex",alignItems:"baseline",gap:"0.5rem"}}>
            <span style={{fontFamily:"Bebas Neue",fontSize:"1.8rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>LIFTS</span>
            <span style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:`${PC}44`,letterSpacing:"0.2em"}}>6-WEEK CYCLE</span>
          </div>
          <div style={{display:"flex",gap:"0.4rem",alignItems:"center"}}>
            <div onClick={()=>setShowPhase(!showPhase)} style={{display:"flex",alignItems:"center",gap:"0.3rem",background:`${PC}12`,border:`1px solid ${PC}30`,borderRadius:"3px",padding:"0.22rem 0.5rem",cursor:"pointer"}}>
              <span style={{fontSize:"0.75rem"}}>{phase.icon}</span>
              <span style={{fontFamily:"Bebas Neue",fontSize:"0.95rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>{phase.short} W{phase.weeks}</span>
            </div>
            {restActive&&restTimer!==null&&(
              <div onClick={stopRest} className="rest-pulse" style={{display:"flex",alignItems:"center",gap:"0.25rem",background:"rgba(245,164,66,0.1)",border:"1px solid rgba(245,164,66,0.3)",borderRadius:"3px",padding:"0.22rem 0.45rem",cursor:"pointer"}}>
                <span style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#f5a442",letterSpacing:"0.05em",lineHeight:1}}>{Math.floor(restTimer/60)}:{String(restTimer%60).padStart(2,"0")}</span>
                <span style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#8a6428"}}>✕</span>
              </div>
            )}
          </div>
        </div>

        {showPhase&&(
          <div style={{background:`${PC}09`,border:`1px solid ${PC}20`,borderRadius:"3px",padding:"0.65rem 0.8rem",marginBottom:"0.75rem"}}>
            <div style={{fontFamily:"Bebas Neue",fontSize:"1.1rem",color:PC,letterSpacing:"0.05em",marginBottom:"0.25rem"}}>{phase.name}</div>
            <div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:`${PC}90`,marginBottom:"0.4rem"}}>{phase.description}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.3rem",marginBottom:"0.4rem"}}>
              {[["Reps",phase.repRange],["Sets",phase.sets],["Rest",phase.rest],["Intensity",phase.intensity]].map(([l,v])=>(
                <div key={l} style={{background:"#080c0f",border:"1px solid #141e28",borderRadius:"2px",padding:"0.28rem 0.5rem"}}>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#2a5040",letterSpacing:"0.15em"}}>{l}</div>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:PC}}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:`${PC}70`,fontStyle:"italic",padding:"0.3rem 0.45rem",background:"#080c0f",borderRadius:"2px",border:"1px solid #141e28"}}>"{phase.cue}"</div>
          </div>
        )}

        <div style={{display:"flex",gap:0}}>
          {[["log","LOG"],["program","PROGRAM"],["history","HISTORY"],["progress","PROGRESS"]].map(([v,l])=>(
            <button key={v} className="nav-btn" onClick={()=>setView(v)} style={{flex:1,padding:"0.52rem 0",fontFamily:"DM Mono",fontSize:"0.56rem",letterSpacing:"0.12em",border:"none",background:"transparent",color:view===v?PC:`${PC}38`,borderBottom:`2px solid ${view===v?PC:"transparent"}`,marginBottom:"-1px"}}>{l}</button>
          ))}
        </div>
      </div>

      {newPR&&(<div className="pr-banner" style={{margin:"0.55rem 1rem 0",padding:"0.5rem 0.8rem",background:`${PC}09`,border:`1px solid ${PC}38`,borderRadius:"3px",display:"flex",alignItems:"center",gap:"0.6rem"}}><span>🏆</span><div><div style={{fontFamily:"Bebas Neue",fontSize:"0.95rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>NEW PR</div><div style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:`${PC}80`}}>{newPR.exercise} — {newPR.weight}lbs <span style={{color:"#2a5040"}}>(was {newPR.prev})</span></div></div></div>)}

      {/* ══ LOG ══════════════════════════════════════════════════════════════ */}
      {view==="log"&&(
        <div style={{padding:"0.7rem 1rem 0"}}>
          {/* Day pills */}
          <div style={{display:"flex",gap:"0.38rem",overflowX:"auto",paddingBottom:"0.55rem",scrollbarWidth:"none"}}>
            {DAYS.map(d=>{ const a=activeDay===d.id; const bc=d.type==="intense"?PC:"#42a8e0";
              return(<button key={d.id} onClick={()=>{setActiveDay(d.id);setExpandedEx(null);setShowBrowser(false);setShowSuggest(false);setShowJoints(false);}} style={{flexShrink:0,padding:"0.28rem 0.7rem",borderRadius:"3px",border:`1px solid ${a?bc+"50":"#1a2230"}`,background:a?`${bc}0f`:"transparent",color:a?bc:"#3a5060",fontFamily:"Bebas Neue",fontSize:"1rem",letterSpacing:"0.05em"}}>{d.name}</button>);
            })}
          </div>

          {/* Info bar */}
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.55rem",padding:"0.38rem 0.65rem",background:"#0d1318",borderRadius:"3px",border:"1px solid #141e28"}}>
            <div style={{display:"flex",gap:"0.45rem",alignItems:"center"}}>
              <span style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:PC,letterSpacing:"0.1em"}}>{day.label}</span>
              <span style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a4040"}}>· {day.muscles.join(", ")}</span>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:"0.35rem"}}>
              {todayVolume>0&&<span style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:`${PC}70`}}>{todayVolume.toLocaleString()}lbs</span>}
              <span style={{fontFamily:"DM Mono",fontSize:"0.5rem",background:`${PC}12`,color:PC,border:`1px solid ${PC}25`,borderRadius:"2px",padding:"0.08rem 0.35rem",letterSpacing:"0.1em"}}>{phase.short}</span>
            </div>
          </div>

          {/* Session note */}
          <textarea placeholder="Session notes…" value={notes[todayKey()]||""} onChange={e=>setNotes(p=>({...p,[todayKey()]:e.target.value}))} rows={1}
            style={{width:"100%",padding:"0.38rem 0.6rem",background:"#0a0e12",border:"1px solid #141e28",borderRadius:"3px",color:"#5a8070",fontFamily:"DM Mono",fontSize:"0.6rem",resize:"none",marginBottom:"0.55rem"}}/>

          {/* HIIT circuit */}
          {isHIT&&day.type==="intense"&&(
            <div style={{background:"rgba(142,68,173,0.05)",border:"1px solid rgba(142,68,173,0.15)",borderRadius:"3px",padding:"0.6rem",marginBottom:"0.6rem"}}>
              <div style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#8E44AD",letterSpacing:"0.05em",marginBottom:"0.3rem"}}>🔥 DELOAD CIRCUIT</div>
              {(HIIT_CIRCUITS[activeDay]||[]).map(m=>(<div key={m} style={{fontFamily:"DM Sans",fontSize:"0.75rem",color:"#7a6090",padding:"0.18rem 0"}}>· {m}</div>))}
            </div>
          )}

          {/* Power complex */}
          {isPwr&&POWER_COMPLEXES[activeDay]&&(
            <div style={{background:"rgba(231,76,60,0.05)",border:"1px solid rgba(231,76,60,0.18)",borderRadius:"3px",padding:"0.6rem",marginBottom:"0.6rem"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.3rem"}}>
                <span style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#E74C3C",letterSpacing:"0.05em"}}>{POWER_COMPLEXES[activeDay].name}</span>
                <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#7a3028"}}>{POWER_COMPLEXES[activeDay].sets}</span>
              </div>
              <div style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:"#b06060",marginBottom:"0.35rem"}}>{POWER_COMPLEXES[activeDay].load}</div>
              {POWER_COMPLEXES[activeDay].steps.map((s,i)=>(
                <div key={i} style={{fontFamily:"DM Sans",fontSize:"0.75rem",color:"#9a7070",padding:"0.15rem 0"}}>
                  <span style={{color:"#5a3030",marginRight:"0.35rem"}}>{i+1}.</span>{s}
                </div>
              ))}
            </div>
          )}

          {/* Exercises */}
          <div style={{display:"flex",flexDirection:"column",gap:"0.42rem",marginBottom:"0.6rem"}}>
            {allEx.map(rawEx=>{
              const ex=getPhaseEx(rawEx);
              if(ex.strDrop) return(
                <div key={ex.name} style={{padding:"0.4rem 0.7rem",background:"#080c0f",border:"1px solid #0f1820",borderRadius:"3px",display:"flex",alignItems:"center",justifyContent:"space-between",opacity:0.4}}>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#3a5040"}}>{ex.name}</span>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a4030",background:"#0a1a14",border:"1px solid #1a2820",borderRadius:"2px",padding:"0.06rem 0.3rem"}}>str: skip</span>
                </div>
              );
              return(<ExCard key={ex.name} ex={ex} phase={phase} isOpen={expandedEx===ex.name}
                onToggle={()=>setExpandedEx(expandedEx===ex.name?null:ex.name)}
                onLog={(w,r,n)=>logSet(ex.phaseSwap?ex.phaseSwap.name:ex.name,w,r,n)}
                onDelete={deleteSet} todaySets={todaySets(ex.phaseSwap?ex.phaseSwap.name:ex.name)}
                logs={logs} prs={prs} onRemoveCustom={ex.custom?()=>removeCustom(activeDay,ex.name):null}/>);
            })}
          </div>

          {/* Core */}
          {day.core&&!isHIT&&(
            <div style={{background:"rgba(231,76,60,0.04)",border:"1px solid rgba(231,76,60,0.1)",borderRadius:"3px",padding:"0.6rem",marginBottom:"0.6rem"}}>
              <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"rgba(231,76,60,0.5)",letterSpacing:"0.18em",marginBottom:"0.35rem"}}>{day.core.label} · {day.core.rounds} rounds · {day.core.rest} rest</div>
              {day.core.moves.map(m=>(<div key={m} style={{fontFamily:"DM Sans",fontSize:"0.74rem",color:"#6a7a80",padding:"0.16rem 0"}}>· {m}</div>))}
            </div>
          )}

          {/* Action buttons */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.38rem",marginBottom:"0.6rem"}}>
            <button onClick={()=>{setShowSuggest(!showSuggest);setShowBrowser(false);setShowJoints(false);}} style={{padding:"0.48rem 0",background:showSuggest?`${PC}10`:"#0d1318",border:`1px solid ${showSuggest?PC+"30":"#1a2230"}`,borderRadius:"3px",color:showSuggest?PC:"#3a6050",fontFamily:"DM Mono",fontSize:"0.55rem",letterSpacing:"0.08em"}}>⚡ SUGGEST</button>
            <button onClick={()=>{setShowBrowser(!showBrowser);setShowSuggest(false);setShowJoints(false);}} style={{padding:"0.48rem 0",background:showBrowser?"rgba(180,160,255,0.09)":"#0d1318",border:`1px solid ${showBrowser?"rgba(180,160,255,0.28)":"#1a2230"}`,borderRadius:"3px",color:showBrowser?"#b4a0ff":"#5a4a80",fontFamily:"DM Mono",fontSize:"0.55rem",letterSpacing:"0.08em"}}>🏋️ ADD</button>
            <button onClick={()=>{setShowJoints(!showJoints);setShowSuggest(false);setShowBrowser(false);}} style={{padding:"0.48rem 0",background:showJoints?"rgba(41,128,185,0.12)":"#0d1318",border:`1px solid ${showJoints?"rgba(41,128,185,0.35)":"#1a2230"}`,borderRadius:"3px",color:showJoints?"#5dade2":"#2a4a70",fontFamily:"DM Mono",fontSize:"0.55rem",letterSpacing:"0.08em"}}>🦴 PREHAB</button>
          </div>

          {/* Suggestions */}
          {showSuggest&&(
            <div style={{background:"#0d1318",border:`1px solid ${PC}1a`,borderRadius:"3px",padding:"0.6rem",marginBottom:"0.6rem"}}>
              <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:`${PC}55`,letterSpacing:"0.18em",marginBottom:"0.5rem"}}>FOR {day.muscles.join(" + ").toUpperCase()} · {phase.short} PHASE</div>
              {getSuggestions(day.muscles).map(s=>(
                <div key={s.name} className="suggest-card" onClick={()=>addCustom(activeDay,s.name)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.42rem 0.5rem",background:"#080c0f",border:"1px solid #141e28",borderRadius:"3px",cursor:"pointer",transition:"all 0.15s",marginBottom:"0.3rem"}}>
                  <div><div style={{fontFamily:"DM Sans",fontSize:"0.76rem",color:"#9adfc0"}}>{s.name}</div><div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#2a5040"}}>{s.zone} · {s.equipment}</div></div>
                  <span style={{color:"#2a6050",fontSize:"0.8rem"}}>+</span>
                </div>
              ))}
            </div>
          )}

          {/* LA Fitness browser */}
          {showBrowser&&(
            <div style={{background:"#0d1318",border:"1px solid #1a2230",borderRadius:"3px",overflow:"hidden",marginBottom:"0.6rem"}}>
              <div style={{padding:"0.45rem 0.65rem",borderBottom:"1px solid #141e28",fontFamily:"DM Mono",fontSize:"0.52rem",color:"#5a4a80",letterSpacing:"0.18em"}}>LA FITNESS EQUIPMENT</div>
              <div style={{display:"flex",gap:0,borderBottom:"1px solid #141e28",overflowX:"auto"}}>
                {Object.entries(LA_ZONES).map(([z,zd])=>(<button key={z} onClick={()=>{setBrowserZone(z);setBrowserEq(null);}} style={{flexShrink:0,padding:"0.38rem 0.6rem",background:"transparent",border:"none",borderBottom:`2px solid ${browserZone===z?zd.color:"transparent"}`,color:browserZone===z?zd.color:"#3a4050",fontFamily:"DM Mono",fontSize:"0.53rem",letterSpacing:"0.08em",transition:"all 0.15s",marginBottom:"-1px",cursor:"pointer"}}>{zd.icon} {z}</button>))}
              </div>
              <div style={{maxHeight:"240px",overflowY:"auto"}}>
                {LA_ZONES[browserZone].equipment.map(eq=>(
                  <div key={eq.name}>
                    <div className="equip-row" onClick={()=>setBrowserEq(browserEq===eq.name?null:eq.name)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.45rem 0.65rem",borderBottom:"1px solid #0f1820",cursor:"pointer",transition:"background 0.1s"}}>
                      <span style={{fontFamily:"DM Sans",fontSize:"0.74rem",color:"#8ab0a0"}}>{eq.name}</span>
                      <span style={{color:"#2a4040",fontSize:"0.58rem",transform:browserEq===eq.name?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
                    </div>
                    {browserEq===eq.name&&(<div style={{background:"#080c0f",borderBottom:"1px solid #0f1820"}}>{eq.ex.map(n=>{ const has=allEx.some(e=>e.name===n); return(<div key={n} onClick={()=>!has&&addCustom(activeDay,n)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.32rem 1rem",borderBottom:"1px solid #0a1015",cursor:has?"default":"pointer",opacity:has?0.35:1}}><span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:has?"#2a4040":"#7ac0a0"}}>{n}</span><span style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:has?"#1a3028":"#3a7060"}}>{has?"✓":"+"}</span></div>);})}</div>)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Joint / Prehab panel */}
          {showJoints&&(
            <div style={{background:"#0d1318",border:"1px solid rgba(41,128,185,0.2)",borderRadius:"3px",overflow:"hidden",marginBottom:"0.6rem"}}>
              <div style={{padding:"0.45rem 0.65rem",borderBottom:"1px solid rgba(41,128,185,0.15)",fontFamily:"DM Mono",fontSize:"0.52rem",color:"#5dade2",letterSpacing:"0.18em",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span>🦴 JOINT & PREHAB · {day.name}</span>
                {isPwr&&<span style={{fontSize:"0.48rem",color:"#2a5060"}}>warmup only on power week</span>}
              </div>
              {visibleJoints.map(jk=>{
                const j=JOINT_WORK[jk]; if(!j) return null;
                const isExp=expandJoint===jk;
                return(
                  <div key={jk}>
                    <div className="joint-row" onClick={()=>setExpandJoint(isExp?null:jk)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.45rem 0.65rem",borderBottom:"1px solid #0f1820",cursor:"pointer",transition:"background 0.1s"}}>
                      <div style={{display:"flex",alignItems:"center",gap:"0.4rem"}}>
                        <div style={{width:"3px",height:"14px",borderRadius:"2px",background:j.color}}/>
                        <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:j.color,letterSpacing:"0.08em"}}>{j.label}</span>
                        <span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#2a4040"}}>{j.exercises.length} exercises</span>
                      </div>
                      <span style={{color:"#2a4040",fontSize:"0.58rem",transform:isExp?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
                    </div>
                    {isExp&&(
                      <div style={{background:"#080c0f",borderBottom:"1px solid #0f1820"}}>
                        {j.exercises.map((e,i)=>(
                          <div key={e.name} style={{padding:"0.38rem 1rem",borderBottom:i<j.exercises.length-1?"1px solid #0a1015":"none"}}>
                            <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                              <span style={{fontFamily:"DM Sans",fontSize:"0.74rem",color:"#8ab8a0"}}>{e.name}</span>
                              <span style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:j.color}}>{e.sets}</span>
                            </div>
                            <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#2a5040",marginTop:"0.1rem"}}>{e.note}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Rest timer */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"0.35rem"}}>
            {[60,90,120,180].map(s=>(<button key={s} onClick={()=>startRest(s)} style={{padding:"0.35rem 0",background:"#0a0e12",border:"1px solid #141e28",borderRadius:"3px",color:"#3a6050",fontFamily:"DM Mono",fontSize:"0.54rem",letterSpacing:"0.08em"}}>{s}s</button>))}
          </div>
          <div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#1a3028",textAlign:"center",marginTop:"0.28rem",letterSpacing:"0.1em"}}>MANUAL REST TIMER</div>
        </div>
      )}

      {/* ══ PROGRAM ══════════════════════════════════════════════════════════ */}
      {view==="program"&&(
        <div style={{padding:"1rem"}}>
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a5040",letterSpacing:"0.2em",marginBottom:"0.9rem"}}>6-WEEK MESOCYCLE</div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.55rem",marginBottom:"1.1rem"}}>
            {PHASES.map(p=>{ const cur=p.cycleWeeks.includes(getCycleWeek());
              return(<div key={p.id} style={{background:cur?`${p.color}0f`:"#0d1318",border:`1px solid ${cur?p.color+"35":"#141e28"}`,borderRadius:"4px",padding:"0.75rem",position:"relative",overflow:"hidden"}}>
                {cur&&<div style={{position:"absolute",top:0,left:0,right:0,height:"2px",background:`linear-gradient(90deg,${p.color},transparent)`}}/>}
                <div style={{display:"flex",alignItems:"baseline",gap:"0.35rem",marginBottom:"0.28rem"}}>
                  <span style={{fontSize:"0.9rem"}}>{p.icon}</span>
                  <span style={{fontFamily:"Bebas Neue",fontSize:"1.1rem",color:cur?p.color:"#4a6a60",letterSpacing:"0.05em",lineHeight:1}}>{p.name}</span>
                  {cur&&<span style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:p.color,background:`${p.color}14`,border:`1px solid ${p.color}28`,borderRadius:"2px",padding:"0.04rem 0.28rem"}}>NOW</span>}
                </div>
                <div style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:cur?`${p.color}75`:"#2a4040",marginBottom:"0.2rem"}}>Weeks {p.weeks} · {p.repRange} reps</div>
                <div style={{fontFamily:"DM Mono",fontSize:"0.54rem",color:"#2a4040",marginBottom:"0.2rem"}}>{p.rest} rest · {p.intensity}</div>
                <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#1e3028",lineHeight:1.5}}>{p.description}</div>
              </div>);
            })}
          </div>

          {/* Power subs */}
          <div style={{background:"rgba(231,76,60,0.04)",border:"1px solid rgba(231,76,60,0.12)",borderRadius:"4px",padding:"0.75rem",marginBottom:"0.9rem"}}>
            <div style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#E74C3C",letterSpacing:"0.05em",marginBottom:"0.5rem"}}>⚡ POWER WEEK BARBELL SUBSTITUTIONS</div>
            {Object.entries(POWER_SUBS).map(([from,to])=>(
              <div key={from} style={{marginBottom:"0.45rem",padding:"0.42rem 0.5rem",background:"#080c0f",border:"1px solid #1a1020",borderRadius:"3px"}}>
                <div style={{display:"flex",alignItems:"center",gap:"0.35rem",marginBottom:"0.18rem"}}>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:"#4a3a3a"}}>{from}</span>
                  <span style={{color:"#3a2030"}}>→</span>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#e06080",fontWeight:"bold"}}>{to.name}</span>
                </div>
                <div style={{fontFamily:"DM Sans",fontSize:"0.65rem",color:"#5a4050",fontStyle:"italic"}}>{to.cue}</div>
              </div>
            ))}
          </div>

          {/* Joint overview */}
          <div style={{background:"rgba(41,128,185,0.04)",border:"1px solid rgba(41,128,185,0.12)",borderRadius:"4px",padding:"0.75rem"}}>
            <div style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#5dade2",letterSpacing:"0.05em",marginBottom:"0.5rem"}}>🦴 PREHAB BY DAY</div>
            {DAYS.map(d=>(
              <div key={d.id} style={{display:"flex",alignItems:"flex-start",gap:"0.55rem",padding:"0.42rem 0",borderBottom:"1px solid #0f1820"}}>
                <span style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:d.type==="intense"?PC:"#42a8e0",minWidth:"2.2rem",letterSpacing:"0.05em"}}>{d.name}</span>
                <div style={{display:"flex",flexWrap:"wrap",gap:"0.28rem"}}>
                  {(DAY_JOINTS[d.id]||[]).map(jk=>{ const j=JOINT_WORK[jk]; return j?(<span key={jk} style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:j.color,background:`${j.color}12`,border:`1px solid ${j.color}25`,borderRadius:"2px",padding:"0.06rem 0.3rem"}}>{j.label}</span>):null; })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ HISTORY ══════════════════════════════════════════════════════════ */}
      {view==="history"&&(
        <div style={{padding:"1rem"}}>
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a5040",letterSpacing:"0.2em",marginBottom:"0.8rem"}}>ALL SESSIONS</div>
          {Object.keys(grouped).length===0&&<div style={{textAlign:"center",color:"#1a3028",fontFamily:"DM Mono",fontSize:"0.7rem",padding:"3rem 0"}}>No sessions logged yet</div>}
          {Object.entries(grouped).map(([date,exMap])=>(
            <div key={date} style={{marginBottom:"1.3rem"}}>
              <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",marginBottom:"0.4rem"}}>
                <span style={{fontFamily:"Bebas Neue",fontSize:"1.35rem",color:PC,letterSpacing:"0.05em"}}>{fmtDate(date)}</span>
                <span style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:`${PC}55`}}>{Object.entries(exMap).reduce((s,[,sets])=>s+sets.reduce((t,x)=>t+(x.weight*x.reps),0),0).toLocaleString()} lbs</span>
              </div>
              {notes[date]&&<div style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:"#3a5a50",marginBottom:"0.4rem",padding:"0.28rem 0.5rem",background:"#0a1010",borderRadius:"2px",border:"1px solid #0f1a18"}}>📝 {notes[date]}</div>}
              {Object.entries(exMap).map(([ex,sets])=>(
                <div key={ex} style={{marginBottom:"0.4rem",background:"#0d1318",border:"1px solid #141e28",borderRadius:"3px",overflow:"hidden"}}>
                  <div style={{padding:"0.35rem 0.6rem",borderBottom:"1px solid #0f1820",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:"#3a8060"}}>{ex}</span>
                    {prs[ex]&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#2a6050"}}>🏆{prs[ex]}lb</span>}
                  </div>
                  <div style={{padding:"0.22rem 0.6rem"}}>
                    {sets.map((s,i)=>(
                      <div key={i} className="ex-row" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.26rem 0",borderBottom:i<sets.length-1?"1px solid #0a1015":"none"}}>
                        <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#6a9880"}}><span style={{color:"#1e3a30"}}>#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#1e3028"}}> · {s.note}</span>}</span>
                        <button className="del-btn" onClick={()=>deleteSet(s.key,s.idx)} style={{opacity:0,background:"none",border:"none",color:"#703030",fontFamily:"DM Mono",fontSize:"0.56rem",padding:"0 0.18rem",transition:"opacity 0.15s"}}>✕</button>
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
        <div style={{padding:"1rem"}}>
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a5040",letterSpacing:"0.2em",marginBottom:"0.7rem"}}>PROGRESS TRACKER</div>
          <select value={progressEx} onChange={e=>setProgressEx(e.target.value)} style={{width:"100%",padding:"0.52rem 0.65rem",background:"#0d1318",border:"1px solid #1a2230",color:"#8ab8a0",borderRadius:"3px",fontFamily:"DM Mono",fontSize:"0.66rem",marginBottom:"0.8rem",appearance:"none"}}>
            {allExNames.map(n=><option key={n} value={n}>{n}</option>)}
          </select>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"0.4rem",marginBottom:"0.8rem"}}>
            {[["BEST",prs[progressEx]?`${prs[progressEx]}lb`:"—"],["SESSIONS",pd.length],["TREND",pd.length>=2?(pd[pd.length-1][1]>=pd[0][1]?"↑ UP":"↓ DOWN"):"—"]].map(([l,v])=>(
              <div key={l} style={{background:"#0d1318",border:"1px solid #141e28",borderRadius:"3px",padding:"0.52rem",textAlign:"center"}}>
                <div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#2a5040",letterSpacing:"0.15em",marginBottom:"0.18rem"}}>{l}</div>
                <div style={{fontFamily:"Bebas Neue",fontSize:"1.15rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>{v}</div>
              </div>
            ))}
          </div>
          {pd.length===0?<div style={{textAlign:"center",color:"#1a3028",fontFamily:"DM Mono",fontSize:"0.68rem",padding:"2.5rem 0"}}>No data for {progressEx} yet</div>:(
            <div style={{background:"#0d1318",border:"1px solid #141e28",borderRadius:"4px",padding:"0.8rem 0.65rem 0.65rem"}}>
              <svg width="100%" height="135" viewBox="0 0 300 135" style={{overflow:"visible"}}>
                {[0,.25,.5,.75,1].map(t=>(<line key={t} x1="0" y1={108-t*90} x2="300" y2={108-t*90} stroke="#141e28" strokeWidth="1"/>))}
                {pd.length>1&&(<polygon points={[...pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=108-((v-pdMin)/(pdMax-pdMin||1))*90; return`${x},${y}`; }),`${280+10},108`,`10,108`].join(" ")} fill={`${PC}07`}/>)}
                {pd.length>1&&(<polyline points={pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=108-((v-pdMin)/(pdMax-pdMin||1))*90; return`${x},${y}`;}).join(" ")} fill="none" stroke={PC} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>)}
                {pd.map(([,v],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; const y=108-((v-pdMin)/(pdMax-pdMin||1))*90; return(<g key={i}><circle cx={x} cy={y} r="3.5" fill="#080c0f" stroke={PC} strokeWidth="2"/><text x={x} y={y-8} textAnchor="middle" fill={PC} fontSize="7.5" fontFamily="DM Mono">{v}</text></g>);})}
                {pd.map(([d],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; return(<text key={i} x={x} y={126} textAnchor="middle" fill="#1a3028" fontSize="7" fontFamily="DM Mono">{fmtDate(d)}</text>);})}
              </svg>
            </div>
          )}
          {Object.keys(prs).length>0&&(
            <div style={{marginTop:"1rem"}}>
              <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#2a5040",letterSpacing:"0.2em",marginBottom:"0.45rem"}}>ALL PRs 🏆</div>
              {Object.entries(prs).sort((a,b)=>b[1]-a[1]).map(([ex,w])=>(
                <div key={ex} style={{display:"flex",justifyContent:"space-between",padding:"0.35rem 0.6rem",background:"#0d1318",border:"1px solid #141e28",borderRadius:"3px",marginBottom:"0.25rem"}}>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#6a9880"}}>{ex}</span>
                  <span style={{fontFamily:"Bebas Neue",fontSize:"0.92rem",color:PC,letterSpacing:"0.05em"}}>{w} lbs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {toast&&<div className="toast" style={{position:"fixed",bottom:"80px",left:"50%",transform:"translateX(-50%)",background:"#0f2820",border:"1px solid #3af0a0",color:"#5af0b4",fontFamily:"DM Mono",fontSize:"0.62rem",letterSpacing:"0.1em",padding:"0.4rem 0.95rem",borderRadius:"3px",zIndex:200,whiteSpace:"nowrap"}}>{toast}</div>}
    </div>
  );
}

// ─── EXERCISE CARD ────────────────────────────────────────────────────────────
function ExCard({ ex, phase, isOpen, onToggle, onLog, onDelete, todaySets, logs, prs, onRemoveCustom }) {
  const [weight,setWeight]=useState(""); const [reps,setReps]=useState(""); const [note,setNote]=useState("");
  const today=todayKey();
  const displayName=ex.phaseSwap?ex.phaseSwap.name:ex.name;
  const logKey=`${today}__${displayName}`;
  const lastKey=Object.keys(logs).filter(k=>k.endsWith(`__${displayName}`)&&!k.startsWith(today)).sort().reverse()[0];
  const lastSets=lastKey?logs[lastKey]:null;
  const pr=prs[displayName];
  const todayMax=todaySets.length?Math.max(...todaySets.map(s=>s.weight)):0;
  const PC=phase.color;
  function submit(){ if(!weight) return; onLog(weight,reps||0,note); setWeight(""); setReps(""); setNote(""); }
  return(
    <div style={{background:"#0d1318",borderRadius:"3px",border:`1px solid ${isOpen?PC+"1e":"#111820"}`,overflow:"hidden"}}>
      <button onClick={onToggle} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.58rem 0.78rem",background:"transparent",border:"none",cursor:"pointer",textAlign:"left"}}>
        <div style={{display:"flex",alignItems:"center",gap:"0.42rem",flexWrap:"wrap"}}>
          {ex.phaseSwap&&<span style={{fontFamily:"DM Mono",fontSize:"0.48rem",background:"rgba(231,76,60,0.1)",color:"#E74C3C",border:"1px solid rgba(231,76,60,0.2)",borderRadius:"2px",padding:"0.04rem 0.3rem"}}>SWAP</span>}
          <span style={{fontFamily:"DM Sans",fontSize:"0.78rem",color:todaySets.length?"#a0d8b8":"#6a8880",fontWeight:500}}>{displayName}</span>
          {ex.phaseSwap&&<span style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#3a2030"}}>← {ex.name}</span>}
          {!ex.phaseSwap&&ex.ref&&ex.ref!=="—"&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#2a4040"}}>ref:{ex.ref}</span>}
          {todaySets.length>0&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",background:`${PC}0c`,color:PC,border:`1px solid ${PC}1e`,borderRadius:"2px",padding:"0.06rem 0.3rem"}}>{todaySets.length}s</span>}
          {pr&&todayMax>=pr&&todayMax>0&&<span style={{fontSize:"0.68rem"}}>🏆</span>}
          {ex.custom&&<span style={{fontFamily:"DM Mono",fontSize:"0.46rem",color:"#5a4a80",border:"1px solid #2a2040",borderRadius:"2px",padding:"0.03rem 0.26rem"}}>+</span>}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"0.38rem"}}>
          {onRemoveCustom&&<span onClick={e=>{e.stopPropagation();onRemoveCustom();}} style={{color:"#502020",fontFamily:"DM Mono",fontSize:"0.56rem",padding:"0 0.22rem"}}>✕</span>}
          <span style={{color:`${PC}38`,fontSize:"0.58rem",transform:isOpen?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
        </div>
      </button>
      {!isOpen&&todaySets.length>0&&(<div style={{padding:"0 0.78rem 0.45rem",display:"flex",gap:"0.28rem",flexWrap:"wrap"}}>{todaySets.map((s,i)=><span key={i} style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:"#4a9070",background:"#0a1410",border:"1px solid #122018",borderRadius:"2px",padding:"0.08rem 0.3rem"}}>{s.weight}×{s.reps}</span>)}</div>)}
      {isOpen&&(
        <div style={{borderTop:`1px solid ${PC}12`,padding:"0.55rem 0.78rem"}}>
          <div style={{marginBottom:"0.45rem",padding:"0.28rem 0.45rem",background:`${PC}07`,borderRadius:"2px",border:`1px solid ${PC}15`}}>
            <div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:`${PC}55`,letterSpacing:"0.12em",marginBottom:"0.12rem"}}>{phase.short} · {phase.repRange} reps · rest {phase.restSecs}s</div>
            {ex.phaseSwap&&<div style={{fontFamily:"DM Sans",fontSize:"0.65rem",color:`${PC}65`,fontStyle:"italic"}}>{ex.phaseSwap.cue}</div>}
          </div>
          {lastSets&&(<div style={{marginBottom:"0.45rem",padding:"0.3rem 0.45rem",background:"#080c0f",borderRadius:"2px",border:"1px solid #0f1820"}}><div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#1e4035",letterSpacing:"0.15em",marginBottom:"0.12rem"}}>LAST SESSION</div><div style={{display:"flex",gap:"0.32rem",flexWrap:"wrap"}}>{lastSets.map((s,i)=><span key={i} style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:"#2a5a48"}}>{s.weight}×{s.reps}</span>)}</div></div>)}
          {pr&&<div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#2a6050",marginBottom:"0.32rem"}}>🏆 PR: {pr} lbs</div>}
          {todaySets.length>0&&(<div style={{marginBottom:"0.45rem"}}>{todaySets.map((s,i)=>(<div key={i} className="ex-row" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.26rem 0",borderBottom:i<todaySets.length-1?"1px solid #0a1015":"none"}}><span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#7ab8a0"}}><span style={{color:"#1e3a30"}}>#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#1e3028"}}> · {s.note}</span>}</span><button className="del-btn" onClick={()=>onDelete(logKey,i)} style={{opacity:0,background:"none",border:"none",color:"#703030",fontFamily:"DM Mono",fontSize:"0.56rem",padding:"0 0.16rem",transition:"opacity 0.15s"}}>✕</button></div>))}</div>)}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.35rem",marginBottom:"0.35rem"}}>
            <input type="number" placeholder={`Weight (lbs)`} value={weight} onChange={e=>setWeight(e.target.value)} style={{padding:"0.45rem 0.52rem",background:"#080c0f",border:"1px solid #1a2830",borderRadius:"3px",color:"#9adfc0",fontFamily:"DM Mono",fontSize:"0.66rem"}}/>
            <input type="number" placeholder={phase.repsHint} value={reps} onChange={e=>setReps(e.target.value)} style={{padding:"0.45rem 0.52rem",background:"#080c0f",border:"1px solid #1a2830",borderRadius:"3px",color:"#9adfc0",fontFamily:"DM Mono",fontSize:"0.66rem"}}/>
          </div>
          <input type="text" placeholder="Note (optional)" value={note} onChange={e=>setNote(e.target.value)} style={{width:"100%",padding:"0.4rem 0.52rem",background:"#080c0f",border:"1px solid #1a2830",borderRadius:"3px",color:"#5a8070",fontFamily:"DM Mono",fontSize:"0.6rem",marginBottom:"0.35rem"}}/>
          <button onClick={submit} style={{width:"100%",padding:"0.5rem",background:weight?`${PC}10`:"#0a1010",border:`1px solid ${weight?PC+"25":"#141e18"}`,borderRadius:"3px",color:weight?PC:"#1e3a28",fontFamily:"DM Mono",fontSize:"0.58rem",letterSpacing:"0.14em",transition:"all 0.15s"}}>+ LOG SET</button>
        </div>
      )}
    </div>
  );
}
