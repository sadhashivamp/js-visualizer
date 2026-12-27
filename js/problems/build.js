// Write it yourself: the coding round favourites
JSV.add({
  id: 41, title: "Debounce", category: "Write it yourself", difficulty: "Intermediate", must: true,
  concepts: ["Debounce", "Closures", "clearTimeout"],
  versions: [
    { name: "Problem", code: `function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const search = debounce(text => console.log("search", text), 30);

search("r");
search("re");
search("react");`, expectedOutput: ["search react"], wrongOptions: ["search r | search re | search react", "search r"] },
  ],
  explanation: [
    "Every call cancels the earlier timer and starts a new one. Only the last call survives long enough to run.",
    "Prathi call patha timer ni cancel chesi kotthadi start chesthundi. Chivari call matrame run avuthundi.",
  ],
  solution: "Debounce waits until the calls stop for a given time, then runs once. The timer id is kept in a closure.",
  questions: [
    ["Where do you use it?", "Search boxes, window resize, and saving a form while typing."],
    ["How is throttle different?", "Throttle runs at most once in each period, even while the calls continue."],
    ["What about this?", "Return a regular function and call fn.apply(this, args) if fn needs this."],
  ],
});
JSV.add({
  id: 42, title: "Throttle", category: "Write it yourself", difficulty: "Intermediate",
  concepts: ["Throttle", "Closures"],
  versions: [
    { name: "Problem", code: `function throttle(fn, limit) {
  let waiting = false;
  return (...args) => {
    if (waiting) return;
    fn(...args);
    waiting = true;
    setTimeout(() => (waiting = false), limit);
  };
}

const save = throttle(n => console.log("save", n), 50);

save(1);
save(2);
setTimeout(() => save(3), 80);`, expectedOutput: ["save 1", "save 3"], wrongOptions: ["save 1 | save 2 | save 3", "save 3"] },
  ],
  explanation: [
    "The first call runs and closes the gate for 50 ms. Call 2 comes while the gate is closed, so it is dropped. Call 3 comes after the gate opens.",
    "Modati call run ayyi 50 ms gate close chesthundi. Call 2 gate close unnappudu vachindi, kabatti skip. Call 3 gate open ayyaka vachindi.",
  ],
  solution: "Throttle lets a function run at most once per period. A flag in the closure blocks the calls in between.",
  questions: [
    ["Where do you use it?", "Scroll, mouse move and drag events."],
    ["What does this version miss?", "The last call in a burst is lost. A trailing version saves it and runs it at the end."],
  ],
});
JSV.add({
  id: 58, title: "Polyfill: map", category: "Write it yourself", difficulty: "Intermediate", must: true,
  concepts: ["Polyfill", "Prototype", "this"],
  versions: [
    { name: "map", code: `Array.prototype.myMap = function (callback) {
  const result = [];
  for (let i = 0; i < this.length; i++) {
    result.push(callback(this[i], i, this));
  }
  return result;
};

console.log([1, 2, 3].myMap(n => n * 10));`, expectedOutput: ["[10, 20, 30]"], wrongOptions: ["[1, 2, 3]", "undefined"] },
    { name: "filter", code: `Array.prototype.myFilter = function (callback) {
  const result = [];
  for (let i = 0; i < this.length; i++) {
    if (callback(this[i], i, this)) result.push(this[i]);
  }
  return result;
};

console.log([1, 2, 3, 4].myFilter(n => n % 2 === 0));`, expectedOutput: ["[2, 4]"], wrongOptions: ["[false, true, false, true]", "[1, 3]"] },
    { name: "reduce", code: `Array.prototype.myReduce = function (callback, start) {
  let acc = start, i = 0;
  if (arguments.length < 2) {
    acc = this[0];
    i = 1;
  }
  for (; i < this.length; i++) acc = callback(acc, this[i], i, this);
  return acc;
};

console.log([1, 2, 3].myReduce((a, b) => a + b));
console.log([1, 2, 3].myReduce((a, b) => a + b, 10));`, expectedOutput: ["6", "16"], wrongOptions: ["NaN | 16", "6 | 6"] },
  ],
  explanation: [
    "In [1, 2, 3].myMap(...), this is the array before the dot. The loop calls your callback for each item and collects the results.",
    "[1, 2, 3].myMap(...) lo this ante dot ki mundu unna array. Loop prathi item ki callback ni call chesi results ni collect chesthundi.",
  ],
  solution: "Add the function to Array.prototype, use a regular function so this is the array, and pass item, index and array to the callback.",
  questions: [
    ["Why not an arrow function?", "An arrow function has no own this, so it could not reach the array."],
    ["Is this safe in real projects?", "Changing built-in prototypes can clash with other code. Do it only for real polyfills."],
  ],
});
JSV.add({
  id: 59, title: "Polyfill: bind", category: "Write it yourself", difficulty: "Advanced",
  concepts: ["bind", "apply", "Closures"],
  versions: [
    { name: "Problem", code: `Function.prototype.myBind = function (context, ...first) {
  const fn = this;
  return function (...rest) {
    return fn.apply(context, [...first, ...rest]);
  };
};

function add(a, b) {
  return this.base + a + b;
}

const bound = add.myBind({ base: 100 }, 1);
console.log(bound(2));`, expectedOutput: ["103"], wrongOptions: ["NaN", "102"] },
  ],
  explanation: [
    "Inside myBind, this is the function add. We save it, remember the object and the first arguments, and return a new function that calls add with them.",
    "myBind lo this ante add function. Daanini save chesi, object ni, modati arguments ni gurthu pettukoni, vaatitho add ni call chese kottha function return chesthundi.",
  ],
  solution: "Save the original function from this, and return a closure that calls apply with the saved context and the joined arguments.",
  questions: [
    ["How would you write call without call or apply?", "Put the function on the object under a unique Symbol key, call it, then delete the key."],
  ],
});
JSV.add({
  id: 60, title: "Polyfill: Promise.all", category: "Write it yourself", difficulty: "Advanced", must: true,
  concepts: ["Promise.all", "Polyfill"],
  versions: [
    { name: "Problem", code: `function promiseAll(list) {
  return new Promise((resolve, reject) => {
    const results = [];
    let done = 0;
    if (list.length === 0) resolve(results);

    list.forEach((item, i) => {
      Promise.resolve(item).then(value => {
        results[i] = value;
        done++;
        if (done === list.length) resolve(results);
      }, reject);
    });
  });
}

const slow = new Promise(r => setTimeout(() => r("slow"), 20));
promiseAll([slow, 2, Promise.resolve(3)]).then(v => console.log(v));`, expectedOutput: ["[\"slow\", 2, 3]"], wrongOptions: ["[2, 3, \"slow\"]", "[undefined, 2, 3]"] },
  ],
  explanation: [
    "Each result goes to its own index, so the order is kept. A counter tells when all are done. The length cannot be used, because index 2 can be filled before index 0.",
    "Prathi result thana index loki velthundi, kabatti order maaradu. Anni ayyaya ani counter cheputhundi. length vaadalemu, endukante index 2 mundu fill avvachu.",
  ],
  solution: "Return a new promise, store each value by index, count the finished ones, resolve when the count equals the length, and reject on the first error.",
  questions: [
    ["Why Promise.resolve(item)?", "The list can hold normal values that are not promises."],
    ["Why not results.push(value)?", "It would give the order of finishing, not the order of the input."],
  ],
});
JSV.add({
  id: 61, title: "Flatten an array", category: "Write it yourself", difficulty: "Intermediate",
  concepts: ["Recursion", "Arrays"],
  versions: [
    { name: "Problem", code: `function flatten(list) {
  const out = [];
  for (const item of list) {
    if (Array.isArray(item)) out.push(...flatten(item));
    else out.push(item);
  }
  return out;
}

console.log(flatten([1, [2, [3, [4]]]]));
console.log([1, [2, [3, [4]]]].flat());`, expectedOutput: ["[1, 2, 3, 4]", "[1, 2, [3, [4]]]"], wrongOptions: ["[1, 2, 3, 4] | [1, 2, 3, 4]", "[1, 2, [3, [4]]] | [1, 2, 3, 4]"] },
  ],
  explanation: [
    "If an item is an array, the function calls itself for that item and adds the results. Built-in flat() opens only one level unless you ask for more.",
    "Item array ayithe function thananu thane call chesukoni results add chesthundi. flat() cheppakapothe oka level matrame open chesthundi.",
  ],
  solution: "Use recursion: flatten each nested array and spread the result. The built-in way is list.flat(Infinity).",
  questions: [
    ["How do you do it without recursion?", "Use a stack: pop an item, and if it is an array push its items back."],
  ],
});
JSV.add({
  id: 62, title: "Deep clone", category: "Write it yourself", difficulty: "Advanced",
  concepts: ["Recursion", "Deep copy"],
  versions: [
    { name: "Problem", code: `function clone(value) {
  if (value === null || typeof value !== "object") return value;
  const copy = Array.isArray(value) ? [] : {};
  for (const key of Object.keys(value)) {
    copy[key] = clone(value[key]);
  }
  return copy;
}

const a = { tags: ["js"], info: { level: 1 } };
const b = clone(a);
b.info.level = 2;
b.tags.push("react");

console.log(a);
console.log(b);`, expectedOutput: ["{tags: [\"js\"], info: {level: 1}}", "{tags: [\"js\", \"react\"], info: {level: 2}}"], wrongOptions: ["{tags: [\"js\", \"react\"], info: {level: 2}} | {tags: [\"js\", \"react\"], info: {level: 2}}", "{tags: [\"js\", \"react\"], info: {level: 1}} | {tags: [\"js\", \"react\"], info: {level: 2}}"] },
  ],
  explanation: [
    "Simple values are returned as they are. For an object or array, a new empty one is made and every key is cloned in the same way, level by level.",
    "Simple values alage return avuthayi. Object leda array ayithe kottha khali daanini chesi, prathi key ni ade vidhanga clone chesthundi, level by level.",
  ],
  solution: "Recursively copy every level. Check null first, because typeof null is object.",
  questions: [
    ["What does this version not handle?", "Dates, Maps, Sets and circular references. A WeakMap of already copied objects solves the circular case."],
  ],
});
JSV.add({
  id: 63, title: "Generator function", category: "Write it yourself", difficulty: "Advanced",
  concepts: ["Generators", "Iterators"],
  versions: [
    { name: "Problem", code: `function* ids() {
  console.log("begin");
  yield 1;
  yield 2;
  return 3;
}

const it = ids();
console.log("created");
console.log(it.next());
console.log([...it]);
console.log(it.next().done);`, expectedOutput: ["created", "begin", "{value: 1, done: false}", "[2]", "true"], wrongOptions: ["begin | created | {value: 1, done: false} | [2, 3] | true", "created | begin | {value: 1, done: false} | [2, 3] | true"] },
  ],
  explanation: [
    "Calling ids() runs nothing. next() runs until a yield and pauses there. Spread takes only yielded values, so the returned 3 is not in the list.",
    "ids() call chesthe emi run avvadu. next() yield varaku run chesi pause chesthundi. Spread yield chesina values matrame teesukuntundi, return chesina 3 raadu.",
  ],
  solution: "A generator returns an iterator. Each next() resumes the body until the next yield, and keeps the local variables alive between calls.",
  questions: [
    ["Where are they used?", "Custom iterators, lazy or endless sequences, and Redux-Saga."],
  ],
});
JSV.add({
  id: 64, title: "compose and pipe", category: "Write it yourself", difficulty: "Intermediate",
  concepts: ["Higher-order functions", "reduce"],
  versions: [
    { name: "Problem", code: `const pipe = (...fns) => x => fns.reduce((v, f) => f(v), x);
const compose = (...fns) => x => fns.reduceRight((v, f) => f(v), x);

const add2 = n => n + 2;
const times3 = n => n * 3;

console.log(pipe(add2, times3)(1));
console.log(compose(add2, times3)(1));`, expectedOutput: ["9", "5"], wrongOptions: ["5 | 9", "9 | 9"] },
  ],
  explanation: [
    "pipe goes left to right: (1 + 2) * 3 = 9. compose goes right to left: 1 * 3 + 2 = 5.",
    "pipe left nunchi right: (1 + 2) * 3 = 9. compose right nunchi left: 1 * 3 + 2 = 5.",
  ],
  solution: "Both pass the output of one function to the next. pipe uses reduce, compose uses reduceRight.",
  questions: [
    ["Where have you seen compose?", "In Redux, to combine store enhancers and middleware."],
  ],
});
JSV.add({
  id: 65, title: "Group by", category: "Write it yourself", difficulty: "Intermediate",
  concepts: ["reduce", "Objects"],
  versions: [
    { name: "Problem", code: `const people = [
  { name: "Ravi", city: "Pune" },
  { name: "Asha", city: "Delhi" },
  { name: "Kiran", city: "Pune" }
];

const groups = people.reduce((acc, p) => {
  (acc[p.city] ??= []).push(p.name);
  return acc;
}, {});

console.log(groups);`, expectedOutput: ["{Pune: [\"Ravi\", \"Kiran\"], Delhi: [\"Asha\"]}"], wrongOptions: ["{Pune: [\"Kiran\"], Delhi: [\"Asha\"]}", "{Pune: 2, Delhi: 1}"] },
  ],
  explanation: [
    "acc is an object of lists. ??= makes an empty list the first time a city appears, then the name is added to that list.",
    "acc ante lists unna object. City modati sari vachinappudu ??= khali list chesthundi, tarvatha name aa list loki velthundi.",
  ],
  solution: "Reduce into an object, create the array for a key if it is missing, push the item, and return the accumulator.",
  questions: [
    ["Is there a built-in way?", "Yes, Object.groupBy(people, p => p.city) in newer browsers. It keeps the full items."],
  ],
});
JSV.problems.sort((a, b) => a.id - b.id);
