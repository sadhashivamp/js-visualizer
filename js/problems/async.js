// Event loop and async
JSV.add({
  id: 11, title: "setTimeout or Promise first", category: "Event loop and async", difficulty: "Intermediate", must: true,
  concepts: ["Event loop", "Microtask", "Task"],
  versions: [
    { name: "Problem", code: `console.log("Start");

setTimeout(() => console.log("Timeout"), 0);

Promise.resolve().then(() => console.log("Promise"));

console.log("End");`, expectedOutput: ["Start", "End", "Promise", "Timeout"], wrongOptions: ["Start | End | Timeout | Promise", "Start | Timeout | Promise | End"] },
  ],
  explanation: [
    "The main code always finishes first. Then the event loop empties the microtask queue, where promise callbacks wait. Only after that does it take a timer callback.",
    "Mundu main code antha aipothundi. Tarvatha event loop microtask queue ni khali chesthundi, promise callbacks akkade untayi. Aa tarvathe timer callback.",
  ],
  solution: "Synchronous code first, then all microtasks, then one task. Promise callbacks are microtasks and setTimeout callbacks are tasks.",
  questions: [
    ["Microtask or macrotask?", "Microtasks: then, catch, finally, await, queueMicrotask. Tasks: setTimeout, setInterval, events."],
    ["Does 0 ms mean immediately?", "No. It means as soon as possible after the current code and all microtasks."],
  ],
});
JSV.add({
  id: 12, title: "Two promises", category: "Event loop and async", difficulty: "Beginner",
  concepts: ["Microtask queue"],
  versions: [
    { name: "Problem", code: `console.log("A");

Promise.resolve().then(() => console.log("B"));
Promise.resolve().then(() => console.log("C"));

console.log("D");`, expectedOutput: ["A", "D", "B", "C"], wrongOptions: ["A | B | C | D", "A | D | C | B"] },
    { name: "Two chains", code: `Promise.resolve()
  .then(() => console.log(1))
  .then(() => console.log(2));

Promise.resolve()
  .then(() => console.log(3))
  .then(() => console.log(4));`, expectedOutput: ["1", "3", "2", "4"], wrongOptions: ["1 | 2 | 3 | 4", "1 | 3 | 4 | 2"] },
  ],
  explanation: [
    "B and C wait in the microtask queue in the order they were added. They run after the main code prints D.",
    "B, C microtask queue lo vachina order lo wait chesthayi. Main code D print chesaka avi run avuthayi.",
  ],
  solution: "Microtasks run first in, first out, after the synchronous code.",
  questions: [
    ["Why is the two-chain answer 1, 3, 2, 4?", "The second then of a chain is queued only when its first then has finished."],
  ],
});
JSV.add({
  id: 13, title: "Nested setTimeout", category: "Event loop and async", difficulty: "Beginner",
  concepts: ["Task queue", "setTimeout"],
  versions: [
    { name: "Problem", code: `console.log("Start");

setTimeout(() => {
  console.log("First");
  setTimeout(() => {
    console.log("Second");
  }, 0);
}, 0);

console.log("End");`, expectedOutput: ["Start", "End", "First", "Second"], wrongOptions: ["Start | First | Second | End", "Start | End | Second | First"] },
  ],
  explanation: [
    "The second timer does not exist until the first callback runs. So it always joins the queue later.",
    "Modati callback run ayyevaraku rendo timer puttadu. Kabatti adi eppudu tarvathe queue loki vasthundi.",
  ],
  solution: "The inner setTimeout is registered only while the outer callback runs, so its callback is a later task.",
  questions: [
    ["Why use nested setTimeout in place of setInterval?", "The next wait starts only after the work is done, so slow work never overlaps."],
  ],
});
JSV.add({
  id: 14, title: "Promise chain", category: "Event loop and async", difficulty: "Beginner",
  concepts: ["Promises", "then"],
  versions: [
    { name: "Problem", code: `Promise.resolve(10)
  .then(value => {
    console.log(value);
    return value * 2;
  })
  .then(value => {
    console.log(value);
    return value * 3;
  })
  .then(value => console.log(value));`, expectedOutput: ["10", "20", "60"], wrongOptions: ["10 | 10 | 10", "10 | 20 | 30"] },
    { name: "Forgot return", code: `Promise.resolve(10)
  .then(value => {
    value * 2;
  })
  .then(value => console.log(value));`, expectedOutput: ["undefined"], wrongOptions: ["20", "10"] },
  ],
  explanation: [
    "Every then returns a new promise. What you return from one callback becomes the value for the next one.",
    "Prathi then kottha promise isthundi. Oka callback lo return chesindi tarvathi callback ki value ga velthundi.",
  ],
  solution: "then returns a new promise that resolves with the callback's return value, so values pass down the chain.",
  questions: [
    ["What if a then returns nothing?", "The next then receives undefined."],
    ["What if it returns a promise?", "The chain waits for that promise and passes on its result."],
  ],
});
JSV.add({
  id: 15, title: "async and await", category: "Event loop and async", difficulty: "Intermediate", must: true,
  concepts: ["async/await", "Microtask"],
  versions: [
    { name: "Problem", code: `async function test() {
  console.log("A");
  await Promise.resolve();
  console.log("B");
}

console.log("Start");
test();
console.log("End");`, expectedOutput: ["Start", "A", "End", "B"], wrongOptions: ["Start | A | B | End", "Start | End | A | B"] },
  ],
  explanation: [
    "An async function runs normally until the first await. There it pauses and leaves the call stack. The outside code continues, and the rest runs later as a microtask.",
    "async function modati await varaku mamuluga run avuthundi. Akkada pause ayyi call stack nunchi bayataki vasthundi. Bayata code continue avuthundi, migilindi microtask ga run avuthundi.",
  ],
  solution: "Code before the first await is synchronous. Code after it runs as a microtask once the awaited promise settles.",
  questions: [
    ["Does await block the main thread?", "No. Only that async function is paused."],
    ["What does an async function return?", "Always a promise."],
  ],
});
JSV.add({
  id: 25, title: "Promise.all", category: "Event loop and async", difficulty: "Intermediate",
  concepts: ["Promise.all"],
  versions: [
    { name: "Problem", code: `const p1 = Promise.resolve("A");
const p2 = Promise.resolve("B");
const p3 = Promise.resolve("C");

Promise.all([p1, p2, p3]).then(console.log);`, expectedOutput: ["[\"A\", \"B\", \"C\"]"], wrongOptions: ["A | B | C", "undefined"] },
    { name: "One rejects", code: `Promise.all([
  Promise.resolve("A"),
  Promise.reject("B failed"),
  Promise.resolve("C")
])
  .then(v => console.log("ok", v))
  .catch(e => console.log("error", e));`, expectedOutput: ["error B failed"], wrongOptions: ["ok [\"A\", \"C\"]", "ok [\"A\", undefined, \"C\"]"] },
    { name: "Order of results", code: `const wait = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));

Promise.all([wait(30, "slow"), wait(10, "fast")])
  .then(v => console.log(v));`, expectedOutput: ["[\"slow\", \"fast\"]"], wrongOptions: ["[\"fast\", \"slow\"]", "fast | slow"] },
  ],
  explanation: [
    "Promise.all waits for every promise and gives one array. The order is the order you wrote, not the order they finished.",
    "Promise.all anni promises kosam wait chesi oka array isthundi. Order nuvvu rasina order, mundu aipoyina order kaadu.",
  ],
  solution: "Promise.all resolves with an array in input order, or rejects as soon as any one promise rejects.",
  questions: [
    ["What happens to the others if one rejects?", "They keep running, but their results are ignored."],
    ["all or allSettled?", "all fails fast. allSettled waits for everyone and tells you which passed and which failed."],
  ],
});
JSV.add({
  id: 28, title: "Event loop challenge", category: "Event loop and async", difficulty: "Advanced",
  concepts: ["Event loop", "Microtask", "Task"],
  versions: [
    { name: "Problem", code: `console.log("1");

setTimeout(() => console.log("2"), 0);

Promise.resolve().then(() => {
  console.log("3");
  setTimeout(() => console.log("4"), 0);
});

queueMicrotask(() => console.log("5"));

console.log("6");`, expectedOutput: ["1", "6", "3", "5", "2", "4"], wrongOptions: ["1 | 6 | 5 | 3 | 2 | 4", "1 | 6 | 3 | 5 | 4 | 2"] },
  ],
  explanation: [
    "Main code prints 1 and 6. Then the microtasks run in order: 3, then 5. The timer for 2 was registered before the timer for 4, so 2 comes first.",
    "Main code 1, 6 print chesthundi. Tarvatha microtasks order lo: 3, 5. 2 timer mundu register ayyindi, 4 tarvatha, kabatti 2 mundu.",
  ],
  solution: "Sync code, then all microtasks in order, then the timers in the order they were registered.",
  questions: [
    ["Are then and queueMicrotask in the same queue?", "Yes. Both use the one microtask queue."],
    ["When would 4 print before 2?", "If the timer for 2 had a longer delay."],
  ],
});
JSV.add({
  id: 29, title: "Promise error handling", category: "Event loop and async", difficulty: "Intermediate", must: true,
  concepts: ["catch", "Promises"],
  versions: [
    { name: "Problem", code: `Promise.resolve()
  .then(() => {
    throw new Error("Something went wrong");
  })
  .then(() => {
    console.log("Success");
  })
  .catch(() => {
    console.log("Error handled");
  })
  .then(() => {
    console.log("Completed");
  });`, expectedOutput: ["Error handled", "Completed"], wrongOptions: ["Error handled", "Success | Completed"] },
    { name: "With finally", code: `Promise.reject("bad")
  .catch(e => {
    console.log(e);
    return "fixed";
  })
  .finally(() => {
    console.log("clean up");
    return "ignored";
  })
  .then(v => console.log(v));`, expectedOutput: ["bad", "clean up", "fixed"], wrongOptions: ["bad | clean up | ignored", "bad | clean up | undefined"] },
  ],
  explanation: [
    "An error skips every then until it reaches a catch. The catch handles it and returns normally, so the chain is healthy again and the next then runs.",
    "Error vasthe catch vachevaraku anni then lu skip avuthayi. catch daanini handle chesi mamuluga return chesthundi, kabatti chain malli bagundi, next then run avuthundi.",
  ],
  solution: "A rejection skips to the next catch. catch returns a new resolved promise, so the chain continues after it.",
  questions: [
    ["How do you stop the chain after catch?", "Throw again inside catch."],
    ["What does finally receive?", "Nothing. It passes the earlier value through and ignores its own return value."],
  ],
});
JSV.add({
  id: 43, title: "new Promise runs now", category: "Event loop and async", difficulty: "Intermediate",
  concepts: ["Promise constructor"],
  versions: [
    { name: "Problem", code: `console.log(1);

const p = new Promise(resolve => {
  console.log(2);
  resolve(4);
  console.log(3);
});

p.then(v => console.log(v));
console.log(5);`, expectedOutput: ["1", "2", "3", "5", "4"], wrongOptions: ["1 | 5 | 2 | 3 | 4", "1 | 2 | 5 | 4"] },
    { name: "Resolve two times", code: `new Promise((resolve, reject) => {
  resolve("first");
  resolve("second");
  reject("third");
}).then(v => console.log(v), e => console.log("error", e));`, expectedOutput: ["first"], wrongOptions: ["first | second", "error third"] },
  ],
  explanation: [
    "The function given to new Promise runs immediately, like normal code. resolve does not stop it, so 3 still prints. Only the then callback waits.",
    "new Promise ki ichina function ventane run avuthundi. resolve daanini aapadu, kabatti 3 kuda print avuthundi. then callback matrame wait chesthundi.",
  ],
  solution: "The executor is synchronous. resolve only settles the promise. Callbacks in then are always asynchronous.",
  questions: [
    ["Can a promise change after it is settled?", "No. Only the first resolve or reject counts."],
  ],
});
JSV.add({
  id: 44, title: "The classic async order question", category: "Event loop and async", difficulty: "Advanced", must: true,
  concepts: ["async/await", "Event loop"],
  versions: [
    { name: "Problem", code: `async function async1() {
  console.log("async1 start");
  await async2();
  console.log("async1 end");
}

async function async2() {
  console.log("async2");
}

console.log("script start");
setTimeout(() => console.log("timer"), 0);
async1();
new Promise(resolve => {
  console.log("promise");
  resolve();
}).then(() => console.log("then"));
console.log("script end");`, expectedOutput: ["script start", "async1 start", "async2", "promise", "script end", "async1 end", "then", "timer"], wrongOptions: ["script start | async1 start | async2 | async1 end | promise | script end | then | timer", "script start | async1 start | async2 | promise | script end | then | async1 end | timer"] },
  ],
  explanation: [
    "Read the sync parts first: both async functions run until await, and the executor runs at once. Then the microtasks run in the order they were queued: async1 end, then. The timer is last.",
    "Mundu sync parts chudu: async functions await varaku run avuthayi, executor ventane run avuthundi. Tarvatha microtasks queue order lo: async1 end, then. Chivariki timer.",
  ],
  solution: "await async2() runs async2 synchronously, then queues the rest of async1 as a microtask before the then callback is queued.",
  questions: [
    ["What is a good method for these questions?", "Write three lists: sync, microtasks, tasks. Fill them while reading, then join them."],
  ],
});
JSV.add({
  id: 45, title: "Microtasks can block timers", category: "Event loop and async", difficulty: "Advanced",
  concepts: ["Microtask queue", "Starvation"],
  versions: [
    { name: "Problem", code: `setTimeout(() => console.log("timer"), 0);

let n = 0;
function again() {
  console.log("micro", ++n);
  if (n < 3) queueMicrotask(again);
}
queueMicrotask(again);`, expectedOutput: ["micro 1", "micro 2", "micro 3", "timer"], wrongOptions: ["micro 1 | timer | micro 2 | micro 3", "timer | micro 1 | micro 2 | micro 3"] },
  ],
  explanation: [
    "The event loop empties the whole microtask queue, including microtasks that are added while it is emptying. So the timer waits for all of them.",
    "Event loop microtask queue ni poorthiga khali chesthundi, madhyalo kottha ga vachinavi kuda. Kabatti timer anniti kosam wait chesthundi.",
  ],
  solution: "All microtasks run before the next task, even newly added ones. An endless chain of microtasks would freeze the page.",
  questions: [
    ["How do you let the page update in long work?", "Split the work with setTimeout, so that rendering can happen between the tasks."],
  ],
});
JSV.add({
  id: 46, title: "forEach with async", category: "Event loop and async", difficulty: "Intermediate", must: true,
  concepts: ["forEach", "async/await"],
  versions: [
    { name: "Problem", code: `const wait = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  [1, 2].forEach(async n => {
    await wait(10);
    console.log(n);
  });
  console.log("finished");
}
run();`, expectedOutput: ["finished", "1", "2"], wrongOptions: ["1 | 2 | finished", "finished"] },
    { name: "Fix: for of", code: `const wait = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  for (const n of [1, 2]) {
    await wait(10);
    console.log(n);
  }
  console.log("finished");
}
run();`, expectedOutput: ["1", "2", "finished"], wrongOptions: ["finished | 1 | 2", "1 | finished | 2"] },
  ],
  explanation: [
    "forEach calls each async callback and does not wait for the promises they return. So finished prints first.",
    "forEach prathi async callback ni call chesthundi, kani avi return chese promises kosam wait cheyyadu. Kabatti finished mundu vasthundi.",
  ],
  solution: "forEach ignores returned promises. Use for...of with await for one by one, or Promise.all with map for all together.",
  questions: [
    ["for...of or Promise.all?", "for...of runs them one after another. Promise.all with map starts them all at once."],
  ],
});
JSV.add({
  id: 47, title: "One by one or together", category: "Event loop and async", difficulty: "Intermediate",
  concepts: ["await", "Parallel work"],
  versions: [
    { name: "Problem", code: `const job = (name, ms) => new Promise(r => {
  console.log("start", name);
  setTimeout(() => r(name), ms);
});

async function run() {
  await job("A", 20);
  await job("B", 10);
  console.log("all done");
}
run();
console.log("outside");`, expectedOutput: ["start A", "outside", "start B", "all done"], wrongOptions: ["start A | start B | outside | all done", "start A | start B | all done | outside"] },
    { name: "Together", code: `const job = (name, ms) => new Promise(r => {
  console.log("start", name);
  setTimeout(() => r(name), ms);
});

async function run() {
  const a = job("A", 20);
  const b = job("B", 10);
  await a;
  await b;
  console.log("all done");
}
run();
console.log("outside");`, expectedOutput: ["start A", "start B", "outside", "all done"], wrongOptions: ["start A | outside | start B | all done", "outside | start A | start B | all done"] },
  ],
  explanation: [
    "In the first version B does not start until A is finished, so it takes 20 + 10 ms. In the second version both start at once, so it takes about 20 ms.",
    "Modati daanilo A aipoyevaraku B start avvadu, 20 + 10 ms padathundi. Rendo daanilo rendu okesari start avuthayi, 20 ms chalu.",
  ],
  solution: "await right after each call makes them sequential. Start the promises first, then await them, to run them concurrently.",
  questions: [
    ["What is the safest way to run them together?", "Promise.all, because it also handles a rejection from any of them."],
  ],
});
JSV.add({
  id: 48, title: "try/catch that misses the error", category: "Event loop and async", difficulty: "Intermediate",
  concepts: ["try/catch", "await"],
  versions: [
    { name: "Problem", code: `try {
  setTimeout(() => {
    throw new Error("late");
  }, 0);
  console.log("no error yet");
} catch (e) {
  console.log("caught");
}`, expectedOutput: ["no error yet", "Uncaught Error: late"], wrongOptions: ["no error yet | caught", "caught"] },
    { name: "Missing await", code: `async function load() {
  throw new Error("failed");
}

async function run() {
  try {
    load();
    console.log("looks fine");
  } catch (e) {
    console.log("caught");
  }
}
run();`, expectedOutput: ["looks fine", "Uncaught (in promise) Error: failed"], wrongOptions: ["caught", "looks fine | caught"] },
    { name: "Fixed with await", code: `async function load() {
  throw new Error("failed");
}

async function run() {
  try {
    await load();
    console.log("looks fine");
  } catch (e) {
    console.log("caught", e.message);
  }
}
run();`, expectedOutput: ["caught failed"], wrongOptions: ["looks fine", "looks fine | caught failed"] },
  ],
  explanation: [
    "try/catch protects only the code that runs while it is on the call stack. The timer callback runs later, when the try block is already gone.",
    "try/catch call stack meeda unnappudu run ayye code ne kaapaduthundi. Timer callback tarvatha run avuthundi, appatiki try block aipoyindi.",
  ],
  solution: "An async error happens after try has finished. Put try/catch inside the callback, or await the promise inside try.",
  questions: [
    ["Why does await make it work?", "await throws the rejection at that line, inside the try block."],
  ],
});
JSV.add({
  id: 49, title: "race, any and allSettled", category: "Event loop and async", difficulty: "Intermediate",
  concepts: ["Promise.race", "Promise.any", "Promise.allSettled"],
  versions: [
    { name: "Problem", code: `const ok = (v, ms) => new Promise(r => setTimeout(() => r(v), ms));
const bad = (v, ms) => new Promise((_, r) => setTimeout(() => r(v), ms));

const list = () => [bad("X", 10), ok("Y", 20)];

Promise.race(list()).then(v => console.log("race", v), e => console.log("race error", e));
Promise.any(list()).then(v => console.log("any", v), e => console.log("any error", e));
Promise.allSettled(list()).then(r => console.log(r.map(x => x.status)));`, expectedOutput: ["race error X", "any Y", "[\"rejected\", \"fulfilled\"]"], wrongOptions: ["race Y | any Y | [\"rejected\", \"fulfilled\"]", "race error X | any error X | [\"rejected\"]"] },
  ],
  explanation: [
    "race takes the first one to finish, good or bad. any takes the first good one. allSettled waits for everyone and never rejects.",
    "race mundu aipoyina daanini teesukuntundi, success ayina fail ayina. any modati success teesukuntundi. allSettled andari kosam wait chesthundi, reject avvadu.",
  ],
  solution: "race: first settled. any: first fulfilled. all: every one fulfilled. allSettled: a report on every one.",
  questions: [
    ["Give a use for race.", "A timeout: race the request against a promise that rejects after 5 seconds."],
    ["When does any reject?", "Only when all of them reject, with an AggregateError."],
  ],
});
