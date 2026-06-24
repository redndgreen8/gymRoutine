// ─── PERIODIZATION ────────────────────────────────────────────────────────────
// Phase library — all available regimes. cycleWeeks kept for history-badge legacy fallback only.
export const PHASES = [
  { id:"hyp",  weeks:"HYP",  cycleWeeks:[0,1], name:"HYPERTROPHY",   short:"HYP",  color:"#27AE60", repRange:"8–10",  sets:"3–4",       rest:"2 min",   restSecs:120, intensity:"~70% 1RM",           repsHint:"×10",  cue:"Controlled tempo. Feel the muscle. 2s down, 1s squeeze.",              description:"Volume week. Chase the pump. Add reps before adding weight.", icon:"📈" },
  { id:"str",  weeks:"STR",  cycleWeeks:[2,3], name:"STRENGTH",       short:"STR",  color:"#E67E22", repRange:"3–5",   sets:"4–5",       rest:"3–4 min", restSecs:240, intensity:"85–92% 1RM",         repsHint:"×4",   cue:"Brace hard. Drive through the floor. Every rep max intent.",           description:"Heavy compounds only. Machines and isolation drop out.", icon:"💪" },
  { id:"pwr",  weeks:"PWR",  cycleWeeks:[4],   name:"POWER",          short:"PWR",  color:"#E74C3C", repRange:"2–4",   sets:"4–6",       rest:"3–4 min", restSecs:210, intensity:"70–75% explosive",   repsHint:"×3",   cue:"FAST off the floor. Triple extension. Bar speed is the metric.",       description:"Barbell complexes only. No machines. No isolation. Speed is the load.", icon:"⚡" },
  { id:"hit",  weeks:"HIT",  cycleWeeks:[5],   name:"HIIT / DELOAD",  short:"HIT",  color:"#8E44AD", repRange:"15–20", sets:"2–3 circuits", rest:"30–45s", restSecs:40, intensity:"50–55% 1RM",       repsHint:"×15",  cue:"Keep moving. Minimal rest. Flush the muscles. Recover.",              description:"Circuits, conditioning. Drop volume 40%. Joint work becomes the main focus.", icon:"🔥" },
  { id:"rst",  weeks:"REST", cycleWeeks:[6],   name:"FULL REST",      short:"REST", color:"#2C3E50", repRange:"—",     sets:"—",         rest:"—",       restSecs:0,   intensity:"Light work only",     repsHint:"—",    cue:"Let the body supercompensate. Sleep 8–9 hours. Daily walks and easy swimming only.", description:"Prehab replaces heavy lifting. Log light work and cardio only.", icon:"🧘" },
  { id:"peak", weeks:"PEAK", cycleWeeks:[7],   name:"PEAK / TEST",    short:"PEAK", color:"#F1C40F", repRange:"1–3RM", sets:"3 sessions",rest:"5–6 min", restSecs:360, intensity:"Near-max — PR attempts", repsHint:"×1–3",cue:"Fresh body from full rest. Hit heavy singles. These numbers reset your next cycle.", description:"3 sessions only (Mon/Wed/Fri). One primary lift per session. PR attempts.", icon:"🏆" },
];

export const PEAK_SESSIONS = {
  mon: { primaryLift:"Bench Press", goal:"Work to heavy single or 3RM", warmupSets:["bar×10","95×5","115×3","135×2","145×1"], ref:"PR attempt" },
  wed: { primaryLift:"Deadlift", goal:"Work to heavy single or 3RM", warmupSets:["135×5","185×3","205×2","225×1"], ref:"PR attempt" },
  fri: { primaryLift:"Squat", goal:"Work to heavy single or 3RM", warmupSets:["bar×10","95×5","135×3","155×2","165×1"], ref:"PR attempt" },
};

