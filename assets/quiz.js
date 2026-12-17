// Self-check quiz: nothing is sent or stored. Reads window.QUIZ = {title, intro, questions:[{q, options:[...], answer:index, why, revise}], verdicts}
(function () {
  const Q = window.QUIZ;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const form = document.getElementById('quiz');
  Q.questions.forEach((item, n) => {
    const box = document.createElement('section'); box.className = 'q'; box.id = 'q' + n;
    const h = document.createElement('h2'); h.textContent = (n + 1) + '. ' + item.q; box.appendChild(h);
    shuffle(item.options.map((t, i) => ({ t, i }))).forEach(o => {
      const l = document.createElement('label');
      const r = document.createElement('input'); r.type = 'radio'; r.name = 'q' + n; r.value = o.i;
      l.appendChild(r); l.appendChild(document.createTextNode(o.t)); l.dataset.i = o.i; box.appendChild(l);
    });
    const fb = document.createElement('div'); fb.className = 'fb';
    fb.innerHTML = '<span class="v"></span> <span class="why"></span><div class="rv"></div>';
    fb.querySelector('.why').textContent = item.why;
    fb.querySelector('.rv').textContent = item.revise ? 'Revise: ' + item.revise : '';
    box.appendChild(fb); form.appendChild(box);
  });
  document.getElementById('check').addEventListener('click', () => {
    let score = 0; const missed = [];
    Q.questions.forEach((item, n) => {
      const box = document.getElementById('q' + n);
      const pick = box.querySelector('input:checked');
      box.classList.remove('correct', 'wrong');
      box.querySelectorAll('label').forEach(l => l.classList.remove('right', 'picked-wrong'));
      const ok = pick && Number(pick.value) === item.answer;
      box.classList.add(ok ? 'correct' : 'wrong');
      box.querySelector('.v').textContent = ok ? 'Correct.' : (pick ? 'Not quite.' : 'No answer.');
      box.querySelector('label[data-i="' + item.answer + '"]').classList.add('right');
      if (pick && !ok) pick.parentElement.classList.add('picked-wrong');
      if (ok) score++; else if (item.revise) missed.push(item.revise);
    });
    const total = Q.questions.length; const r = document.getElementById('result');
    let verdict;
    if (score >= total - 1) verdict = 'You are ready: follow the lesson as you are.';
    else if (score >= Math.ceil(total / 2)) verdict = 'You can follow, but revise the slides listed for the questions you missed before the lesson.';
    else verdict = 'Study the Reti 1 slides listed on this page before the lesson; you will get much more out of it.';
    r.innerHTML = '<h2>Score: ' + score + ' / ' + total + '</h2><p>' + verdict + '</p>' +
      (missed.length ? '<p class="small">To revise: ' + [...new Set(missed)].join('; ') + '</p>' : '') +
      '<p class="small">Nothing is recorded: this quiz is only for you.</p>';
    r.style.display = 'block'; r.scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('reset').addEventListener('click', () => location.reload());
})();
