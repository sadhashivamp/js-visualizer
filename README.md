# JS Visualizer

See what JavaScript really does, one step at a time. Guess the output, then watch the variables, callbacks and console.

Plain HTML, CSS and JavaScript. No build step: open `index.html`.

## Problems

1. Loop + `setTimeout`: why `var` prints 3, 3, 3 and `let` prints 0, 1, 2

## Add a problem

1. Create `js/lessons/02-your-problem.js` and call `JSV.add({ id, name, title, versions, notes })`.
2. Add its `<script>` line in `index.html`, before `player.js`.
3. Run `node test/check.js`. It runs the real code and checks that the animation prints the same output.

Each version has `code` (array of lines), `guesses`, `answer` and `steps()`. A step is one picture:

```js
{
  line: 1, mark: "i++",          // highlighted line, and the part of it
  say: "What is happening",
  hit: "i0",                     // id of the board to flash
  boards: [{ id: "i0", name: "i", value: 1, old: [0], note: "shared" }],
  friends: [{ n: 0, holds: ["i0"], state: "wait", said: "" }], // wait, run or done
  log: ["done"]                  // console so far
}
```
