JSV.add({
  id: 1,
  title: "Why does var print 3, 3, 3?",
  category: "Closures",
  difficulty: "Intermediate",
  concepts: ["var and let", "Block scope", "Closures", "setTimeout"],
  versions: [
    {
      name: "Start: create or call",
      code: `let a = 1;

const show = () => console.log(a);

a = 5;

show();`,
      options: ["1", "5", "undefined"],
      expectedOutput: ["5"],
    },
    {
      name: "Scope only",
      code: `for (var a = 0; a < 3; a++) {}
console.log(a);

for (let b = 0; b < 3; b++) {}
console.log(b);`,
      options: ["3 | 3", "2 | 2", "3 | ReferenceError"],
      expectedOutput: ["3", "Uncaught ReferenceError: b is not defined"],
    },
    {
      name: "var",
      code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`,
      options: ["done | 0 | 1 | 2", "3 | 3 | 3 | done", "done | 3 | 3 | 3"],
      expectedOutput: ["done", "3", "3", "3"],
    },
    {
      name: "let",
      code: `for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`,
      options: ["done | 0 | 1 | 2", "0 | 1 | 2 | done", "done | 3 | 3 | 3"],
      expectedOutput: ["done", "0", "1", "2"],
    },
    {
      name: "let outside the loop",
      code: `let i;
for (i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`,
      options: ["done | 0 | 1 | 2", "done | 3 | 3 | 3", "0 | 1 | 2 | done"],
      expectedOutput: ["done", "3", "3", "3"],
    },
    {
      name: "Challenge: var i + let x",
      code: `for (var i = 0; i < 3; i++) {
  let x = i;
  setTimeout(() => console.log(x, i), 0);
}`,
      options: ["0 0 | 1 1 | 2 2", "0 3 | 1 3 | 2 3", "3 3 | 3 3 | 3 3"],
      expectedOutput: ["0 3", "1 3", "2 3"],
    },
  ],
  explanation: [
    "var makes one i for the whole loop. The three callbacks run after the loop, so they all read the same box, and it says 3. let makes a new i for every round, so each callback reads its own box: 0, 1, 2.",
    "var loop antha ki okate i chesthundi. Moodu callbacks loop aipoyaka run avuthayi, kabatti andaru ade box chaduvutharu, daanilo 3 undi. let prathi round ki kottha i chesthundi, kabatti prathi callback daani sontha box chaduvuthundi: 0, 1, 2.",
  ],
  solution: "var is function-scoped, so all the callbacks close over the same i. They run after the loop ends, when i is 3. let is block-scoped, and the for loop creates a new i for each iteration, so each callback keeps its own.",
  questions: [
    "How would you fix it without let?",
    "Why does done print first, even with 0 ms?",
    "Does a closure remember the value or the variable?",
  ],
});