// ─── JOINT & PREHAB DATA ──────────────────────────────────────────────────────
export const JOINT_WORK = {
  all_warmup: {
    label: "Universal Warmup", color: "#2980B9",
    exercises: [
      { name:"Chin Tucks", sets:{ hyp:"2×10", str:"2×10", pwr:"2×10", hit:"2×10", rst:"2×10", peak:"2×10" }, note:"Posture reset before any session" },
      { name:"Wrist Circles", sets:{ hyp:"2×10", str:"2×10", pwr:"2×10", hit:"2×10", rst:"2×10", peak:"2×10" }, note:"Both directions" },
      { name:"Band External Rotation",sets:{ hyp:"2×20", str:"2×20", pwr:"2×20", hit:"2×20", rst:"—", peak:"2×15" }, note:"Elbow at 90°, rotate out. Every push day." },
      { name:"TKE Band", sets:{ hyp:"2×15", str:"2×15", pwr:"—", hit:"2×15", rst:"—", peak:"2×15" }, note:"Each leg. Trains VMO, protects knee" },
    ]
  },
  wrists: {
    label: "Wrists & Forearms", color: "#1ABC9C",
    exercises: [
      { name:"Barbell Wrist Curl", sets:{ hyp:"3×15 @20–30", str:"3×12 @25", pwr:"Drop", hit:"2×20 light" }, note:"Seated, forearms on bench. Light 20–30 lbs" },
      { name:"Reverse Wrist Curl", sets:{ hyp:"3×15 @20", str:"3×12 @20", pwr:"Drop", hit:"2×20 light" }, note:"Pronated grip. Balances flexor dominance" },
      { name:"Behind-Back Barbell Hold", sets:{ hyp:"3×45s @95", str:"3×45s @115", pwr:"3×30s @95", hit:"2×30s" }, note:"Static grip @95–115 lbs. Deadlift carryover" },
      { name:"Barbell Finger Roll", sets:{ hyp:"3×12", str:"3×10", pwr:"via complex", hit:"2×15" }, note:"Bar rolls to fingertips, rolls back" },
    ], days: ["mon","wed"], phases: ["hyp","str","hit"]
  },
  neck: {
    label: "Neck", color: "#3498DB",
    exercises: [
      { name:"Plate Neck Flexion", sets:{ hyp:"3×15 @5–10", str:"3×15 @10", pwr:"Isometrics only", hit:"3×15 BW" }, note:"5–10 lb plate on forehead, chin to chest" },
      { name:"Plate Neck Extension", sets:{ hyp:"3×15 @5", str:"3×15 @8", pwr:"Isometrics only", hit:"3×15 BW" }, note:"Face down on bench, plate on back of head" },
      { name:"Lateral Neck Flexion", sets:{ hyp:"3×12/side", str:"3×12/side", pwr:"Isometrics only", hit:"3×12 BW" }, note:"Each side. Plate on side of head" },
      { name:"Isometric Neck Hold", sets:{ hyp:"5×10s", str:"5×10s", pwr:"5×10s", hit:"5×10s" }, note:"Each direction (front/back/sides). No equipment" },
    ], days: ["mon","wed","fri"], phases: ["hyp","str","hit"]
  },
  knees: {
    label: "Knees & VMO", color: "#E67E22",
    exercises: [
      { name:"Spanish Squat", sets:{ hyp:"3×20", str:"3×20", pwr:"Drop", hit:"3×20" }, note:"Band around rack. Full quad range, decompresses joint" },
      { name:"TKE Band", sets:{ hyp:"3×15/leg", str:"3×15/leg", pwr:"Drop", hit:"3×15/leg" }, note:"Last 15° of extension = VMO" },
      { name:"Eccentric Step-Down",sets:{ hyp:"3×10/leg", str:"3×10/leg", pwr:"Drop", hit:"3×10/leg" }, note:"Each leg, 3s lowering. Patellar tendon builder" },
      { name:"Copenhagen Plank", sets:{ hyp:"3×20s/side", str:"3×20s/side", pwr:"Drop", hit:"3×20s" }, note:"Each side. Protects knee from valgus under load" },
      { name:"Tibialis Raise", sets:{ hyp:"3×20", str:"3×20", pwr:"Drop", hit:"3×20" }, note:"Back to wall, raise toes. Balances calf-shin ratio" },
    ], days: ["fri","thu"], phases: ["hyp","str","hit"]
  },
  rotator_cuff: {
    label: "Rotator Cuff & Shoulder", color: "#9B59B6",
    exercises: [
      { name:"Band External Rotation", sets:{ hyp:"3×20", str:"3×20", pwr:"3×20", hit:"3×20" }, note:"Elbow at 90°. Do before every pressing session" },
      { name:"Face Pull", sets:{ hyp:"3×20 @30–40", str:"3×20 @40", pwr:"3×15 @30", hit:"2×20" }, note:"Cable at head height, 30–40 lbs. Staple, not optional" },
      { name:"Prone Y-T-W Raises", sets:{ hyp:"3×12 @5–10", str:"3×12 @8", pwr:"Drop", hit:"2×10" }, note:"Incline bench, 5–10 lb DBs each letter" },
      { name:"Serratus Push-Up Plus", sets:{ hyp:"3×15", str:"3×15", pwr:"3×10", hit:"2×15" }, note:"End of push-up, protract scapula hard. Anti-impingement" },
      { name:"Side-Lying External Rotation",sets:{ hyp:"3×15", str:"3×15", pwr:"Drop", hit:"2×15" }, note:"DB 5–8 lbs. Small movement, enormous protective value" },
    ], days: ["mon","wed"], phases: ["hyp","str","hit"]
  },
  elbows: {
    label: "Elbows & Forearms", color: "#E74C3C",
    exercises: [
      { name:"Reverse Barbell Curl", sets:{ hyp:"3×12 @25–30", str:"3×10 @30", pwr:"2×10 @25", hit:"2×15 @20" }, note:"Trains brachialis under elbow stability" },
      { name:"Eccentric Barbell Curl", sets:{ hyp:"3×8 @50", str:"3×6 @55", pwr:"Drop", hit:"2×8" }, note:"4s lowering. Tendon adaptation." },
      { name:"Supination/Pronation DB", sets:{ hyp:"3×15/arm", str:"3×15/arm", pwr:"3×15/arm", hit:"2×15" }, note:"Hold DB vertically, rotate forearm fully each way" },
    ], days: ["wed"], phases: ["hyp","str","hit"]
  },
  lower_back: {
    label: "Lower Back & Spine", color: "#27AE60",
    exercises: [
      { name:"McGill Bird Dog", sets:{ hyp:"3×10/side", str:"3×10/side", pwr:"3×10/side", hit:"3×10/side" }, note:"Spine stability before any hinge" },
      { name:"McGill Modified Curl-Up",sets:{ hyp:"3×10", str:"3×10", pwr:"3×10", hit:"3×10" }, note:"Elbows to mat, one knee bent. NOT a crunch" },
      { name:"McGill Side Plank", sets:{ hyp:"3×30s/side", str:"3×30s/side", pwr:"3×30s/side", hit:"3×30s/side" }, note:"Lateral spine stability" },
      { name:"Reverse Hyperextension",sets:{ hyp:"3×15", str:"3×15", pwr:"Drop", hit:"3×15" }, note:"Hips at bench edge, legs hang and raise. Decompresses lumbar" },
      { name:"Pallof Press", sets:{ hyp:"3×12", str:"3×12", pwr:"Drop", hit:"3×12" }, note:"Cable at belly height, resist rotation. Anti-rotation strength" },
      { name:"Suitcase Carry", sets:{ hyp:"3×20 steps", str:"3×20 steps", pwr:"Drop", hit:"3×20 steps" }, note:"Each side, 40–50 lb DB. Lateral spine stability" },
    ], days: ["wed","thu"], phases: ["hyp","str","hit"]
  },
  hips: {
    label: "Hip Flexors & Groin", color: "#F39C12",
    exercises: [
      { name:"Banded Hip Flexion", sets:{ hyp:"3×15/leg", str:"3×15/leg", pwr:"Drop", hit:"3×15/leg" }, note:"Band at ankle, drive knee to 90°. Active psoas" },
      { name:"Cossack Squat", sets:{ hyp:"3×10/side", str:"3×10/side", pwr:"Drop", hit:"3×10/side" }, note:"Best single hip mobility under load exercise" },
      { name:"Adductor Squeeze", sets:{ hyp:"3×20s", str:"3×20s", pwr:"Drop", hit:"3×20s" }, note:"Ball/roller between knees. Isometric" },
      { name:"Hip 90/90 Stretch", sets:{ hyp:"2×60s/side", str:"2×60s/side", pwr:"Drop", hit:"2×60s/side" }, note:"Daily if possible" },
      { name:"Pigeon Pose", sets:{ hyp:"2×60s/side", str:"2×60s/side", pwr:"Drop", hit:"2×60s/side" }, note:"Each side before leg day" },
    ], days: ["fri","thu"], phases: ["hyp","str","hit"]
  },
};

