import fs from 'fs';

const importText = fs.readFileSync('public/simulated_backup.json', 'utf-8');

try {
  const parsed = JSON.parse(importText);
  if (parsed.workspaces && parsed.logs) {
    console.log("It thinks it's a full backup");
    
    // Simulate setWorkspaces
    const workspaces = parsed.workspaces;
    console.log("Workspaces:", workspaces.length);
    
    // Simulate setActiveWkId
    if (parsed.workspaces.length > 0) {
      console.log("ActiveWkId:", parsed.workspaces[0].id);
    }
    
    // Simulate setLogs
    const logs = parsed.logs || {};
    console.log("Logs:", Object.keys(logs).length);
    
    // Simulate setPrs
    const prs = parsed.prs || {};
    console.log("Prs:", Object.keys(prs).length);
    
    // Simulate setNotes
    const notes = parsed.notes || {};
    console.log("Notes:", Object.keys(notes).length);
    
    console.log("Success");
  } else if (parsed.id && parsed.days) {
    console.log("It thinks it's a workspace");
  } else {
    throw new Error("Invalid format");
  }
} catch(e) {
  console.log("Caught error:", e.message);
}
