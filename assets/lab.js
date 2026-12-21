// Lab report form: the answer boxes of a lab page, kept in the browser and sent online.
//
// window.LAB = {id, title, deadline (ISO with offset), endpoint (URL or ""), ids: [answer ids], fb: [feedback ids]}
//
// Everything typed is saved in this browser (localStorage) as you type. "Save online"
// and "Submit" send the whole report to the course's report service (a Google Apps
// Script web app, see site/report-service/). Students can save and submit as many
// times as they like until the deadline; the last submitted version is the report.
// When the page is opened again, the version saved online is loaded back.
(function () {
  "use strict";
  var L = window.LAB;
  if (!L) return;
  var KEY = "cr-report-" + L.id, IDKEY = "cr-identity";
  var MAX_SIDE = 1600, MAX_BYTES = 12e6;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var deadline = new Date(L.deadline);
  var state = load() || { answers: {}, feedback: {}, edited: null, synced: null, server: null };
  var ident = JSON.parse(localStorage.getItem(IDKEY) || "{}");
  var timer = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { setStatus("This browser has no room left to keep your pictures. Save online or download a copy now.", "err"); }
  }
  function now() { return new Date().toISOString(); }
  function closed() { return new Date() > deadline; }
  function hhmm(iso) {
    var d = new Date(iso);
    return d.toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }
  function group(el) { return el.closest(".ans").dataset.group === "feedback" ? "feedback" : "answers"; }
  function entry(g, id) { return state[g][id] || (state[g][id] = { text: "", images: [] }); }

  // ------------------------------------------------------------ boxes
  function fill() {
    $$(".ans").forEach(function (box) {
      var g = box.dataset.group === "feedback" ? "feedback" : "answers";
      var e = state[g][box.dataset.id] || { text: "", images: [] };
      $("textarea", box).value = e.text || "";
      drawPics(box, e.images || []);
      grow($("textarea", box));
    });
    count();
  }
  function drawPics(box, imgs) {
    var p = $(".pics", box);
    p.innerHTML = "";
    imgs.forEach(function (src, k) {
      var f = document.createElement("figure");
      var im = document.createElement("img"); im.src = src; im.alt = "Picture " + (k + 1);
      im.addEventListener("click", function () { window.open().document.write('<img src="' + src + '" style="max-width:100%">'); });
      var x = document.createElement("button"); x.type = "button"; x.className = "rm"; x.textContent = "×"; x.title = "Remove this picture";
      x.addEventListener("click", function () {
        var e = entry(box.dataset.group === "feedback" ? "feedback" : "answers", box.dataset.id);
        e.images.splice(k, 1); drawPics(box, e.images); changed();
      });
      f.appendChild(im); f.appendChild(x); p.appendChild(f);
    });
  }
  function grow(t) { t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight + 4, 700) + "px"; }
  function count() {
    var done = L.ids.filter(function (id) { var e = state.answers[id]; return e && ((e.text || "").trim() || (e.images || []).length); }).length;
    $$(".count").forEach(function (c) { c.textContent = done + " of " + L.ids.length + " answers written"; });
  }
  function changed() {
    state.edited = now();
    count();
    clearTimeout(timer);
    timer = setTimeout(function () { store(); describe(); }, 400);
  }

  $$(".ans textarea").forEach(function (t) {
    t.addEventListener("input", function () {
      entry(group(t), t.closest(".ans").dataset.id).text = t.value; grow(t); changed();
    });
    t.addEventListener("paste", function (ev) {
      var files = Array.prototype.filter.call((ev.clipboardData || {}).files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { ev.preventDefault(); addFiles(t.closest(".ans"), files); }
    });
    t.addEventListener("dragover", function (ev) { ev.preventDefault(); });
    t.addEventListener("drop", function (ev) {
      var files = Array.prototype.filter.call(ev.dataTransfer.files || [], function (f) { return /^image\//.test(f.type); });
      if (files.length) { ev.preventDefault(); addFiles(t.closest(".ans"), files); }
    });
  });
  $$(".ans .addpic").forEach(function (b) {
    b.addEventListener("click", function () {
      var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
      inp.addEventListener("change", function () { addFiles(b.closest(".ans"), inp.files); });
      inp.click();
    });
  });

  function addFiles(box, files) {
    Array.prototype.forEach.call(files, function (f) {
      shrink(f, function (url) {
        var e = entry(box.dataset.group === "feedback" ? "feedback" : "answers", box.dataset.id);
        e.images.push(url); drawPics(box, e.images); changed();
        if (size() > MAX_BYTES) setStatus("Your pictures are getting large (" + Math.round(size() / 1e6) + " MB). Keep only the ones you need.", "err");
      });
    });
  }
  // Pictures are scaled down in the browser: at most 1600 pixels on the longer side.
  function shrink(file, done) {
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, MAX_SIDE / Math.max(im.width, im.height));
        var c = document.createElement("canvas");
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        var png = c.toDataURL("image/png"), jpg = c.toDataURL("image/jpeg", 0.88);
        done(png.length < jpg.length * 1.3 ? png : jpg);   // screenshots of text stay sharp as PNG
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function size() { return JSON.stringify(state).length; }

  // ------------------------------------------------------------ status
  function setStatus(msg, kind) {
    $$(".rstatus").forEach(function (s) { s.textContent = msg; s.className = "rstatus " + (kind || ""); });
  }
  function describe() {
    var parts = [];
    if (state.server) {
      parts.push((state.server.status === "submitted" ? "Submitted" : "Saved online") + " " + hhmm(state.server.saved_at) +
        (state.server.submitted_at && state.server.status !== "submitted" ? " (last submitted " + hhmm(state.server.submitted_at) + ")" : ""));
    }
    var unsent = state.edited && (!state.synced || state.edited > state.synced);
    if (state.server && unsent) parts.push("changes since then are kept in this browser only");
    else if (!state.server && state.edited) parts.push("kept in this browser only, not sent yet");
    if (!parts.length) parts.push("Nothing written yet");
    var msg = parts.join("; ");
    setStatus(msg.charAt(0).toUpperCase() + msg.slice(1) + ".", unsent ? "warn" : (state.server ? "ok" : ""));
  }

  // ------------------------------------------------------------ identity
  var em = $("#r-email"), ky = $("#r-key");
  if (em) {
    em.value = ident.email || ""; ky.value = ident.key || "";
    [em, ky].forEach(function (x) {
      x.addEventListener("change", function () {
        ident = { email: em.value.trim().toLowerCase(), key: ky.value };
        localStorage.setItem(IDKEY, JSON.stringify(ident));
      });
    });
  }
  function checkIdent() {
    ident = { email: em.value.trim().toLowerCase(), key: ky.value };
    localStorage.setItem(IDKEY, JSON.stringify(ident));
    if (!/^[^@\s]+@(edu\.)?unito\.it$/.test(ident.email)) { setStatus("Write your UniTo e-mail (name.surname@edu.unito.it) at the top of the report.", "err"); em.focus(); return false; }
    if ((ident.key || "").length < 6) { setStatus("Choose a report key of at least 6 characters at the top of the report, and keep it: you need it on every computer.", "err"); ky.focus(); return false; }
    return true;
  }

  // ------------------------------------------------------------ online
  function call(body) {
    return fetch(L.endpoint, { method: "POST", body: JSON.stringify(body), redirect: "follow" })
      .then(function (r) { return r.json(); });
  }
  function send(status) {
    if (!L.endpoint) { setStatus("Online submission is not open yet. Your answers are kept in this browser: download a copy to be safe.", "warn"); return; }
    if (closed()) { setStatus("The deadline has passed: the report can no longer be changed.", "err"); return; }
    if (!checkIdent()) return;
    var sentEdit = state.edited || now();
    busy(true);
    setStatus(status === "submitted" ? "Submitting…" : "Saving online…");
    call({ action: "save", lab: L.id, email: ident.email, key: ident.key, status: status,
           answers: state.answers, feedback: state.feedback, questions: L.ids, client_time: now() })
      .then(function (r) {
        busy(false);
        if (!r.ok) { setStatus(r.error || "The report service refused the report.", "err"); return; }
        state.server = r.record; state.synced = sentEdit > state.server.saved_at ? sentEdit : state.server.saved_at;
        store(); describe();
        if (status === "submitted") flash("Report submitted (version " + r.record.version + "). You can still change it and submit again until the deadline." + (r.receipt ? " A receipt is on its way to " + ident.email + "." : ""));
      })
      .catch(function () { busy(false); setStatus("Could not reach the report service. Your answers are safe in this browser; try again in a moment.", "err"); });
  }
  function fetchOnline(auto) {
    if (!L.endpoint) return;
    if (!auto && !checkIdent()) return;
    if (auto && !(ident.email && ident.key)) return;
    call({ action: "load", lab: L.id, email: ident.email, key: ident.key })
      .then(function (r) {
        if (!r.ok) { if (!auto) setStatus(r.error, "err"); return; }
        if (!r.record) { if (!auto) setStatus("Nothing saved online yet for this lab.", ""); return; }
        var rec = r.record;
        var localUnsent = state.edited && (!state.synced || state.edited > state.synced);
        var newerOnline = !state.server || rec.saved_at > state.server.saved_at;
        if (!newerOnline && !auto) { use(rec); flash("Loaded the version saved online on " + hhmm(rec.saved_at) + "."); return; }
        if (!newerOnline) { state.server = rec.meta || state.server; describe(); return; }
        if (!localUnsent) { use(rec); flash("Loaded your report as saved online on " + hhmm(rec.saved_at) + "."); return; }
        choose(rec);
      })
      .catch(function () { if (!auto) setStatus("Could not reach the report service.", "err"); });
  }
  function use(rec) {
    state.answers = rec.answers || {}; state.feedback = rec.feedback || {};
    state.server = rec.meta; state.edited = rec.saved_at; state.synced = rec.saved_at;
    store(); fill(); describe();
  }
  function choose(rec) {
    var b = $("#conflict");
    b.hidden = false;
    $(".when", b).textContent = hhmm(rec.saved_at);
    $(".use-online", b).onclick = function () { b.hidden = true; use(rec); };
    $(".keep-local", b).onclick = function () { b.hidden = true; state.server = rec.meta; store(); describe(); };
  }
  function busy(on) { $$(".rbtn").forEach(function (b) { b.disabled = on || closed(); }); }
  function flash(msg) {
    var f = $("#flash"); f.textContent = msg; f.hidden = false;
    clearTimeout(flash.t); flash.t = setTimeout(function () { f.hidden = true; }, 9000);
  }

  $$(".save-online").forEach(function (b) { b.addEventListener("click", function () { send("draft"); }); });
  $$(".submit").forEach(function (b) { b.addEventListener("click", function () { send("submitted"); }); });
  var lo = $(".load-online"); if (lo) lo.addEventListener("click", function () { fetchOnline(false); });

  // ------------------------------------------------------------ files and print
  var dl = $(".download"); if (dl) dl.addEventListener("click", function () {
    var blob = new Blob([JSON.stringify({ lab: L.id, title: L.title, saved: now(), answers: state.answers, feedback: state.feedback }, null, 1)], { type: "application/json" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = L.id + "-report.json"; a.click();
  });
  var ul = $(".upload"); if (ul) ul.addEventListener("click", function () {
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
    inp.addEventListener("change", function () {
      var r = new FileReader();
      r.onload = function () {
        try {
          var d = JSON.parse(r.result);
          if (d.lab !== L.id) { setStatus("That file is the report of another lab (" + d.lab + ").", "err"); return; }
          state.answers = d.answers || {}; state.feedback = d.feedback || {}; changed(); fill();
          flash("Loaded the copy saved on " + hhmm(d.saved) + ". Save online or submit to send it.");
        } catch (e) { setStatus("That file is not a report copy.", "err"); }
      };
      r.readAsText(inp.files[0]);
    });
    inp.click();
  });
  var pr = $(".print"); if (pr) pr.addEventListener("click", function () { window.print(); });
  window.addEventListener("beforeprint", function () {
    $$(".ans").forEach(function (box) {
      var p = $(".ptext", box) || box.insertBefore(document.createElement("div"), $(".pics", box));
      p.className = "ptext"; p.textContent = $("textarea", box).value || "(no answer)";
    });
  });

  // ------------------------------------------------------------ start
  var dd = $$(".deadline");
  dd.forEach(function (d) { d.textContent = deadline.toLocaleString(undefined, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" }) + " (Italian time)"; });
  if (closed()) {
    document.body.classList.add("closed");
    $$(".ans textarea").forEach(function (t) { t.readOnly = true; });
    $$(".addpic").forEach(function (b) { b.disabled = true; });
  }
  if (!L.endpoint) document.body.classList.add("offline");
  busy(false);
  fill(); describe();
  fetchOnline(true);
})();
