// Runs each lesson's real code and checks that the animation prints the same thing.
// Usage: node test/check.js
const fs = require("fs"), path = require("path");
global.JSV = require("../js/registry.js");
const dir = path.join(__dirname, "../js/lessons");
fs.readdirSync(dir).sort().forEach(f => require(path.join(dir, f)));
(async () => {
  for (const l of JSV.lessons) for (const v of l.versions) {
    const real = [];
    new Function("console", v.code.join("\n"))({ log: (...a) => real.push(a.join(" ")) });
    await new Promise(r => setTimeout(r, 50));
    const steps = v.steps(), shown = steps.at(-1).log;
    const marks = steps.every(s => !s.line || v.code[s.line - 1].includes(s.mark));
    const ok = real.join() === shown.join() && real.join(" ") === v.answer && v.guesses.includes(v.answer) && marks;
    console.log(ok ? "ok  " : "FAIL", l.id, v.id, "->", real.join(" | "));
    if (!ok) process.exitCode = 1;
  }
})();