export const DAY_JOINTS = {
  mon: ["all_warmup","rotator_cuff","wrists","neck"],
  tue: ["all_warmup","knees","hips"],
  wed: ["all_warmup","lower_back","wrists","elbows","neck"],
  thu: ["all_warmup","lower_back","knees","hips"],
  fri: ["all_warmup","knees","hips","neck"],
};

// ─── NUTRITION DATA ───────────────────────────────────────────────────────────
export const NUTRITION_DATA = {
  hyp: { phase:"Hypertrophy (Wk 1–2)", color:"#27AE60", deficit:"+100–150 kcal on training days (net weekly deficit)", trainingDays:"High protein + moderate carbs around sessions", fillerDays:"Low carb · protein + fats + vegetables", preWorkout:{ morning:"25–30g protein only", evening:"Carbs + protein 90min before" }, postWorkout:"40–50g protein · 60–80g carbs within 30 min", tip:"Carb cycle: high on Wed/Fri (heavy sessions), low on Tue/Thu/Sat/Sun" },
  str: { phase:"Strength (Wk 3–4)", color:"#E67E22", deficit:"Maintenance or very slight deficit (never cut hard)", trainingDays:"Maintenance calories — need fuel for heavy lifts", fillerDays:"Slight deficit · low carb", preWorkout:{ morning:"Full meal — carbs + protein 90 min before", evening:"Full pre-workout meal — carbs + protein 90 min" }, postWorkout:"40g protein + fast carbs within 45 min", tip:"Heavy lifts demand fuel — do not undereat on training days" },
  pwr: { phase:"Power (Wk 5)", color:"#E74C3C", deficit:"Maintenance — complexes are metabolically costly", trainingDays:"Maintenance — do not undereat this week", fillerDays:"Slight deficit", preWorkout:{ morning:"High carbs 90 min before — complexes demand it", evening:"High carbs 90 min before — complexes demand it" }, postWorkout:"40g protein + carbs immediately after complex", tip:"Complexes burn more than you think — eat to perform" },
  hit: { phase:"HIIT / Deload (Wk 6)", color:"#8E44AD", deficit:"Largest deficit of the cycle (400–500 kcal)", trainingDays:"Low carb · keep insulin low — light lifts", fillerDays:"Very low carb · protein + fats only", preWorkout:{ morning:"Fasted morning cardio or light snack", evening:"Light snack or fasted" }, postWorkout:"25–30g protein · no carbs needed for light sessions", tip:"This is where fat loss accelerates — lean into the deficit" },
  rst: { phase:"Full Rest (Wk 7)", color:"#2C3E50", deficit:"Maintenance — let the body rebuild fully", trainingDays:"N/A — no training this week", fillerDays:"N/A", preWorkout:{ morning:"N/A", evening:"N/A" }, postWorkout:"N/A — focus on sleep and overall intake", tip:"Diet break resets metabolism. Eat at maintenance. Sleep 8–9 hours." },
  peak:{ phase:"Peak / Test (Wk 8)", color:"#F1C40F", deficit:"Maintenance — diet break resets metabolism", trainingDays:"Maintenance — need to perform for PR attempts", fillerDays:"N/A (3 sessions only)", preWorkout:{ morning:"Full carbs + protein 2 hrs before PR session", evening:"Full carbs + protein 2 hrs before PR session" }, postWorkout:"Normal full meal — celebrate the numbers", tip:"Full glycogen stores for max output. This is what you trained for." },
};

export const NUTRITION_RULES = [
  { icon:"☀️", label:"Morning sessions", text:"Protein only (25–30g) beforehand, no carbs. Large meal immediately after." },
  { icon:"🌙", label:"Evening sessions", text:"Carbs + protein 90 min before. Small protein hit after. Casein before bed." },
  { icon:"🏋️", label:"Heavy sessions", text:"Align Wed deadlift, Fri squat to evening — CNS peaks 5–6pm." },
  { icon:"🔥", label:"Fasted cardio", text:"Tue/Thu mornings max fat oxidation — keep under 50 min to avoid cortisol spike." },
  { icon:"🫃", label:"Belly fat", text:"Manage cortisol (sleep 7–9 hrs, no fasted training over 50 min) and insulin (low carb on rest/filler days)." },
];

