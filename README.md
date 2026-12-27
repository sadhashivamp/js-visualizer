# JS Visualizer

Run JavaScript one step at a time. Watch memory, scope, the call stack, timers and both queues, with the reason for every step in English or Telugu.

Live: https://sadhashivamp.github.io/js-visualizer/

Plain HTML, CSS and JavaScript with no build step: open `index.html`.

## How it works

- `js/engine.js`: a small JavaScript interpreter. It runs any code you type and saves a picture after each step.
- `js/explain.js`: the sentence for each kind of step.
- `js/app.js`: the editor, panels, quiz and controls.
- `js/problems/`: one file per problem.
- `js/vendor/acorn.js`: the parser ([acorn](https://github.com/acornjs/acorn), MIT).

Not supported yet: `class`, generators, labels, modules, `fetch` and the DOM. Timers use a pretend clock, so nobody waits for real milliseconds.

## Add a problem

1. Create `js/problems/002-your-problem.js` and call `JSV.add({...})`. The format is in `js/problems/index.js`.
2. Add its `<script>` line in `index.html`.
3. Run `node test/check.js`. It compares real JavaScript, the engine and your `expectedOutput`.

You write only the code and the notes. The steps come from the engine.
