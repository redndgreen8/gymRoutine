const fs = require('fs');

const phases = [
  { id:"hyp",  weeks:"HYP",  cycleWeeks:[0,1], name:"HYPERTROPHY",   short:"HYP",  color:"#27AE60", repRange:"8–10",  sets:"3–4",       rest:"2 min",   restSecs:120, intensity:"~70% 1RM",           repsHint:"×10",  cue:"Controlled tempo. Feel the muscle. 2s down, 1s squeeze.",              description:"Volume week. Chase the pump. Add reps before adding weight.", icon:"📈" },
  { id:"str",  weeks:"STR",  cycleWeeks:[2,3], name:"STRENGTH",       short:"STR",  color:"#E67E22", repRange:"3–5",   sets:"4–5",       rest:"3–4 min", restSecs:240, intensity:"85–92% 1RM",         repsHint:"×4",   cue:"Brace hard. Drive through the floor. Every rep max intent.",           description:"Heavy compounds only. Machines and isolation drop out.", icon:"💪" },
  { id:"pwr",  weeks:"PWR",  cycleWeeks:[4],   name:"POWER",          short:"PWR",  color:"#E74C3C", repRange:"2–4",   sets:"4–6",       rest:"3–4 min", restSecs:210, intensity:"70–75% explosive",   repsHint:"×3",   cue:"FAST off the floor. Triple extension. Bar speed is the metric.",       description:"Barbell complexes only. No machines. No isolation. Speed is the load.", icon:"⚡" },
  { id:"hit",  weeks:"HIT",  cycleWeeks:[5],   name:"HIIT / DELOAD",  short:"HIT",  color:"#8E44AD", repRange:"15–20", sets:"2–3 circuits", rest:"30–45s", restSecs:40, intensity:"50–55% 1RM",       repsHint:"×15",  cue:"Keep moving. Minimal rest. Flush the muscles. Recover.",              description:"Circuits, conditioning. Drop volume 40%. Joint work becomes the main focus.", icon:"🔥" },
  { id:"rst",  weeks:"REST", cycleWeeks:[6],   name:"FULL REST",      short:"REST", color:"#2C3E50", repRange:"—",     sets:"—",         rest:"—",       restSecs:0,   intensity:"Light work only",     repsHint:"—",    cue:"Let the body supercompensate. Sleep 8–9 hours. Daily walks and easy swimming only.", description:"Prehab replaces heavy lifting. Log light work and cardio only.", icon:"🧘" },
  { id:"peak", weeks:"PEAK", cycleWeeks:[7],   name:"PEAK / TEST",    short:"PEAK", color:"#F1C40F", repRange:"1–3RM", sets:"3 sessions",rest:"5–6 min", restSecs:360, intensity:"Near-max — PR attempts", repsHint:"×1–3",cue:"Fresh body from full rest. Hit heavy singles. These numbers reset your next cycle.", description:"3 sessions only (Mon/Wed/Fri). One primary lift per session. PR attempts.", icon:"🏆" }
];

const templateWorkspace = {
  id: "wk_template_" + Date.now(),
  name: "Complete 5-Day Split",
  description: "A complete template matching the new default structure.",
  anchorWeek: 10,
  currentPhaseId: "hyp",
  phaseWeek: 10,
  phases: phases,
  days: [
    {
      id: "mon", name: "MON", label: "Push", type: "intense", muscles: ["chest", "shoulders", "triceps"],
      exercises: [
        { name: "Bench Press", ref: "135lbs", sets: 3 },
        { name: "Overhead Press", ref: "95lbs", sets: 3 }
      ]
    },
    {
      id: "tue", name: "TUE", label: "Filler / Cardio (Opt)", type: "filler", muscles: ["core", "cardio"],
      exercises: []
    },
    {
      id: "wed", name: "WED", label: "Pull", type: "intense", muscles: ["back", "biceps"],
      exercises: [
        { name: "Deadlift", ref: "225lbs", sets: 3 },
        { name: "Lat Pulldown", ref: "120lbs", sets: 3 }
      ]
    },
    {
      id: "thu", name: "THU", label: "Filler / Cardio (Opt)", type: "filler", muscles: ["core", "cardio"],
      exercises: []
    },
    {
      id: "fri", name: "FRI", label: "Legs", type: "intense", muscles: ["quads", "hamstrings", "glutes"],
      exercises: [
        { name: "Squat", ref: "185lbs", sets: 4 },
        { name: "Leg Press", ref: "200lbs", sets: 3 }
      ]
    }
  ]
};

fs.writeFileSync('public/template_workspace.json', JSON.stringify(templateWorkspace, null, 2));

const fakeLogs = {};
const fakePrs = {};

const today = new Date();
for (let i = 28; i >= 0; i -= 7) {
  const d = new Date(today);
  d.setDate(d.getDate() - i);
  const dateStr = d.toISOString().split("T")[0];
  
  const benchWeight = 100 + ((28 - i) / 7) * 5; 
  fakeLogs[`${dateStr}__Bench Press`] = [
    { weight: benchWeight, reps: 8, note: "Felt good", ts: Date.now(), phaseId: "hyp" },
    { weight: benchWeight, reps: 8, note: "", ts: Date.now(), phaseId: "hyp" },
    { weight: benchWeight, reps: 7, note: "Failure", ts: Date.now(), phaseId: "hyp" }
  ];
  fakePrs["Bench Press"] = benchWeight;

  const squatWeight = 135 + ((28 - i) / 7) * 10;
  fakeLogs[`${dateStr}__Squat`] = [
    { weight: squatWeight, reps: 5, note: "", ts: Date.now(), phaseId: "hyp" },
    { weight: squatWeight, reps: 5, note: "", ts: Date.now(), phaseId: "hyp" }
  ];
  fakePrs["Squat"] = squatWeight;
}

const fullBackup = {
  exportedAt: new Date().toISOString(),
  workspaces: [templateWorkspace],
  logs: fakeLogs,
  prs: fakePrs,
  notes: { "Bench Press": "Focus on chest stretch", "Squat": "Keep chest up" }
};

fs.writeFileSync('public/simulated_backup.json', JSON.stringify(fullBackup, null, 2));
console.log("Regenerated");
