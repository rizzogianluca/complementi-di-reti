// Marks past and current entries, and keeps "Coming up" to the next six.
(function () {
  var today = new Date(); today.setHours(0, 0, 0, 0);
  var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var t = iso(today);
  document.querySelectorAll("table.cal td[data-date]").forEach(function (td) {
    if (td.dataset.date === t) td.classList.add("today");
  });
  document.querySelectorAll("#weeks tr[data-date], #deadlines tr[data-date], section.week[data-date]").forEach(function (el) {
    if (el.dataset.date < t) el.classList.add("past");
  });
  var rows = document.querySelectorAll("#upcoming tr[data-date]"), shown = 0;
  rows.forEach(function (tr) {
    if (tr.dataset.date < t || shown >= 6) tr.classList.add("hidden"); else shown++;
    if (tr.dataset.date === t) tr.classList.add("today");
  });
  if (rows.length && !shown) {
    var up = document.getElementById("upcoming");
    up.insertAdjacentHTML("afterend", "<p>The lessons of this year are over. Good luck with the exam.</p>");
  }
})();
// Copy buttons on commands (lab pages and how-tos).
(function () {
  function copy(text, el, done) {
    var ok = function () { el.classList.add(done); setTimeout(function () { el.classList.remove(done); }, 1200); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
    function fallback() {
      var t = document.createElement("textarea"); t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); ok(); } catch (e) {}
      document.body.removeChild(t);
    }
  }
  document.querySelectorAll(".code .copy").forEach(function (b) {
    b.addEventListener("click", function () {
      copy(b.parentNode.querySelector("code").textContent, b, "done");
      b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 1200);
    });
  });
  document.querySelectorAll("code.cmd").forEach(function (c) {
    c.addEventListener("click", function () { copy(c.textContent, c, "copied"); });
  });
})();
