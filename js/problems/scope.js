// Scope and hoisting
JSV.add({
  id: 1, title: "var inside setTimeout", category: "Scope and hoisting", difficulty: "Beginner", must: true,
  concepts: ["var", "Closures", "setTimeout"],
  versions: [
    { name: "Problem", code: `for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`, expectedOutput: ["done", "3", "3", "3"], wrongOptions: ["done | 0 | 1 | 2", "3 | 3 | 3 | done"] },
    { name: "Basics: create or call", code: `let a = 1;

const show = () => console.log(a);

a = 5;

show();`, expectedOutput: ["5"], wrongOptions: ["1", "undefined"] },
    { name: "Basics: scope only", code: `for (var a = 0; a < 3; a++) {}
console.log(a);

for (let b = 0; b < 3; b++) {}
console.log(b);`, expectedOutput: ["3", "Uncaught ReferenceError: b is not defined"], wrongOptions: ["3 | 3", "2 | 2"] },
    { name: "Fix: IIFE", code: `for (var i = 0; i < 3; i++) {
  (function (n) {
    setTimeout(() => console.log(n), 0);
  })(i);
}`, expectedOutput: ["0", "1", "2"], wrongOptions: ["3 | 3 | 3", "1 | 2 | 3"] },
    { name: "Fix: third argument", code: `for (var i = 0; i < 3; i++) {
  setTimeout(n => console.log(n), 0, i);
}`, expectedOutput: ["0", "1", "2"], wrongOptions: ["3 | 3 | 3", "undefined | undefined | undefined"] },
    { name: "Challenge: var i + let x", code: `for (var i = 0; i < 3; i++) {
  let x = i;
  setTimeout(() => console.log(x, i), 0);
}`, expectedOutput: ["0 3", "1 3", "2 3"], wrongOptions: ["0 0 | 1 1 | 2 2", "3 3 | 3 3 | 3 3"] },
  ],
  explanation: [
    "var makes one i for the whole loop. The three callbacks run after the loop ends, so they all read the same box, and by then it says 3.",
    "var loop antha ki okate i chesthundi. Moodu callbacks loop aipoyaka run avuthayi, kabatti andaru ade box chaduvutharu. Appatiki daanilo 3 undi.",
  ],
  solution: "var is not block-scoped, so all three callbacks close over the same i. They run after the loop ends, when i is 3.",
  questions: [
    ["How do you make it print 0, 1, 2?", "Use let, pass i into an IIFE, or give i to setTimeout as its third argument."],
    ["Why does done print first, even with 0 ms?", "A timer callback waits in the task queue until the main code is finished."],
    ["Does a closure remember the value or the variable?", "The variable. It reads the value only when it runs."],
  ],
});
JSV.add({
  id: 2, title: "let inside setTimeout", category: "Scope and hoisting", difficulty: "Beginner",
  concepts: ["let", "Block scope", "Closures"],
  versions: [
    { name: "Problem", code: `for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`, expectedOutput: ["done", "0", "1", "2"], wrongOptions: ["done | 3 | 3 | 3", "0 | 1 | 2 | done"] },
    { name: "With const", code: `for (const i = 0; i < 3; i++) {
  console.log(i);
}`, expectedOutput: ["0", "Uncaught TypeError: Assignment to constant variable."], wrongOptions: ["0 | 1 | 2", "ReferenceError"] },
    { name: "let outside the loop", code: `let i;
for (i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
console.log("done");`, expectedOutput: ["done", "3", "3", "3"], wrongOptions: ["done | 0 | 1 | 2", "0 | 1 | 2 | done"] },
  ],
  explanation: [
    "let in the loop header makes a new i for every round. Each callback remembers the i of its own round, so they print 0, 1, 2.",
    "Loop header lo let unte prathi round ki kottha i vasthundi. Prathi callback thana round i ni gurthu pettukuntundi, kabatti 0, 1, 2.",
  ],
  solution: "let is block-scoped, and a for loop creates a new binding of i for each iteration, so each callback keeps its own i.",
  questions: [
    ["Why is it different from var?", "var gives one shared variable. let gives one variable per round."],
    ["What if we replace let with const?", "The first round runs, then i++ throws a TypeError because const cannot be reassigned."],
    ["Does let always fix it?", "No. If let i is outside the loop, there is one i again and it prints 3, 3, 3."],
  ],
});
JSV.add({
  id: 3, title: "Hoisting: var and let", category: "Scope and hoisting", difficulty: "Beginner", must: true,
  concepts: ["Hoisting", "Temporal dead zone"],
  versions: [
    { name: "Problem", code: `console.log(a);
var a = 10;

console.log(b);
let b = 20;`, expectedOutput: ["undefined", "Uncaught ReferenceError: Cannot access 'b' before initialization"], wrongOptions: ["10 | 20", "undefined | undefined"] },
  ],
  explanation: [
    "Both names are known before line 1 runs. var starts as undefined, so reading it early is allowed. let is not ready until its own line, so reading it early throws.",
    "Line 1 run avvaka munde rendu perlu JavaScript ki telusu. var modata undefined tho untundi, kabatti chadavachu. let daani line vachevaraku ready kaadu, kabatti error.",
  ],
  solution: "Both declarations are hoisted. var is initialised with undefined, but let stays in the temporal dead zone until its declaration runs.",
  questions: [
    ["What is the temporal dead zone?", "The time from the start of the block until the let or const line runs. Using the name in that time throws a ReferenceError."],
    ["Is let hoisted?", "Yes. The name is known, but it has no value yet. That is why the message says before initialization, not is not defined."],
  ],
});
JSV.add({
  id: 4, title: "Function hoisting", category: "Scope and hoisting", difficulty: "Beginner", must: true,
  concepts: ["Hoisting", "Function declaration", "Function expression"],
  versions: [
    { name: "Problem", code: `sayHello();

function sayHello() {
  console.log("Hello");
}

sayHi();

var sayHi = function () {
  console.log("Hi");
};`, expectedOutput: ["Hello", "Uncaught TypeError: sayHi is not a function"], wrongOptions: ["Hello | Hi", "ReferenceError"] },
    { name: "With const", code: `sayHi();

const sayHi = () => console.log("Hi");`, expectedOutput: ["Uncaught ReferenceError: Cannot access 'sayHi' before initialization"], wrongOptions: ["Hi", "TypeError"] },
  ],
  explanation: [
    "A function declaration is hoisted with its whole body, so it can be called early. For sayHi only the var name is hoisted. It is still undefined, and calling undefined throws a TypeError.",
    "Function declaration body tho saha mundu vasthundi, kabatti mundu call cheyyochu. sayHi ki var peru matrame mundu vasthundi, value inka undefined. undefined ni call chesthe TypeError.",
  ],
  solution: "Function declarations are hoisted completely. With a function expression, only the variable is hoisted, so it is undefined at the time of the call.",
  questions: [
    ["Why TypeError and not ReferenceError?", "The variable exists, with the value undefined. The problem is calling it."],
    ["What changes with const?", "It becomes a ReferenceError, because const is in the temporal dead zone."],
  ],
});
JSV.add({
  id: 5, title: "Block scope", category: "Scope and hoisting", difficulty: "Beginner",
  concepts: ["var", "let", "const", "Block scope"],
  versions: [
    { name: "Problem", code: `{
  var a = 10;
  let b = 20;
  const c = 30;
}

console.log(a);
console.log(b);
console.log(c);`, expectedOutput: ["10", "Uncaught ReferenceError: b is not defined"], wrongOptions: ["10 | 20 | 30", "10 | undefined | undefined"] },
    { name: "Inside a function", code: `function test() {
  if (true) {
    var x = 1;
    let y = 2;
  }
  console.log(x);
  console.log(typeof y);
}
test();
console.log(typeof x);`, expectedOutput: ["1", "undefined", "undefined"], wrongOptions: ["1 | number | number", "1 | undefined | number"] },
  ],
  explanation: [
    "var ignores the block, so a lives in the global scope. let and const live only inside { }. After the block they are gone, and the first bad line stops the program, so c is never reached.",
    "var ki { } tho sambandham ledu, kabatti a global lo untundi. let, const { } lopale untayi. Bayata b ledu, akkade program aagipothundi, c line varaku velladu.",
  ],
  solution: "var is function-scoped, let and const are block-scoped. So only a is accessible outside the block.",
  questions: [
    ["Function scope or block scope?", "Function scope means visible in the whole function. Block scope means visible only inside the nearest { }."],
    ["Why is there no error for c?", "The error on b already stopped the program."],
  ],
});
JSV.add({
  id: 30, title: "Inner let hides outer let", category: "Scope and hoisting", difficulty: "Intermediate",
  concepts: ["Shadowing", "Lexical scope", "Temporal dead zone"],
  versions: [
    { name: "Problem", code: `let x = 10;

function test() {
  console.log(x);
  let x = 20;
}

test();`, expectedOutput: ["Uncaught ReferenceError: Cannot access 'x' before initialization"], wrongOptions: ["10", "undefined"] },
    { name: "With var", code: `var x = 10;

function test() {
  console.log(x);
  var x = 20;
  console.log(x);
}

test();
console.log(x);`, expectedOutput: ["undefined", "20", "10"], wrongOptions: ["10 | 20 | 20", "10 | 20 | 10"] },
  ],
  explanation: [
    "The function has its own x, so JavaScript never looks at the outer one. That inner x is not ready yet, so reading it throws.",
    "Function lo daani sontha x undi, kabatti bayata x ni chudadu. Aa lopali x inka ready kaaledu, kabatti error.",
  ],
  solution: "The inner let shadows the outer x for the whole function body. At the console.log it is still in the temporal dead zone.",
  questions: [
    ["Why doesn't it print the global value?", "Lookup starts in the nearest scope. It finds x there and stops looking."],
    ["What is lexical scope?", "Scope is decided by where the code is written, not by where the function is called."],
  ],
});
JSV.add({
  id: 31, title: "var and function with one name", category: "Scope and hoisting", difficulty: "Intermediate",
  concepts: ["Hoisting", "Function declaration"],
  versions: [
    { name: "Problem", code: `console.log(typeof foo);

var foo = "text";

function foo() {}

console.log(typeof foo);`, expectedOutput: ["function", "string"], wrongOptions: ["undefined | string", "function | function"] },
    { name: "Two functions", code: `console.log(greet());

function greet() { return "first"; }
function greet() { return "second"; }`, expectedOutput: ["second"], wrongOptions: ["first", "TypeError"] },
  ],
  explanation: [
    "Before line 1, the function fills the name foo. The var with the same name does not reset it. Later the line foo = \"text\" runs and replaces the function.",
    "Line 1 ki mundu foo lo function untundi. Ade peru unna var daanini marchadu. Tarvatha foo = \"text\" line run ayyi function poyi string vasthundi.",
  ],
  solution: "Function declarations are hoisted with their value and win over a var of the same name. The assignment then runs in its normal place.",
  questions: [
    ["What if two functions have the same name?", "The last one wins, because it overwrites the first during hoisting."],
    ["Can let do this?", "No. let foo together with function foo in one scope is a SyntaxError."],
  ],
});
JSV.add({
  id: 32, title: "var a = b = 3", category: "Scope and hoisting", difficulty: "Intermediate",
  concepts: ["Accidental global", "Strict mode"],
  versions: [
    { name: "Problem", code: `(function () {
  var a = b = 3;
})();

console.log(typeof a);
console.log(typeof b);`, expectedOutput: ["undefined", "number"], wrongOptions: ["number | number", "undefined | undefined"] },
  ],
  explanation: [
    "The line means b = 3 first, then var a = b. Only a is declared. b has no declaration, so JavaScript makes it a global variable.",
    "Ee line ante mundu b = 3, tarvatha var a = b. a ni matrame declare chesam. b ki declaration ledu, kabatti adi global variable avuthundi.",
  ],
  solution: "Only a is declared with var. b is assigned without a declaration, so in sloppy mode it becomes an accidental global.",
  questions: [
    ["What happens in strict mode?", "b = 3 throws a ReferenceError, because b was never declared."],
    ["How do you write it safely?", "let a = 3, b = 3; or two separate lines."],
  ],
});
