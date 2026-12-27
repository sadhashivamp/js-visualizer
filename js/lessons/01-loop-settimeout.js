// Problem 1: why does var print 3, 3, 3 and let print 0, 1, 2?
{
  const TIMES = 3;

  // Walks through the loop the way JavaScript does and records each step.
  // perRound: does each round get its own i?   later: is the log inside setTimeout?
  // withX: is there also a "let x = i" inside the loop?
  function trace({ kw, perRound, later, withX, lines }) {
    const steps = [];
    const boards = [], friends = [], log = [];
    const L = lines;
    const snap = (line, mark, say, hit) =>
      steps.push(JSON.parse(JSON.stringify({ line, mark, say, hit, boards, friends, log })));

    const initMark = L.outside ? "i = 0" : `${kw} i = 0`;
    const newI = (value, note) => {
      const b = { id: "i" + boards.length, name: "i", value, old: [], note };
      boards.push(b);
      return b;
    };

    if (L.outside) {
      newI("–", "shared by all rounds");
      snap(L.outside, "let i", "let i is outside the loop, so JavaScript makes just one whiteboard.", "i0");
      boards[0].value = 0;
    } else newI(0, perRound ? "round 1 only" : "shared by all rounds");
    let cur = boards[0];
    snap(L.loop, initMark,
      perRound ? "let makes a whiteboard called i for round 1. It says 0."
        : L.outside ? "The loop writes 0 on that one whiteboard."
        : "var makes one whiteboard called i. It says 0. There will never be another one.", cur.id);

    for (let n = 0; n < TIMES; n++) {
      snap(L.loop, "i < 3", `Is ${n} less than 3? Yes, so round ${n + 1} runs.`);
      let x;
      if (withX) {
        x = { id: "x" + n, name: "x", value: n, old: [], note: `round ${n + 1} only` };
        boards.push(x);
        snap(L.x, "let x = i", `let x makes a new whiteboard for this round and copies ${n} onto it.`, x.id);
      }
      if (later) {
        friends.push({ n, holds: x ? [x.id, cur.id] : [cur.id], state: "wait", said: "" });
        snap(L.log, "setTimeout", `Friend ${n + 1} is told: "Read ${x ? "x and i" : "i"} later." The friend holds a string to the whiteboard, not the number ${n}.`);
      } else {
        log.push(String(n));
        snap(L.log, "console.log(i)", `No waiting here. i is read right now, while it still says ${n}.`, cur.id);
      }
      if (perRound) {
        const last = n === TIMES - 1;
        cur = newI(n + 1, last ? "nobody holds this" : `round ${n + 2} only`);
        cur.lone = last;
        snap(L.loop, "i++", `let makes a new whiteboard, copies ${n}, then adds 1. It says ${n + 1}. The old whiteboard still says ${n}.`, cur.id);
      } else {
        cur.old.push(n);
        cur.value = n + 1;
        snap(L.loop, "i++", later
          ? `i++ wipes ${n} and writes ${n + 1} on the same whiteboard. Every string still leads here.`
          : `i++ wipes ${n} and writes ${n + 1}. Too late to matter: ${n} was already printed.`, cur.id);
      }
    }
    snap(L.loop, "i < 3", "Is 3 less than 3? No, so the loop stops.", cur.id);
    log.push("done");
    snap(L.done, 'console.log("done")', later
      ? "The main code goes on and prints done. The friends are still waiting, even with 0 ms."
      : "The main code goes on and prints done.");
    if (later) {
      snap(0, "", "The main code is finished. Only now can the friends run, one by one.");
      for (const f of friends) {
        const read = f.holds.map(id => boards.find(b => b.id === id).value);
        f.state = "run";
        f.said = read.join(" ");
        log.push(f.said);
        snap(L.log, "console.log", `Friend ${f.n + 1} follows the string and reads ${read.join(" and ")}.`, f.holds[0]);
        f.state = "done";
      }
    }
    snap(0, "", L.end);
    return steps;
  }

  const version = (id, tab, code, guesses, answer, opts) =>
    ({ id, tab, code, guesses, answer, steps: () => trace(opts) });
  const DONE = 'console.log("done");';
  const LATER = "  setTimeout(() => console.log(i), 0);";
  const at = { loop: 1, log: 2, done: 4 };

  JSV.add({
    id: "loop",
    name: "1. Loop + setTimeout",
    title: "Why does var print 3, 3, 3?",
    versions: [
      version("var", "var",
        ["for (var i = 0; i < 3; i++) {", LATER, "}", DONE],
        ["done 0 1 2", "3 3 3 done", "done 3 3 3"], "done 3 3 3",
        { kw: "var", later: true, lines: { ...at, end: "One whiteboard, read late. All three friends saw the final value, 3." } }),
      version("let", "let",
        ["for (let i = 0; i < 3; i++) {", LATER, "}", DONE],
        ["done 0 1 2", "0 1 2 done", "done 3 3 3"], "done 0 1 2",
        { kw: "let", perRound: true, later: true, lines: { ...at, end: "One whiteboard per round. Each friend read their own, so 0, 1, 2." } }),
      version("now", "var, no setTimeout",
        ["for (var i = 0; i < 3; i++) {", "  console.log(i);", "}", DONE],
        ["0 1 2 done", "3 3 3 done", "done 0 1 2"], "0 1 2 done",
        { kw: "var", lines: { ...at, end: "Still one whiteboard, but it was read before it changed. So var alone is not the problem." } }),
      version("outside", "let outside the loop",
        ["let i;", "for (i = 0; i < 3; i++) {", LATER, "}", DONE],
        ["done 0 1 2", "done 3 3 3", "0 1 2 done"], "done 3 3 3",
        { kw: "let", later: true, lines: { outside: 1, loop: 2, log: 3, done: 5, end: "let, and still 3, 3, 3. What matters is how many whiteboards there are, not the keyword." } }),
      version("x", "Challenge: var i + let x",
        ["for (var i = 0; i < 3; i++) {", "  let x = i;", "  setTimeout(() => console.log(x, i), 0);", "}", DONE],
        ["done 0 0 1 1 2 2", "done 0 3 1 3 2 3", "done 3 3 3 3 3 3"], "done 0 3 1 3 2 3",
        { kw: "var", later: true, withX: true, lines: { loop: 1, x: 2, log: 3, done: 5, end: "Three x whiteboards but only one i. So x is 0, 1, 2 and i is always 3." } }),
    ],
    notes: [
      ["Remember this", "One whiteboard, read later: 3, 3, 3.\nA new whiteboard each round: 0, 1, 2."],
      ["Say this in the interview", "var is not block-scoped, so all three callbacks close over the same i. They run after the loop ends, when i is 3.\nlet in the loop header creates a new i for each iteration, so each callback keeps its own."],
    ],
  });
}
