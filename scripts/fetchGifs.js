import fs from 'fs';

async function run() {
  console.log("Fetching exercises.json...");
  const res = await fetch("https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json");
  const data = await res.json();
  
  const map = {};
  for (const ex of data) {
    if (ex.name && ex.gif_url) {
      const name = ex.name.toLowerCase().trim();
      const baseUrl = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/";
      map[name] = baseUrl + ex.gif_url;
    }
  }

  fs.writeFileSync("src/gifMap.json", JSON.stringify(map, null, 2));
  console.log("Wrote src/gifMap.json with " + Object.keys(map).length + " exercises.");
}

run();
