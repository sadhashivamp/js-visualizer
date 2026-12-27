// The sentence for every kind of step, in English and in Telugu (English letters).
// Each entry gets the step's details and returns [english, telugu].
const EXPLAIN = {
  start: d => d.names
    ? [`Before line 1 runs, JavaScript scans the code and makes boxes for: ${d.names}.`, `Line 1 run avvaka mundu, JavaScript code antha chusi veetiki boxes chesthundi: ${d.names}.`]
    : ["The main code starts. It goes on the call stack.", "Main code start ayyindi. Adi call stack loki vellindi."],
  declare: d => [`${d.kind} ${d.name}: ${d.value} goes into the box ${d.name} in ${d.scope}.`, `${d.kind} ${d.name}: ${d.scope} lo unna ${d.name} box lo ${d.value} pettindi.`],
  loopStart: d => [`The loop starts. ${d.kind} makes the box ${d.name} in ${d.scope}, with ${d.value} in it.`, `Loop start. ${d.kind} valla ${d.scope} lo ${d.name} box vachindi, daanilo ${d.value}.`],
  assign: d => [`${d.name} changes from ${d.old} to ${d.value}. It is the same box, in ${d.scope}.`, `${d.name} value ${d.old} nunchi ${d.value} ki marindi. ${d.scope} lo unna ade box, kotthadi kaadu.`],
  round: d => [`let makes a new box ${d.name} for ${d.scope}. It copies ${d.old}, then becomes ${d.value}. The old box is not touched.`, `let valla ${d.scope} ki kottha ${d.name} box vachindi. ${d.old} copy chesi, ${d.value} ga marchindi. Patha box alage undi.`],
  setProp: d => [`${d.name} is now ${d.value}.`, `${d.name} ippudu ${d.value}.`],
  test: d => [`Is ${d.code} true? ${d.with ? d.with + " is " : ""}${d.value}. ${d.yes ? d.loop ? "So the loop body runs." : "So this part runs." : d.loop ? "So the loop stops." : "So this part is skipped."}`,
    `${d.code} true aa? ${d.with ? d.with + " ante " : ""}${d.value}. ${d.yes ? d.loop ? "Kabatti loop lopaliki velthundi." : "Kabatti ee part run avuthundi." : d.loop ? "Kabatti loop aagipothundi." : "Kabatti ee part skip avuthundi."}`],
  call: d => [`${d.name} is called, so it goes on top of the call stack.${d.args ? ` It gets ${d.args}.` : ""}`, `${d.name} ni call chesam, kabatti call stack paina vachindi.${d.args ? ` Daaniki ${d.args} icham.` : ""}`],
  ret: d => [`${d.name} returns ${d.value} and leaves the call stack.`, `${d.name} ${d.value} return chesi, call stack nunchi vellipothundi.`],
  log: d => [`console.log runs now.${d.reads ? ` It reads ${d.reads} at this moment.` : ""} It prints ${d.value}.`, `console.log ippudu run ayyindi.${d.reads ? ` Ippudu unna value chaduvuthundi: ${d.reads}.` : ""} Print ayyedi ${d.value}.`],
  timer: d => [`setTimeout gives the function to the browser timer (${d.ms} ms). The function does not run now.${d.holds ? ` It remembers the box ${d.holds}, not the value.` : ""}`,
    `setTimeout function ni browser timer ki ichindi (${d.ms} ms). Function ippudu run avvadu.${d.holds ? ` Adi ${d.holds} box ni gurthu pettukuntundi, value ni kaadu.` : ""}`],
  interval: d => [`setInterval asks the browser to queue this function every ${d.ms} ms.`, `Prathi ${d.ms} ms ki ee function ni queue lo pettamani browser ki cheppindi.`],
  clear: () => ["The timer is cancelled.", "Timer cancel ayyindi."],
  mainDone: d => [`The main code is finished and the call stack is empty.${d.more ? " Now the event loop can run the waiting functions." : ""}`, `Main code aipoyindi, call stack khali.${d.more ? " Ippudu event loop wait chesthunna functions ni run chesthundi." : ""}`],
  fire: d => [`${d.ms} ms on the timer clock. ${d.n > 1 ? d.n + " timers are" : "A timer is"} done, so the callback${d.n > 1 ? "s move" : " moves"} to the task queue.`, `Timer clock lo ${d.ms} ms. ${d.n > 1 ? d.n + " timers aipoyayi, kabatti callbacks" : "Timer aipoyindi, kabatti callback"} task queue loki vellindi.`],
  task: () => ["The stack is empty and there are no microtasks. The event loop takes one callback from the task queue.", "Stack khali, microtasks levu. Event loop task queue nunchi oka callback teesukundi."],
  micro: d => [`The stack is empty. Microtasks go before tasks, so this one runs: ${d.name}.`, `Stack khali. Tasks kante mundu microtasks run avuthayi, kabatti idi run avuthundi: ${d.name}.`],
  queueMicro: d => [`${d.name} goes into the microtask queue. It runs after the current code ends.`, `${d.name} microtask queue loki vellindi. Ippudu run avuthunna code aipoyaka run avuthundi.`],
  thenWait: d => [`The promise is still pending, so ${d.name} waits for it.`, `Promise inka pending lo undi, kabatti ${d.name} wait chesthundi.`],
  settle: d => [`The promise is ${d.state} with ${d.value}.${d.n ? " Its waiting callbacks go into the microtask queue." : ""}`, `Promise ${d.value} tho ${d.state} ayyindi.${d.n ? " Wait chesthunna callbacks microtask queue loki vellayi." : ""}`],
  await: d => [`await pauses ${d.name}. It leaves the call stack, and the code outside it continues.`, `await valla ${d.name} pause ayyindi. Adi call stack nunchi bayataki vachindi, bayata code continue avuthundi.`],
  genNext: d => [`next() runs ${d.name} until its next yield.`, `next() valla ${d.name} tarvathi yield varaku run avuthundi.`],
  yield: d => [`yield gives out ${d.value} and pauses ${d.name}. Its variables stay alive.`, `yield ${d.value} ni ichi ${d.name} ni pause chesthundi. Daani variables alage untayi.`],
  throwErr: d => [`An error is thrown: ${d.value}.`, `Error vachindi: ${d.value}.`],
  caught: d => [`catch receives the error: ${d.value}.`, `catch ee error ni pattukundi: ${d.value}.`],
  uncaught: d => [`Nothing catches this error, so ${d.main ? "the main code stops here" : "this callback stops here"}: ${d.value}.`, `Ee error ni evaru catch cheyyaledu, kabatti ${d.main ? "main code" : "ee callback"} ikkade aagipoyindi: ${d.value}.`],
  end: () => ["Everything has run. Compare the console with your guess.", "Antha aipoyindi. Console ni nee guess tho compare chey."],
  limit: d => [`Stopped after ${d.n} steps. The code may never end, or it is too long to show.`, `${d.n} steps tarvatha aapesanu. Ee code eppatiki aagakapovachu, leda chala pedda code.`],
};
if (typeof module !== "undefined") module.exports = EXPLAIN;
