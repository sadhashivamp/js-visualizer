// Draws any lesson. You should not need to change this file to add a problem.
{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let lesson, ver, steps, at, guess, timer;

  const face = f => `<svg viewBox="0 0 90 92" aria-hidden="true">
    <path d="M45 6V24" stroke="currentColor" stroke-width="7" stroke-linecap="round" transform="translate(26 14) rotate(12 45 24)"/>
    <path d="M14 92c0-26 12-36 31-36s31 10 31 36z" fill="currentColor"/>
    <circle cx="45" cy="36" r="22" fill="#ffe3c4" stroke="#14130a" stroke-width="3"/>
    <path d="M23 34c2-20 42-20 44 0-12-2-20-6-24-10-4 6-12 9-20 10z" fill="#14130a"/>
    ${f.state === "wait"
      ? '<path d="M33 39h8M49 39h8M41 48h8" stroke="#14130a" stroke-width="3" stroke-linecap="round"/>'
      : '<circle cx="37" cy="39" r="3"/><circle cx="53" cy="39" r="3"/><ellipse cx="45" cy="49" rx="5" ry="4" fill="#14130a"/>'}</svg>`;

  function ropes() {
    const box = $("stage").getBoundingClientRect(), s = steps[at];
    let d = "";
    for (const f of s.friends) {
      const fe = $("friend" + f.n).querySelector("svg").getBoundingClientRect();
      f.holds.forEach(id => {
        const b = $("board-" + id).getBoundingClientRect();
        const x1 = fe.left + fe.width * .74 - box.left, y1 = fe.top + 10 - box.top;
        const spread = (f.n - 1) * Math.min(24, b.width / 5);
        const x2 = b.left + b.width / 2 + spread - box.left, y2 = b.bottom + 4 - box.top;
        const m = (y1 + y2) / 2;
        d += `<path class="${f.state === "run" ? "" : "idle"}" style="stroke:var(--f${f.n})" d="M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}"/>`;
      });
    }
    $("ropes").innerHTML = d;
  }

  function draw() {
    const s = steps[at], prev = steps[at - 1], end = at === steps.length - 1;
    $("code").innerHTML = ver.code.map((t, i) => {
      const on = s.line === i + 1, p = on && s.mark ? t.indexOf(s.mark) : -1;
      const html = p < 0 ? esc(t) : esc(t.slice(0, p)) + `<mark>${esc(s.mark)}</mark>` + esc(t.slice(p + s.mark.length));
      return `<div class="${on ? "on" : ""}">${html}</div>`;
    }).join("");
    $("out").innerHTML = s.log.map((t, i) => `<li class="${prev && i >= prev.log.length ? "new" : ""}">${esc(t)}</li>`).join("") || "<li>Nothing printed yet</li>";
    $("boards").innerHTML = s.boards.map(b => `<div id="board-${b.id}" class="board ${s.hit === b.id ? "hit" : ""} ${b.lone ? "lone" : ""}">
      <b>${esc(b.name)}</b><div>${b.old.map(o => `<s>${esc(o)}</s>`).join("")}</div><strong>${esc(b.value)}</strong><small>${esc(b.note)}</small></div>`).join("")
      || '<p class="empty">No variables yet</p>';
    $("friends").innerHTML = s.friends.map(f => `<div class="friend ${f.state}" id="friend${f.n}" style="--c:var(--f${f.n})">${face(f)}
      <b>Friend ${f.n + 1}</b><span>${f.state === "wait" ? "waiting" : "printed " + esc(f.said)}</span></div>`).join("");
    $("bar").firstElementChild.style.width = at / (steps.length - 1) * 100 + "%";
    $("count").textContent = at ? `Step ${at} of ${steps.length - 1}` : "";
    if (!at) {
      $("say").innerHTML = "Guess first. What will this print?<div>" + ver.guesses.map((g, i) => `<button id="guess${i}" data-g="${esc(g)}">${esc(g)}</button>`).join("") + "</div>";
    } else {
      $("say").textContent = s.say + (end && guess ? guess === ver.answer ? " Your guess was right." : ` You guessed ${guess}.` : "");
    }
    $("back").disabled = !at;
    $("next").disabled = end;
    $("next").textContent = at ? "Next step" : "Skip guess";
    ropes();
  }

  const stop = () => { clearInterval(timer); timer = 0; $("play").textContent = "Play"; };
  function go(n) {
    at = Math.max(0, Math.min(steps.length - 1, n));
    // On a phone, bring the code and whiteboards above the controls when the steps begin.
    if (at === 1 && innerWidth <= 760) $("work").scrollIntoView();
    if (at === steps.length - 1) stop();
    draw();
  }
  function play() {
    if (timer) return stop();
    if (at === steps.length - 1) at = 0;
    go(at + 1);
    timer = setInterval(() => go(at + 1), 3000);
    $("play").textContent = "Pause";
  }
  function open(l, v) {
    stop();
    lesson = l; ver = v; guess = "";
    // Step 0 is the empty scene where the learner guesses.
    steps = [{ line: 0, mark: "", say: "", boards: [], friends: [], log: [] }, ...v.steps()];
    $("lesson").value = l.id;
    $("title").textContent = l.title;
    $("tabs").innerHTML = l.versions.map(x => `<button id="tab-${x.id}" data-v="${x.id}" aria-pressed="${x === v}">${esc(x.tab)}</button>`).join("");
    $("notes").innerHTML = l.notes.map(([h, t]) => `<div><h2>${esc(h)}</h2>${t.split("\n").map(p => `<p>${esc(p)}</p>`).join("")}</div>`).join("");
    go(0);
  }
  // Links look like #loop-var, so each version can be shared.
  function route() {
    for (const l of JSV.lessons) for (const v of l.versions) if (location.hash === `#${l.id}-${v.id}`) return open(l, v);
    open(JSV.lessons[0], JSV.lessons[0].versions[0]);
  }

  $("lesson").innerHTML = JSV.lessons.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join("");
  $("lesson").onchange = e => { const l = JSV.lessons.find(x => x.id === e.target.value); location.hash = `${l.id}-${l.versions[0].id}`; };
  $("tabs").onclick = e => { const v = e.target.dataset.v; if (v) location.hash = `${lesson.id}-${v}`; };
  $("say").onclick = e => { if (e.target.dataset.g) { guess = e.target.dataset.g; go(1); $("next").focus(); } };
  $("next").onclick = () => { stop(); go(at + 1); };
  $("back").onclick = () => { stop(); go(at - 1); };
  $("reset").onclick = () => { stop(); guess = ""; go(0); };
  $("play").onclick = play;
  addEventListener("keydown", e => {
    if (e.target.tagName === "SELECT") return;
    if (e.key === "ArrowRight") $("next").click();
    if (e.key === "ArrowLeft") $("back").click();
  });
  addEventListener("hashchange", route);
  addEventListener("resize", ropes);
  document.fonts?.ready.then(ropes);
  route();
}
