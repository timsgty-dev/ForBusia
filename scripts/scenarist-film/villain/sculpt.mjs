// Makes the man of «Сценарист»: node scripts/scenarist-film/villain/sculpt.mjs src/assets/quest/villain
// A headless Chrome turns the solids of man.glsl into meshes with bones (sculpt.html):
// man.bin — the points and the triangles, man.json — where every part lies in it.
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const here = import.meta.dirname;
const out = process.argv[2] ?? ".";
fs.mkdirSync(out, { recursive: true });
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(fs.existsSync);
const read = (req) => new Promise((ok) => { const a = []; req.on("data", (d) => a.push(d)); req.on("end", () => ok(Buffer.concat(a))); });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "villain-"));
let browser;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/") return res.setHeader("content-type", "text/html").end(fs.readFileSync(path.join(here, "sculpt.html")));
  if (url.pathname === "/man.glsl") return res.end(fs.readFileSync(path.join(here, "man.glsl")));
  const body = await read(req);
  res.end();
  if (url.pathname === "/log") console.log(body.toString());
  if (url.pathname === "/save") fs.writeFileSync(path.join(out, path.basename(url.searchParams.get("name"))), body);
  if (url.pathname === "/done") {
    browser.kill();
    server.close();
    setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* still held by the browser */ } process.exit(0); }, 800);
  }
});
server.listen(0, "127.0.0.1", () => {
  browser = spawn(chrome, ["--headless=new", "--use-angle=gl", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
});
