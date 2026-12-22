/* The first thing that runs, long before the problems have downloaded. A new visitor can
   type a name, pick a face and press Start while the rest arrives. part4_app.js draws the
   same screen with the same welcomeHtml(), so nothing jumps when the app takes over. */
(function () {
  var FACES = ["🦁", "🦊", "🐼", "🦉"];
  var LOGO = '<svg viewBox="0 0 24 24" width="60" height="60" aria-hidden="true"><rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="none" stroke="#d9a441" stroke-width="1.6"/>' +
    '<path d="M6.5 17V8l5.5 6 5.5-6v9" fill="none" stroke="#d9a441" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  window.welcomeHtml = function (o) {
    var student = o.role !== "teacher";
    return '<div id="welcome">' +
      '<div class="biglogo">' + LOGO + '</div>' +
      '<h1>MindMasters Academy</h1>' +
      '<p class="sub lead">Contest math and chess puzzles, picked for your level</p>' +
      (o.editing ? '' :
        '<p class="sub trustline">I coach North South Foundation math and CheckMates chess, and I built this for my own students. It is free, and your work stays on this device unless you share it.' +
          (o.about ? ' <a href="about/" id="aboutLink">More about it</a>' : '') + '</p>' +
        '<div class="roleseg" role="group" aria-label="Who is signing up">' +
          '<button class="rolebtn' + (student ? ' sel' : '') + '" data-role="student" aria-pressed="' + student + '">I am a student</button>' +
          '<button class="rolebtn' + (student ? '' : ' sel') + '" data-role="teacher" aria-pressed="' + !student + '">I am a teacher</button>' +
        '</div>') +
      (o.link || '') +
      '<input id="nameInput" maxlength="20" placeholder="Your name" aria-label="Your name" autocomplete="off">' +
      (student ? '<div class="avatar-row" role="group" aria-label="Pick a face">' + o.faces.map(function (a) {
        return '<button class="avatar-pick' + (a === o.face ? ' sel' : '') + '" data-av="' + a + '" aria-pressed="' + (a === o.face) + '">' + a + '</button>';
      }).join('') + '</div>' : '') +
      '<div id="wPw">' + (o.pw || '') + '</div>' +
      '<button class="btn gold" id="startBtn">' + (o.editing ? 'Save' : student ? 'Start training' : 'Create teacher account') + '</button>' +
      '<div id="wBelow">' + (o.below || '') + '</div>' +
    '</div>';
  };

  // anyone with an account here gets the plain loading screen, then their own home
  try {
    var users = JSON.parse(localStorage.getItem("mm_users") || "null");
    if ((users && Object.keys(users).length) || localStorage.getItem("mm_state") || localStorage.getItem("mm_teacher")) return;
  } catch (e) {}

  var root = document.getElementById("screen-root");
  var early = window.EARLY = { role: "student", face: FACES[0], name: "", go: false, done: false };
  var safe = function (s) { return String(s).slice(0, 60).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function linkNote() {   // who or what sent them here; the app checks the code properly once it loads
    var m = String(location.hash).match(/^#([acs])=(.+)$/);
    if (!m) return "";
    if (m[1] === "s") return '<div class="linknote" id="linkNote">This link carries a student\'s result. It opens in the teacher account that set the assignment.</div>';
    try {
      var d = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[2]).split("-")[1]))));
      return '<div class="linknote" id="linkNote">' + (m[1] === "a"
        ? 'Your teacher sent you an assignment: <b>' + safe(d[1]) + '</b>. '
        : '<b>' + safe(d[0]) + '</b> challenged you to five problems. ') + 'Enter your name and it opens right away.</div>';
    } catch (e) { return ""; }
  }
  root.innerHTML = '<div class="screen">' + window.welcomeHtml({
    role: "student", faces: FACES, face: early.face, about: /^https?:$/.test(location.protocol), link: linkNote(),
    below: '<p class="sub earlynote">The problems are still downloading. You can start before they finish.</p>'
  }) + '</div>';
  var name = document.getElementById("nameInput");
  name.addEventListener("input", function () { early.name = name.value; });
  name.addEventListener("keydown", function (e) { if (e.key === "Enter" && !early.done) start(); });
  root.addEventListener("click", function (e) {
    if (early.done) return;
    var b = e.target.closest ? e.target.closest("button") : null;
    if (!b) return;
    if (b.dataset.av) {
      early.face = b.dataset.av;
      root.querySelectorAll(".avatar-pick").forEach(function (x) { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    } else if (b.dataset.role) {
      early.role = b.dataset.role;
      root.querySelectorAll(".rolebtn").forEach(function (x) { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      var t = early.role === "teacher";
      root.querySelector(".avatar-row").style.display = t ? "none" : "";
      document.getElementById("startBtn").disabled = t;
      root.querySelector(".earlynote").textContent = t ? "A teacher account needs a password. That step opens in a few seconds." : "The problems are still downloading. You can start before they finish.";
    } else if (b.id === "startBtn") start();
  });
  function start() {
    early.go = true;
    early.name = name.value;
    var who = safe(name.value.trim().slice(0, 20));
    root.innerHTML = '<div class="bootload" role="status">' + LOGO + '<h1>Almost ready' + (who ? ', ' + who : '') + '</h1>' +
      '<p>Your first problems are on their way. This wait only happens once.</p><div class="bootbar"><div></div></div>' +
      '<p class="bootslow">Still loading? A slow connection can take a minute. If nothing changes, check your internet and reload the page.</p></div>';
  }
})();
