/**
 * Every problem file calls JSV.add(problem).
 * @typedef {Object} Problem
 * @property {number} id
 * @property {string} title
 * @property {string} category
 * @property {"Beginner"|"Intermediate"|"Advanced"} difficulty
 * @property {string[]} concepts
 * @property {{name:string, code:string, options:string[], expectedOutput:string[]}[]} versions
 *           options and expectedOutput: one console line per item; options join lines with " | "
 * @property {[string, string]} explanation  English, Telugu
 * @property {string} solution               what to say in the interview
 * @property {string[]} questions            follow-up questions to practise aloud
 */
const JSV = { problems: [], add(p) { this.problems.push(p); } };
if (typeof module !== "undefined") module.exports = JSV;
