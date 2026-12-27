// Objects and references
JSV.add({
  id: 16, title: "Object reference", category: "Objects and references", difficulty: "Beginner", must: true,
  concepts: ["References"],
  versions: [
    { name: "Problem", code: `const user1 = { name: "John" };
const user2 = user1;

user2.name = "David";

console.log(user1.name);
console.log(user2.name);`, expectedOutput: ["David", "David"], wrongOptions: ["John | David", "TypeError"] },
    { name: "Compare objects", code: `const a = { id: 1 };
const b = { id: 1 };
const c = a;

console.log(a === b);
console.log(a === c);`, expectedOutput: ["false", "true"], wrongOptions: ["true | true", "false | false"] },
  ],
  explanation: [
    "user2 = user1 does not copy the object. Both names point to the same object, so a change through one name is seen through the other.",
    "user2 = user1 ante object copy avvadu. Rendu perlu okate object ni chupisthayi, kabatti oka peru tho maristhe rendo daanilo kuda kanipisthundi.",
  ],
  solution: "Objects are assigned by reference. Both variables hold a reference to one object.",
  questions: [
    ["How do you make an independent copy?", "{ ...user1 } for one level, structuredClone(user1) for all levels."],
    ["Why can a const object change?", "const protects the variable from reassignment, not the content of the object."],
  ],
});
JSV.add({
  id: 17, title: "Shallow copy", category: "Objects and references", difficulty: "Intermediate", must: true,
  concepts: ["Spread", "Shallow copy", "Deep copy"],
  versions: [
    { name: "Problem", code: `const user1 = {
  name: "John",
  address: { city: "Hyderabad" }
};

const user2 = { ...user1 };
user2.name = "David";
user2.address.city = "Chennai";

console.log(user1.name, user1.address.city);
console.log(user2.name, user2.address.city);`, expectedOutput: ["John Chennai", "David Chennai"], wrongOptions: ["John Hyderabad | David Chennai", "David Chennai | David Chennai"] },
    { name: "Fix: deep copy", code: `const user1 = {
  name: "John",
  address: { city: "Hyderabad" }
};

const user2 = structuredClone(user1);
user2.address.city = "Chennai";

console.log(user1.address.city);
console.log(user2.address.city);`, expectedOutput: ["Hyderabad", "Chennai"], wrongOptions: ["Chennai | Chennai", "Hyderabad | Hyderabad"] },
  ],
  explanation: [
    "Spread copies only the first level. name is copied, but address is a reference, so both users share the same address object.",
    "Spread modati level ne copy chesthundi. name copy ayyindi, kani address reference, kabatti iddaridi okate address object.",
  ],
  solution: "Spread makes a shallow copy. Nested objects are still shared, so changing them affects both.",
  questions: [
    ["How do you make a deep copy?", "structuredClone(obj), or a recursive clone function."],
    ["How do you update nested state in React?", "Copy every level that changes: { ...user, address: { ...user.address, city } }."],
  ],
});
JSV.add({
  id: 26, title: "Object.freeze", category: "Objects and references", difficulty: "Intermediate",
  concepts: ["Object.freeze", "Shallow"],
  versions: [
    { name: "Problem", code: `const user = {
  name: "John",
  address: { city: "Hyderabad" }
};

Object.freeze(user);
user.name = "David";
user.address.city = "Chennai";

console.log(user.name);
console.log(user.address.city);`, expectedOutput: ["John", "Chennai"], wrongOptions: ["John | Hyderabad", "David | Chennai"] },
    { name: "In strict mode", code: `"use strict";
const user = Object.freeze({ name: "John" });
user.name = "David";
console.log(user.name);`, expectedOutput: ["Uncaught TypeError: Cannot assign to read only property 'name' of object '#<Object>'"], wrongOptions: ["John", "David"] },
  ],
  explanation: [
    "freeze locks only the first level. Changing name is quietly ignored. address is a different object that was never frozen, so its city changes.",
    "freeze modati level ne lock chesthundi. name marchina emi avvadu. address vere object, daanini freeze cheyyaledu, kabatti city maruthundi.",
  ],
  solution: "Object.freeze is shallow. For a deep freeze, freeze every nested object too.",
  questions: [
    ["freeze or const?", "const stops reassigning the variable. freeze stops changing the object."],
    ["freeze or seal?", "seal lets you change existing values but not add or remove properties."],
  ],
});
JSV.add({
  id: 50, title: "Object keys become strings", category: "Objects and references", difficulty: "Advanced",
  concepts: ["Object keys", "Map"],
  versions: [
    { name: "Problem", code: `const a = {};
const b = { key: "b" };
const c = { key: "c" };

a[b] = 123;
a[c] = 456;

console.log(a[b]);
console.log(Object.keys(a));`, expectedOutput: ["456", "[\"[object Object]\"]"], wrongOptions: ["123 | [\"b\", \"c\"]", "undefined | []"] },
  ],
  explanation: [
    "A normal object can have only strings or symbols as keys. Both b and c turn into the text [object Object], so the second write replaces the first.",
    "Object lo keys string leda symbol matrame. b, c rendu [object Object] ane text ga marathayi, kabatti rendo value modati daanini replace chesthundi.",
  ],
  solution: "Object keys are converted to strings, so two different objects become the same key. Use a Map for object keys.",
  questions: [
    ["What does Map do differently?", "It keeps the object itself as the key, so b and c stay separate."],
  ],
});
JSV.add({
  id: 51, title: "Passing an object to a function", category: "Objects and references", difficulty: "Intermediate",
  concepts: ["Pass by value", "References"],
  versions: [
    { name: "Problem", code: `function change(obj) {
  obj.age = 30;
  obj = { age: 99 };
  obj.age = 100;
}

const person = { age: 20 };
change(person);
console.log(person.age);`, expectedOutput: ["30"], wrongOptions: ["100", "20"] },
  ],
  explanation: [
    "obj starts as a copy of the reference, so obj.age = 30 changes the real person. Then obj points to a new object, and later changes do not touch person.",
    "Modata obj, person okate object ni chupisthayi, kabatti obj.age = 30 person ni marusthundi. Tarvatha obj kottha object ni chupisthundi, ika person ki emi avvadu.",
  ],
  solution: "JavaScript passes the reference by value. You can change the object inside, but reassigning the parameter does not affect the caller.",
  questions: [
    ["Is JavaScript pass by reference?", "No. It always passes a value. For objects, that value is a reference."],
  ],
});
JSV.add({
  id: 54, title: "What JSON copy loses", category: "Objects and references", difficulty: "Intermediate",
  concepts: ["JSON", "Deep copy"],
  versions: [
    { name: "Problem", code: `const original = {
  a: undefined,
  b: () => 1,
  c: NaN,
  d: null
};

const copy = JSON.parse(JSON.stringify(original));
console.log(copy);`, expectedOutput: ["{c: null, d: null}"], wrongOptions: ["{a: undefined, b: ƒ b, c: NaN, d: null}", "{a: null, b: null, c: null, d: null}"] },
  ],
  explanation: [
    "JSON has no undefined and no functions, so those keys disappear. NaN is not valid in JSON either, so it becomes null.",
    "JSON lo undefined, functions levu, kabatti aa keys maayam avuthayi. NaN kuda ledu, adi null avuthundi.",
  ],
  solution: "JSON.stringify drops undefined and functions, turns NaN into null and dates into strings, and fails on circular references.",
  questions: [
    ["What is a better deep copy?", "structuredClone. It keeps dates, Maps, Sets and circular references, but it throws on functions."],
  ],
});
// Arrays
JSV.add({
  id: 18, title: "What push returns", category: "Arrays", difficulty: "Beginner",
  concepts: ["push", "Mutation"],
  versions: [
    { name: "Problem", code: `const numbers = [1, 2, 3];
const result = numbers.push(4);

console.log(numbers);
console.log(result);`, expectedOutput: ["[1, 2, 3, 4]", "4"], wrongOptions: ["[1, 2, 3] | [1, 2, 3, 4]", "[1, 2, 3, 4] | [1, 2, 3, 4]"] },
  ],
  explanation: [
    "push changes the same array and returns its new length, which is 4. It does not return the array.",
    "push ade array ni marchi, kottha length return chesthundi, adi 4. Array ni return cheyyadu.",
  ],
  solution: "push mutates the array and returns the new length.",
  questions: [
    ["How is it different from map?", "map leaves the array alone and returns a new one."],
    ["Which methods change the array?", "push, pop, shift, unshift, splice, sort, reverse and fill."],
    ["Why avoid push on React state?", "The reference stays the same, so React may not re-render. Use [...list, item]."],
  ],
});
JSV.add({
  id: 19, title: "map or forEach", category: "Arrays", difficulty: "Beginner",
  concepts: ["map", "forEach"],
  versions: [
    { name: "Problem", code: `const numbers = [1, 2, 3];

const a = numbers.map(n => n * 2);
const b = numbers.forEach(n => n * 2);

console.log(a);
console.log(b);`, expectedOutput: ["[2, 4, 6]", "undefined"], wrongOptions: ["[2, 4, 6] | [2, 4, 6]", "[1, 2, 3] | undefined"] },
    { name: "Missing return", code: `const result = [1, 2, 3].map(n => {
  n * 2;
});
console.log(result);`, expectedOutput: ["[undefined, undefined, undefined]"], wrongOptions: ["[2, 4, 6]", "[]"] },
  ],
  explanation: [
    "map collects what every callback returns into a new array. forEach throws the returned values away and gives undefined.",
    "map prathi callback return chesina value ni kottha array lo pedathundi. forEach aa values ni vadilesi undefined isthundi.",
  ],
  solution: "Use map to build a new array, and forEach for side effects such as logging.",
  questions: [
    ["Can you break out of forEach?", "No. Use for...of, some or every."],
    ["Can you chain after forEach?", "No, because it returns undefined."],
  ],
});
JSV.add({
  id: 21, title: "reduce", category: "Arrays", difficulty: "Intermediate", must: true,
  concepts: ["reduce"],
  versions: [
    { name: "Problem", code: `const numbers = [1, 2, 3, 4];

const result = numbers.reduce((acc, curr) => {
  return acc + curr;
}, 0);

console.log(result);`, expectedOutput: ["10"], wrongOptions: ["4", "[1, 3, 6, 10]"] },
    { name: "Find the maximum", code: `const max = [3, 9, 2].reduce((acc, curr) => curr > acc ? curr : acc);
console.log(max);`, expectedOutput: ["9"], wrongOptions: ["3", "2"] },
    { name: "Count words", code: `const words = ["a", "b", "a"];

const count = words.reduce((acc, w) => {
  acc[w] = (acc[w] || 0) + 1;
  return acc;
}, {});

console.log(count);`, expectedOutput: ["{a: 2, b: 1}"], wrongOptions: ["{a: 1, b: 1}", "3"] },
    { name: "Empty array", code: `console.log([].reduce((a, b) => a + b, 0));
console.log([].reduce((a, b) => a + b));`, expectedOutput: ["0", "Uncaught TypeError: Reduce of empty array with no initial value"], wrongOptions: ["0 | undefined", "0 | 0"] },
  ],
  explanation: [
    "acc is the running answer and curr is the present item. What you return becomes acc for the next item: 1, 3, 6, 10.",
    "acc ante ippativaraku vachina answer, curr ante ippati item. Nuvvu return chesindi next item ki acc avuthundi: 1, 3, 6, 10.",
  ],
  solution: "reduce turns an array into one value by passing an accumulator from item to item.",
  questions: [
    ["What if there is no starting value?", "The first item becomes acc and the loop starts from the second item."],
    ["What is the common mistake?", "Forgetting to return acc, which makes it undefined in the next round."],
  ],
});
JSV.add({
  id: 55, title: "Default sort", category: "Arrays", difficulty: "Beginner",
  concepts: ["sort"],
  versions: [
    { name: "Problem", code: `const nums = [10, 9, 1, 100];
const sorted = nums.sort();

console.log(sorted);
console.log(nums === sorted);`, expectedOutput: ["[1, 10, 100, 9]", "true"], wrongOptions: ["[1, 9, 10, 100] | false", "[1, 9, 10, 100] | true"] },
    { name: "Fix", code: `const nums = [10, 9, 1, 100];
const sorted = [...nums].sort((a, b) => a - b);

console.log(sorted);
console.log(nums);`, expectedOutput: ["[1, 9, 10, 100]", "[10, 9, 1, 100]"], wrongOptions: ["[1, 9, 10, 100] | [1, 9, 10, 100]", "[100, 10, 9, 1] | [10, 9, 1, 100]"] },
  ],
  explanation: [
    "Without a compare function, sort turns the items into text and compares the text. \"100\" comes before \"9\". It also changes the original array.",
    "Compare function lekapothe sort items ni text ga marchi compare chesthundi. \"100\", \"9\" kante mundu vasthundi. Original array kuda maruthundi.",
  ],
  solution: "The default sort is by string order and it mutates the array. For numbers use sort((a, b) => a - b) on a copy.",
  questions: [
    ["What does a - b mean?", "A negative result puts a first. A positive result puts b first."],
  ],
});
JSV.add({
  id: 56, title: "map with parseInt", category: "Arrays", difficulty: "Advanced",
  concepts: ["map", "parseInt"],
  versions: [
    { name: "Problem", code: `console.log(["1", "2", "3"].map(parseInt));
console.log(["1", "2", "3"].map(Number));`, expectedOutput: ["[1, NaN, NaN]", "[1, 2, 3]"], wrongOptions: ["[1, 2, 3] | [1, 2, 3]", "[NaN, NaN, NaN] | [1, 2, 3]"] },
  ],
  explanation: [
    "map passes the item and the index. parseInt uses the second value as the number base: parseInt(\"2\", 1) and parseInt(\"3\", 2) are not valid, so they give NaN.",
    "map item tho paatu index kuda isthundi. parseInt rendo value ni base ga teesukuntundi: parseInt(\"2\", 1), parseInt(\"3\", 2) valid kaavu, kabatti NaN.",
  ],
  solution: "map calls parseInt(item, index), so the index is used as the radix. Use Number, or s => parseInt(s, 10).",
  questions: [
    ["Why does the first one work?", "Base 0 means choose automatically, which is 10 here."],
  ],
});
JSV.add({
  id: 57, title: "slice or splice", category: "Arrays", difficulty: "Beginner",
  concepts: ["slice", "splice"],
  versions: [
    { name: "Problem", code: `const list = ["a", "b", "c", "d"];

console.log(list.slice(1, 3));
console.log(list);
console.log(list.splice(1, 2));
console.log(list);`, expectedOutput: ["[\"b\", \"c\"]", "[\"a\", \"b\", \"c\", \"d\"]", "[\"b\", \"c\"]", "[\"a\", \"d\"]"], wrongOptions: ["[\"b\", \"c\"] | [\"a\", \"d\"] | [] | [\"a\", \"d\"]", "[\"b\", \"c\", \"d\"] | [\"a\", \"b\", \"c\", \"d\"] | [\"b\"] | [\"a\", \"c\", \"d\"]"] },
  ],
  explanation: [
    "slice(start, end) copies a part and leaves the array alone. splice(start, count) cuts items out of the array itself.",
    "slice(start, end) oka part copy chesthundi, array marchadu. splice(start, count) array nunchi items ni teesesthundi.",
  ],
  solution: "slice returns a copy and does not mutate. splice removes or inserts in place and returns the removed items.",
  questions: [
    ["Is the end index of slice included?", "No. slice(1, 3) gives the items at 1 and 2."],
    ["How do you insert with splice?", "list.splice(1, 0, \"x\") removes nothing and inserts x at index 1."],
  ],
});
// Types and operators
JSV.add({
  id: 20, title: "== and ===", category: "Types and operators", difficulty: "Beginner", must: true,
  concepts: ["Equality", "Type coercion"],
  versions: [
    { name: "Problem", code: `console.log([] == false);
console.log([] === false);
console.log("5" == 5);
console.log("5" === 5);`, expectedOutput: ["true", "false", "true", "false"], wrongOptions: ["false | false | true | false", "true | false | false | false"] },
    { name: "null and undefined", code: `console.log(null == undefined);
console.log(null === undefined);
console.log(null == 0);
console.log(null >= 0);`, expectedOutput: ["true", "false", "false", "true"], wrongOptions: ["true | false | true | true", "false | false | false | false"] },
  ],
  explanation: [
    "== changes the types before comparing. [] becomes \"\", then 0, and false becomes 0, so they are equal. === never changes types, so different types are never equal.",
    "== compare chese mundu types marusthundi. [] mundu \"\", tarvatha 0 avuthundi, false kuda 0, kabatti equal. === types marchadu, vere types ayithe eppudu false.",
  ],
  solution: "== converts types and then compares. === compares type and value with no conversion. Use === by default.",
  questions: [
    ["What is type coercion?", "JavaScript changing a value to another type automatically."],
    ["When is == useful?", "value == null is a short check for both null and undefined."],
  ],
});
JSV.add({
  id: 22, title: "Optional chaining", category: "Types and operators", difficulty: "Beginner",
  concepts: ["Optional chaining"],
  versions: [
    { name: "Problem", code: `const user = {
  profile: { name: "John" }
};

console.log(user.profile?.name);
console.log(user.address?.city);
console.log(user.address.city);`, expectedOutput: ["John", "undefined", "Uncaught TypeError: Cannot read properties of undefined (reading 'city')"], wrongOptions: ["John | undefined | undefined", "John | TypeError"] },
  ],
  explanation: [
    "?. stops and gives undefined when the thing before it is null or undefined. A plain dot on undefined throws an error.",
    "?. ki mundu unnadi null leda undefined ayithe, akkade aagi undefined isthundi. Mamulu dot undefined meeda vaadithe error.",
  ],
  solution: "Optional chaining short-circuits to undefined when the left side is null or undefined, so it avoids the TypeError.",
  questions: [
    ["When should you use it?", "For data that can really be missing, such as an API response. Using it everywhere hides bugs."],
    ["Does it work for calls?", "Yes: obj.method?.() calls the method only if it exists."],
  ],
});
JSV.add({
  id: 23, title: "|| or ??", category: "Types and operators", difficulty: "Beginner",
  concepts: ["Nullish coalescing", "Falsy values"],
  versions: [
    { name: "Problem", code: `console.log(0 || 100);
console.log(0 ?? 100);
console.log(null || 50);
console.log(null ?? 50);`, expectedOutput: ["100", "0", "50", "50"], wrongOptions: ["100 | 100 | 50 | 50", "0 | 0 | 50 | 50"] },
  ],
  explanation: [
    "|| uses the right side for any falsy value: 0, \"\", false, null, undefined, NaN. ?? uses it only for null and undefined, so 0 is kept.",
    "|| edhi falsy ayina right side teesukuntundi: 0, \"\", false, null, undefined, NaN. ?? null, undefined ki matrame, kabatti 0 alage untundi.",
  ],
  solution: "|| falls back on any falsy value. ?? falls back only on null or undefined.",
  questions: [
    ["When would you use each?", "?? for defaults where 0, false or an empty string are valid. || when every falsy value should be replaced."],
  ],
});
JSV.add({
  id: 24, title: "Map and Set", category: "Types and operators", difficulty: "Beginner",
  concepts: ["Map", "Set"],
  versions: [
    { name: "Problem", code: `const map = new Map();
map.set("name", "John");
map.set("age", 25);
map.set("name", "David");

console.log(map.size);
console.log(map.get("name"));`, expectedOutput: ["2", "David"], wrongOptions: ["3 | David", "2 | John"] },
    { name: "Set removes repeats", code: `const nums = [1, 2, 2, 3, "3"];
const unique = [...new Set(nums)];
console.log(unique);
console.log(new Set([NaN, NaN]).size);`, expectedOutput: ["[1, 2, 3, \"3\"]", "1"], wrongOptions: ["[1, 2, 3] | 1", "[1, 2, 3, \"3\"] | 2"] },
  ],
  explanation: [
    "A Map has one value for each key. Setting name again replaces John with David, so there are still two keys.",
    "Map lo oka key ki oke value. name ni malli set chesthe John poyi David vasthundi, kabatti keys inka rende.",
  ],
  solution: "Map keys are unique, so setting an existing key updates its value and the size stays the same.",
  questions: [
    ["How is a Map different from an object?", "Any type can be a key, it has size, and it is directly iterable in insertion order."],
    ["When do you use a Set?", "For unique values and fast has() checks."],
  ],
});
JSV.add({
  id: 33, title: "typeof surprises", category: "Types and operators", difficulty: "Beginner",
  concepts: ["typeof"],
  versions: [
    { name: "Problem", code: `console.log(typeof null);
console.log(typeof []);
console.log(typeof NaN);
console.log(typeof function () {});
console.log(typeof typeof 1);`, expectedOutput: ["object", "object", "number", "function", "string"], wrongOptions: ["null | array | NaN | function | number", "object | array | number | function | number"] },
  ],
  explanation: [
    "typeof null is an old bug that can never be fixed. Arrays are objects. NaN is a number value. typeof always returns text, so typeof of that text is string.",
    "typeof null object raavadam patha bug, daanini marchaleru. Arrays kuda objects ye. NaN number type. typeof eppudu text isthundi, kabatti daani typeof string.",
  ],
  solution: "null gives object for historical reasons, arrays are objects, and NaN is of type number.",
  questions: [
    ["How do you check for an array?", "Array.isArray(value)."],
    ["How do you check for null?", "value === null."],
  ],
});
JSV.add({
  id: 34, title: "Adding and subtracting types", category: "Types and operators", difficulty: "Intermediate",
  concepts: ["Type coercion"],
  versions: [
    { name: "Problem", code: `console.log("5" + 3);
console.log("5" - 3);
console.log(1 + 2 + "3");
console.log("1" + 2 + 3);
console.log(true + true);
console.log([] + {});`, expectedOutput: ["53", "2", "33", "123", "2", "[object Object]"], wrongOptions: ["8 | 2 | 6 | 6 | 2 | [object Object]", "53 | 2 | 123 | 123 | truetrue | NaN"] },
  ],
  explanation: [
    "+ joins text if either side is text. - works only with numbers, so it converts. The work goes left to right: 1 + 2 is 3 first, then \"33\".",
    "+ lo okka side text unna text ga kaluputhundi. - numbers tho ne pani chesthundi, kabatti number ga marusthundi. Left nunchi right: mundu 1 + 2 = 3, tarvatha \"33\".",
  ],
  solution: "+ prefers string concatenation when one side is a string. Other arithmetic operators convert both sides to numbers.",
  questions: [
    ["What is [] + {} doing?", "[] becomes an empty string and {} becomes [object Object], then they are joined."],
  ],
});
JSV.add({
  id: 35, title: "NaN and 0.1 + 0.2", category: "Types and operators", difficulty: "Beginner",
  concepts: ["NaN", "Floating point"],
  versions: [
    { name: "Problem", code: `console.log(NaN === NaN);
console.log(Number.isNaN("abc"));
console.log(isNaN("abc"));
console.log(0.1 + 0.2 === 0.3);
console.log(0.1 + 0.2);`, expectedOutput: ["false", "false", "true", "false", "0.30000000000000004"], wrongOptions: ["true | true | true | true | 0.3", "false | true | true | false | 0.30000000000000004"] },
  ],
  explanation: [
    "NaN is not equal to anything, even itself. isNaN converts first, so \"abc\" counts. Number.isNaN does not convert. 0.1 and 0.2 cannot be stored exactly in binary.",
    "NaN daanike equal kaadu. isNaN mundu number ga marusthundi, kabatti \"abc\" ki true. Number.isNaN marchadu. 0.1, 0.2 binary lo exact ga store avvavu.",
  ],
  solution: "Use Number.isNaN to test for NaN. Compare decimals with a small tolerance, such as Math.abs(a - b) < Number.EPSILON.",
  questions: [
    ["How do you handle money?", "Store whole paise or cents as integers, and format only for display."],
  ],
});
