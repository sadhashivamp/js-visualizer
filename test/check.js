// node test/check.js
// Runs every problem in real JavaScript and in the engine. Both must print expectedOutput.
const fs = require("fs"), path = require("path");
const ENGINE = require("../js/engine.js"), EXPLAIN = require("../js/explain.js");
const JSV = global.JSV = require("../js/problems/index.js");
// Load the files in the same order as index.html
const files = [...fs.readFileSync(path.join(__dirname, "../index.html"), "utf8").matchAll(/js\/problems\/([\w-]+)\.js/g)].map(m => m[1]).filter(f => f !== "index");
files.forEach(f => require(`../js/problems/${f}.js`));

let real, fmt, bad = 0, n = 0;
process.on("uncaughtException", e => real.push("Uncaught " + fmt(e)));
process.on("unhandledRejection", e => real.push("Uncaught (in promise) " + fmt(e)));
const fail = (...a) => { bad++; process.exitCode = 1; console.log("FAIL", ...a); };
(async () => {
  const seen = new Set();
  for (const p of JSV.problems) {
    if (seen.has(p.id)) fail(p.id, "same id twice"); seen.add(p.id);
    if (!JSV.categories.includes(p.category) || !p.explanation[1] || !p.solution || !p.questions.length) fail(p.id, "missing or wrong field");
    for (const v of p.versions) {
      n++;
      const mine = ENGINE.run(v.code, true);
      if (mine.error) { fail(p.id, v.name, mine.error, "line", mine.line); continue; }
      real = []; fmt = mine.fmt;
      try { new Function("console", v.code)({ log: (...a) => real.push(a.map(x => fmt(x)).join(" ")) }); }
      catch (e) { real.push("Uncaught " + fmt(e)); }
      await new Promise(r => setTimeout(r, 160));
      for (const [o, k] of [[Array, "myMap"], [Array, "myFilter"], [Array, "myReduce"], [Function, "myBind"]]) delete o.prototype[k];
      const want = v.expectedOutput.join("\n"), short = v.expectedOutput.map(JSV.short).join(" | ");
      if (real.join("\n") !== want) fail(p.id, v.name, "real JavaScript prints", real);
      if (mine.log.join("\n") !== want) fail(p.id, v.name, "engine prints", mine.log);
      if (v.wrongOptions.includes(short) || new Set(v.wrongOptions).size !== v.wrongOptions.length) fail(p.id, v.name, "options repeat the answer");
      if (mine.steps.at(-1).key !== "end") fail(p.id, v.name, "does not finish");
      for (const s of mine.steps) if (!EXPLAIN[s.key](s.data).every(t => t && !/undefined is |\[object/.test(t.replace(/"?\[object Object\]"?/g, "")))) fail(p.id, v.name, s.key);
    }
  }
  console.log(`${JSV.problems.length} problems, ${n} versions, ${bad} failures`);
})();