// ─── STRETCHING DATA ──────────────────────────────────────────────────────────
export const STRETCH_DYNAMIC_WARMUP = {
  universal: [
    { name:"Neck Rolls", target:"Cervical spine", how:"Slow semi-circles, chin to chest each side. Never full rotation under load.", time:"10 reps" },
    { name:"Arm Circles", target:"Shoulder girdle", how:"10 forward, 10 backward, progressively increasing range each rep.", time:"20 reps" },
    { name:"Cat-Cow", target:"Thoracic / lumbar", how:"On all fours. Exhale into flexion (round), inhale into extension (arch). 10 slow reps.", time:"10 reps" },
    { name:"Hip Circles", target:"Hip capsule", how:"Hands on hips, 10 large circles each direction. Progressively wider range.", time:"20 reps" },
    { name:"Leg Swings (fwd/back)", target:"Hip flexor / ham", how:"Hold something for balance. 10 swings each leg, increasing range. Keep pelvis neutral.", time:"10 each" },
    { name:"Leg Swings (lateral)", target:"Hip abductor / add", how:"Side-to-side swings. 10 each leg. Let the momentum carry — don't force range.", time:"10 each" },
    { name:"Ankle Circles", target:"Ankle joint", how:"10 circles each direction, each ankle. Critical before squats.", time:"20 each" },
    { name:"BW Squat to Stand", target:"Full lower chain", how:"Feet shoulder-width, fingers on toes, drive knees out, stand. 10 slow reps.", time:"10 reps" },
  ],
  push: [
    { name:"Wall Slides", target:"Serratus / low trap", how:"Back flat against wall. Arms in goalpost shape. Slide up and back. 10 reps.", time:"10 reps" },
    { name:"Doorway Chest Stretch", target:"Pec major/minor", how:"Arm at 90° on doorframe, lean gently forward. 20 seconds each side. Pulse slightly.", time:"20s each" },
    { name:"Band Pull-Apart", target:"Rear delts / rhomb", how:"Arms straight, band at chest height. Pull apart to T position. 15 reps.", time:"15 reps" },
  ],
  pull: [
    { name:"Thoracic Rotation", target:"Thoracic spine", how:"All fours. Thread one arm under body as far as possible. 8 reps each side.", time:"8 each" },
    { name:"Wrist Flexor Stretch", target:"Wrist / forearm", how:"Arm out, palm up. Pull fingers back gently. 20 seconds.", time:"20s each" },
    { name:"Wrist Extensor Stretch", target:"Wrist / forearm", how:"Arm out, palm down. Pull fingers back toward body. 20 seconds.", time:"20s each" },
  ],
  legs: [
    { name:"Hip 90/90", target:"Hip capsule", how:"Sit on floor, both legs bent at 90°. Hold 30 seconds each side. Sit tall.", time:"30s each" },
    { name:"Couch Stretch", target:"Hip flexor / quad", how:"One knee on floor, foot forward. Drive hip forward and squeeze glute. 30s each side.", time:"30s each" },
    { name:"Ankle Dorsiflexion", target:"Gastrocnemius", how:"Knee-to-wall. Drive knee forward over toe. 10 reps each, 3s hold at end.", time:"10 each" },
    { name:"Cossack Squat", target:"Adductors / hips", how:"Wide stance, shift weight to one side and squat. Hold 3s. 5 each side.", time:"5 each" },
  ],
};

export const STRETCH_POST_SESSION = {
  push: { label:"After Push Day (10–12 min)", stretches:[
    { name:"Doorway Chest Stretch", target:"Pec major/minor", how:"Stand in doorframe, arm at 90°. Lean forward gently. Alternate arms.", hold:"45–60s each" },
    { name:"Cross-Body Shoulder", target:"Posterior capsule", how:"Pull one arm across chest. Use other forearm as a lever, not the hand.", hold:"45s each" },
    { name:"Tricep Overhead Stretch", target:"Tricep / lat", how:"Arm behind head, elbow pointing up. Gentle downward pressure.", hold:"45s each" },
    { name:"Sleeper Stretch", target:"Rotator cuff", how:"Lie on side. Arm at 90°. Gently press wrist toward floor.", hold:"45s each", phases:"Hyp + Str" },
    { name:"Prone Thoracic Ext", target:"Thoracic / pecs", how:"Face down, prop on elbows (sphinx). Let chest sink toward floor.", hold:"60s" },
    { name:"Wrist Flexor Stretch", target:"Wrist / forearm", how:"Arm out, palm up. Pull fingers back. Hold, then gently pulse.", hold:"45s each" },
  ]},
  pull: { label:"After Pull Day (10–12 min)", stretches:[
    { name:"Child's Pose (wide)", target:"Lats / thoracic", how:"Arms extended forward, sit hips back to heels. Breathe into lower back.", hold:"60s" },
    { name:"Lat Hang", target:"Lats / shoulder", how:"Dead hang from pull-up bar, straight arms. Let everything decompress.", hold:"30–45s" },
    { name:"Bicep Wall Stretch", target:"Bicep / ant shoulder", how:"Hand on wall behind you, thumb down. Rotate body away slowly.", hold:"45s each" },
    { name:"Forearm Flexor Stretch", target:"Wrist / forearm", how:"Arm out, palm up. Pull fingers back gently.", hold:"45s each" },
    { name:"Forearm Extensor Stretch", target:"Wrist / forearm", how:"Arm out, palm down. Pull fingers back toward body.", hold:"45s each" },
    { name:"Cat-Cow (post-session)", target:"Thoracic / lumbar", how:"10 slow reps. Exhale into flexion, inhale into extension. No rush.", hold:"10 reps" },
  ]},
  legs: { label:"After Leg Day (10–12 min)", stretches:[
    { name:"Couch Stretch (extended)", target:"Hip flexor / quad", how:"Longer hold. Drive hip forward, squeeze glute, hold deep.", hold:"60s each" },
    { name:"Pigeon Pose", target:"Glute / piriformis", how:"Front leg at 90°, back leg extended. Fold forward over front shin.", hold:"60s each" },
    { name:"Standing Hamstring", target:"Hamstrings", how:"Foot on bench, hinge from the HIP, not the lower back. Spine neutral.", hold:"45–60s each" },
    { name:"Figure-Four", target:"Hip external rotators", how:"On back. Cross ankle over opposite knee. Pull both toward chest.", hold:"60s each" },
    { name:"Seated Calf Stretch", target:"Gastroc / soleus", how:"Legs straight, towel around foot, pull toes toward you.", hold:"45s each" },
    { name:"Hip 90/90 (extended)", target:"Hip capsule", how:"Deeper position. Hold for the full 60s and breathe into it.", hold:"60s each" },
    { name:"Deep Squat Hold", target:"Ankles / hips / thoracic", how:"Feet hip-width. Hold something for balance. Elbows drive knees out.", hold:"3×30s" },
  ]},
};

