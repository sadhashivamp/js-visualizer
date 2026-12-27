// Closures and functions
JSV.add({
  id: 6, title: "Closure counter", category: "Closures and functions", difficulty: "Beginner", must: true,
  concepts: ["Closures"],
  versions: [
    { name: "Problem", code: `function outer() {
  let count = 0;

  return function inner() {
    count++;
    console.log(count);
  };
}

const counter = outer();
counter();
counter();
counter();`, expectedOutput: ["1", "2", "3"], wrongOptions: ["1 | 1 | 1", "ReferenceError"] },
  ],
  explanation: [
    "outer finishes, but inner still remembers the box count. Nobody else can reach it, and it is not cleared. Every call adds 1 to that same box.",
    "outer aipoyindi, kani inner count box ni inka gurthu pettukundi. Anduke aa box poledu. Prathi call ade box ki 1 add chesthundi.",
  ],
  solution: "A closure is a function together with the variables of the place where it was created. inner keeps count alive after outer returns.",
  questions: [
    ["Why does count still exist?", "inner still refers to it, so it cannot be garbage collected."],
    ["What if you create another counter?", "outer runs again and makes a new count that starts from 0."],
    ["Where do you use closures?", "Private data, debounce, memoize, event handlers and React hooks."],
  ],
});
JSV.add({
  id: 7, title: "Independent closures", category: "Closures and functions", difficulty: "Beginner",
  concepts: ["Closures"],
  versions: [
    { name: "Problem", code: `function createCounter() {
  let count = 0;
  return () => ++count;
}

const counter1 = createCounter();
const counter2 = createCounter();

console.log(counter1());
console.log(counter1());
console.log(counter2());
console.log(counter1());`, expectedOutput: ["1", "2", "1", "3"], wrongOptions: ["1 | 2 | 3 | 4", "1 | 1 | 1 | 1"] },
  ],
  explanation: [
    "createCounter was called two times, so there are two count boxes. Each counter works on its own box.",
    "createCounter ni rendu sarlu call chesam, kabatti rendu count boxes unnayi. Prathi counter thana box tho ne pani chesthundi.",
  ],
  solution: "Each call to createCounter creates a new scope with its own count, so the two closures are independent.",
  questions: [
    ["Do both counters share a variable?", "No. One call makes one scope, and two calls make two."],
    ["How would you make them share?", "Move count outside createCounter."],
  ],
});
JSV.add({
  id: 8, title: "Named function in a loop", category: "Closures and functions", difficulty: "Intermediate",
  concepts: ["Closures", "var", "IIFE"],
  versions: [
    { name: "Problem", code: `for (var i = 1; i <= 3; i++) {
  function print() {
    console.log(i);
  }
  setTimeout(print, 100);
}`, expectedOutput: ["4", "4", "4"], wrongOptions: ["1 | 2 | 3", "3 | 3 | 3"] },
    { name: "Fix: IIFE", code: `for (var i = 1; i <= 3; i++) {
  (function (n) {
    setTimeout(() => console.log(n), 100);
  })(i);
}`, expectedOutput: ["1", "2", "3"], wrongOptions: ["4 | 4 | 4", "3 | 3 | 3"] },
  ],
  explanation: [
    "All the functions read the same var i. The loop stops only when i <= 3 is false, so i is 4 when they run.",
    "Anni functions ade var i ni chaduvuthayi. i <= 3 false ayyinappude loop aaguthundi, kabatti appatiki i 4.",
  ],
  solution: "The functions share one var i, and the loop ends when i becomes 4. An IIFE fixes it by copying the value into a parameter.",
  questions: [
    ["Why 4 and not 3?", "The check must fail for the loop to stop, and 4 is the first value that fails."],
    ["How does the IIFE fix it?", "Every call makes a new parameter n, which holds the value from that round."],
  ],
});
JSV.add({
  id: 9, title: "Default parameters", category: "Closures and functions", difficulty: "Beginner",
  concepts: ["Default parameters", "undefined", "null"],
  versions: [
    { name: "Problem", code: `function test(a, b = 10) {
  console.log(a + b);
}

test(5);
test(5, undefined);
test(5, null);`, expectedOutput: ["15", "15", "5"], wrongOptions: ["15 | 15 | 15", "15 | NaN | 5"] },
  ],
  explanation: [
    "The default is used only when the value is undefined. null is a real value, so b stays null, and 5 + null is 5 because null becomes 0.",
    "Value undefined ayithe ne default vasthundi. null oka value ye, kabatti b null ga untundi. 5 + null lo null 0 avuthundi, answer 5.",
  ],
  solution: "Default parameters apply only for undefined, either missing or passed. null is kept, and in addition it converts to 0.",
  questions: [
    ["What would 5 + undefined give?", "NaN, because undefined becomes NaN as a number."],
    ["When is the default worked out?", "At every call that needs it, not once when the function is created."],
  ],
});
JSV.add({
  id: 39, title: "Currying", category: "Closures and functions", difficulty: "Intermediate",
  concepts: ["Currying", "Closures"],
  versions: [
    { name: "Problem", code: `const add = a => b => c => a + b + c;

console.log(add(1)(2)(3));

const add5 = add(5);
console.log(add5(1)(1));`, expectedOutput: ["6", "7"], wrongOptions: ["6 | NaN", "TypeError"] },
    { name: "Any number of calls", code: `function sum(a) {
  return b => b === undefined ? a : sum(a + b);
}

console.log(sum(1)(2)(3)(4)());`, expectedOutput: ["10"], wrongOptions: ["4", "NaN"] },
    { name: "Write curry()", code: `function curry(fn) {
  return function next(...args) {
    if (args.length >= fn.length) return fn(...args);
    return (...more) => next(...args, ...more);
  };
}

const total = curry((a, b, c) => a + b + c);
console.log(total(1)(2)(3));
console.log(total(1, 2)(3));`, expectedOutput: ["6", "6"], wrongOptions: ["6 | NaN", "3 | 6"] },
  ],
  explanation: [
    "Each call takes one value and returns a new function that remembers it. The last call has all the values and gives the answer.",
    "Prathi call oka value teesukoni, daanini gurthu pettukune kottha function isthundi. Chivari call ki anni values untayi, appudu answer vasthundi.",
  ],
  solution: "Currying turns f(a, b, c) into f(a)(b)(c). Each returned function keeps the earlier arguments in a closure.",
  questions: [
    ["Where is it useful?", "To fix some arguments early, such as a log function with the level already set."],
    ["How does curry know when to stop?", "It compares the number of collected arguments with fn.length."],
  ],
});
JSV.add({
  id: 40, title: "Memoize", category: "Closures and functions", difficulty: "Intermediate",
  concepts: ["Closures", "Caching", "Higher-order functions"],
  versions: [
    { name: "Problem", code: `function memoize(fn) {
  const cache = {};
  return n => {
    if (n in cache) return cache[n];
    cache[n] = fn(n);
    return cache[n];
  };
}

const square = memoize(n => {
  console.log("working");
  return n * n;
});

console.log(square(4));
console.log(square(4));`, expectedOutput: ["working", "16", "16"], wrongOptions: ["working | 16 | working | 16", "16 | 16"] },
  ],
  explanation: [
    "The first call does the work and saves 16 in cache. The second call finds 4 in cache, so the work is skipped.",
    "Modati call pani chesi 16 ni cache lo save chesthundi. Rendo call ki 4 cache lo undi, kabatti pani malli cheyyadu.",
  ],
  solution: "memoize returns a function that keeps a private cache in its closure and returns the saved result for an input it has seen.",
  questions: [
    ["How do you support many arguments?", "Use a key such as JSON.stringify(args), or a Map for each argument."],
    ["When is it a bad idea?", "When the function is not pure, or when the cache can grow without a limit."],
    ["Where is it in React?", "useMemo, useCallback and React.memo use the same idea."],
  ],
});
