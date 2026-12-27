// this, prototypes and classes
JSV.add({
  id: 10, title: "Arrow or regular method", category: "this, prototypes and classes", difficulty: "Intermediate", must: true,
  concepts: ["this", "Arrow functions"],
  versions: [
    { name: "Problem", code: `const user = {
  name: "Shivam",
  regular() {
    console.log(this.name);
  },
  arrow: () => {
    console.log(this.name);
  }
};

user.regular();
user.arrow();`, expectedOutput: ["Shivam", "undefined"], wrongOptions: ["Shivam | Shivam", "undefined | Shivam"] },
    { name: "Arrow inside a method", code: `const user = {
  name: "Shivam",
  show() {
    const inner = () => console.log(this.name);
    inner();
  }
};

user.show();`, expectedOutput: ["Shivam"], wrongOptions: ["undefined", "TypeError"] },
  ],
  explanation: [
    "In a regular method, this is the object before the dot. An arrow function has no this of its own. It uses the this from outside the object, which is the window.",
    "Regular method lo this ante dot ki mundu unna object. Arrow function ki sontha this undadu. Object bayata unna this vaaduthundi, adi window.",
  ],
  solution: "Regular functions get this from how they are called. Arrow functions take this from where they are written, and an object literal does not create a new this.",
  questions: [
    ["How can you fix the arrow method?", "Write it as a regular method: arrow() { ... }."],
    ["When is an arrow function the right choice?", "For a callback inside a method, when you want to keep the method's this."],
    ["Could a browser print an empty line here?", "Yes. window.name exists in browsers and is usually an empty string."],
  ],
});
JSV.add({
  id: 27, title: "Prototype method", category: "this, prototypes and classes", difficulty: "Intermediate", must: true,
  concepts: ["Prototype", "Constructor function"],
  versions: [
    { name: "Problem", code: `function Person(name) {
  this.name = name;
}

Person.prototype.greet = function () {
  return "Hello " + this.name;
};

const person = new Person("John");
console.log(person.greet());
console.log(person.hasOwnProperty("greet"));`, expectedOutput: ["Hello John", "false"], wrongOptions: ["Hello John | true", "TypeError"] },
    { name: "Own property wins", code: `function Dog() {}
Dog.prototype.sound = "woof";

const a = new Dog();
const b = new Dog();
a.sound = "growl";

console.log(a.sound);
console.log(b.sound);
delete a.sound;
console.log(a.sound);`, expectedOutput: ["growl", "woof", "woof"], wrongOptions: ["growl | growl | undefined", "growl | woof | undefined"] },
  ],
  explanation: [
    "greet is not inside person. JavaScript does not find it there, so it looks in Person.prototype and finds it. hasOwnProperty checks only the object itself.",
    "greet person lopala ledu. Akkada dorakaka JavaScript Person.prototype lo vethiki teesukuntundi. hasOwnProperty object lopala matrame chusthundi.",
  ],
  solution: "The method lives on Person.prototype and is found through the prototype chain, so it is not an own property.",
  questions: [
    ["Explain the prototype chain.", "person, then Person.prototype, then Object.prototype, then null. Lookup stops at the first match."],
    ["Why put methods on the prototype?", "All objects share one function, so no copy is made for each object."],
    ["What does new do?", "It makes an object, links it to the prototype, runs the function with this set to it, and returns it."],
  ],
});
JSV.add({
  id: 36, title: "Method that loses this", category: "this, prototypes and classes", difficulty: "Intermediate", must: true,
  concepts: ["this", "bind"],
  versions: [
    { name: "Problem", code: `const user = {
  city: "Hyderabad",
  show() {
    console.log(this.city);
  }
};

const show = user.show;
user.show();
show();`, expectedOutput: ["Hyderabad", "undefined"], wrongOptions: ["Hyderabad | Hyderabad", "undefined | undefined"] },
    { name: "Fix: bind", code: `const user = {
  city: "Hyderabad",
  show() {
    console.log(this.city);
  }
};

const show = user.show.bind(user);
show();`, expectedOutput: ["Hyderabad"], wrongOptions: ["undefined", "TypeError"] },
    { name: "In a class", code: `class Button {
  constructor() {
    this.label = "Save";
  }
  click() {
    console.log(this.label);
  }
}

const click = new Button().click;
click();`, expectedOutput: ["Uncaught TypeError: Cannot read properties of undefined (reading 'label')"], wrongOptions: ["Save", "undefined"] },
  ],
  explanation: [
    "this depends on the call, not on where the function was written. user.show() has an object before the dot. show() has nothing, so this is the window.",
    "this anedi ela call chesam ane daani meeda untundi. user.show() lo dot mundu object undi. show() lo emi ledu, kabatti this window avuthundi.",
  ],
  solution: "Copying a method into a variable loses its object. A plain call sets this to window, or undefined in strict mode and classes. bind fixes this permanently.",
  questions: [
    ["Why does the class version throw?", "Class code is always strict, so this is undefined in a plain call."],
    ["Where did this happen in React?", "In class components, onClick={this.click} needed bind or an arrow function."],
  ],
});
JSV.add({
  id: 37, title: "call, apply and bind", category: "this, prototypes and classes", difficulty: "Intermediate", must: true,
  concepts: ["call", "apply", "bind"],
  versions: [
    { name: "Problem", code: `function intro(city, job) {
  return this.name + ", " + city + ", " + job;
}

const ravi = { name: "Ravi" };

console.log(intro.call(ravi, "Pune", "dev"));
console.log(intro.apply(ravi, ["Delhi", "tester"]));

const later = intro.bind(ravi, "Chennai");
console.log(later("lead"));`, expectedOutput: ["Ravi, Pune, dev", "Ravi, Delhi, tester", "Ravi, Chennai, lead"], wrongOptions: ["Ravi, Pune, dev | Ravi, Delhi, tester | Ravi, lead, undefined", "Ravi, Pune, dev | TypeError"] },
    { name: "bind twice", code: `function who() {
  return this.name;
}

const first = who.bind({ name: "A" });
const second = first.bind({ name: "B" });
console.log(second());`, expectedOutput: ["A"], wrongOptions: ["B", "undefined"] },
  ],
  explanation: [
    "All three choose what this is. call takes the arguments one by one, apply takes them in an array, and bind does not run the function but returns a new one.",
    "Moodu kuda this enti anedi nirnayisthayi. call ki arguments okkokkati, apply ki array. bind function ni run cheyyadu, kottha function isthundi.",
  ],
  solution: "call and apply run the function immediately with a given this. bind returns a new function with this, and optionally some arguments, fixed.",
  questions: [
    ["Can you bind a function again?", "You can, but this stays with the first bind."],
    ["Do they change an arrow function's this?", "No. An arrow function always uses the outer this."],
  ],
});
JSV.add({
  id: 38, title: "this inside setTimeout", category: "this, prototypes and classes", difficulty: "Intermediate",
  concepts: ["this", "setTimeout", "Arrow functions"],
  versions: [
    { name: "Problem", code: `const timer = {
  seconds: 5,
  regular() {
    setTimeout(function () {
      console.log(this.seconds);
    }, 0);
  },
  arrow() {
    setTimeout(() => console.log(this.seconds), 0);
  }
};

timer.regular();
timer.arrow();`, expectedOutput: ["undefined", "5"], wrongOptions: ["5 | 5", "5 | undefined"] },
  ],
  explanation: [
    "The browser calls the regular callback without your object, so its this is the window. The arrow callback has no own this, so it uses the this of arrow(), which is timer.",
    "Browser regular callback ni nee object lekunda call chesthundi, kabatti this window. Arrow callback ki sontha this ledu, arrow() method this vaaduthundi, adi timer.",
  ],
  solution: "A regular callback gets its own this from the timer call. An arrow callback keeps the this of the surrounding method.",
  questions: [
    ["Name two other fixes.", "Use bind(this), or save const self = this before the timer."],
  ],
});
JSV.add({
  id: 52, title: "Class, extends and super", category: "this, prototypes and classes", difficulty: "Intermediate",
  concepts: ["Classes", "Inheritance", "super"],
  versions: [
    { name: "Problem", code: `class Animal {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return this.name + " makes a sound";
  }
}

class Dog extends Animal {
  speak() {
    return super.speak() + ": woof";
  }
}

const d = new Dog("Tommy");
console.log(d.speak());
console.log(d instanceof Animal);
console.log(typeof Dog);`, expectedOutput: ["Tommy makes a sound: woof", "true", "function"], wrongOptions: ["Tommy makes a sound: woof | false | class", "undefined makes a sound: woof | true | function"] },
    { name: "Forgot super()", code: `class Animal {}

class Dog extends Animal {
  constructor(name) {
    this.name = name;
  }
}

new Dog("Tommy");`, expectedOutput: ["Uncaught ReferenceError: Must call super constructor in derived class before accessing 'this' or returning from derived constructor"], wrongOptions: ["TypeError", "undefined"] },
  ],
  explanation: [
    "Dog has no constructor, so JavaScript uses the one in Animal. super.speak() runs the parent method with the same this. A class is really a function.",
    "Dog ki constructor ledu, kabatti Animal constructor vaaduthundi. super.speak() ade this tho parent method ni run chesthundi. Class ante nijaniki function ye.",
  ],
  solution: "class is cleaner syntax over prototypes. extends links the prototypes, and super reaches the parent constructor or method.",
  questions: [
    ["Why must super() come first?", "In a child class the parent creates this. Before super() there is no this."],
    ["Are classes hoisted?", "The name is, but it stays in the temporal dead zone, like let."],
  ],
});
JSV.add({
  id: 53, title: "Private field and getter", category: "this, prototypes and classes", difficulty: "Intermediate",
  concepts: ["Classes", "Private fields", "Getters"],
  versions: [
    { name: "Problem", code: `class Account {
  #balance = 100;

  get balance() {
    return this.#balance;
  }
  deposit(amount) {
    this.#balance += amount;
  }
}

const acc = new Account();
acc.deposit(50);
acc.balance = 9999;
console.log(acc.balance);
console.log(Object.keys(acc));`, expectedOutput: ["150", "[]"], wrongOptions: ["9999 | []", "150 | [\"#balance\"]"] },
  ],
  explanation: [
    "#balance can be used only inside the class. balance has a getter but no setter, so writing 9999 is quietly ignored here. In strict code it throws.",
    "#balance class lopale vaadachu. balance ki getter undi, setter ledu, kabatti 9999 rasina emi avvadu. Strict mode lo ayithe error vasthundi.",
  ],
  solution: "A # field is truly private to the class. A getter without a setter gives read-only access from outside.",
  questions: [
    ["How was this done before # fields?", "With a closure, or by the convention of a leading underscore, which is not really private."],
  ],
});