export const STRETCH_FILLER = {
  label:"Filler Day (Tue/Thu) — 15–20 min", description:"Dedicated flexibility day. Light training load = more energy available. Fastest beginner gains.",
  stretches:[
    { name:"Thread-the-Needle", target:"Thoracic rotation", how:"All fours. Thread one arm under body as far as possible. Hold, return.", hold:"45s each" },
    { name:"Lizard Pose", target:"Hip flexor / groin", how:"Deep lunge, back knee down. Elbow toward floor inside front foot.", hold:"60s each" },
    { name:"Supine Hamstring", target:"Hamstrings", how:"On back. Loop towel around foot. Leg straight toward ceiling.", hold:"60s each" },
    { name:"Supine Spinal Twist", target:"Lower back / IT band", how:"On back. One knee across body. Both shoulders stay flat.", hold:"45s each" },
    { name:"Chest Opener (foam roller)", target:"Thoracic / pecs", how:"Roller along spine. Arms out to sides. Let gravity open chest.", hold:"60s" },
    { name:"Neck Side Bend", target:"Cervical spine", how:"Ear toward shoulder. Very gentle — no overpressure, no pulling.", hold:"30s each" },
  ]
};

export const STRETCH_EVENING = {
  label:"Evening / Pre-Bed (10 min daily)", description:"Body temp elevated all day. Pre-sleep stretching improves sleep quality. Pick 5–6 and rotate.",
  stretches:[
    { name:"Supine Figure-Four", target:"Glute / piriformis", how:"On back. Cross ankle over knee, pull toward chest.", hold:"60s each" },
    { name:"Legs Up the Wall", target:"Lower body / nervous sys", how:"Legs vertical against a wall. Deeply restorative.", hold:"3–5 min" },
    { name:"Child's Pose", target:"Lats / lumbar / hips", how:"Broad base, arms forward, breathe into lower back.", hold:"60s" },
    { name:"90/90 Hip Stretch", target:"Hip capsule", how:"Both legs bent at 90° on floor. Breathe into the hips. No forcing.", hold:"60s each" },
    { name:"Doorway Chest Opener", target:"Anterior shoulder / pec", how:"Very gentle at this time of night. 30s each side, no lean.", hold:"30s each" },
    { name:"Neck Isometric Holds", target:"Cervical stabilisers", how:"Palm against forehead/sides. Resist gently. 5 seconds each dir.", hold:"5s × 4 dir" },
  ]
};

export const STRETCH_PHASE_MATRIX = [
  { phase:"Wk 1–2 Hyp", pre:"Full dynamic warmup (8–10 min)", post:"Full post-session (10–12 min)", filler:"Full filler session (15–20 min)", evening:"5–6 stretches — hips + chest", priority:"High", color:"#27AE60" },
  { phase:"Wk 3–4 Str", pre:"Dynamic warmup non-negotiable", post:"Full post-session (10–12 min)", filler:"Full session + extra hip/ankle", evening:"Sleeper stretch daily for shoulders", priority:"Critical", color:"#E67E22" },
  { phase:"Wk 5 Pwr", pre:"Extended dynamic +5 min extra", post:"Full protocol + thoracic focus", filler:"Full session", evening:"Hip flexors and thoracic daily", priority:"Critical", color:"#E74C3C" },
  { phase:"Wk 6 HIIT", pre:"Standard warmup", post:"Post-session = primary focus", filler:"Extend to 25–30 min", evening:"Full routine — energy available", priority:"High", color:"#8E44AD" },
  { phase:"Wk 7 Rest", pre:"N/A", post:"N/A", filler:"20–30 min dedicated mobility daily", evening:"Full routine every single night", priority:"Highest", color:"#2C3E50" },
  { phase:"Wk 8 Peak", pre:"Conservative warmup only", post:"Light stretch only — recovery", filler:"N/A (3 sessions only)", evening:"Legs up the wall + light hip work", priority:"Low", color:"#F1C40F" },
];

