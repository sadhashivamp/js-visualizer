// A small JavaScript interpreter. It runs the learner's code one node at a time and
// records a picture of memory, the call stack and the queues after every step.
//   ENGINE.run(code) -> { steps, log } or { error, line }
// acorn (js/vendor) turns the text into a syntax tree. Everything after that is here.
{
  "use strict";
  const parser = typeof module !== "undefined" ? require("./vendor/acorn.js") : acorn;
  class Stop extends Error {}                    // step limit reached
  class Unsupported extends Error { constructor(m, node) { super(m); this.node = node; } }
  const inner = e => e instanceof Stop || e instanceof Unsupported;
  const MAX_STEPS = 1000, MAX_DEPTH = 400;

  function run(src, plain = false) {
    let ast;
    try { ast = parser.parse(src, { ecmaVersion: 2023, locations: true }); }
    catch (e) { return { error: e.message.replace(/ \(\d+:\d+\)$/, ""), line: e.loc ? e.loc.line : 1 }; }

    const steps = [], log = [], stack = [], timers = [], tasks = [], micro = [], paused = new Set(), rejected = new Set();
    const meta = new WeakMap(), added = [];
    let ids = 0, clock = 0, mute = 0, ops = 0, quiet = false, cur = ast, curEnv = null, phase = "main";
    const text = n => src.slice(n.start, n.end);
    const short = (s, n = 46) => (s = s.replace(/\s+/g, " ")).length > n ? s.slice(0, n - 1) + "…" : s;

    // ---------- showing values ----------
    function fmt(v, nested, depth = 0) {
      if (typeof v === "string") return nested ? JSON.stringify(v) : v;
      if (typeof v === "bigint") return v + "n";
      if (typeof v === "symbol") return v.toString();
      if (Object.is(v, -0)) return "-0";
      if (v === null || typeof v !== "object" && typeof v !== "function") return String(v);
      if (typeof v === "function") return `ƒ ${v.name || "anonymous"}`;
      if (v === win) return "Window";
      if (v instanceof Error) return `${v.name}: ${v.message}`;
      if (v instanceof Pact) return `Promise {${v.state === "pending" ? "pending" : (v.state === "rejected" ? "rejected " : "") + fmt(v.value, true, depth + 1)}}`;
      if (depth > 2) return Array.isArray(v) ? "[…]" : "{…}";
      if (Array.isArray(v)) return `[${Array.from(v, x => fmt(x, true, depth + 1)).join(", ")}]`;
      if (v instanceof Date) return v.toISOString();
      if (v instanceof Map) return `Map {${[...v].map(([k, x]) => fmt(k, true, depth + 1) + " => " + fmt(x, true, depth + 1)).join(", ")}}`;
      if (v instanceof Set) return `Set {${[...v].map(x => fmt(x, true, depth + 1)).join(", ")}}`;
      const p = Object.getPrototypeOf(v), c = p && p !== Object.prototype && p.constructor && p.constructor.name;
      return (c && c !== "Object" ? c + " " : "") + `{${Object.keys(v).map(k => k + ": " + fmt(v[k], true, depth + 1)).join(", ")}}`;
    }

    // ---------- scopes ----------
    const newScope = (parent, kind, label) => ({ id: ++ids, parent, kind, label, vars: new Map() });
    const find = (env, name) => { while (env && !env.vars.has(name)) env = env.parent; return env; };
    const put = (env, name, value, kind) => env.vars.set(name, { value, kind, old: [], tdz: false });
    function read(env, name) {
      const s = find(env, name);
      if (!s) {
        if (name === "arguments") { let f = env; while (f && !f.args) f = f.parent; if (f) return f.args; }
        if (Object.hasOwn(builtins, name)) return builtins[name];
        throw new ReferenceError(`${name} is not defined`);
      }
      const v = s.vars.get(name);
      if (v.tdz) throw new ReferenceError(`Cannot access '${name}' before initialization`);
      return v.value;
    }
    function write(env, name, value) {
      const s = find(env, name) || (put(globalScope, name, undefined, "var"), globalScope);
      const v = s.vars.get(name);
      if (v.tdz) throw new ReferenceError(`Cannot access '${name}' before initialization`);
      if (v.kind === "const") throw new TypeError("Assignment to constant variable.");
      const old = fmt(v.value, true);
      if (v.value !== undefined) v.old.push(old);
      v.value = value;
      return { old, scope: s };
    }
    const names = pat => !pat ? [] : pat.type === "Identifier" ? [pat.name]
      : pat.type === "ObjectPattern" ? pat.properties.flatMap(p => names(p.value || p.argument))
      : pat.type === "ArrayPattern" ? pat.elements.flatMap(names)
      : pat.type === "AssignmentPattern" ? names(pat.left) : pat.type === "RestElement" ? names(pat.argument) : [];
    function hoistVars(node, env) {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(n => hoistVars(n, env));
      if (/Function/.test(node.type || "")) return;
      if (node.type === "VariableDeclaration" && node.kind === "var")
        for (const d of node.declarations) for (const n of names(d.id)) if (!env.vars.has(n)) put(env, n, undefined, "var");
      for (const k of Object.keys(node)) if (k !== "loc" && node[k] && typeof node[k] === "object") hoistVars(node[k], env);
    }
    function hoistBlock(body, env) {
      for (const n of body) {
        if (n.type === "FunctionDeclaration") put(env, n.id.name, makeFn(n, env), "function");
        if (n.type === "ClassDeclaration") { put(env, n.id.name, undefined, "class"); env.vars.get(n.id.name).tdz = true; }
        if (n.type === "VariableDeclaration" && n.kind !== "var")
          for (const d of n.declarations) for (const x of names(d.id)) { put(env, x, undefined, n.kind); env.vars.get(x).tdz = true; }
      }
    }

    // ---------- taking a picture ----------
    function freeNames(node, out = new Set()) {
      if (Array.isArray(node)) node.forEach(n => freeNames(n, out));
      else if (node && typeof node === "object") {
        if (node.type === "Identifier") out.add(node.name);
        for (const k of Object.keys(node)) {
          if (k === "loc" || !node[k] || typeof node[k] !== "object") continue;
          if ((k === "property" || k === "key") && !node.computed) continue;
          freeNames(node[k], out);
        }
      }
      return out;
    }
    // Which boxes does this function remember, and what is in them right now?
    function holds(f) {
      const m = meta.get(f);
      if (!m) return [];
      m.free = m.free || [...freeNames(m.node.body)].filter(n => !m.node.params.some(p => names(p).includes(n)));
      return m.free.map(n => [n, find(m.env, n)]).filter(([, s]) => s)
        .map(([n, s]) => ({ name: n, scope: s.label, id: s.id, value: s.vars.get(n).tdz ? "not ready" : short(fmt(s.vars.get(n).value, true), 24) })).slice(0, 4);
    }
    function liveScopes() {
      const seen = new Set(), active = new Set(), things = new Set();
      const scope = s => {
        while (s && !seen.has(s)) { seen.add(s); for (const v of s.vars.values()) value(v.value, 0); s = s.parent; }
      };
      const value = (v, d) => {
        if (!v || typeof v !== "object" && typeof v !== "function" || things.has(v) || d > 3) return;
        things.add(v);
        const m = meta.get(v);
        if (m) scope(m.env);
        if (v instanceof Pact) { v.reactions.forEach(r => { value(r.fn, d); if (r.env) scope(r.env); }); value(v.value, d + 1); }
        else if (v !== win) for (const k of Object.keys(v)) value(v[k], d + 1);
      };
      stack.forEach(f => scope(f.env));
      paused.forEach(f => scope(f.env));
      [...timers, ...tasks, ...micro].forEach(j => { value(j.fn, 0); if (j.env) scope(j.env); });
      scope(globalScope);
      for (let s = stack.length ? stack[stack.length - 1].env : null; s; s = s.parent) active.add(s);
      return [...seen].filter(s => s.vars.size && s.kind !== "class").sort((a, b) => a.id - b.id).slice(-12).map(s => ({
        id: s.id, label: s.label, kind: s.kind, active: active.has(s),
        vars: [...s.vars].map(([name, v]) => ({ name, kind: v.kind, value: v.tdz ? "not ready" : short(fmt(v.value, true), 60), tdz: v.tdz, old: v.old.slice(-4), refs: pointers(v.value) })),
      }));
    }
    // Which boxes point at the very same object? Also looks one level inside.
    const refs = new WeakMap();
    let refCount = 0;
    const refId = o => { if (!refs.has(o)) refs.set(o, ++refCount); return refs.get(o); };
    const plainObj = v => v && typeof v === "object" && v !== win && !(v instanceof Pact) && !(v instanceof Error);
    const pointers = v => plainObj(v) ? [["", refId(v)], ...Object.keys(v).filter(k => plainObj(Object.getOwnPropertyDescriptor(v, k).value)).slice(0, 5).map(k => [k, refId(v[k])])] : [];
    const job = j => ({ id: j.id, label: j.label, ms: j.ms, holds: holds(j.fn) });
    function step(key, data = {}, node = cur, hit = null) {
      if (mute) return;
      if (steps.length >= MAX_STEPS) throw new Stop();
      steps.push({
        key, data, phase, hit, clock,
        range: node ? [node.start, node.end] : null,
        stack: stack.map(f => f.label), scopes: liveScopes(),
        timers: timers.map(job), tasks: tasks.map(job), micro: micro.map(job),
        log: log.map(l => ({ ...l })),
      });
    }

    // ---------- functions ----------
    function makeFn(node, env, name) {
      const f = function (...args) {
        const r = callFn(f, this, args).next();
        return r.value;
      };
      Object.defineProperty(f, "name", { value: node.id ? node.id.name : name || "", configurable: true });
      Object.defineProperty(f, "length", { value: node.params.findIndex(p => p.type !== "Identifier") < 0 ? node.params.length : node.params.findIndex(p => p.type !== "Identifier"), configurable: true });
      if (node.type === "FunctionExpression" && node.id) { env = newScope(env, "function", node.id.name + "()"); put(env, node.id.name, f, "function"); }
      if (node.generator && node.async) throw new Unsupported("Async generators are not supported yet.", node);
      const own = node.body.type === "BlockStatement" && node.body.body[0] && node.body.body[0].directive === "use strict";
      meta.set(f, { node, env, strict: own || isStrict(env) });
      return f;
    }
    const isStrict = env => { while (env) { if (env.strict) return true; env = env.fn ? env.parent && !meta.get(env.fn).strict ? env.parent : { strict: true } : env.parent; } return false; };
    const owner = env => { while (env && !("self" in env)) env = env.parent; return env; };
    function makeGenerator(frame, gen) {
      let ended = false;
      const go = how => v => {
        if (ended && how === "next") return { value: undefined, done: true };
        stack.push(frame);
        try {
          step("genNext", { name: frame.name });
          const r = gen[how](v);
          ended = r.done;
          if (!r.done) step("yield", { name: frame.name, value: fmt(r.value.v, true) }, r.value.node);
          return { value: r.done ? r.value : r.value.v, done: r.done };
        } catch (e) { ended = true; throw e; } finally { stack.pop(); }
      };
      return Object.create({ next: go("next"), return: go("return"), throw: go("throw"), [Symbol.iterator]() { return this; } });
    }

    // ---------- classes ----------
    function* makeClass(n, env, name) {
      const scope = newScope(env, "class", n.id ? n.id.name : "class");
      const Parent = n.superClass ? yield* ev(n.superClass, env) : null;
      if (Parent && typeof Parent !== "function") throw new TypeError(`Class extends value ${fmt(Parent)} is not a constructor or null`);
      const ctor = n.body.body.find(m => m.kind === "constructor");
      const empty = { type: "FunctionExpression", params: [], body: { type: "BlockStatement", body: [] }, start: n.start, end: n.end, loc: n.loc };
      const C = makeFn(ctor ? ctor.value : empty, scope, n.id ? n.id.name : name);
      Object.assign(meta.get(C), { cls: true, strict: true, parent: Parent, auto: !ctor, fields: [], scope });
      if (Parent) { Object.setPrototypeOf(C, Parent); Object.setPrototypeOf(C.prototype, Parent.prototype); }
      if (n.id) put(scope, n.id.name, C, "class");
      const later = [];
      for (const m of n.body.body) {
        if (m === ctor) continue;
        if (m.type === "StaticBlock") throw new Unsupported("Static blocks are not supported yet.", m);
        const home = m.static ? C : C.prototype, k = m.key.type === "PrivateIdentifier" ? "#" + m.key.name : yield* key(m, env);
        if (m.type === "PropertyDefinition") { (m.static ? later : meta.get(C).fields).push([k, m.value]); continue; }
        const f = makeFn(m.value, scope, String(k));
        Object.assign(meta.get(f), { strict: true, home });
        Object.defineProperty(home, k, m.kind === "method" ? { value: f, writable: true, configurable: true } : { [m.kind]: f, configurable: true });
      }
      yield* fields(C, C, later);
      return C;
    }
    function* fields(C, o, list) {
      const s = newScope(meta.get(C).scope, "function", C.name);
      s.self = o; s.fn = C;
      for (const [k, v] of list) Object.defineProperty(o, k, { value: v ? yield* ev(v, s, String(k)) : undefined, writable: true, configurable: true, enumerable: String(k)[0] !== "#" });
    }
    function* construct(F, args, target) {
      const m = meta.get(F);
      if (!m) return Reflect.construct(F, args, target);
      if (m.cls && m.parent) {
        if (m.auto) { const o = yield* construct(m.parent, args, target); yield* fields(F, o, m.fields); return o; }
        const made = { target, o: null };
        const r = yield* callFn(F, NOTYET, args, made);
        if (r && typeof r === "object") return r;
        if (!made.o) throw new ReferenceError("Must call super constructor in derived class before accessing 'this' or returning from derived constructor");
        return made.o;
      }
      const o = Object.create(target.prototype);
      if (m.cls) yield* fields(F, o, m.fields);
      const r = yield* callFn(F, o, args, { target, o });
      return r && typeof r === "object" ? r : o;
    }
    const NOTYET = Symbol("this is not ready");
    function self(env) {
      const s = owner(env);
      if (s && s.self === NOTYET) throw new ReferenceError("Must call super constructor in derived class before accessing 'this' or returning from derived constructor");
      return s ? s.self : win;
    }
    const label = f => meta.has(f) && !f.name ? short(text(meta.get(f).node)) : `${f.name || "function"}()`;
    function* callFn(f, self, args, made) {
      const { node, env, cls, strict } = meta.get(f);
      if (cls && !made) throw new TypeError(`Class constructor ${f.name} cannot be invoked without 'new'`);
      if (stack.length > MAX_DEPTH) throw new RangeError("Maximum call stack size exceeded");
      const scope = newScope(env, "function", f.name ? f.name + "()" : "callback");
      if (node.type !== "ArrowFunctionExpression") { 
        scope.self = !strict && (self === undefined || self === null) ? win : self;
        scope.args = (function () { return arguments; })(...args); scope.fn = f; scope.made = made;
      }
      const frame = { label: label(f), env: scope, name: label(f) };
      const wasQuiet = quiet; quiet = false;
      const body = function* () {
        for (let i = 0; i < node.params.length; i++) {
          const p = node.params[i];
          yield* bind(p, p.type === "RestElement" ? args.slice(i) : args[i], scope, "param");
        }
        if (node.body.type !== "BlockStatement") {
          const v = yield* ev(node.body, scope);
          if (v !== undefined) step("ret", { name: frame.name, value: fmt(v, true) }, node.body);
          return v;
        }
        hoistVars(node.body.body, scope);
        hoistBlock(node.body.body, scope);
        const r = yield* list(node.body.body, scope);
        return r && r.t === "ret" ? r.v : undefined;
      };
      const enter = () => { if (!wasQuiet) step("call", { name: frame.name, args: args.length && node.params.length ? args.slice(0, node.params.length).map(a => short(fmt(a, true), 24)).join(", ") : "" }); };
      if (node.generator) return makeGenerator(frame, body());
      if (node.async) {
        const p = new Pact(), gen = body();
        let first = true;
        const adv = (how, v) => {
          paused.delete(frame);
          stack.push(frame);
          let r;
          try { if (first) enter(); first = false; r = gen[how](v); }
          catch (e) { if (inner(e)) throw e; stack.pop(); return settle(p, "rejected", e); }
          stack.pop();
          if (r.done) return resolve(p, r.value);
          paused.add(frame);
          react(toPact(r.value.v), { ok: v => adv("next", v), bad: e => adv("throw", e), label: `resume ${frame.name}`, env: frame.env });
          step("await", { name: frame.name }, r.value.node);
        };
        adv("next");
        return p;
      }
      stack.push(frame);
      try { enter(); return yield* body(); } finally { stack.pop(); }
    }
    function* invoke(f, self, args, node, env) {
      if (typeof f !== "function") throw new TypeError(`${text(node.callee)} is not a function`);
      if (f === Function) throw new Unsupported("Function(...) is not supported here.", node);
      cur = node; curEnv = env;
      if (meta.has(f)) return yield* callFn(f, self, args);
      return Reflect.apply(f, self, args);
    }

    // ---------- promises ----------
    function settle(p, state, value) {
      if (p.state !== "pending") return;
      p.state = state; p.value = value;
      const rs = p.reactions; p.reactions = [];
      if (state === "rejected" && !p.handled) rejected.add(p);
      rs.forEach(r => enqueue(p, r));
      if (rs.length) step("settle", { state, value: fmt(value, true), n: rs.length });
    }
    function resolve(p, v) {
      if (p.state !== "pending") return;
      if (v === p) return settle(p, "rejected", new TypeError("Chaining cycle detected for promise #<Promise>"));
      if (v instanceof Pact) micro.push({ id: ++ids, label: "link two promises", run: () => react(v, { ok: x => settle(p, "fulfilled", x), bad: e => settle(p, "rejected", e), label: "pass the value on" }) });
      else settle(p, "fulfilled", v);
    }
    const enqueue = (p, r) => micro.push({ id: ++ids, label: r.label, fn: r.fn, env: r.env, run: () => p.state === "fulfilled" ? r.ok(p.value) : r.bad(p.value) });
    function react(p, r) {
      p.handled = true; rejected.delete(p);
      if (p.state === "pending") p.reactions.push(r); else enqueue(p, r);
    }
    const toPact = v => { if (v instanceof Pact) return v; const p = new Pact(); resolve(p, v); return p; };
    function guarded(fn) { try { return fn(); } catch (e) { if (inner(e)) throw e; return { bad: e }; } }
    class Pact {
      constructor(exec) {
        this.state = "pending"; this.value = undefined; this.reactions = []; this.handled = false;
        if (!exec) return;
        let done = false;
        const once = g => { const f = v => { if (!done) { done = true; g(v); } }; return f; };
        const ok = once(v => resolve(this, v)), bad = once(e => settle(this, "rejected", e));
        Object.defineProperty(ok, "name", { value: "resolve" }); Object.defineProperty(bad, "name", { value: "reject" });
        const r = guarded(() => { exec(ok, bad); });
        if (r) bad(r.bad);
      }
      then(f, g, hidden) {
        const next = new Pact();
        const wrap = (h, otherwise) => typeof h !== "function" ? otherwise : v => {
          quiet = meta.has(h);
          const r = guarded(() => ({ v: h(v) }));
          if ("bad" in r) settle(next, "rejected", r.bad); else resolve(next, r.v);
        };
        const fn = [f, g].find(h => typeof h === "function" && meta.has(h));
        const used = this.state === "rejected" ? g : f;
        const name = typeof used === "function" && hidden !== HIDDEN ? label(used) : fn && this.state === "pending" ? label(fn) : "pass the value on";
        react(this, { ok: wrap(f, v => settle(next, "fulfilled", v)), bad: wrap(g, e => settle(next, "rejected", e)), label: name, fn });
        if (hidden !== HIDDEN) step(this.state === "pending" ? "thenWait" : "queueMicro", { name });
        return next;
      }
      catch(g) { return this.then(undefined, g); }
      finally(f) {
        if (typeof f !== "function") return this.then(f, f);
        const run = after => v => { quiet = meta.has(f); return toPact(f()).then(() => after(v), undefined, HIDDEN); };
        const p = this.then(run(v => v), run(e => { throw e; }), HIDDEN);
        step(this.state === "pending" ? "thenWait" : "queueMicro", { name: label(f) });
        return p;
      }
      static resolve(v) { return toPact(v); }
      static reject(e) { const p = new Pact(); settle(p, "rejected", e); return p; }
      static all(xs) {
        return new Pact((ok, bad) => { const out = []; let left = 0; [...xs].forEach((x, i) => { left++; toPact(x).then(v => { out[i] = v; if (!--left) ok(out); }, bad, HIDDEN); }); if (!left) ok(out); });
      }
      static allSettled(xs) {
        return new Pact(ok => { const out = []; let left = 0; const end = (i, o) => { out[i] = o; if (!--left) ok(out); }; [...xs].forEach((x, i) => { left++; toPact(x).then(value => end(i, { status: "fulfilled", value }), reason => end(i, { status: "rejected", reason }), HIDDEN); }); if (!left) ok(out); });
      }
      static race(xs) { return new Pact((ok, bad) => [...xs].forEach(x => toPact(x).then(ok, bad, HIDDEN))); }
      static any(xs) {
        return new Pact((ok, bad) => { const errs = []; let left = 0; [...xs].forEach((x, i) => { left++; toPact(x).then(ok, e => { errs[i] = e; if (!--left) bad(new AggregateError(errs, "All promises were rejected")); }, HIDDEN); }); });
      }
    }
    const HIDDEN = Symbol("hidden");
    Object.defineProperty(Pact, "name", { value: "Promise" });

    // ---------- what the browser gives us ----------
    const win = {};
    const print = level => (...args) => {
      const value = args.map(a => fmt(a)).join(" ");
      const seen = new Set(), reads = [];
      const given = cur && cur.type === "CallExpression" && /^console\./.test(text(cur)) ? cur.arguments : [];
      for (const a of given) if (a.type === "Identifier" && !seen.has(a.name)) {
        const s = find(curEnv, a.name); seen.add(a.name);
        if (s) reads.push(`${a.name} (${s.label}) = ${short(fmt(s.vars.get(a.name).value, true), 30)}`);
      }
      const id = given.find(a => a.type === "Identifier" && find(curEnv, a.name));
      log.push({ text: value, level });
      stack.push({ label: short(`console.${level}(${args.map(a => fmt(a, true)).join(", ")})`), env: stack.length ? stack[stack.length - 1].env : null });
      try { step("log", { value: value || "an empty line", reads: reads.join(", ") }, cur, id ? [find(curEnv, id.name).id, id.name] : null); } finally { stack.pop(); }
    };
    const timer = repeat => (fn, ms = 0, ...args) => {
      if (typeof fn !== "function") throw new Unsupported("Pass a function to the timer, not the result of calling one.", cur);
      ms = Math.max(0, Number(ms) || 0);
      const t = { id: ++ids, label: label(fn), fn, args, ms, due: clock + ms, repeat };
      timers.push(t);
      step(repeat ? "interval" : "timer", { ms, holds: holds(fn).map(h => `${h.name} (${h.scope})`).join(", ") });
      return t.id;
    };
    const clear = id => {
      for (const l of [timers, tasks]) { const i = l.findIndex(t => t.id === id); if (i >= 0) { l.splice(i, 1); step("clear"); } }
    };
    // The pretend clock also drives Date, so throttle and "how long did it take" code work.
    const began = Date.now();
    class Time extends Date { constructor(...a) { if (a.length) super(...a); else super(began + clock); } static now() { return began + clock; } }
    Object.defineProperty(Time, "name", { value: "Date" });
    const Fn = function () { throw new Unsupported("Function(...) is not supported here.", cur); };
    Fn.prototype = Function.prototype;
    const builtins = {
      Function: Fn,
      undefined, NaN, Infinity, Math, JSON, Object, Array, String, Number, Boolean, Date: Time, performance: { now: () => clock }, structuredClone: v => globalThis.structuredClone(v), Map, Set, WeakMap, WeakSet, Symbol, RegExp, BigInt, Reflect,
      Error, TypeError, RangeError, ReferenceError, SyntaxError, parseInt, parseFloat, isNaN, isFinite,
      Promise: Pact, window: win, globalThis: win,
      console: Object.fromEntries(["log", "info", "warn", "error", "debug"].map(k => [k, Object.defineProperty(print(k), "name", { value: k })])),
      setTimeout: timer(false), setInterval: timer(true), clearTimeout: clear, clearInterval: clear,
      queueMicrotask: fn => { micro.push({ id: ++ids, label: label(fn), fn, run: () => { quiet = meta.has(fn); fn(); } }); step("queueMicro", { name: label(fn) }); },
    };
    const shared = new Set([Object, Array, String, Number, Boolean, Function, Date, Map, Set, Math, JSON, Reflect, Promise, RegExp, Symbol, Error].flatMap(x => [x, x.prototype]).filter(Boolean));

    // ---------- properties ----------
    function get(o, k) {
      if (o === win && !(k in win)) { const v = globalScope.vars.get(k); return v && /var|function/.test(v.kind) ? v.value : Object.hasOwn(builtins, k) ? builtins[k] : undefined; }
      const v = o[k];
      if (v === Function) throw new Unsupported("Function(...) is not supported here.", cur);
      return v;
    }
    function set(o, k, v) {
      if (shared.has(o)) {
        if (Object.hasOwn(o, k) && !added.some(a => a[0] === o && a[1] === k)) throw new Unsupported(`This page needs the built-in ${String(k)}. Use another name, such as my${String(k)[0].toUpperCase()}${String(k).slice(1)}.`, cur);
        added.push([o, k]);
      }
      if (o === null || o === undefined) throw new TypeError(`Cannot set properties of ${o} (setting '${String(k)}')`);
      if (typeof o === "object" || typeof o === "function") {
        if (!Reflect.set(o, k, v) && isStrict(stack.length ? stack[stack.length - 1].env : null)) throw new TypeError(Object.hasOwn(o, k) ? `Cannot assign to read only property '${String(k)}' of object '#<Object>'` : `Cannot add property ${String(k)}, object is not extensible`);
      }
    }
    function* key(n, env) { if (n.property && n.property.type === "PrivateIdentifier") return "#" + n.property.name; return n.computed ? yield* ev(n.property || n.key, env) : (n.property || n.key).name ?? (n.property || n.key).value; }

    // ---------- patterns: let { a, b = 2 } = obj ----------
    function* bind(p, v, env, kind) {
      switch (p.type) {
        case "Identifier": {
          if (kind === "assign") return void write(env, p.name, v);
          const s = kind === "var" ? find(env, p.name) : env, e = s.vars.get(p.name);
          if (e) { if (kind === "var" && e.value !== undefined) e.old.push(fmt(e.value, true)); e.value = v; e.tdz = false; } else put(s, p.name, v, kind);
          return;
        }
        case "MemberExpression": return set(yield* ev(p.object, env), yield* key(p, env), v);
        case "AssignmentPattern": return yield* bind(p.left, v === undefined ? yield* ev(p.right, env, p.left.name) : v, env, kind);
        case "ArrayPattern": {
          const it = [...v];
          for (let i = 0; i < p.elements.length; i++) if (p.elements[i])
            yield* p.elements[i].type === "RestElement" ? bind(p.elements[i].argument, it.slice(i), env, kind) : bind(p.elements[i], it[i], env, kind);
          return;
        }
        case "ObjectPattern": {
          if (v === null || v === undefined) throw new TypeError(`Cannot destructure '${v}' as it is ${v}.`);
          const used = [];
          for (const q of p.properties) {
            if (q.type === "RestElement") { const o = {}; for (const k of Object.keys(v)) if (!used.includes(k)) o[k] = v[k]; yield* bind(q.argument, o, env, kind); }
            else { const k = yield* key(q, env); used.push(String(k)); yield* bind(q.value, get(v, k), env, kind); }
          }
          return;
        }
        case "RestElement": return yield* bind(p.argument, v, env, kind);
      }
      throw new Unsupported(`${p.type} is not supported yet.`, p);
    }

    // ---------- expressions ----------
    const ops2 = {
      "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b, "%": (a, b) => a % b, "**": (a, b) => a ** b,
      "==": (a, b) => a == b, "!=": (a, b) => a != b, "===": (a, b) => a === b, "!==": (a, b) => a !== b,
      "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b,
      "&": (a, b) => a & b, "|": (a, b) => a | b, "^": (a, b) => a ^ b, "<<": (a, b) => a << b, ">>": (a, b) => a >> b, ">>>": (a, b) => a >>> b,
      in: (a, b) => a in b, instanceof: (a, b) => a instanceof b,
    };
    const SKIP = Symbol("optional chain ended");
    function* many(list, env) {
      const out = [];
      for (const n of list) if (!n) out.length++; else if (n.type === "SpreadElement") out.push(...yield* ev(n.argument, env)); else out.push(yield* ev(n, env));
      return out;
    }
    function* ev(n, env, name) {
      switch (n.type) {
        case "Literal": return n.regex ? new RegExp(n.regex.pattern, n.regex.flags) : n.value;
        case "Identifier": return read(env, n.name);
        case "TemplateLiteral": {
          let s = n.quasis[0].value.cooked;
          for (let i = 0; i < n.expressions.length; i++) s += `${yield* ev(n.expressions[i], env)}` + n.quasis[i + 1].value.cooked;
          return s;
        }
        case "ThisExpression": return self(env);
        case "ClassExpression": return yield* makeClass(n, env, name);
        case "YieldExpression": {
          if (!n.delegate) return yield { v: n.argument ? yield* ev(n.argument, env) : undefined, node: n };
          for (const v of yield* ev(n.argument, env)) yield { v, node: n };
          return;
        }
        case "ArrayExpression": return yield* many(n.elements, env);
        case "ObjectExpression": {
          const o = {};
          for (const p of n.properties) {
            if (p.type === "SpreadElement") { Object.assign(o, yield* ev(p.argument, env)); continue; }
            const k = yield* key(p, env), v = yield* ev(p.value, env, String(k));
            if (p.kind === "init") o[k] = v; else Object.defineProperty(o, k, { [p.kind]: v, enumerable: true, configurable: true });
          }
          return o;
        }
        case "FunctionExpression": case "ArrowFunctionExpression": return makeFn(n, env, name);
        case "UnaryExpression": {
          if (n.operator === "typeof" && n.argument.type === "Identifier" && !find(env, n.argument.name) && !Object.hasOwn(builtins, n.argument.name)) return "undefined";
          if (n.operator === "delete") { if (n.argument.type !== "MemberExpression") return false; return Reflect.deleteProperty(yield* ev(n.argument.object, env), yield* key(n.argument, env)); }
          const v = yield* ev(n.argument, env);
          return { "!": () => !v, "-": () => -v, "+": () => +v, "~": () => ~v, typeof: () => typeof v, void: () => undefined }[n.operator]();
        }
        case "BinaryExpression": return ops2[n.operator](yield* ev(n.left, env), yield* ev(n.right, env));
        case "LogicalExpression": {
          const l = yield* ev(n.left, env);
          return (n.operator === "&&" ? l : n.operator === "||" ? !l : l === null || l === undefined) ? yield* ev(n.right, env) : l;
        }
        case "ConditionalExpression": return yield* ev((yield* ev(n.test, env)) ? n.consequent : n.alternate, env);
        case "SequenceExpression": { let v; for (const x of n.expressions) v = yield* ev(x, env); return v; }
        case "UpdateExpression": {
          const d = n.operator === "++" ? 1 : -1;
          if (n.argument.type === "Identifier") {
            const old = Number(read(env, n.argument.name));
            assigned(n, n.argument.name, write(env, n.argument.name, old + d), old + d);
            return n.prefix ? old + d : old;
          }
          const o = yield* ev(n.argument.object, env), k = yield* key(n.argument, env), old = Number(get(o, k));
          set(o, k, old + d); step("setProp", { name: text(n.argument), value: fmt(old + d, true) }, n);
          return n.prefix ? old + d : old;
        }
        case "AssignmentExpression": {
          const op = n.operator.slice(0, -1), id = n.left.type === "Identifier", mem = n.left.type === "MemberExpression";
          if (!id && !mem) { const v = yield* ev(n.right, env); yield* bind(n.left, v, env, "assign"); step("setProp", { name: text(n.left), value: fmt(v, true) }, n); return v; }
          const o = mem ? yield* ev(n.left.object, env) : 0, k = mem ? yield* key(n.left, env) : 0;
          let v;
          if (op) {
            const old = id ? read(env, n.left.name) : get(o, k);
            if (op === "&&" ? !old : op === "||" ? old : op === "??" ? old !== null && old !== undefined : false) return old;
            v = yield* ev(n.right, env);
            if (ops2[op]) v = ops2[op](old, v);
          } else v = yield* ev(n.right, env, id ? n.left.name : undefined);
          cur = n;
          if (id) assigned(n, n.left.name, write(env, n.left.name, v), v);
          else { set(o, k, v); step("setProp", { name: text(n.left), value: short(fmt(v, true), 60) }, n); }
          return v;
        }
        case "ChainExpression": { const v = yield* ev(n.expression, env); return v === SKIP ? undefined : v; }
        case "MemberExpression": {
          if (n.object.type === "Super") { const fn = owner(env).fn, m = meta.get(fn), k = yield* key(n, env); return Reflect.get(Object.getPrototypeOf(m.home || fn.prototype), k, self(env)); }
          const o = yield* ev(n.object, env);
          if (o === SKIP || n.optional && (o === null || o === undefined)) return SKIP;
          return get(o, yield* key(n, env));
        }
        case "CallExpression": {
          let me, f;
          if (n.callee.type === "Super") {
            const s = owner(env), args = yield* many(n.arguments, env);
            cur = n; curEnv = env;
            s.self = s.made.o = yield* construct(meta.get(s.fn).parent, args, s.made.target);
            yield* fields(s.fn, s.self, meta.get(s.fn).fields);
            return;
          }
          if (n.callee.type === "MemberExpression" && n.callee.object.type === "Super") {
            me = self(env); f = yield* ev(n.callee, env);
          } else if (n.callee.type === "MemberExpression") {
            me = yield* ev(n.callee.object, env);
            if (me === SKIP || n.callee.optional && (me === null || me === undefined)) return SKIP;
            f = get(me, yield* key(n.callee, env));
          } else f = yield* ev(n.callee, env);
          if (f === SKIP || n.optional && (f === null || f === undefined)) return SKIP;
          return yield* invoke(f, me, yield* many(n.arguments, env), n, env);
        }
        case "NewExpression": {
          const f = yield* ev(n.callee, env), args = yield* many(n.arguments, env);
          if (typeof f !== "function" || meta.has(f) && meta.get(f).node.type === "ArrowFunctionExpression") throw new TypeError(`${text(n.callee)} is not a constructor`);
          cur = n; curEnv = env;
          return yield* construct(f, args, f);
        }
        case "AwaitExpression": return yield { v: yield* ev(n.argument, env), node: n };
      }
      throw new Unsupported(`${{ TaggedTemplateExpression: "Tagged templates" }[n.type] || n.type} is not supported yet.`, n);
    }
    const assigned = (n, name, { old, scope }, v) => step("assign", { name, old, value: short(fmt(v, true), 60), scope: scope.label }, n, [scope.id, name]);

    // ---------- statements ----------
    function* list(body, env) {
      const frame = stack[stack.length - 1], was = frame.env;
      frame.env = env;
      for (const s of body) { const r = yield* ex(s, env); if (r) { frame.env = was; return r; } }
      frame.env = was;
    }
    function* block(body, env, title = "Block") {
      const s = newScope(env, "block", title);
      hoistBlock(body, s);
      return yield* list(body, s);
    }
    const bodyOf = (n, env, title) => n.type === "BlockStatement" ? block(n.body, env, title) : ex(n, env);
    function* test(n, env, loop) {
      let v, w = "";
      if (n.type === "BinaryExpression" && ops2[n.operator]) {
        const a = yield* ev(n.left, env), b = yield* ev(n.right, env);
        v = ops2[n.operator](a, b); w = `${short(fmt(a, true), 24)} ${n.operator} ${short(fmt(b, true), 24)}`;
      } else v = yield* ev(n, env);
      step("test", { code: short(text(n)), with: w === text(n) ? "" : w, value: short(fmt(v, true), 24), yes: !!v, loop }, n);
      return v;
    }
    function* declare(n, env, stepKey = "declare") {
      for (const d of n.declarations) {
        if (!d.init && n.kind === "var") continue;
        const v = d.init ? yield* ev(d.init, env, d.id.name) : undefined;
        cur = d;
        yield* bind(d.id, v, env, n.kind);
        const first = names(d.id)[0], s = find(env, first);
        step(stepKey, { kind: n.kind, name: names(d.id).join(", "), value: short(fmt(v, true), 60), scope: s.label }, d, [s.id, first]);
      }
    }
    function* ex(n, env) {
      if (++ops > 200000) throw new Stop();
      switch (n.type) {
        case "EmptyStatement": case "FunctionDeclaration": return;
        case "ExpressionStatement": yield* ev(n.expression, env); return;
        case "VariableDeclaration": return yield* declare(n, env);
        case "BlockStatement": return yield* block(n.body, env);
        case "ClassDeclaration": {
          const C = yield* makeClass(n, env);
          yield* bind(n.id, C, env, "class");
          step("declare", { kind: "class", name: n.id.name, value: fmt(C), scope: find(env, n.id.name).label }, n.id, [find(env, n.id.name).id, n.id.name]);
          return;
        }
        case "IfStatement": return (yield* test(n.test, env, false)) ? yield* bodyOf(n.consequent, env) : n.alternate ? yield* bodyOf(n.alternate, env) : undefined;
        case "ReturnStatement": {
          const v = n.argument ? yield* ev(n.argument, env) : undefined;
          step("ret", { name: stack[stack.length - 1].name, value: short(fmt(v, true), 60) }, n);
          return { t: "ret", v };
        }
        case "BreakStatement": case "ContinueStatement":
          if (n.label) throw new Unsupported("Labels are not supported yet.", n);
          return { t: n.type === "BreakStatement" ? "brk" : "cont" };
        case "ThrowStatement": { const v = yield* ev(n.argument, env); step("throwErr", { value: fmt(v, true) }, n); throw v; }
        case "TryStatement": {
          const depth = stack.length, frame = stack[depth - 1], fenv = frame.env;
          let r, err, failed = false;
          try { r = yield* block(n.block.body, env); } catch (e) { if (inner(e)) throw e; failed = true; err = e; frame.env = fenv; }
          if (failed && n.handler) {
            failed = false;
            try {
              const s = newScope(env, "block", "catch");
              if (n.handler.param) yield* bind(n.handler.param, err, s, "let");
              frame.env = s; step("caught", { value: fmt(err, true) }, n.handler.param || n.handler); frame.env = fenv;
              r = yield* block(n.handler.body.body, s);
            } catch (e) { if (inner(e)) throw e; failed = true; err = e; frame.env = fenv; }
          }
          if (n.finalizer) { const f = yield* block(n.finalizer.body, env); if (f) return f; }
          if (failed) throw err;
          return r;
        }
        case "ForStatement": {
          const own = n.init && n.init.type === "VariableDeclaration" && n.init.kind !== "var";
          const vars = own ? n.init.declarations.flatMap(d => names(d.id)) : [];
          const frame = stack[stack.length - 1], was = frame.env;
          let round = 1, e = own ? newScope(env, "round", "Round 1") : env;
          frame.env = e;
          if (own) hoistBlock([n.init], e);
          if (n.init) if (n.init.type === "VariableDeclaration") yield* declare(n.init, e, "loopStart"); else yield* ev(n.init, e);
          for (;;) {
            if (++ops > 200000) throw new Stop();
            if (n.test && !(yield* test(n.test, e, true))) break;
            const r = yield* bodyOf(n.body, e, `Round ${round} block`);
            if (r && r.t === "brk") break;
            if (r && r.t === "ret") { frame.env = was; return r; }
            round++;
            if (own) {
              // let: a new box for this round, copied from the last one
              const next = newScope(env, "round", `Round ${round}`);
              for (const v of vars) { const o = e.vars.get(v); put(next, v, o.value, o.kind); }
              const from = e;
              e = next; frame.env = e;
              if (n.update) {
                mute++; try { yield* ev(n.update, e); } finally { mute--; }
                const v = vars[0];
                if (v) step("round", { name: v, old: fmt(from.vars.get(v).value, true), value: fmt(e.vars.get(v).value, true), scope: e.label }, n.update, [e.id, v]);
              }
            } else if (n.update) yield* ev(n.update, e);
          }
          frame.env = was;
          return;
        }
        case "ForOfStatement": case "ForInStatement": {
          if (n.await) throw new Unsupported("for await is not supported yet.", n);
          const src2 = yield* ev(n.right, env), keys = [];
          if (n.type === "ForInStatement") { if (src2 !== null && src2 !== undefined) for (const k in src2) keys.push(k); }
          const frame = stack[stack.length - 1], was = frame.env;
          let round = 0;
          for (const v of n.type === "ForInStatement" ? keys : src2) {
            const own = n.left.type === "VariableDeclaration" && n.left.kind !== "var";
            const e = own ? newScope(env, "round", `Round ${++round}`) : env;
            frame.env = e;
            if (n.left.type === "VariableDeclaration") {
              const id = n.left.declarations[0].id, first = names(id)[0];
              yield* bind(id, v, e, n.left.kind);
              const s = find(e, first);
              step("declare", { kind: n.left.kind, name: names(id).join(", "), value: short(fmt(v, true), 60), scope: s.label }, n.left, [s.id, first]);
            } else yield* bind(n.left, v, e, "assign");
            const r = yield* bodyOf(n.body, e);
            if (r && r.t === "brk") break;
            if (r && r.t === "ret") { frame.env = was; return r; }
          }
          frame.env = was;
          return;
        }
        case "WhileStatement": case "DoWhileStatement": {
          let first = n.type === "DoWhileStatement";
          while (first || (yield* test(n.test, env, true))) {
            first = false;
            if (++ops > 200000) throw new Stop();
            const r = yield* bodyOf(n.body, env);
            if (r && r.t === "brk") break;
            if (r && r.t === "ret") return r;
          }
          return;
        }
        case "SwitchStatement": {
          const v = yield* ev(n.discriminant, env), s = newScope(env, "block", "switch");
          hoistBlock(n.cases.flatMap(c => c.consequent), s);
          let at = -1;
          for (let i = 0; i < n.cases.length && at < 0; i++) if (n.cases[i].test && (yield* ev(n.cases[i].test, s)) === v) at = i;
          if (at < 0) at = n.cases.findIndex(c => !c.test);
          if (at < 0) return;
          const r = yield* list(n.cases.slice(at).flatMap(c => c.consequent), s);
          return r && r.t === "brk" ? undefined : r;
        }
      }
      throw new Unsupported(`${{ LabeledStatement: "Labels" }[n.type] || n.type} is not supported yet.`, n);
    }

    // ---------- the main code, then the event loop ----------
    const globalScope = newScope(null, "global", "Global");
    const fail = (e, main) => {
      if (inner(e)) throw e;
      stack.length = 0;
      log.push({ text: `Uncaught ${fmt(e)}`, level: "error" });
      step("uncaught", { value: fmt(e, true), main });
    };
    const drain = () => {
      while (micro.length) {
        phase = "micro";
        const j = micro.shift();
        cur = j.fn && meta.has(j.fn) ? meta.get(j.fn).node : null;
        stack.push({ label: j.label, env: j.env || (j.fn && meta.has(j.fn) ? meta.get(j.fn).env : globalScope) });
        step("micro", { name: j.label });
        stack.pop();
        try { j.run(); } catch (e) { fail(e, false); }
      }
      for (const p of rejected) { log.push({ text: `Uncaught (in promise) ${fmt(p.value)}`, level: "error" }); cur = null; step("uncaught", { value: fmt(p.value, true), main: false }); }
      rejected.clear();
    };
    try {
      const main = { label: "main code", env: globalScope, name: "main code" };
      stack.push(main);
      hoistVars(ast.body, globalScope);
      if (ast.body[0] && ast.body[0].directive === "use strict") globalScope.strict = true;
      hoistBlock(ast.body, globalScope);
      step("start", { names: [...globalScope.vars.keys()].join(", ") }, null);
      try { list(ast.body, globalScope).next(); stack.length = 0; }
      catch (e) { fail(e, true); }
      cur = null;
      if (micro.length || timers.length) step("mainDone", { more: true });
      drain();
      while (timers.length || tasks.length) {
        phase = "task";
        if (!tasks.length) {
          clock = Math.max(clock, Math.min(...timers.map(t => t.due)));
          const ready = timers.filter(t => t.due <= clock).sort((a, b) => a.due - b.due || a.id - b.id);
          for (const t of ready) {
            timers.splice(timers.indexOf(t), 1);
            tasks.push({ ...t });
            if (t.repeat) timers.push({ ...t, due: clock + Math.max(1, t.ms) });
          }
          cur = null;
          step("fire", { ms: clock, n: ready.length });
        }
        const t = tasks.shift();
        cur = meta.has(t.fn) ? meta.get(t.fn).node : null;
        stack.push({ label: t.label, env: meta.has(t.fn) ? meta.get(t.fn).env : globalScope });
        step("task", {});
        stack.pop();
        quiet = meta.has(t.fn);
        try { Reflect.apply(t.fn, undefined, t.args); } catch (e) { fail(e, false); }
        drain();
      }
      phase = "idle"; cur = null;
      step("end");
    } catch (e) {
      if (e instanceof Unsupported) return { error: e.message, line: e.node && e.node.loc ? e.node.loc.start.line : 1 };
      if (!(e instanceof Stop)) throw e;
      if (steps.length) steps.push({ ...steps[steps.length - 1], key: "limit", data: { n: steps.length }, range: null, hit: null });
    } finally {
      for (const [o, k] of added) delete o[k];
    }
    return { steps, log: log.map(l => l.text), fmt: plain ? fmt : undefined };
  }
  const ENGINE = { run, tokens: src => { try { return [...parser.tokenizer(src, { ecmaVersion: 2023 })]; } catch { return []; } } };
  if (typeof module !== "undefined") module.exports = ENGINE; else globalThis.ENGINE = ENGINE;
}
