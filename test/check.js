// node test/check.js
// Runs every problem in real JavaScript and in the engine. Both must print expectedOutput.
const fs = require("fs"), path = require("path");
const ENGINE = require("../js/engine.js"), EXPLAIN = require("../js/explain.js");
global.JSV = require("../js/problems/index.js");
const dir = path.join(__dirname, "../js/problems");
fs.readdirSync(dir).filter(f => /^\d/.test(f)).sort().forEach(f => require(path.join(dir, f)));
(async () => {
  for (const p of JSV.problems) for (const v of p.versions) {
    const real = [], mine = ENGINE.run(v.code, true);
    if (mine.error) { console.log("FAIL", p.id, v.name, mine.error); process.exitCode = 1; continue; }
    try { new Function("console", v.code)({ log: (...a) => real.push(a.map(x => mine.fmt(x)).join(" ")) }); }
    catch (e) { real.push("Uncaught " + mine.fmt(e)); }
    await new Promise(r => setTimeout(r, 100));
    const want = v.expectedOutput.join("\n"), short = v.expectedOutput.map(l => l.replace(/^Uncaught (\w+Error).*/, "$1")).join(" | ");
    const told = mine.steps.every(s => EXPLAIN[s.key](s.data).every(t => t && !/undefined is|NaN/.test(t)));
    const ok = real.join("\n") === want && mine.log.join("\n") === want && v.options.includes(short) && told;
    console.log(ok ? "ok  " : "FAIL", p.id, v.name, "->", mine.log.join(" | "), `(${mine.steps.length} steps)`);
    if (!ok) process.exitCode = 1;
  }
})();
