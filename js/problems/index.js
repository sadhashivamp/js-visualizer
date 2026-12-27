/**
 * Every problem file calls JSV.add(problem).
 * @typedef {Object} Problem
 * @property {number} id
 * @property {string} title
 * @property {string} category                 one of JSV.categories
 * @property {"Beginner"|"Intermediate"|"Advanced"} difficulty
 * @property {boolean} [must]                  true: one of the 20 to learn first
 * @property {string[]} concepts
 * @property {{name:string, code:string, expectedOutput:string[], wrongOptions:string[]}[]} versions
 *           expectedOutput: one item per console line. wrongOptions: lines joined with " | ",
 *           an uncaught error is written as its name only, such as "10 | ReferenceError"
 * @property {[string, string]} explanation    English, Telugu
 * @property {string} solution                 what to say in the interview
 * @property {[string, string][]} questions    follow-up question and short answer
 */
const JSV = {
  categories: ["Scope and hoisting", "Closures and functions", "this, prototypes and classes", "Event loop and async", "Objects and references", "Arrays", "Types and operators", "Write it yourself"],
  problems: [],
  // An uncaught error is shown in the options by its name only.
  short: line => line.replace(/^Uncaught (?:\(in promise\) )?(\w*Error).*/, "$1"),
  add(p) { this.problems.push(p); },
};
if (typeof module !== "undefined") module.exports = JSV;
