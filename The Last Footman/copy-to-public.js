// Copies the game into public/ for hosting. Runs by itself before every hosting
// deploy. Edit "The Last Footman.html", never the copy under public/.
const fs = require("fs");
const path = require("path");

fs.mkdirSync(path.join(__dirname, "public"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "The Last Footman.html"), path.join(__dirname, "public", "index.html"));
fs.copyFileSync(path.join(__dirname, "admin.html"), path.join(__dirname, "public", "admin.html"));
// the town and its people
for (const f of ["gamehud", "vfx", "saveState", "pellShopInventory", "npcManager", "brannocAnimations", "miraAnimations", "pellAnimations", "quillAnimations", "elowenAnimations", "strangerAnimations", "vexleyAnimations", "osricAnimations", "yard", "chibi", "expdb"])
  fs.copyFileSync(path.join(__dirname, f + ".js"), path.join(__dirname, "public", f + ".js"));
fs.cpSync(path.join(__dirname, "art"), path.join(__dirname, "public", "art"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "brannoc.png"), path.join(__dirname, "public", "brannoc.png"));
