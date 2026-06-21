import { useState, useEffect, useRef } from "react";
import { 
  DEFAULT_WORKSPACE, JOINT_WORK, DAY_JOINTS, NUTRITION_DATA, 
  NUTRITION_RULES, STRETCH_DYNAMIC_WARMUP, STRETCH_POST_SESSION, 
  STRETCH_FILLER, STRETCH_EVENING, STRETCH_PHASE_MATRIX, 
  POWER_SUBS, POWER_COMPLEXES, HIIT_CIRCUITS, MUSCLE_SUGGESTIONS, LA_ZONES 
} from "./defaultWorkspace";

// ─── UTILS ────────────────────────────────────────────────────────────────────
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

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [imageFailed, setImageFailed] = useState(false);
  const [workspaces, setWorkspaces] = useStorage("gt5_workspaces_v2", [DEFAULT_WORKSPACE]);
  const [activeWkId, setActiveWkId] = useStorage("gt5_active_wk", DEFAULT_WORKSPACE.id);
  
  const [logs,    setLogs]    = useStorage("gt5_logs",    {}); // Global PRs & Logs
  const [customs, setCustoms] = useStorage("gt5_customs", {});
  const [prs,     setPrs]     = useStorage("gt5_prs",     {});
  const [notes,   setNotes]   = useStorage("gt5_notes",   {});
  const [sessionTime, setSessionTime] = useStorage("gt5_session_time", "evening");
  const [voiceCoaching, setVoiceCoaching] = useStorage("gt5_voice", false);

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
  const [stretchCat,  setStretchCat]  = useState("warmup");
  const [showImport,  setShowImport]  = useState(false);
  const [importText,  setImportText]  = useState("");
  const [importError, setImportError] = useState("");
  const [gifMap,      setGifMap]      = useState(null);
  const [activeGif,   setActiveGif]   = useState(null);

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

  const wk = workspaces.find(w => w.id === activeWkId) || workspaces[0];
  const DAYS = wk.days;
  const cycleWeek = ((getISOWeek() - wk.anchorWeek) % 8 + 8) % 8;
  const phase = wk.phases.find(p => p.cycleWeeks.includes(cycleWeek)) || wk.phases[0];
  const PC = phase.color;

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
      speak("Rest timer complete. Let's go.", voiceCoaching);
      showToast("⏱ Rest done — go!"); 
    }
    return () => clearTimeout(timerRef.current);
  }, [restActive, restTimer, voiceCoaching]);

  function startRest(s) { setRestTimer(s); setRestActive(true); }
  function stopRest() { setRestActive(false); setRestTimer(null); }
  function showToast(msg) { setToast(msg); clearTimeout(toastRef.current); toastRef.current=setTimeout(()=>setToast(null), 2500); }

  function logSet(exercise, weight, reps, note) {
    const k=`${todayKey()}__${exercise}`; const w=parseFloat(weight)||0;
    setLogs(prev=>({...prev,[k]:[...(prev[k]||[]),{weight:w,reps:parseInt(reps)||0,note,ts:Date.now()}]}));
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

  const day = DAYS.find(d=>d.id===activeDay);
  const allEx = [...(day?.exercises||[]), ...(customs[activeDay]||[])];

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

  const NAV_ITEMS = [
    { id: "log", icon: "📝", label: "LOG" },
    { id: "history", icon: "📚", label: "HISTORY" },
    { id: "progress", icon: "📈", label: "PROGRESS" },
    { id: "stretch", icon: "🧘", label: "RECOVER" },
    { id: "library", icon: "⚙️", label: "LIBRARY" }
  ];

  return (
    <div style={{minHeight:"100vh",background:"#000000",fontFamily:"'DM Sans',sans-serif",color:"#e0e8f0",paddingBottom:"120px"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@300;400;500&family=DM+Sans:wght@300;400;600&display=swap');
        *{box-sizing:border-box; -webkit-tap-highlight-color: transparent;} 
        input,select,textarea{outline:none;} button{cursor:pointer;}
        ::-webkit-scrollbar{width:0px;height:0px;}
        @keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pr{0%{transform:scale(1)}50%{transform:scale(1.03)}100%{transform:scale(1)}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}
        @keyframes glow{0%,100%{box-shadow:0 0 8px rgba(241,196,15,0.2)}50%{box-shadow:0 0 18px rgba(241,196,15,0.5)}}
        .toast{animation:fadein 0.2s ease;} .pr-banner{animation:pr 0.5s ease;}
        .rest-pulse{animation:pulse 1s infinite;}
        .peak-glow{animation:glow 2s infinite;}
        .ex-row:hover .del-btn{opacity:1!important;}
        .suggest-card:hover{border-color:rgba(90,240,180,0.35)!important;background:rgba(90,240,180,0.05)!important;}
        .equip-row:hover{background:#111111!important;}
        .joint-row:hover{background:#111111!important;}
        .stretch-row:hover{background:#111111!important;}
        .time-toggle{transition:all 0.2s ease;}
        .time-toggle:hover{transform:scale(1.05);}
        .bottom-nav-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%; background: transparent; border: none; color: #555; transition: all 0.2s; }
        .bottom-nav-btn.active { color: #fff; }
      `}</style>

      {/* HEADER (Sticky Glassmorphism) */}
      <div style={{position:"sticky",top:0,zIndex:100,background:"rgba(0,0,0,0.85)",backdropFilter:"blur(12px)",borderBottom:`1px solid ${PC}22`,padding:"1rem 1rem 0.6rem"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div style={{display:"flex",alignItems:"baseline",gap:"0.5rem"}}>
            <span style={{fontFamily:"Bebas Neue",fontSize:"1.8rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>LIFTS</span>
            <span style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:`${PC}44`,letterSpacing:"0.2em"}}>v5</span>
          </div>
          <div style={{display:"flex",gap:"0.4rem",alignItems:"center"}}>
            <button className="time-toggle" onClick={()=>setSessionTime(t=>t==="morning"?"evening":"morning")}
              style={{display:"flex",alignItems:"center",gap:"0.2rem",background:sessionTime==="morning"?"rgba(245,200,66,0.08)":"rgba(90,120,200,0.08)",border:`1px solid ${sessionTime==="morning"?"rgba(245,200,66,0.25)":"rgba(90,120,200,0.25)"}`,borderRadius:"100px",padding:"0.22rem 0.5rem",fontSize:"0.7rem",color:sessionTime==="morning"?"#f5c842":"#5a78c8"}}>
              {sessionTime==="morning"?"☀️":"🌙"}
              <span style={{fontFamily:"DM Mono",fontSize:"0.48rem",letterSpacing:"0.08em"}}>{sessionTime==="morning"?"AM":"PM"}</span>
            </button>
            <div onClick={()=>setShowPhase(!showPhase)} style={{display:"flex",alignItems:"center",gap:"0.3rem",background:`${PC}12`,border:`1px solid ${PC}30`,borderRadius:"100px",padding:"0.22rem 0.6rem",cursor:"pointer"}}>
              <span style={{fontSize:"0.75rem"}}>{phase.icon}</span>
              <span style={{fontFamily:"Bebas Neue",fontSize:"0.95rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>{phase.short} W{phase.weeks}</span>
            </div>
          </div>
        </div>

        {showPhase&&(
          <div style={{background:`${PC}09`,border:`1px solid ${PC}20`,borderRadius:"6px",padding:"0.8rem",marginTop:"0.75rem"}}>
            <div style={{fontFamily:"Bebas Neue",fontSize:"1.1rem",color:PC,letterSpacing:"0.05em",marginBottom:"0.25rem"}}>{phase.name}</div>
            <div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:`${PC}90`,marginBottom:"0.5rem"}}>{phase.description}</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.4rem",marginBottom:"0.5rem"}}>
              {[["Reps",phase.repRange],["Sets",phase.sets],["Rest",phase.rest],["Intensity",phase.intensity]].map(([l,v])=>(
                <div key={l} style={{background:"#050505",border:"1px solid #111",borderRadius:"4px",padding:"0.35rem 0.5rem"}}>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#444",letterSpacing:"0.15em"}}>{l}</div>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:PC}}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:`${PC}70`,fontStyle:"italic",padding:"0.4rem",background:"#050505",borderRadius:"4px",border:"1px solid #111"}}>"{phase.cue}"</div>
          </div>
        )}
      </div>

      {newPR&&(<div className="pr-banner" style={{margin:"0.8rem 1rem 0",padding:"0.6rem 0.8rem",background:`${PC}12`,border:`1px solid ${PC}40`,borderRadius:"6px",display:"flex",alignItems:"center",gap:"0.6rem"}}><span>🏆</span><div><div style={{fontFamily:"Bebas Neue",fontSize:"0.95rem",color:PC,letterSpacing:"0.05em",lineHeight:1}}>NEW PR</div><div style={{fontFamily:"DM Mono",fontSize:"0.58rem",color:`${PC}80`}}>{newPR.exercise} — {newPR.weight}lbs <span style={{color:"#444"}}>(was {newPR.prev})</span></div></div></div>)}

      {/* ══ LOG ══════════════════════════════════════════════════════════════ */}
      {view==="log"&&(
        <div style={{padding:"0.8rem 1rem 0", animation:"fadein 0.3s ease"}}>

          {/* ── WEEK 7: FULL REST ─────────────────────────────────────── */}
          {isRest ? (
            <div>
              <div style={{background:"linear-gradient(135deg,rgba(44,62,80,0.15),rgba(0,0,0,0))",border:"1px solid rgba(44,62,80,0.4)",borderRadius:"8px",padding:"1.5rem",marginBottom:"0.8rem",textAlign:"center"}}>
                <div style={{fontSize:"2.5rem",marginBottom:"0.5rem"}}>🧘</div>
                <div style={{fontFamily:"Bebas Neue",fontSize:"1.8rem",color:"#2C3E50",letterSpacing:"0.05em",lineHeight:1,marginBottom:"0.3rem"}}>FULL REST WEEK</div>
                <div style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#4a6a80",marginBottom:"1rem"}}>Supercompensation in progress. Trust the process.</div>
                <div style={{display:"grid",gap:"0.5rem",textAlign:"left"}}>
                  {[
                    {icon:"🚶",text:"Daily walks — 30–45 min easy pace"},
                    {icon:"😴",text:"Aggressive sleep: 8–9 hours minimum"},
                    {icon:"🚫",text:"No DOMS-inducing activity"},
                    {icon:"🦴",text:"Prehab replaces all lifting — do your joint work"},
                    {icon:"🌙",text:"Full evening stretch routine every night"},
                  ].map(r=>(
                    <div key={r.text} style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.5rem 0.8rem",background:"#050505",borderRadius:"6px",border:"1px solid #111"}}>
                      <span style={{fontSize:"0.95rem"}}>{r.icon}</span>
                      <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#6a8a90"}}>{r.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : isPeak ? (
            /* ── WEEK 8: PEAK / TEST ──────────────────────────────────── */
            <div>
              <div className="peak-glow" style={{background:"linear-gradient(135deg,rgba(241,196,15,0.1),rgba(0,0,0,0))",border:"1px solid rgba(241,196,15,0.3)",borderRadius:"8px",padding:"1.2rem",marginBottom:"1rem",textAlign:"center"}}>
                <div style={{fontSize:"2rem",marginBottom:"0.3rem"}}>🏆</div>
                <div style={{fontFamily:"Bebas Neue",fontSize:"1.5rem",color:"#F1C40F",letterSpacing:"0.05em",lineHeight:1,marginBottom:"0.2rem"}}>PEAK WEEK — PR ATTEMPTS</div>
                <div style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:"#a08a20",marginBottom:"0.5rem"}}>Fresh body from full rest. New PRs reset all baselines.</div>
              </div>

              {/* Day pills */}
              <div style={{display:"flex",gap:"0.4rem",overflowX:"auto",paddingBottom:"0.8rem",scrollbarWidth:"none"}}>
                {DAYS.filter(d=>["mon","wed","fri"].includes(d.id)).map(d=>{ const a=activeDay===d.id;
                  return(<button key={d.id} onClick={()=>{setActiveDay(d.id);setExpandedEx(null);}} style={{flexShrink:0,padding:"0.35rem 0.8rem",borderRadius:"100px",border:`1px solid ${a?"#F1C40F50":"#111"}`,background:a?"rgba(241,196,15,0.08)":"#050505",color:a?"#F1C40F":"#555",fontFamily:"Bebas Neue",fontSize:"1.1rem",letterSpacing:"0.05em"}}>{d.name}</button>);
                })}
              </div>

              {/* Peak session */}
              {PEAK_SESSIONS[activeDay] ? (
                <div style={{background:"#050505",border:"1px solid rgba(241,196,15,0.2)",borderRadius:"6px",overflow:"hidden",marginBottom:"0.6rem"}}>
                  <div style={{padding:"0.8rem 1rem",borderBottom:"1px solid rgba(241,196,15,0.15)"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.2rem"}}>
                      <span style={{fontFamily:"Bebas Neue",fontSize:"1.4rem",color:"#F1C40F",letterSpacing:"0.05em"}}>{PEAK_SESSIONS[activeDay].primaryLift}</span>
                      <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#a08a20"}}>REST: 5–6 MIN</span>
                    </div>
                    <div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#8a7a30"}}>{PEAK_SESSIONS[activeDay].goal}</div>
                  </div>
                  <div style={{padding:"0.8rem 1rem"}}>
                    <div style={{fontFamily:"DM Mono",fontSize:"0.48rem",color:"#555",letterSpacing:"0.15em",marginBottom:"0.4rem"}}>WARMUP RAMP</div>
                    <div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap",marginBottom:"0.8rem"}}>
                      {PEAK_SESSIONS[activeDay].warmupSets.map((s,i)=>(
                        <span key={i} style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#6a9880",background:"#0a1410",border:"1px solid #122018",borderRadius:"4px",padding:"0.15rem 0.4rem"}}>{s}</span>
                      ))}
                    </div>
                    <PeakLogArea exercise={PEAK_SESSIONS[activeDay].primaryLift} phase={phase} onLog={logSet} todaySets={todaySets(PEAK_SESSIONS[activeDay].primaryLift)} onDelete={deleteSet} logs={logs} prs={prs} />
                  </div>
                </div>
              ) : (
                <div style={{textAlign:"center",padding:"3rem",color:"#333",fontFamily:"DM Mono",fontSize:"0.75rem"}}>Recovery day — no session</div>
              )}
            </div>
          ) : (
            /* ── NORMAL WEEKS (1–6) ──────────────────────────────────── */
            <>
              {/* Day pills */}
              <div style={{display:"flex",gap:"0.4rem",overflowX:"auto",paddingBottom:"0.8rem",scrollbarWidth:"none"}}>
                {DAYS.map(d=>{ const a=activeDay===d.id; const bc=d.type==="intense"?PC:"#42a8e0";
                  return(<button key={d.id} onClick={()=>{setActiveDay(d.id);setExpandedEx(null);setShowBrowser(false);setShowSuggest(false);setShowJoints(false);vibrate(20);}} style={{flexShrink:0,padding:"0.35rem 0.8rem",borderRadius:"100px",border:`1px solid ${a?bc+"60":"#111"}`,background:a?`${bc}12`:"#050505",color:a?bc:"#555",fontFamily:"Bebas Neue",fontSize:"1.1rem",letterSpacing:"0.05em",transition:"all 0.2s"}}>{d.name}</button>);
                })}
              </div>

              {/* Info bar */}
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.8rem",padding:"0.5rem 0.8rem",background:"#050505",borderRadius:"6px",border:"1px solid #111"}}>
                <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:PC,letterSpacing:"0.1em"}}>{day.label}</span>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.56rem",color:"#444"}}>· {day.muscles.join(", ")}</span>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:"0.4rem"}}>
                  {todayVolume>0&&<span style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:`${PC}80`}}>{todayVolume.toLocaleString()}lbs</span>}
                  <span style={{fontFamily:"DM Mono",fontSize:"0.52rem",background:`${PC}15`,color:PC,borderRadius:"4px",padding:"0.1rem 0.4rem",letterSpacing:"0.1em"}}>{phase.short}</span>
                </div>
              </div>

              {/* Session note */}
              <textarea placeholder="Session notes…" value={notes[todayKey()]||""} onChange={e=>setNotes(p=>({...p,[todayKey()]:e.target.value}))} rows={1}
                style={{width:"100%",padding:"0.5rem 0.8rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",color:"#888",fontFamily:"DM Mono",fontSize:"0.65rem",resize:"none",marginBottom:"0.8rem"}}/>

              {/* HIIT circuit */}
              {isHIT&&day.type==="intense"&&(
                <div style={{background:"rgba(142,68,173,0.08)",border:"1px solid rgba(142,68,173,0.2)",borderRadius:"6px",padding:"0.8rem",marginBottom:"0.8rem"}}>
                  <div style={{fontFamily:"Bebas Neue",fontSize:"1.1rem",color:"#8E44AD",letterSpacing:"0.05em",marginBottom:"0.4rem"}}>🔥 DELOAD CIRCUIT</div>
                  {(HIIT_CIRCUITS[activeDay]||[]).map(m=>{
                    const cName = cleanExName(m);
                    const gUrl = getGifUrl(cName, gifMap);
                    return (
                      <div key={m} style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#888",padding:"0.2rem 0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span>· {m}</span>
                        {!m.startsWith("—") && <button onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}} style={{background:"none",border:"none",padding:0,fontSize:"1rem",cursor:"pointer"}}>📺</button>}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Power complex */}
              {isPwr&&POWER_COMPLEXES[activeDay]&&(
                <div style={{background:"rgba(231,76,60,0.08)",border:"1px solid rgba(231,76,60,0.2)",borderRadius:"6px",padding:"0.8rem",marginBottom:"0.8rem"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.4rem"}}>
                    <span style={{fontFamily:"Bebas Neue",fontSize:"1.1rem",color:"#E74C3C",letterSpacing:"0.05em"}}>{POWER_COMPLEXES[activeDay].name}</span>
                    <span style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#888"}}>{POWER_COMPLEXES[activeDay].sets}</span>
                  </div>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.62rem",color:"#b06060",marginBottom:"0.5rem"}}>{POWER_COMPLEXES[activeDay].load}</div>
                  {POWER_COMPLEXES[activeDay].steps.map((s,i)=>{
                    const cName = cleanExName(s);
                    const gUrl = getGifUrl(cName, gifMap);
                    return (
                      <div key={i} style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#888",padding:"0.2rem 0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span><span style={{color:"#444",marginRight:"0.4rem"}}>{i+1}.</span>{s}</span>
                        <button onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}} style={{background:"none",border:"none",padding:0,fontSize:"1rem",cursor:"pointer"}}>📺</button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Exercises */}
              <div style={{display:"flex",flexDirection:"column",gap:"0.5rem",marginBottom:"0.8rem"}}>
                {allEx.map(rawEx=>{
                  const ex=getPhaseEx(rawEx);
                  const gifUrl = getGifUrl(ex.name, gifMap);
                  if(ex.strDrop) return(
                    <div key={ex.name} style={{padding:"0.6rem 0.8rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",display:"flex",alignItems:"center",justifyContent:"space-between",opacity:0.4}}>
                      <span style={{fontFamily:"DM Mono",fontSize:"0.7rem",color:"#555"}}>{ex.name}</span>
                      <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444",background:"#000",border:"1px solid #222",borderRadius:"4px",padding:"0.1rem 0.4rem"}}>str: skip</span>
                    </div>
                  );
                  return(<ExCard key={ex.name} ex={ex} phase={phase} isOpen={expandedEx===ex.name}
                    onToggle={()=>{setExpandedEx(expandedEx===ex.name?null:ex.name); vibrate(20);}}
                    onLog={(w,r,n)=>logSet(ex.phaseSwap?ex.phaseSwap.name:ex.name,w,r,n)}
                    onDelete={deleteSet} todaySets={todaySets(ex.phaseSwap?ex.phaseSwap.name:ex.name)}
                    logs={logs} prs={prs} onRemoveCustom={ex.custom?()=>removeCustom(activeDay,ex.name):null}
                    onPlayGif={()=>{setImageFailed(false); setActiveGif({name:ex.name,url:gifUrl});}}/>);
                })}
              </div>

              {/* Core */}
              {day.core&&!isHIT&&(
                <div style={{background:"rgba(231,76,60,0.05)",border:"1px solid rgba(231,76,60,0.15)",borderRadius:"6px",padding:"0.8rem",marginBottom:"0.8rem"}}>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"rgba(231,76,60,0.6)",letterSpacing:"0.18em",marginBottom:"0.4rem"}}>{day.core.label} · {day.core.rounds} rounds · {day.core.rest} rest</div>
                  {day.core.moves.map(m=>{
                    const cName = cleanExName(m);
                    const gUrl = getGifUrl(cName, gifMap);
                    return (
                      <div key={m} style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#888",padding:"0.2rem 0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span>· {m}</span>
                        <button onClick={e=>{e.stopPropagation(); setImageFailed(false); setActiveGif({name:cName,url:gUrl});}} style={{background:"none",border:"none",padding:0,fontSize:"1rem",cursor:"pointer"}}>📺</button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action buttons */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:"0.5rem",marginBottom:"1.5rem"}}>
                <button onClick={()=>{setShowSuggest(!showSuggest);setShowBrowser(false);setShowJoints(false);}} style={{padding:"0.6rem 0",background:showSuggest?`${PC}15`:"#050505",border:`1px solid ${showSuggest?PC+"40":"#111"}`,borderRadius:"6px",color:showSuggest?PC:"#666",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.08em"}}>⚡ SUGGEST</button>
                <button onClick={()=>{setShowBrowser(!showBrowser);setShowSuggest(false);setShowJoints(false);}} style={{padding:"0.6rem 0",background:showBrowser?"rgba(180,160,255,0.15)":"#050505",border:`1px solid ${showBrowser?"rgba(180,160,255,0.4)":"#111"}`,borderRadius:"6px",color:showBrowser?"#b4a0ff":"#666",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.08em"}}>🏋️ ADD</button>
                <button onClick={()=>{setShowJoints(!showJoints);setShowSuggest(false);setShowBrowser(false);}} style={{padding:"0.6rem 0",background:showJoints?"rgba(41,128,185,0.15)":"#050505",border:`1px solid ${showJoints?"rgba(41,128,185,0.4)":"#111"}`,borderRadius:"6px",color:showJoints?"#5dade2":"#666",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.08em"}}>🦴 PREHAB</button>
              </div>

              {/* Drawers for actions... */}
              {showSuggest&&(
                <div style={{background:"#050505",border:`1px solid ${PC}22`,borderRadius:"6px",padding:"0.8rem",marginBottom:"1.5rem"}}>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:`${PC}66`,letterSpacing:"0.18em",marginBottom:"0.6rem"}}>FOR {day.muscles.join(" + ").toUpperCase()} · {phase.short} PHASE</div>
                  {getSuggestions(day.muscles).map(s=>(
                    <div key={s.name} className="suggest-card" onClick={()=>addCustom(activeDay,s.name)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.5rem 0.6rem",background:"#000",border:"1px solid #111",borderRadius:"4px",cursor:"pointer",transition:"all 0.15s",marginBottom:"0.4rem"}}>
                      <div><div style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#aaa"}}>{s.name}</div><div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444"}}>{s.zone} · {s.equipment}</div></div>
                      <span style={{color:"#555",fontSize:"0.9rem"}}>+</span>
                    </div>
                  ))}
                </div>
              )}

              {/* LA Fitness browser */}
              {showBrowser&&(
                <div style={{background:"#050505",border:"1px solid #111",borderRadius:"6px",overflow:"hidden",marginBottom:"1.5rem"}}>
                  <div style={{padding:"0.6rem 0.8rem",borderBottom:"1px solid #111",fontFamily:"DM Mono",fontSize:"0.55rem",color:"#5a4a80",letterSpacing:"0.18em"}}>LA FITNESS EQUIPMENT</div>
                  <div style={{display:"flex",gap:0,borderBottom:"1px solid #111",overflowX:"auto"}}>
                    {Object.entries(LA_ZONES).map(([z,zd])=>(<button key={z} onClick={()=>{setBrowserZone(z);setBrowserEq(null);}} style={{flexShrink:0,padding:"0.5rem 0.8rem",background:"transparent",border:"none",borderBottom:`2px solid ${browserZone===z?zd.color:"transparent"}`,color:browserZone===z?zd.color:"#444",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.08em",transition:"all 0.15s",marginBottom:"-1px"}}>{zd.icon} {z}</button>))}
                  </div>
                  <div style={{maxHeight:"300px",overflowY:"auto"}}>
                    {LA_ZONES[browserZone].equipment.map(eq=>(
                      <div key={eq.name}>
                        <div className="equip-row" onClick={()=>setBrowserEq(browserEq===eq.name?null:eq.name)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.6rem 0.8rem",borderBottom:"1px solid #0a0a0a",cursor:"pointer"}}>
                          <span style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#888"}}>{eq.name}</span>
                          <span style={{color:"#444",fontSize:"0.6rem",transform:browserEq===eq.name?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
                        </div>
                        {browserEq===eq.name&&(<div style={{background:"#000",borderBottom:"1px solid #111"}}>{eq.ex.map(n=>{ const has=allEx.some(e=>e.name===n); return(<div key={n} onClick={()=>!has&&addCustom(activeDay,n)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.4rem 1.2rem",borderBottom:"1px solid #050505",cursor:has?"default":"pointer",opacity:has?0.35:1}}><span style={{fontFamily:"DM Mono",fontSize:"0.7rem",color:has?"#444":"#aaa"}}>{n}</span><span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:has?"#222":"#555"}}>{has?"✓":"+"}</span></div>);})}</div>)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Joint / Prehab panel */}
              {showJoints&&(
                <div style={{background:"#050505",border:"1px solid rgba(41,128,185,0.25)",borderRadius:"6px",overflow:"hidden",marginBottom:"1.5rem"}}>
                  <div style={{padding:"0.6rem 0.8rem",borderBottom:"1px solid rgba(41,128,185,0.2)",fontFamily:"DM Mono",fontSize:"0.55rem",color:"#5dade2",letterSpacing:"0.18em",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span>🦴 JOINT & PREHAB · {day.name}</span>
                    {isPwr&&<span style={{fontSize:"0.5rem",color:"#444"}}>warmup only on power week</span>}
                  </div>
                  {visibleJoints.map(jk=>{
                    const j=JOINT_WORK[jk]; if(!j) return null;
                    const isExp=expandJoint===jk;
                    return(
                      <div key={jk}>
                        <div className="joint-row" onClick={()=>setExpandJoint(isExp?null:jk)} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.6rem 0.8rem",borderBottom:"1px solid #0a0a0a",cursor:"pointer"}}>
                          <div style={{display:"flex",alignItems:"center",gap:"0.5rem"}}>
                            <div style={{width:"4px",height:"16px",borderRadius:"2px",background:j.color}}/>
                            <span style={{fontFamily:"DM Mono",fontSize:"0.7rem",color:j.color,letterSpacing:"0.08em"}}>{j.label}</span>
                          </div>
                          <span style={{color:"#444",fontSize:"0.6rem",transform:isExp?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
                        </div>
                        {isExp&&(
                          <div style={{background:"#000",borderBottom:"1px solid #111"}}>
                            {j.exercises.map((e,i)=>{
                              const setsVal = typeof e.sets === "object" ? (e.sets[phase.id] || "—") : e.sets;
                              return(
                                <div key={e.name} style={{padding:"0.5rem 1.2rem",borderBottom:i<j.exercises.length-1?"1px solid #050505":"none"}}>
                                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.2rem"}}>
                                    <span style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#aaa"}}>{e.name}</span>
                                    <span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:setsVal==="Drop"?"#555":j.color}}>{setsVal}</span>
                                  </div>
                                  <div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#555"}}>{e.note}</div>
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
        <div style={{padding:"1rem", animation:"fadein 0.3s ease"}}>
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"1rem"}}>ALL SESSIONS</div>
          {Object.keys(grouped).length===0&&<div style={{textAlign:"center",color:"#333",fontFamily:"DM Mono",fontSize:"0.7rem",padding:"3rem 0"}}>No sessions logged yet</div>}
          {Object.entries(grouped).map(([date,exMap])=>(
            <div key={date} style={{marginBottom:"1.5rem"}}>
              <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",marginBottom:"0.5rem"}}>
                <span style={{fontFamily:"Bebas Neue",fontSize:"1.4rem",color:"#aaa",letterSpacing:"0.05em"}}>{fmtDate(date)}</span>
                <span style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:`#666`}}>{Object.entries(exMap).reduce((s,[,sets])=>s+sets.reduce((t,x)=>t+(x.weight*x.reps),0),0).toLocaleString()} lbs</span>
              </div>
              {notes[date]&&<div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#888",marginBottom:"0.5rem",padding:"0.4rem 0.6rem",background:"#050505",borderRadius:"4px",border:"1px solid #111"}}>📝 {notes[date]}</div>}
              {Object.entries(exMap).map(([ex,sets])=>(
                <div key={ex} style={{marginBottom:"0.5rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",overflow:"hidden"}}>
                  <div style={{padding:"0.4rem 0.8rem",borderBottom:"1px solid #0a0a0a",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#888"}}>{ex}</span>
                    {prs[ex]&&<span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444"}}>🏆{prs[ex]}lb</span>}
                  </div>
                  <div style={{padding:"0.3rem 0.8rem"}}>
                    {sets.map((s,i)=>(
                      <div key={i} className="ex-row" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.3rem 0",borderBottom:i<sets.length-1?"1px solid #000":"none"}}>
                        <span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#aaa"}}><span style={{color:"#444"}}>#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#555"}}> · {s.note}</span>}</span>
                        <button className="del-btn" onClick={()=>deleteSet(s.key,s.idx)} style={{opacity:0,background:"none",border:"none",color:"#662222",fontFamily:"DM Mono",fontSize:"0.6rem",padding:"0 0.2rem",transition:"opacity 0.15s"}}>✕</button>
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
        <div style={{padding:"1rem", animation:"fadein 0.3s ease"}}>
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"0.8rem"}}>PROGRESS TRACKER</div>
          <select value={progressEx} onChange={e=>setProgressEx(e.target.value)} style={{width:"100%",padding:"0.6rem 0.8rem",background:"#050505",border:"1px solid #111",color:"#aaa",borderRadius:"6px",fontFamily:"DM Mono",fontSize:"0.7rem",marginBottom:"1rem",appearance:"none"}}>
            {allExNames.map(n=><option key={n} value={n}>{n}</option>)}
          </select>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:"0.5rem",marginBottom:"1rem"}}>
            {[["BEST",prs[progressEx]?`${prs[progressEx]}lb`:"—"],["SESSIONS",pd.length],["TREND",pd.length>=2?(pd[pd.length-1][1]>=pd[0][1]?"↑ UP":"↓ DOWN"):"—"]].map(([l,v])=>(
              <div key={l} style={{background:"#050505",border:"1px solid #111",borderRadius:"6px",padding:"0.6rem",textAlign:"center"}}>
                <div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#555",letterSpacing:"0.15em",marginBottom:"0.2rem"}}>{l}</div>
                <div style={{fontFamily:"Bebas Neue",fontSize:"1.3rem",color:"#ccc",letterSpacing:"0.05em",lineHeight:1}}>{v}</div>
              </div>
            ))}
          </div>
          {pd.length===0?<div style={{textAlign:"center",color:"#333",fontFamily:"DM Mono",fontSize:"0.7rem",padding:"3rem 0"}}>No data for {progressEx} yet</div>:(
            <div style={{background:"#050505",border:"1px solid #111",borderRadius:"8px",padding:"1rem 0.8rem 0.8rem"}}>
              <svg width="100%" height="150" viewBox="0 0 300 150" style={{overflow:"visible"}}>
                {[0,.25,.5,.75,1].map(t=>(<line key={t} x1="0" y1={120-t*100} x2="300" y2={120-t*100} stroke="#111" strokeWidth="1"/>))}
                {pd.length>1&&(<polygon points={[...pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return`${x},${y}`; }),`${280+10},120`,`10,120`].join(" ")} fill={`rgba(255,255,255,0.03)`}/>)}
                {pd.length>1&&(<polyline points={pd.map(([,v],i)=>{ const x=(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return`${x},${y}`;}).join(" ")} fill="none" stroke="#666" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>)}
                {pd.map(([,v],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; const y=120-((v-pdMin)/(pdMax-pdMin||1))*100; return(<g key={i}><circle cx={x} cy={y} r="3.5" fill="#000" stroke="#888" strokeWidth="2"/><text x={x} y={y-8} textAnchor="middle" fill="#aaa" fontSize="8" fontFamily="DM Mono">{v}</text></g>);})}
                {pd.map(([d],i)=>{ const x=pd.length===1?150:(i/(pd.length-1))*280+10; return(<text key={i} x={x} y={140} textAnchor="middle" fill="#444" fontSize="8" fontFamily="DM Mono">{fmtDate(d)}</text>);})}
              </svg>
            </div>
          )}
          {Object.keys(prs).length>0&&(
            <div style={{marginTop:"1.5rem"}}>
              <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"0.6rem"}}>ALL PRs 🏆</div>
              {Object.entries(prs).sort((a,b)=>b[1]-a[1]).map(([ex,w])=>(
                <div key={ex} style={{display:"flex",justifyContent:"space-between",padding:"0.5rem 0.8rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",marginBottom:"0.3rem"}}>
                  <span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#888"}}>{ex}</span>
                  <span style={{fontFamily:"Bebas Neue",fontSize:"1rem",color:"#ccc",letterSpacing:"0.05em"}}>{w} lbs</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══ LIBRARY & WORKSPACES ═══════════════════════════════════════════ */}
      {view==="library"&&(
        <div style={{padding:"1rem", animation:"fadein 0.3s ease"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"1rem"}}>
            <div style={{fontFamily:"Bebas Neue",fontSize:"1.6rem",color:"#fff",letterSpacing:"0.05em"}}>WORKSPACE LIBRARY</div>
          </div>
          
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"0.6rem"}}>APP SETTINGS</div>
          <div style={{background:"#050505",border:"1px solid #111",borderRadius:"6px",padding:"0.8rem",marginBottom:"1.5rem",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{fontFamily:"DM Sans",fontSize:"0.85rem",color:"#aaa",marginBottom:"0.1rem"}}>Audio Coaching</div>
              <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#555"}}>Speaks rest timers and PRs aloud via device TTS</div>
            </div>
            <button onClick={()=>{
              setVoiceCoaching(!voiceCoaching);
              if(!voiceCoaching) speak("Audio coaching enabled. Let's get to work.", true);
            }} style={{background:voiceCoaching?"#27AE60":"#111",border:"none",borderRadius:"100px",width:"44px",height:"24px",position:"relative",transition:"all 0.2s"}}>
              <div style={{position:"absolute",top:"2px",left:voiceCoaching?"22px":"2px",width:"20px",height:"20px",background:"#fff",borderRadius:"50%",transition:"all 0.2s"}}/>
            </button>
          </div>

          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"0.6rem"}}>YOUR ROUTINES</div>
          {workspaces.map(w => (
            <div key={w.id} onClick={()=>setActiveWkId(w.id)} style={{background:"#050505",border:`1px solid ${w.id===activeWkId?"#27AE6050":"#111"}`,borderRadius:"6px",padding:"1rem",marginBottom:"0.6rem",cursor:"pointer",position:"relative",overflow:"hidden"}}>
              {w.id===activeWkId && <div style={{position:"absolute",left:0,top:0,bottom:0,width:"3px",background:"#27AE60"}}/>}
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.3rem"}}>
                <span style={{fontFamily:"DM Sans",fontSize:"0.9rem",color:w.id===activeWkId?"#27AE60":"#aaa",fontWeight:600}}>{w.name}</span>
                {w.id===activeWkId && <span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#27AE60",border:"1px solid #27AE6030",background:"#27AE6010",padding:"0.1rem 0.3rem",borderRadius:"4px"}}>ACTIVE</span>}
              </div>
              <div style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#666",marginBottom:"0.5rem"}}>{w.description}</div>
              <div style={{display:"flex",gap:"0.4rem"}}>
                <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444",background:"#000",border:"1px solid #111",padding:"0.15rem 0.4rem",borderRadius:"4px"}}>{w.days.length} Days</span>
                <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444",background:"#000",border:"1px solid #111",padding:"0.15rem 0.4rem",borderRadius:"4px"}}>{w.phases.length} Phases</span>
              </div>
            </div>
          ))}
          
          <div style={{display:"flex",gap:"0.5rem",marginTop:"0.5rem"}}>
            <button onClick={()=>{
              const clone = JSON.parse(JSON.stringify(wk));
              clone.id = "wk_" + Date.now();
              clone.name = clone.name + " (Copy)";
              setWorkspaces(prev => [...prev, clone]);
              setActiveWkId(clone.id);
              showToast("Workspace duplicated");
            }} style={{flex:1,padding:"0.6rem 0.2rem",background:"transparent",border:"1px solid #111",borderRadius:"6px",color:"#888",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.05em",transition:"all 0.15s"}}>⎘ CLONE</button>
            <button onClick={()=>{
              const fresh = JSON.parse(JSON.stringify(DEFAULT_WORKSPACE));
              fresh.id = "wk_" + Date.now();
              fresh.name = "New 8-Week Cycle";
              fresh.anchorWeek = getISOWeek();
              setWorkspaces(prev => [...prev, fresh]);
              setActiveWkId(fresh.id);
              showToast("New 8-Week Cycle started!");
            }} style={{flex:1,padding:"0.6rem 0.2rem",background:"transparent",border:"1px solid #111",borderRadius:"6px",color:"#888",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.05em",transition:"all 0.15s"}}>🔄 NEW CYCLE</button>
            <button onClick={()=>setShowImport(true)} style={{flex:1,padding:"0.6rem 0.2rem",background:"transparent",border:"1px dashed #333",borderRadius:"6px",color:"#666",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.05em",transition:"all 0.15s"}}>+ IMPORT</button>
          </div>

          {showImport && (
            <div style={{marginTop:"1rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",padding:"0.8rem"}}>
              <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#555",marginBottom:"0.5rem",letterSpacing:"0.15em"}}>PASTE WORKSPACE JSON</div>
              <textarea placeholder='{"id": "custom", "name": "...", "days": []}' value={importText} onChange={e=>setImportText(e.target.value)} rows={4} style={{width:"100%",background:"#000",border:"1px solid #222",borderRadius:"4px",color:"#888",fontFamily:"DM Mono",fontSize:"0.6rem",padding:"0.5rem",marginBottom:"0.5rem",resize:"none"}}/>
              {importError && <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#E74C3C",marginBottom:"0.5rem"}}>{importError}</div>}
              <div style={{display:"flex",gap:"0.5rem"}}>
                <button onClick={()=>{setShowImport(false);setImportError("");setImportText("");}} style={{flex:1,padding:"0.6rem",background:"#111",border:"none",borderRadius:"4px",color:"#888",fontFamily:"DM Mono",fontSize:"0.6rem"}}>CANCEL</button>
                <button onClick={()=>{
                  try {
                    const parsed = JSON.parse(importText);
                    if(!parsed.id || !parsed.days) throw new Error("Invalid workspace format");
                    setWorkspaces(prev => [...prev, parsed]);
                    setActiveWkId(parsed.id);
                    setShowImport(false);
                    setImportText("");
                    setImportError("");
                    showToast("Workspace imported!");
                  } catch(e) {
                    setImportError("Invalid JSON format. Check for missing quotes or brackets.");
                  }
                }} style={{flex:1,padding:"0.6rem",background:"#27AE6020",border:"1px solid #27AE6050",borderRadius:"4px",color:"#27AE60",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.1em"}}>IMPORT</button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ══ RECOVER (STRETCH & NUTRITION) ════════════════════════════════════ */}
      {view==="stretch"&&(
        <div style={{padding:"1rem",animation:"fadein 0.3s ease"}}>
          {/* NUTRITION SECTION */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"0.8rem"}}>
            <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em"}}>NUTRITION TIMING</div>
            <button className="time-toggle" onClick={()=>setSessionTime(t=>t==="morning"?"evening":"morning")}
              style={{display:"flex",alignItems:"center",gap:"0.25rem",background:sessionTime==="morning"?"rgba(245,200,66,0.08)":"rgba(90,120,200,0.08)",border:`1px solid ${sessionTime==="morning"?"rgba(245,200,66,0.25)":"rgba(90,120,200,0.25)"}`,borderRadius:"100px",padding:"0.25rem 0.5rem",fontSize:"0.75rem",color:sessionTime==="morning"?"#f5c842":"#5a78c8"}}>
              {sessionTime==="morning"?"☀️ Morning":"🌙 Evening"}
            </button>
          </div>
          {(()=>{
            const nd = NUTRITION_DATA[phase.id];
            return(
              <div style={{background:`${nd.color}08`,border:`1px solid ${nd.color}25`,borderRadius:"8px",padding:"1rem",marginBottom:"1.5rem",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",top:0,left:0,right:0,height:"3px",background:`linear-gradient(90deg,${nd.color},transparent)`}}/>
                <div style={{fontFamily:"Bebas Neue",fontSize:"1.3rem",color:nd.color,letterSpacing:"0.05em",marginBottom:"0.6rem"}}>{nd.phase}</div>
                <div style={{display:"grid",gap:"0.5rem"}}>
                  {[["DEFICIT",nd.deficit],["TRAINING DAYS",nd.trainingDays],[`PRE (${sessionTime.toUpperCase()})`,nd.preWorkout[sessionTime]],["POST",nd.postWorkout]].map(([l,v])=>(
                    <div key={l} style={{background:"#000",border:"1px solid #111",borderRadius:"4px",padding:"0.5rem 0.6rem"}}>
                      <div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:`${nd.color}55`,letterSpacing:"0.15em",marginBottom:"0.15rem"}}>{l}</div>
                      <div style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#aaa"}}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* STRETCHING SECTION */}
          <div style={{fontFamily:"DM Mono",fontSize:"0.52rem",color:"#555",letterSpacing:"0.2em",marginBottom:"0.8rem"}}>STRETCHING PROTOCOL</div>
          <div style={{display:"flex",gap:"0.4rem",overflowX:"auto",paddingBottom:"0.5rem",scrollbarWidth:"none",marginBottom:"0.6rem"}}>
            {[["warmup","🔥 WARMUP"],["post","🧊 POST"],["filler","🧘 FILLER"],["evening","🌙 EVENING"]].map(([k,l])=>(
              <button key={k} onClick={()=>setStretchCat(k)} style={{flexShrink:0,padding:"0.4rem 0.6rem",borderRadius:"100px",border:`1px solid ${stretchCat===k?"#27AE6040":"#111"}`,background:stretchCat===k?"rgba(39,174,96,0.08)":"#050505",color:stretchCat===k?"#27AE60":"#555",fontFamily:"DM Mono",fontSize:"0.6rem",letterSpacing:"0.06em"}}>{l}</button>
            ))}
          </div>

          {/* WARMUP */}
          {stretchCat==="warmup"&&(
            <div>
              <div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#444",letterSpacing:"0.15em",marginBottom:"0.5rem"}}>UNIVERSAL (ALL SESSIONS)</div>
              {STRETCH_DYNAMIC_WARMUP.universal.map(s=>(<StretchRow key={s.name} s={s}/>))}
            </div>
          )}

          {/* POST-SESSION */}
          {stretchCat==="post"&&(
            <div>
              <div style={{display:"flex",gap:"0.4rem",marginBottom:"0.8rem"}}>
                {[["push","Push"],["pull","Pull"],["legs","Legs"]].map(([k,l])=>(
                  <button key={k} onClick={()=>setActiveDay(k==="push"?"mon":k==="pull"?"wed":"fri")} style={{flex:1,padding:"0.4rem",borderRadius:"4px",border:`1px solid ${dayStretchType===k?"#27AE6030":"#111"}`,background:dayStretchType===k?"rgba(39,174,96,0.08)":"#050505",color:dayStretchType===k?"#27AE60":"#555",fontFamily:"DM Mono",fontSize:"0.6rem"}}>{l}</button>
                ))}
              </div>
              {STRETCH_POST_SESSION[dayStretchType]&&(
                <>
                  <div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#444",letterSpacing:"0.15em",marginBottom:"0.5rem"}}>{STRETCH_POST_SESSION[dayStretchType].label.toUpperCase()}</div>
                  {STRETCH_POST_SESSION[dayStretchType].stretches.map(s=>(<StretchRow key={s.name} s={s} showHold/>))}
                </>
              )}
            </div>
          )}

          {stretchCat==="filler"&&(<div>{STRETCH_FILLER.stretches.map(s=>(<StretchRow key={s.name} s={s} showHold/>))}</div>)}
          {stretchCat==="evening"&&(<div>{STRETCH_EVENING.stretches.map(s=>(<StretchRow key={s.name} s={s} showHold/>))}</div>)}
        </div>
      )}

      {/* ══ STICKY REST TIMER & BOTTOM NAV ═══════════════════════════════════ */}
      {restActive&&restTimer!==null&&(
        <div onClick={stopRest} className="rest-pulse" style={{position:"fixed",bottom:"80px",left:"50%",transform:"translateX(-50%)",display:"flex",alignItems:"center",gap:"0.6rem",background:"rgba(245,164,66,0.15)",border:"1px solid rgba(245,164,66,0.4)",borderRadius:"100px",padding:"0.5rem 1rem",cursor:"pointer",backdropFilter:"blur(8px)",zIndex:110}}>
          <span style={{fontFamily:"Bebas Neue",fontSize:"1.4rem",color:"#f5a442",letterSpacing:"0.05em",lineHeight:1}}>⏱ {Math.floor(restTimer/60)}:{String(restTimer%60).padStart(2,"0")}</span>
          <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#8a6428"}}>TAP TO SKIP</span>
        </div>
      )}

      {toast&&<div className="toast" style={{position:"fixed",top:"80px",left:"50%",transform:"translateX(-50%)",background:"#0a2015",border:"1px solid #27AE60",color:"#27AE60",fontFamily:"DM Mono",fontSize:"0.65rem",letterSpacing:"0.1em",padding:"0.5rem 1.2rem",borderRadius:"100px",zIndex:200,whiteSpace:"nowrap"}}>{toast}</div>}

      {/* BOTTOM NAVIGATION BAR */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,height:"65px",background:"rgba(5,5,5,0.9)",backdropFilter:"blur(12px)",borderTop:"1px solid #1a1a1a",display:"flex",justifyContent:"space-around",alignItems:"center",zIndex:100,paddingBottom:"env(safe-area-inset-bottom)"}}>
        {NAV_ITEMS.map(nav => (
          <button key={nav.id} onClick={()=>{setView(nav.id); vibrate(10);}} className={`bottom-nav-btn ${view===nav.id?"active":""}`}>
            <span style={{fontSize:"1.2rem",marginBottom:"0.1rem",opacity:view===nav.id?1:0.5}}>{nav.icon}</span>
            <span style={{fontFamily:"DM Mono",fontSize:"0.45rem",letterSpacing:"0.1em",color:view===nav.id?PC:"#555"}}>{nav.label}</span>
          </button>
        ))}
      </div>

      {/* GIF Modal */}
      {activeGif && (
        <div style={{position:"fixed",top:0,left:0,width:"100vw",height:"100vh",background:"rgba(0,0,0,0.85)",backdropFilter:"blur(5px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:10000,flexDirection:"column",padding:"1rem"}} onClick={() => setActiveGif(null)}>
          <div style={{color:"#FFF",fontFamily:"DM Mono",fontSize:"0.8rem",letterSpacing:"0.1em",marginBottom:"1rem",textTransform:"uppercase",textAlign:"center"}}>{activeGif.name}</div>
          
          {activeGif.url && !imageFailed ? (
            <img src={activeGif.url} alt={activeGif.name} onError={() => setImageFailed(true)} style={{width:"100%",maxWidth:"400px",borderRadius:"12px",border:"1px solid #333",marginBottom:"1rem"}} />
          ) : (
            <div style={{background:"#111",padding:"2rem",borderRadius:"12px",border:"1px solid #333",textAlign:"center",maxWidth:"400px",marginBottom:"1rem",width:"100%"}}>
              <div style={{fontSize:"2rem",marginBottom:"1rem"}}>🤷‍♂️</div>
              <div style={{color:"#aaa",fontFamily:"DM Sans",fontSize:"0.9rem"}}>No GIF found in the dataset for this exercise.</div>
            </div>
          )}

          <div style={{display:"flex",gap:"0.5rem",justifyContent:"center",width:"100%",maxWidth:"400px"}}>
            <a href={`https://www.google.com/search?q=${encodeURIComponent(activeGif.name + " exercise gif")}&tbm=isch`} target="_blank" rel="noreferrer" style={{flex:1,textAlign:"center",background:"#1e2a38",border:"1px solid #3498DB",color:"#3498DB",padding:"0.8rem",borderRadius:"8px",textDecoration:"none",fontFamily:"DM Mono",fontSize:"0.75rem",letterSpacing:"0.05em",fontWeight:600}} onClick={e=>e.stopPropagation()}>GOOGLE GIF</a>
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeGif.name + " exercise form")}`} target="_blank" rel="noreferrer" style={{flex:1,textAlign:"center",background:"#3a1c1c",border:"1px solid #E74C3C",color:"#E74C3C",padding:"0.8rem",borderRadius:"8px",textDecoration:"none",fontFamily:"DM Mono",fontSize:"0.75rem",letterSpacing:"0.05em",fontWeight:600}} onClick={e=>e.stopPropagation()}>YOUTUBE</a>
          </div>

          <div style={{color:"#888",fontFamily:"DM Mono",fontSize:"0.6rem",marginTop:"1.5rem",letterSpacing:"0.1em"}}>TAP ANYWHERE TO CLOSE</div>
        </div>
      )}
    </div>
  );
}

// ─── STRETCH ROW ──────────────────────────────────────────────────────────────
function StretchRow({ s, showHold }) {
  return(
    <div className="stretch-row" style={{padding:"0.5rem 0.6rem",background:"#050505",border:"1px solid #111",borderRadius:"6px",marginBottom:"0.4rem",transition:"background 0.1s"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:"0.2rem"}}>
        <span style={{fontFamily:"DM Sans",fontSize:"0.8rem",color:"#aaa"}}>{s.name}</span>
        <span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#27AE6080"}}>{showHold&&s.hold?s.hold:s.time||""}</span>
      </div>
      <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444",marginBottom:"0.15rem"}}>{s.target}</div>
      <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#666",fontStyle:"italic"}}>{s.how}</div>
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
      {pr&&<div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#a08a20",marginBottom:"0.5rem"}}>🏆 Current PR: {pr} lbs {todayMax>=pr&&todayMax>0?"— MATCHED! Go heavier!":""}</div>}
      {todaySets.length>0&&(<div style={{marginBottom:"0.6rem"}}>{todaySets.map((s,i)=>(<div key={i} className="ex-row" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.3rem 0",borderBottom:i<todaySets.length-1?"1px solid #000":"none"}}><span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#b8a060"}}><span style={{color:"#555"}}>#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#4a3a20"}}> · {s.note}</span>}</span><button className="del-btn" onClick={()=>onDelete(logKey,i)} style={{opacity:0,background:"none",border:"none",color:"#703030",fontFamily:"DM Mono",fontSize:"0.6rem",padding:"0 0.2rem",transition:"opacity 0.15s"}}>✕</button></div>))}</div>)}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.4rem",marginBottom:"0.4rem"}}>
        <input type="number" placeholder="Weight (lbs)" value={weight} onChange={e=>setWeight(e.target.value)} style={{padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #222",borderRadius:"4px",color:"#d4b840",fontFamily:"DM Mono",fontSize:"0.75rem"}}/>
        <input type="number" placeholder="×1–3" value={reps} onChange={e=>setReps(e.target.value)} style={{padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #222",borderRadius:"4px",color:"#d4b840",fontFamily:"DM Mono",fontSize:"0.75rem"}}/>
      </div>
      <input type="text" placeholder="Note (optional)" value={note} onChange={e=>setNote(e.target.value)} style={{width:"100%",padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #222",borderRadius:"4px",color:"#8a7a30",fontFamily:"DM Mono",fontSize:"0.65rem",marginBottom:"0.5rem"}}/>
      <button onClick={submit} style={{width:"100%",padding:"0.8rem",background:weight?"rgba(241,196,15,0.1)":"#050505",border:`1px solid ${weight?"rgba(241,196,15,0.3)":"#111"}`,borderRadius:"4px",color:weight?"#F1C40F":"#333",fontFamily:"DM Mono",fontSize:"0.65rem",letterSpacing:"0.14em",transition:"all 0.15s"}}>🏆 LOG PR ATTEMPT</button>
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
  function submit(){ if(!weight) return; onLog(weight,reps||0,note); setWeight(""); setReps(""); setNote(""); }
  return(
    <div style={{background:"#050505",borderRadius:"6px",border:`1px solid ${isOpen?PC+"30":"#111"}`,overflow:"hidden"}}>
      <div onClick={onToggle} style={{width:"100%",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.8rem",background:"transparent",cursor:"pointer",textAlign:"left"}}>
        <div style={{display:"flex",alignItems:"center",gap:"0.5rem",flexWrap:"wrap"}}>
          {ex.phaseSwap&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",background:"rgba(231,76,60,0.1)",color:"#E74C3C",border:"1px solid rgba(231,76,60,0.2)",borderRadius:"4px",padding:"0.1rem 0.4rem"}}>SWAP</span>}
          <span style={{fontFamily:"DM Sans",fontSize:"0.9rem",color:todaySets.length?"#ccc":"#aaa",fontWeight:600}}>{displayName}</span>
          {onPlayGif&&<button onClick={e=>{e.preventDefault(); e.stopPropagation(); onPlayGif();}} style={{background:"transparent",border:"none",padding:"0.5rem",margin:"-0.5rem",fontSize:"1.3rem",cursor:"pointer",position:"relative",zIndex:2}}>📺</button>}
          {ex.phaseSwap&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#444"}}>← {ex.name}</span>}
          {!ex.phaseSwap&&ex.ref&&ex.ref!=="—"&&<span style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#444"}}>ref:{ex.ref}</span>}
          {todaySets.length>0&&<span style={{fontFamily:"DM Mono",fontSize:"0.55rem",background:`${PC}15`,color:PC,border:`1px solid ${PC}30`,borderRadius:"4px",padding:"0.1rem 0.4rem"}}>{todaySets.length}s</span>}
          {pr&&todayMax>=pr&&todayMax>0&&<span style={{fontSize:"0.75rem"}}>🏆</span>}
          {ex.custom&&<span style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#5a4a80",border:"1px solid #2a2040",borderRadius:"4px",padding:"0.05rem 0.3rem"}}>+</span>}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"0.4rem"}}>
          {onRemoveCustom&&<span onClick={e=>{e.stopPropagation();onRemoveCustom();}} style={{color:"#502020",fontFamily:"DM Mono",fontSize:"0.65rem",padding:"0 0.3rem"}}>✕</span>}
          <span style={{color:`${PC}40`,fontSize:"0.65rem",transform:isOpen?"rotate(180deg)":"none",transition:"transform 0.2s"}}>▾</span>
        </div>
      </div>
      {!isOpen&&todaySets.length>0&&(<div style={{padding:"0 0.8rem 0.6rem",display:"flex",gap:"0.3rem",flexWrap:"wrap"}}>{todaySets.map((s,i)=><span key={i} style={{fontFamily:"DM Mono",fontSize:"0.6rem",color:"#888",background:"#000",border:"1px solid #111",borderRadius:"4px",padding:"0.15rem 0.4rem"}}>{s.weight}×{s.reps}</span>)}</div>)}
      {isOpen&&(
        <div style={{borderTop:`1px solid ${PC}15`,padding:"0.8rem"}}>
          <div style={{marginBottom:"0.6rem",padding:"0.4rem 0.6rem",background:`${PC}08`,borderRadius:"4px",border:`1px solid ${PC}20`}}>
            <div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:`${PC}70`,letterSpacing:"0.12em",marginBottom:"0.15rem"}}>{phase.short} · {phase.repRange} reps · rest {phase.restSecs}s</div>
            {ex.phaseSwap&&<div style={{fontFamily:"DM Sans",fontSize:"0.7rem",color:`${PC}70`,fontStyle:"italic"}}>{ex.phaseSwap.cue}</div>}
          </div>
          {lastSets&&(<div style={{marginBottom:"0.6rem",padding:"0.4rem 0.6rem",background:"#000",borderRadius:"4px",border:"1px solid #111"}}><div style={{fontFamily:"DM Mono",fontSize:"0.5rem",color:"#444",letterSpacing:"0.15em",marginBottom:"0.2rem"}}>LAST SESSION</div><div style={{display:"flex",gap:"0.4rem",flexWrap:"wrap"}}>{lastSets.map((s,i)=><span key={i} style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#888"}}>{s.weight}×{s.reps}</span>)}</div></div>)}
          {pr&&<div style={{fontFamily:"DM Mono",fontSize:"0.55rem",color:"#27AE60",marginBottom:"0.4rem"}}>🏆 PR: {pr} lbs</div>}
          {todaySets.length>0&&(<div style={{marginBottom:"0.6rem"}}>{todaySets.map((s,i)=>(<div key={i} className="ex-row" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0.3rem 0",borderBottom:i<todaySets.length-1?"1px solid #000":"none"}}><span style={{fontFamily:"DM Mono",fontSize:"0.65rem",color:"#aaa"}}><span style={{color:"#444"}}>#{i+1}</span> {s.weight}lb × {s.reps}{s.note&&<span style={{color:"#555"}}> · {s.note}</span>}</span><button className="del-btn" onClick={()=>onDelete(logKey,i)} style={{opacity:0,background:"none",border:"none",color:"#703030",fontFamily:"DM Mono",fontSize:"0.6rem",padding:"0 0.2rem",transition:"opacity 0.15s"}}>✕</button></div>))}</div>)}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.4rem",marginBottom:"0.4rem"}}>
            <input type="number" placeholder={`Weight (lbs)`} value={weight} onChange={e=>setWeight(e.target.value)} style={{padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #111",borderRadius:"4px",color:"#aaa",fontFamily:"DM Mono",fontSize:"0.75rem"}}/>
            <input type="number" placeholder={phase.repsHint} value={reps} onChange={e=>setReps(e.target.value)} style={{padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #111",borderRadius:"4px",color:"#aaa",fontFamily:"DM Mono",fontSize:"0.75rem"}}/>
          </div>
          <input type="text" placeholder="Note (optional)" value={note} onChange={e=>setNote(e.target.value)} style={{width:"100%",padding:"0.6rem 0.8rem",background:"#000",border:"1px solid #111",borderRadius:"4px",color:"#888",fontFamily:"DM Mono",fontSize:"0.65rem",marginBottom:"0.6rem"}}/>
          <button onClick={submit} style={{width:"100%",padding:"0.8rem",background:weight?`${PC}15`:"#000",border:`1px solid ${weight?PC+"30":"#111"}`,borderRadius:"4px",color:weight?PC:"#333",fontFamily:"DM Mono",fontSize:"0.65rem",letterSpacing:"0.14em",transition:"all 0.15s"}}>+ LOG SET</button>
        </div>
      )}
    </div>
  );
}
