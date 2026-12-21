// Self-check quiz, graded in the browser: nothing is sent or stored.
// Reads window.QUIZ = {lesson:{date,title,week,url,flipped},
//   topics:[{id,name,reti1:[{deck,url,slides,corso_b}],old:[{deck,url,slides,unit}],web:[{kind,by,title,url}]}],
//   questions:[{t,q,options,why,revise:[{deck,url,slides,corso_b}]}]}   (built by site/build.py)
// The first option of each question is the right one (options are shuffled on screen).
(function () {
  const Q = window.QUIZ, L = Q.lesson;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const topic = Object.fromEntries(Q.topics.map(t => [t.id, t]));
  const form = document.getElementById("quiz");
  const a = (url, text) => '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(text) + "</a>";
  const sl = s => (/[,–-]|and/.test(s) ? "slides " : "slide ") + esc(s);
  // "deck 5 - Livello di rete, Control plane (Reti e Sicurezza delle Reti), slides 13–28"
  const reti1 = r => a(r.url, r.deck) + ", " + sl(r.slides);
  const oldRef = r => a(r.url, r.deck) + ", " + (r.unit === "pages" ? "pages " + esc(r.slides) : sl(r.slides));
  const webRef = w => '<span class="kind">' + esc(w.kind) + "</span>" + a(w.url, w.title) + ' <span class="by">· ' + esc(w.by) + "</span>";
  const list = (xs, f) => "<ul>" + xs.map(x => "<li>" + f(x) + "</li>").join("") + "</ul>";
  const qlink = n => '<a href="#q' + n + '">' + (n + 1) + "</a>";
  // one line per deck: "slides 13–28, 25–28" -> grouped under the same deck link
  const merge = refs => { const m = new Map(); refs.forEach(r => { const k = r.url + (r.corso_b ? "b" : "");
    if (!m.has(k)) m.set(k, Object.assign({}, r, { parts: [] })); const e = m.get(k); if (!e.parts.includes(r.slides)) e.parts.push(r.slides); });
    return [...m.values()].map(e => Object.assign(e, { slides: e.parts.join(", ") })); };
  const joinAnd = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1];

  Q.questions.forEach((item, n) => {
    const box = document.createElement("section"); box.className = "q"; box.id = "q" + n;
    box.innerHTML = '<p class="qt">' + esc(topic[item.t].name) + '</p><h2>' + (n + 1) + ". " + esc(item.q) + "</h2>";
    shuffle(item.options.map((t, i) => ({ t, i }))).forEach(o => {
      const l = document.createElement("label"); l.dataset.i = o.i;
      const r = document.createElement("input"); r.type = "radio"; r.name = "q" + n; r.value = o.i;
      l.appendChild(r); l.appendChild(document.createTextNode(o.t)); box.appendChild(l);
    });
    const fb = document.createElement("div"); fb.className = "fb";
    fb.innerHTML = '<span class="v"></span> ' + esc(item.why) +
      (item.revise && item.revise.length ? '<div class="rv">Revise in Reti e Sicurezza delle Reti: ' + item.revise.map(reti1).join("; ") + "</div>" : "");
    box.appendChild(fb); form.appendChild(box);
  });

  document.getElementById("check").addEventListener("click", () => {
    let score = 0, unanswered = 0;
    const per = Object.fromEntries(Q.topics.map(t => [t.id, { ok: 0, n: 0, missed: [], refs: new Map() }]));
    Q.questions.forEach((item, n) => {
      const box = document.getElementById("q" + n), pick = box.querySelector("input:checked");
      const ok = !!pick && pick.value === "0";
      box.classList.remove("correct", "wrong"); box.classList.add(ok ? "correct" : "wrong");
      box.querySelectorAll("label").forEach(l => l.classList.remove("right", "picked-wrong"));
      box.querySelector('label[data-i="0"]').classList.add("right");
      if (pick && !ok) pick.parentElement.classList.add("picked-wrong");
      box.querySelector(".v").textContent = ok ? "Correct." : (pick ? "Not quite." : "No answer.");
      const p = per[item.t]; p.n++;
      if (ok) { score++; p.ok++; }
      else {
        if (!pick) unanswered++;
        p.missed.push(n);
        (item.revise || []).forEach(r => p.refs.set(r.url + "|" + r.slides, r));
      }
    });

    const total = Q.questions.length, pct = score / total, target = Math.ceil(total * 0.85);
    const fix = [], good = [];
    Q.topics.forEach(t => { const p = per[t.id]; if (!p.n) return; (p.ok === p.n ? good : fix).push({ t, p, weak: p.ok * 2 < p.n }); });
    const weak = fix.filter(x => x.weak);
    fix.sort((x, y) => (y.weak - x.weak) || (x.p.ok / x.p.n - y.p.ok / y.p.n));

    const lessonLink = a(L.url, L.date + ": " + L.title);
    const names = xs => joinAnd(xs.map(x => "<b>" + esc(x.t.name) + "</b>"));
    let cls, head, steps;
    if (pct >= 0.85 && !weak.length) {
      cls = "ready"; head = "You are ready for the lesson.";
      steps = [(fix.length ? "Optional, about 10 minutes: reread the slides listed below for " + names(fix) + "." : "Nothing to revise: every topic is fine."),
               "Go to the lesson on " + lessonLink + ". Its slides are on the lessons page."];
    } else if (pct >= 0.5) {
      cls = "revise"; head = "You can follow the lesson, but revise " + (fix.length > 1 ? "these " + fix.length + " topics" : "this topic") + " first.";
      steps = ["For each topic below, pick one way to revise: the Reti e Sicurezza delle Reti slides, the 2025/26 Complementi di Reti slides, or a video or tutorial. One of them is enough." +
                 (weak.length ? " Start with " + names(weak) + ", where you missed half the questions or more." : ""),
               "Press <b>Start again</b> at the bottom and retake the quiz. Aim for at least " + target + " out of " + total + ".",
               "Then go to the lesson on " + lessonLink + "."];
    } else {
      cls = "study"; head = "Revise before the lesson: as you are, you will miss much of it.";
      steps = ["Study the topics below in the order shown, starting with " + names(weak.length ? weak : fix) + ". For each, the slide ranges cover the whole topic; a video first can make the slides quicker to read.",
               "Retake the quiz (<b>Start again</b> at the bottom) until you reach at least " + target + " out of " + total + ".",
               "Bring what is still unclear to the lesson on " + lessonLink + " and ask at the start."];
    }
    if (L.flipped) steps.push("This lesson is flipped: in class we start from the questions most of you missed, so come with your questions.");

    const card = x => {
      const p = x.p, t = x.t;
      const r1 = x.weak || !p.refs.size ? t.reti1 : merge([...p.refs.values()]);
      return '<div class="tcard"><h4>' + esc(t.name) + ' <span class="sc">' + p.ok + " / " + p.n + "</span></h4>" +
        '<p class="why">' + (x.weak ? "Study the whole topic again" : "Reread the slides behind the questions you missed") +
        ". You missed question" + (p.missed.length > 1 ? "s " : " ") + joinAnd(p.missed.map(qlink)) + "; each one now shows the right answer and why.</p>" +
        '<p class="opt">Option 1: the Reti e Sicurezza delle Reti slides <span class="by">(on Moodle, log in with your UniTo account)</span></p>' + list(r1, reti1) +
        '<p class="opt">Option 2: the slides of Complementi di Reti 2025/26</p>' +
        (t.old.length ? list(t.old, oldRef) : '<p class="by">No 2025/26 slides cover this topic: use option 1 or 3.</p>') +
        (t.web.length ? '<p class="opt">Option 3: videos and tutorials</p>' + list(t.web, webRef) : "") + "</div>";
    };
    const goodRow = x => '<li class="good"><b>' + esc(x.t.name) + '</b> <span class="sc">' + x.p.ok + " / " + x.p.n + "</span>" +
      (x.t.web.length ? '<details class="deeper"><summary>Want to go deeper? Videos and tutorials</summary>' + list(x.t.web, webRef) + "</details>" : "") + "</li>";

    const r = document.getElementById("result");
    r.innerHTML = "<h2>Score: " + score + " / " + total + "</h2>" +
      '<div class="verdict ' + cls + '"><p><b>' + head + "</b></p><p>What to do now:</p><ol>" + steps.map(s => "<li>" + s + "</li>").join("") + "</ol></div>" +
      (fix.length ? "<h3>" + (cls === "ready" ? "Worth a quick look" : "Revise before the lesson") + "</h3>" + fix.map(card).join("") : "") +
      (good.length ? "<h3>Good enough</h3><ul class=\"topics\">" + good.map(goodRow).join("") + "</ul>" : "") +
      (unanswered ? '<p class="small">' + unanswered + " question" + (unanswered > 1 ? "s" : "") + " left blank count as wrong.</p>" : "") +
      '<p class="small">Nothing is recorded: this quiz is only for you. Slide numbers are the page numbers of each PDF.</p>';
    r.style.display = "block"; r.scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("reset").addEventListener("click", () => location.reload());
})();
