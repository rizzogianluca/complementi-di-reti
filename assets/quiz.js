// Self-check quiz, graded in the browser: nothing is sent or stored.
// Reads window.QUIZ = {topics:[{id,name,revise}], questions:[{t,q,options,why,revise}]};
// the first option of each question is the right one (options are shuffled on screen).
(function () {
  const Q = window.QUIZ;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const topic = Object.fromEntries(Q.topics.map(t => [t.id, t]));
  const form = document.getElementById("quiz");

  Q.questions.forEach((item, n) => {
    const box = document.createElement("section"); box.className = "q"; box.id = "q" + n;
    box.innerHTML = '<p class="qt">' + esc(topic[item.t].name) + '</p><h2>' + (n + 1) + ". " + esc(item.q) + "</h2>";
    shuffle(item.options.map((t, i) => ({ t, i }))).forEach(o => {
      const l = document.createElement("label"); l.dataset.i = o.i;
      const r = document.createElement("input"); r.type = "radio"; r.name = "q" + n; r.value = o.i;
      l.appendChild(r); l.appendChild(document.createTextNode(o.t)); box.appendChild(l);
    });
    const fb = document.createElement("div"); fb.className = "fb";
    fb.innerHTML = '<span class="v"></span> ' + esc(item.why) + (item.revise ? '<div class="rv">Revise: ' + esc(item.revise) + "</div>" : "");
    box.appendChild(fb); form.appendChild(box);
  });

  document.getElementById("check").addEventListener("click", () => {
    let score = 0, unanswered = 0;
    const per = Object.fromEntries(Q.topics.map(t => [t.id, { ok: 0, n: 0, slides: new Set() }]));
    Q.questions.forEach((item, n) => {
      const box = document.getElementById("q" + n), pick = box.querySelector("input:checked");
      const ok = !!pick && pick.value === "0";
      box.classList.remove("correct", "wrong"); box.classList.add(ok ? "correct" : "wrong");
      box.querySelectorAll("label").forEach(l => l.classList.remove("right", "picked-wrong"));
      box.querySelector('label[data-i="0"]').classList.add("right");
      if (pick && !ok) pick.parentElement.classList.add("picked-wrong");
      box.querySelector(".v").textContent = ok ? "Correct." : (pick ? "Not quite." : "No answer.");
      const p = per[item.t]; p.n++;
      if (ok) { score++; p.ok++; } else { if (!pick) unanswered++; if (item.revise) p.slides.add(item.revise); }
    });

    const good = [], fix = [];
    Q.topics.forEach(t => {
      const p = per[t.id]; if (!p.n) return;
      const line = { t, p };
      (p.ok === p.n ? good : fix).push(line);
    });
    const total = Q.questions.length, pct = score / total;
    const verdict = pct >= 0.85 ? "You are ready: follow the lesson as you are."
      : pct >= 0.5 ? "You can follow the lesson, but revise the topics below first."
      : "Study the Reti 1 slides below before the lesson: you will get much more out of it.";
    const row = (x, kind) => '<li class="' + kind + '"><b>' + esc(x.t.name) + "</b> <span class=\"sc\">" + x.p.ok + " / " + x.p.n + "</span>" +
      (kind === "fix" ? '<div class="rv">' + (x.p.ok * 2 < x.p.n ? "Study again: " + esc(x.t.revise) : "Reread: " + esc([...x.p.slides].join("; "))) + "</div>" : "") + "</li>";
    const r = document.getElementById("result");
    r.innerHTML = "<h2>Score: " + score + " / " + total + "</h2><p>" + verdict + "</p>" +
      (fix.length ? "<h3>Revise before the lesson</h3><ul class=\"topics\">" + fix.map(x => row(x, "fix")).join("") + "</ul>" : "") +
      (good.length ? "<h3>Good enough</h3><ul class=\"topics\">" + good.map(x => row(x, "good")).join("") + "</ul>" : "") +
      (unanswered ? '<p class="small">' + unanswered + " question" + (unanswered > 1 ? "s" : "") + " left blank count as wrong.</p>" : "") +
      '<p class="small">Nothing is recorded: this quiz is only for you. Each question above now shows the right answer and why.</p>';
    r.style.display = "block"; r.scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("reset").addEventListener("click", () => location.reload());
})();
