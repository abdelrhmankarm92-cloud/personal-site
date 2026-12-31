/* Project detail page: reads ?id= from projects.js */
(function () {
  var P = window.NEXORA_PROJECTS || [];
  var id = new URLSearchParams(location.search).get("id");
  var p = P.filter(function (x) { return x.id === id; })[0];
  var t = document.getElementById("pjTitle");
  if (!t) return;
  if (!p) {
    t.textContent = "المشروع مش موجود";
    document.getElementById("pjDesc").textContent = "ارجع لصفحة الأعمال واختار مشروع من القائمة.";
    var img0 = document.getElementById("pjImg"); if (img0) img0.style.display = "none";
    return;
  }
  var lang = (document.documentElement.lang === "en") ? "en" : "ar";
  document.title = (p.name[lang] || p.name.ar) + " — NEXORA EGYPT";
  t.textContent = p.name[lang] || p.name.ar;
  document.getElementById("pjDesc").textContent = p.desc[lang] || p.desc.ar;
  var img = document.getElementById("pjImg");
  img.src = "assets/img/projects/" + p.img;
  img.alt = p.name.ar;
  var cat = (window.NEXORA_CATEGORIES || []).filter(function (c) { return c.id === p.cat; })[0];
  document.getElementById("pjCat").textContent = cat ? (cat.label[lang] || cat.label.ar) : "";
  var a = document.getElementById("pjUrl");
  a.href = p.url;
  a.textContent = lang === "en" ? "Open the live project" : "زيارة المشروع";
  document.getElementById("pjLong").textContent = lang === "en"
    ? "This project is live and running today. Open it and try it yourself on your phone."
    : "المشروع ده شغّال على النت دلوقتي. افتحه وجرّبه بنفسك من الموبايل.";
})();
