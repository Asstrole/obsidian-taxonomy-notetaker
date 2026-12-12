import fs from "node:fs";
import { execFileSync } from "node:child_process";

execFileSync(process.execPath, ["--check", "src/main.js"], { stdio: "inherit" });
fs.copyFileSync("src/main.js", "main.js");
console.log("[build] Syntax verified & copied src/main.js -> main.js");
