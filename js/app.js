// The screen: editor, panels, quiz and controls. The engine decides what each step contains.
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const store = { get(k) { try { return localStorage.getItem("jsv-" + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem("jsv-" + k, v); } catch { /* private window */ } } };
  const PACE = [5000, 3500, 2300, 1300, 600];
  let problem, version, result, at = 0, guess = "", timer = 0, lang = Number(store.get("lang")) === 1 ? 1 : 0;

  // ---------- progress, kept in this browser ----------
  let done = {}, began = Date.now(), filter = store.get("filter") || "top";
  try { done = JSON.parse(store.get("progress")) || {}; } catch { /* start fresh */ }
  const slot = (p, v) => `${p.id}|${v.name}`;
  const record = p => done[slot(p, p.versions[0])];
  function mark(right) {
    const k = slot(problem, version), d = done[k] || { tries: 0, right: 0 }, secs = Math.round((Date.now() - began) / 1000);
    d.tries++; d.last = right; d.secs = secs;
    if (right) d.right++;
    done[k] = d; store.set("progress", JSON.stringify(done));
    return secs;
  }
  const FILTERS = { top: ["Top 20 first", p => p.must], all: ["All", () => true], todo: ["Not tried", p => !record(p)], again: ["Repeat these", p => record(p) && !record(p).last] };
  const shown = () => JSV.problems.filter((FILTERS[filter] || FILTERS.all)[1]);
  function list() {
    const all = Object.values(done), tries = all.reduce((n, d) => n + d.tries, 0), right = all.reduce((n, d) => n + d.right, 0);
    $("stats").textContent = `${JSV.problems.filter(p => record(p) && record(p).last).length} of ${JSV.problems.length} right` + (tries ? `, ${tries} ${tries === 1 ? "guess" : "guesses"}, ${Math.round(right / tries * 100)}% correct` : "");
    $("filters").innerHTML = Object.entries(FILTERS).map(([k, [t, f]]) => `<button id="f-${k}" data-f="${k}" aria-pressed="${k === filter}">${t} (${JSV.problems.filter(f).length})</button>`).join("");
    const items = shown();
    $("list").innerHTML = JSV.categories.map(c => {
      const ps = items.filter(p => p.category === c);
      return ps.length ? `<h2>${c}</h2><ol>${ps.map(p => {
        const d = record(p);
        return `<li><button id="go-${p.id}" data-id="${p.id}" ${p === problem ? 'aria-current="true"' : ""}><i>${p.id}</i><span>${esc(p.title)}</span><em class="${d ? d.last ? "right" : "wrong" : ""}">${d ? d.last ? `Right, ${d.secs}s` : "Repeat" : p.difficulty}</em></button></li>`;
      }).join("")}</ol>` : "";
    }).join("") || "<p>Nothing here yet.</p>";
  }
  function move(by) {
    const l = filter === "top" ? shown() : JSV.problems, i = l.indexOf(problem);
    const next = i >= 0 ? l[i + by] : l.find(p => (p.id - problem.id) * by > 0);
    visit(next || l[by > 0 ? 0 : l.length - 1], 0);
  }

  // ---------- code ----------
  function paint(range) {
    const src = $("src").value, kinds = [];
    for (const t of ENGINE.tokens(src)) {
      const c = t.type.keyword || /^(let|async|await|of)$/.test(t.value) && t.type.label === "name" ? "k" : /string|template/.test(t.type.label) ? "s" : t.type.label === "num" ? "n" : "";
      if (c) kinds.push([t.start, t.end, c]);
    }
    let html = "", i = 0, open = false;
    const [a, b] = range || [-1, -1];
    const flush = to => { // copy text up to "to", opening and closing the highlight on the way
      while (i < to) {
        let stop = to;
        if (a > i && a < stop) stop = a;
        if (b > i && b < stop) stop = b;
        if (i === a && !open) { html += "<mark>"; open = true; }
        html += esc(src.slice(i, stop)); i = stop;
        if (i === b && open) { html += "</mark>"; open = false; }
      }
    };
    for (const [s, e, c] of kinds) {
      flush(s);
      if (i === a && !open) { html += "<mark>"; open = true; }
      html += `<span class="${c}">${esc(src.slice(s, e))}</span>`; i = e;
      if (i === b && open) { html += "</mark>"; open = false; }
    }
    flush(src.length);
    if (open) html += "</mark>";
    $("paint").innerHTML = html + "\n";
    $("nums").textContent = src.split("\n").map((_, n) => n + 1).join("\n");
    const m = $("paint").querySelector("mark"), box = $("editor");
    if (m) { // keep the running line in view without moving the page
      const r = m.getBoundingClientRect(), e = box.getBoundingClientRect();
      if (r.top < e.top) box.scrollTop -= e.top - r.top + 20; else if (r.bottom > e.bottom) box.scrollTop += Math.min(r.bottom - e.bottom, r.top - e.top) + 20;
    }
  }

  // ---------- panels ----------
  const empty = { stack: [], scopes: [], timers: [], tasks: [], micro: [], log: [], phase: "", range: null, hit: null };
  const isNew = (list, j, was) => list && !was.some(x => x.id === j.id) ? "new" : "";
  const jobs = (list, was, none) => list.map(j => `<li class="chip ${isNew(list, j, was)}">${esc(j.label)}${j.ms !== undefined && none === "No timers" ? `<small>${j.ms} ms</small>` : ""}${j.holds.map(h => `<small>remembers ${esc(h.name)} in ${esc(h.scope)}: <b>${esc(h.value)}</b></small>`).join("")}</li>`).join("") || `<li class="none">${none}</li>`;
  // Boxes that point at one shared object say so.
  function links(scopes) {
    const count = {}, names = {};
    let n = 0;
    for (const c of scopes) for (const v of c.vars) for (const [, id] of v.refs) count[id] = (count[id] || 0) + 1;
    return v => v.refs.filter(([, id]) => count[id] > 1).map(([k, id]) => `<span class="ref">${k ? esc(k) + " is" : "is"} shared object ${names[id] = names[id] || ++n}</span>`).join("");
  }
  function draw() {
    const steps = result.steps || [], s = at ? steps[at - 1] : empty, was = at > 1 ? steps[at - 2] : empty;
    const end = at >= steps.length;
    const link = links(s.scopes);
    paint(s.range);
    $("memory").innerHTML = s.scopes.map(c => `<div class="scope ${c.active ? "on" : ""}"><b>${esc(c.label)}${c.active ? "" : " <i>kept alive by a function</i>"}</b><div class="vars">${c.vars.map(v => {
      const hit = s.hit && s.hit[0] === c.id && s.hit[1] === v.name;
      return `<div class="box ${hit ? "hit" : ""} ${v.tdz ? "tdz" : ""}"><em>${v.kind === "param" || v.kind === "function" ? "" : v.kind + " "}${esc(v.name)}</em>${v.old.map(o => `<s>${esc(o.slice(0, 12))}</s>`).join("")}<strong class="${v.value.length > 6 ? "long" : ""}">${esc(v.value)}</strong>${link(v)}</div>`;
    }).join("")}</div></div>`).join("") || `<span class="none">No variables yet</span>`;
    $("stack").innerHTML = s.stack.slice(-30).reverse().map(f => `<li class="chip">${esc(f)}</li>`).join("") || `<li class="none">Empty</li>`;
    $("timers").innerHTML = jobs(s.timers, was.timers, "No timers");
    $("micro").innerHTML = jobs(s.micro, was.micro, "Empty");
    $("tasks").innerHTML = jobs(s.tasks, was.tasks, "Empty");
    document.querySelectorAll("#loop li").forEach(l => l.classList.toggle("on", l.dataset.p === s.phase));
    $("out").innerHTML = s.log.map((l, i) => `<li class="${esc(l.level)} ${i >= was.log.length ? "new" : ""}">${esc(l.text) || "&nbsp;"}</li>`).join("") || `<li class="none">Nothing printed yet</li>`;
    $("out").scrollTop = 1e6;
    say(s, end);
    notes(end || !!guess);
    $("bar").firstElementChild.style.width = steps.length ? at / steps.length * 100 + "%" : 0;
    $("count").textContent = at ? `Step ${at} of ${steps.length}` : "";
    $("back").disabled = !at;
    $("next").disabled = $("play").disabled = !steps.length;
    if (end) $("next").disabled = true;
    $("next").textContent = at ? "Next step" : version ? "Skip guess" : "Run step 1";
    $("reset").disabled = !at && $("src").value === (version ? version.code : $("src").value);
  }
  function say(s, end) {
    const box = $("say");
    if (result.error) return void (box.textContent = (lang ? `Line ${result.line} lo problem: ` : `Problem on line ${result.line}: `) + result.error);
    if (!at) {
      if (!version) return void (box.textContent = lang ? "Nee code ready. Next step nokku, leda Play nokku." : "Your code is ready. Press Run step 1 or Play.");
      box.innerHTML = (lang ? "Mundu guess chey. Idi em print chesthundi?" : "Guess first. What will this print?") + "<div>" + options().map((o, i) => `<button id="guess${i}" data-g="${esc(o)}">${esc(o)}</button>`).join("") + "</div>";
      return;
    }
    box.textContent = EXPLAIN[s.key](s.data)[lang];
    if (end && guess) {
      const right = answer() === guess, b = document.createElement("strong");
      b.textContent = right ? (lang ? " Nee guess correct!" : " Your guess was right.") : (lang ? ` Nee guess: ${guess}. Back nokki ekkada marindo chudu.` : ` You guessed ${guess}. Press Back to see where it changed.`);
      box.append(b);
    }
    if (end && version) { const n = document.createElement("div"); n.innerHTML = '<button id="onward" data-onward="1">Next problem</button>'; box.append(n); }
  }
  const answer = () => version.expectedOutput.map(JSV.short).join(" | ");
  // Mix the options in a fixed way, so the answer is not always in the same place.
  const hash = t => [...t + problem.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
  const options = () => [answer(), ...version.wrongOptions].sort((a, b) => hash(a) - hash(b));

  // ---------- controls ----------
  const stop = () => { clearInterval(timer); timer = 0; $("play").textContent = "Play"; };
  function go(n) {
    const last = (result.steps || []).length, from = at;
    at = Math.max(0, Math.min(last, n));
    draw();
    if (!from && at && innerWidth <= 900) $("work").scrollIntoView();
    if (at === last) stop();
  }
  const tick = () => { timer = setInterval(() => go(at + 1), PACE[$("speed").value]); $("play").textContent = "Pause"; };
  function load() { stop(); at = 0; guess = ""; began = Date.now(); result = ENGINE.run($("src").value); draw(); }
  function open(p, v) {
    problem = p; version = v;
    $("src").value = v.code;
    $("open").textContent = `${p.id}. ${p.title}`;
    document.title = `${p.title} - JS Visualizer`;
    $("title").textContent = p.title;
    $("meta").textContent = [p.category, p.difficulty, p.must ? "Top 20" : ""].filter(Boolean).join(", ");
    tabs(); load();
  }
  const tabs = () => { $("tabs").innerHTML = problem.versions.length < 2 && version ? "" : problem.versions.map((v, i) => `<button id="tab${i}" data-v="${i}" aria-pressed="${v === version}">${esc(v.name)}</button>`).join(""); };
  let noted = "";
  function notes(show) {
    $("lang-en").setAttribute("aria-pressed", !lang); $("lang-te").setAttribute("aria-pressed", !!lang);
    const k = [problem.id, show, lang, !!version].join();
    if (k === noted) return; // keep opened answers open while stepping
    noted = k;
    $("notes").innerHTML = !version ? "" : !show ? `<p>${lang ? "Guess chesaka explanation, interview answer ikkada kanipisthayi." : "The explanation and interview answers open here after your guess."}</p>`
      : `<div><h2>Why</h2><p>${esc(problem.explanation[lang])}</p></div><div><h2>Say this in the interview</h2><p>${esc(problem.solution)}</p></div><div><h2>Interviewer may ask next</h2>${problem.questions.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
  }
  // Links look like #1-3: problem 1, version 3.
  function route() {
    const [, id, v] = location.hash.match(/^#(\d+)-(\d+)$/) || [];
    const p = JSV.problems.find(x => x.id === Number(id)) || JSV.problems[0];
    open(p, p.versions[v - 1] || p.versions[0]);
  }
  const visit = (p, i) => { scrollTo(0, 0); const h = `#${p.id}-${i + 1}`; if (location.hash === h) route(); else location.hash = h; };

  $("open").onclick = () => { list(); $("all").showModal(); };
  $("close").onclick = () => $("all").close();
  $("all").onclick = e => {
    const t = e.target.closest("button");
    if (e.target === $("all")) $("all").close();
    if (t && t.dataset.f) { filter = t.dataset.f; store.set("filter", filter); list(); $("f-" + filter).focus(); }
    if (t && t.dataset.id) { $("all").close(); visit(JSV.problems.find(p => p.id === Number(t.dataset.id)), 0); }
  };
  $("prev").onclick = () => move(-1);
  $("skip").onclick = () => move(1);
  $("tabs").onclick = e => { if (e.target.dataset.v) visit(problem, Number(e.target.dataset.v)); };
  $("lang").onclick = e => { if (e.target.dataset.l) { lang = Number(e.target.dataset.l); store.set("lang", lang); draw(); } };
  $("say").onclick = e => { if (e.target.dataset.onward) move(1); if (e.target.dataset.g) { guess = e.target.dataset.g; mark(guess === answer()); go(1); $("next").focus({ preventScroll: true }); } };
  $("next").onclick = () => { stop(); go(at + 1); };
  $("back").onclick = () => { stop(); go(at - 1); };
  $("reset").onclick = () => { if (!at && version) $("src").value = version.code; load(); };
  $("play").onclick = () => { if (timer) return stop(); if (at >= result.steps.length) at = 0; tick(); go(at + 1); };
  $("speed").oninput = () => { if (timer) { clearInterval(timer); tick(); } };
  let typing;
  $("src").oninput = () => {
    paint(); clearTimeout(typing);
    typing = setTimeout(() => { version = problem.versions.find(v => v.code === $("src").value) || null; tabs(); load(); }, 350);
  };
  $("src").onkeydown = e => { if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); $("src").setRangeText("  ", $("src").selectionStart, $("src").selectionEnd, "end"); $("src").oninput(); } if (e.key === "Escape") $("next").focus(); };
  addEventListener("keydown", e => {
    if ($("all").open) return;
    if (/TEXTAREA|SELECT|INPUT/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") $("next").click();
    if (e.key === "ArrowLeft") $("back").click();
  });
  addEventListener("hashchange", route);
  route();
}