export const POWER_SUBS = {
  "Deadlift": { name:"Power Clean", cue:"Pull from floor, shrug violently, catch in quarter-squat. Reset each rep." },
  "Barbell Row": { name:"Pendlay Row", cue:"Dead-stop each rep from floor. Explosive pull, controlled lower." },
  "Squat": { name:"Clean & Jerk", cue:"Full clean to front rack, push-jerk overhead. Control the descent." },
  "Romanian Deadlift": { name:"Snatch Pull", cue:"Bar stays close. Explosive hip extension. Shrug at top." },
  "Bench Press": { name:"Push Press", cue:"Dip and drive from legs. Lock out overhead. Lower controlled." },
  "Shoulder Press": { name:"Power Jerk", cue:"Dip, drive, drop under bar. Catch overhead arms locked." },
  "Hack Squat": { name:"Front Squat", cue:"Clean grip or crossed arms. Elbows high, chest up." },
  "Incline Bench Press":{ name:"Incline Push Press", cue:"Slight dip, drive DBs overhead explosively. Control down." },
};

export const POWER_COMPLEXES = {
  wed: { name:"Pull Complex", sets:"4 rounds · 3 min rest", steps:["Deadlift ×3","Barbell Row ×5","Barbell Shrug ×8","Barbell Curl ×8"], load:"95–115 lbs · row governs weight" },
  mon: { name:"Push Complex", sets:"4 rounds · 3 min rest", steps:["Clean to Front Rack","Push Press ×3","Behind-Neck Press ×3","Good Morning ×5"], load:"65–75 lbs · overhead governs weight" },
  fri: { name:"Leg Complex", sets:"4 rounds · 4 min rest", steps:["Power Clean ×3","Front Squat ×3","Push Press ×3","RDL ×5"], load:"95–105 lbs · bar never leaves hands" },
};

export const HIIT_CIRCUITS = {
  mon: ["Push-Up ×20","DB Shoulder Press ×15","Tricep Pushdown ×15","Cable Fly ×15","Dips AMRAP","— Rest 30s, repeat 3×"],
  tue: ["Stair Master 10 min","Rowing Machine 10 min","Assault Bike 5 min","Mobility 10 min"],
  wed: ["Pendlay Row ×15","Lat Pulldown ×15","Cable Curl ×15","Face Pull ×20","Hammer Curl ×15","— Rest 30s, repeat 3×"],
  thu: ["Swimming 20 min","Stair Master intervals 15 min","Full joint & prehab circuit"],
  fri: ["Box Jump ×10","Goblet Squat ×15","Leg Press ×20","Leg Curl ×15","Calf Raise ×25","— Rest 30s, repeat 3×"],
};

