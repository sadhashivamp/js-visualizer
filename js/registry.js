// Every problem file calls JSV.add({...}). See README.md for the format.
const JSV = { lessons: [], add(lesson) { this.lessons.push(lesson); } };
if (typeof module !== "undefined") module.exports = JSV;