export const MUSCLE_SUGGESTIONS = {
  chest: [{ name:"Cable Crossover Fly",zone:"Cables",equipment:"Cable Crossover" },{ name:"Pec Deck Fly",zone:"Machines",equipment:"Pec Deck" },{ name:"Pause Bench",zone:"Free Weights",equipment:"Flat Bench" },{ name:"Decline Bench",zone:"Free Weights",equipment:"Decline Bench" }],
  shoulders:[{ name:"DB Lateral Raise",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Cable Face Pull",zone:"Cables",equipment:"Cable High" },{ name:"Reverse Pec Deck",zone:"Machines",equipment:"Pec Deck" },{ name:"Machine Lateral Raise",zone:"Machines",equipment:"Lateral Machine" }],
  triceps: [{ name:"Rope Pushdown",zone:"Cables",equipment:"Tricep Station" },{ name:"Overhead Tricep Ext",zone:"Cables",equipment:"Tricep Station" },{ name:"EZ Skull Crusher",zone:"Free Weights",equipment:"EZ Bar" },{ name:"Dips",zone:"Free Weights",equipment:"Dip Station" }],
  back: [{ name:"Seated Cable Row",zone:"Cables",equipment:"Cable Row" },{ name:"Close-Grip Pulldown",zone:"Cables",equipment:"Lat Pulldown" },{ name:"Single-Arm DB Row",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Rack Pull",zone:"Free Weights",equipment:"Deadlift Platform" }],
  biceps: [{ name:"Preacher Curl",zone:"Free Weights",equipment:"Preacher Bench" },{ name:"Cable Curl",zone:"Cables",equipment:"Cable Low" },{ name:"DB Incline Curl",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Reverse Curl",zone:"Free Weights",equipment:"EZ Bar" }],
  quads: [{ name:"Leg Press",zone:"Machines",equipment:"Leg Press" },{ name:"DB Lunge",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Front Squat",zone:"Free Weights",equipment:"Squat Rack" },{ name:"Single-Leg Extension",zone:"Machines",equipment:"Leg Extension" }],
  hamstrings:[{ name:"Lying Leg Curl",zone:"Machines",equipment:"Leg Curl Lying" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"DB RDL",zone:"Free Weights",equipment:"Dumbbells" },{ name:"Good Morning",zone:"Free Weights",equipment:"Squat Rack" }],
  glutes: [{ name:"Smith Hip Thrust",zone:"Machines",equipment:"Smith Machine" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"High-Foot Leg Press",zone:"Machines",equipment:"Leg Press" }],
  calves: [{ name:"Seated Calf Raise",zone:"Machines",equipment:"Calf Machine" },{ name:"Single-Leg Calf Raise",zone:"Machines",equipment:"Calf Machine" }],
  cardio: [{ name:"Rowing Machine",zone:"Cardio",equipment:"Rowing" },{ name:"Assault Bike",zone:"Cardio",equipment:"Assault Bike" },{ name:"Ski Erg",zone:"Cardio",equipment:"Ski Erg" }],
  "posterior chain":[{ name:"Machine Hyperextension",zone:"Machines",equipment:"Back Extension" },{ name:"Cable Pull-Through",zone:"Cables",equipment:"Cable Low" },{ name:"Seated Leg Curl",zone:"Machines",equipment:"Leg Curl" }],
  mobility: [{ name:"Hip Adductor",zone:"Machines",equipment:"Hip Adductor" },{ name:"Hip Abductor",zone:"Machines",equipment:"Hip Abductor" }],
  "rear delts":[{ name:"Reverse Pec Deck",zone:"Machines",equipment:"Pec Deck" },{ name:"Cable Face Pull",zone:"Cables",equipment:"Cable High" },{ name:"DB Rear Delt Fly",zone:"Free Weights",equipment:"Dumbbells" }],
};

export const LA_ZONES = {
  "Free Weights":{ icon:"🏋️", color:"#f5a442", equipment:[
    { name:"Barbell – Flat Bench", ex:["Bench Press","Close-Grip Bench","Pause Bench","Push Press"] },
    { name:"Barbell – Incline Bench", ex:["Incline Bench Press","Incline Push Press"] },
    { name:"Barbell – Squat Rack", ex:["Squat","Front Squat","Box Squat","Good Morning","Overhead Press","Power Snatch"] },
    { name:"Barbell – Deadlift Platform",ex:["Deadlift","Power Clean","Snatch Pull","Romanian Deadlift","Rack Pull","Clean & Jerk","Pendlay Row"] },
    { name:"EZ Curl Bar", ex:["EZ Bar Curl","EZ Bar Skull Crusher","Reverse Curl"] },
    { name:"Dumbbells", ex:["DB Curl","DB Hammer Curl","DB Shoulder Press","DB Lateral Raise","DB Fly","DB Row","DB RDL","DB Lunge","DB Goblet Squat","DB Incline Curl","Concentration Curl"] },
    { name:"Preacher Curl Bench", ex:["Preacher Curl","EZ Bar Preacher Curl"] },
    { name:"Hyperextension Bench", ex:["Hyperextension","Weighted Hyperextension","Nordic Curl"] },
    { name:"Dip / Chin-Up Station", ex:["Dips","Chin-Ups","Pull-Ups","Hanging Leg Raise","Box Jump"] },
  ]},
  "Cable Machines":{ icon:"🔗", color:"#5af0b4", equipment:[
    { name:"Lat Pulldown", ex:["Lat Pulldown","Wide-Grip Pulldown","Close-Grip Pulldown","Front Pulldown"] },
    { name:"Seated Cable Row",ex:["Seated Cable Row","Wide-Grip Row","V-Bar Row"] },
    { name:"Cable High Tower",ex:["Cable Fly (high-low)","Cable Face Pull","Cable Overhead Tricep"] },
    { name:"Cable Low Tower", ex:["Cable Curl","Cable Fly (low-high)","Cable Pull-Through","Cable Crunch"] },
    { name:"Cable Crossover", ex:["Cable Crossover Fly","Cable Chest Press","Cable Front Raise"] },
    { name:"Tricep Station", ex:["Tricep Pushdown","Rope Pushdown","Overhead Tricep Extension","Reverse Pushdown"] },
  ]},
  "Machines":{ icon:"⚙️", color:"#b4a0ff", equipment:[
    { name:"Chest Press", ex:["Machine Chest Press","Machine Incline Press"] },
    { name:"Pec Deck", ex:["Pec Deck Fly","Reverse Pec Deck"] },
    { name:"Shoulder Press", ex:["Machine Shoulder Press"] },
    { name:"Lateral Raise", ex:["Machine Lateral Raise"] },
    { name:"Leg Press", ex:["Leg Press","Single-Leg Press","High-Foot Leg Press","Narrow Leg Press"] },
    { name:"Leg Extension", ex:["Leg Extension","Single-Leg Extension"] },
    { name:"Leg Curl (Seated)", ex:["Seated Leg Curl"] },
    { name:"Leg Curl (Lying)", ex:["Lying Leg Curl"] },
    { name:"Hip Adductor", ex:["Hip Adductor"] },
    { name:"Hip Abductor", ex:["Hip Abductor"] },
    { name:"Calf Raise Machine",ex:["Seated Calf Raise","Standing Calf Raise","Single-Leg Calf Raise"] },
    { name:"Hack Squat Machine",ex:["Hack Squat","Narrow Hack Squat"] },
    { name:"Smith Machine", ex:["Smith Squat","Smith Bench","Smith RDL","Smith Hip Thrust","Smith Shrug"] },
    { name:"High Row Machine", ex:["High Row","Single-Arm High Row"] },
    { name:"Assisted Dip/Pull", ex:["Assisted Dip","Assisted Pull-Up","Dip Machine"] },
    { name:"Shrug Machine", ex:["Shrug Machine"] },
    { name:"Back Extension", ex:["Machine Hyperextension"] },
  ]},
  "Cardio":{ icon:"🏃", color:"#f5426c", equipment:[
    { name:"Treadmill", ex:["Treadmill Run","Incline Walk","Sprint Intervals"] },
    { name:"Stair Master", ex:["Stair Master","Stair Master Intervals"] },
    { name:"Rowing Machine", ex:["Steady State Row","Rowing Intervals"] },
    { name:"Swimming Pool", ex:["Swimming","Lap Swimming"] },
    { name:"Assault Bike", ex:["Assault Bike","Assault Bike Intervals"] },
    { name:"Ski Erg", ex:["Ski Erg","Ski Erg Intervals"] },
  ]},
};

export const DEFAULT_DAYS = [
  { id:"mon", name:"MON", label:"Push", type:"intense", muscles:["chest","shoulders","triceps"],
    exercises:[
      {name:"Bench Press", ref:"105/125lbs", sets:3},
      {name:"Incline Bench Press",ref:"65/30db", sets:3},
      {name:"Shoulder Press", ref:"55/20db", sets:3},
      {name:"Triceps Pushdown", ref:"27.5–42.5", sets:3},
      {name:"Dip Machine", ref:"45lbs", sets:3},
      {name:"Flyes Machine", ref:"70/20db", sets:3},
    ]
  },
  { id:"tue", name:"TUE", label:"Filler / Cardio", type:"filler", muscles:["cardio","mobility"],
    exercises:[
      {name:"Swimming", ref:"20–40 min",sets:1},
      {name:"Stair Master", ref:"20–30 min",sets:1},
      {name:"Hip Adductor", ref:"150lbs", sets:2},
      {name:"Hip Abductor", ref:"160lbs", sets:2},
      {name:"Calf Raise", ref:"50/55", sets:3},
    ],
    core:{label:"Core B",rounds:4,rest:"45s",moves:["Hollow Body Hold 30s","Dead Bugs ×20","Supermans ×15","V-Ups ×12","Plank Jacks ×20"]}
  },
  { id:"wed", name:"WED", label:"Pull", type:"intense", muscles:["back","biceps","rear delts"],
    exercises:[
      {name:"Deadlift", ref:"185lbs", sets:3},
      {name:"Lat Pulldown", ref:"70/85/100",sets:3},
      {name:"Barbell Row", ref:"35/42.5", sets:3},
      {name:"High Row Machine", ref:"70/85", sets:3},
      {name:"Front Pull Down", ref:"60lbs", sets:3},
      {name:"EZ Bar Curl", ref:"40/50/60", sets:3},
      {name:"Hammer Curl", ref:"22/25", sets:2},
      {name:"Shrug Machine", ref:"—", sets:3},
    ]
  },
  { id:"thu", name:"THU", label:"Filler / Cardio", type:"filler", muscles:["cardio","posterior chain"],
    exercises:[
      {name:"Swimming", ref:"20–40 min",sets:1},
      {name:"Stair Master", ref:"20–30 min",sets:1},
      {name:"Hyperextension",ref:"25lbs", sets:3},
      {name:"Leg Curl", ref:"80lbs", sets:3},
      {name:"Calf Raise", ref:"50/55", sets:3},
    ],
    core:{label:"Core A",rounds:4,rest:"45s",moves:["Plank 45s","Bicycle Crunches ×20","Russian Twists ×30","Leg Raises ×15","Mountain Climbers 30s"]}
  },
  { id:"fri", name:"FRI", label:"Legs", type:"intense", muscles:["quads","hamstrings","glutes","calves"],
    exercises:[
      {name:"Squat", ref:"135/145",sets:4},
      {name:"Romanian Deadlift",ref:"135/145",sets:3},
      {name:"Hack Squat", ref:"50/70", sets:3},
      {name:"Leg Extension", ref:"50lbs", sets:3},
      {name:"Leg Curl", ref:"80lbs", sets:3},
      {name:"Hip Adductor", ref:"150", sets:2},
      {name:"Hip Abductor", ref:"160", sets:2},
      {name:"Calf Raise", ref:"50/55", sets:4},
    ]
  },
];

export const DEFAULT_DAYS_3DAY = [
  { id:"mon", name:"MON", label:"Push", type:"intense", muscles:["chest","shoulders","triceps"],
    exercises:[
      {name:"Bench Press",       ref:"105/125lbs", sets:4},
      {name:"Incline Bench Press",ref:"65/30db",   sets:3},
      {name:"Shoulder Press",    ref:"55/20db",    sets:3},
      {name:"Triceps Pushdown",  ref:"27.5–42.5",  sets:3},
      {name:"Dip Machine",       ref:"45lbs",      sets:3},
      {name:"Flyes Machine",     ref:"70/20db",    sets:3},
    ]
  },
  { id:"wed", name:"WED", label:"Pull", type:"intense", muscles:["back","biceps","rear delts"],
    exercises:[
      {name:"Deadlift",       ref:"185lbs",    sets:3},
      {name:"Lat Pulldown",   ref:"70/85/100", sets:3},
      {name:"Barbell Row",    ref:"35/42.5",   sets:3},
      {name:"High Row Machine",ref:"70/85",    sets:3},
      {name:"Front Pull Down",ref:"60lbs",     sets:3},
      {name:"EZ Bar Curl",    ref:"40/50/60",  sets:3},
      {name:"Hammer Curl",    ref:"22/25",     sets:2},
      {name:"Shrug Machine",  ref:"—",         sets:3},
    ]
  },
  { id:"fri", name:"FRI", label:"Legs", type:"intense", muscles:["quads","hamstrings","glutes","calves"],
    exercises:[
      {name:"Squat",             ref:"135/145", sets:4},
      {name:"Romanian Deadlift", ref:"135/145", sets:3},
      {name:"Hack Squat",        ref:"50/70",   sets:3},
      {name:"Leg Extension",     ref:"50lbs",   sets:3},
      {name:"Leg Curl",          ref:"80lbs",   sets:3},
      {name:"Hip Adductor",      ref:"150",     sets:2},
      {name:"Hip Abductor",      ref:"160",     sets:2},
      {name:"Calf Raise",        ref:"50/55",   sets:4},
    ]
  },
];

export const DEFAULT_WORKSPACE = {
  id: "default_ppl",
  name: "Push / Pull / Legs",
  description: "PPL split — manual phase control each week",
  days5: DEFAULT_DAYS,
  days3: DEFAULT_DAYS_3DAY,
  // legacy field kept so old stored workspaces don't break
  days: DEFAULT_DAYS,
  phases: PHASES,
  splitType:      "5day",
  currentPhaseId: "hyp",
  // phaseWeek: 0 means "never set" — forces the phase selector on first open
  phaseWeek:      0,
};
