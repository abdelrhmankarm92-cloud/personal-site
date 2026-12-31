/* Request form -> WhatsApp message (works with no network services; Firestore capture is optional). */
(function () {
  var WA = "201286656319";

  function saveRequest(payload) {
    try {
      import("/assets/js/fb.js").then(function (m) {
        return m.fb().then(function (fbx) {
          return fbx.f.addDoc(fbx.f.collection(fbx.db, "requests"), Object.assign({}, payload, {
            status: "new", createdAt: fbx.f.serverTimestamp(), source: "request.html"
          }));
        });
      }).catch(function () {});
    } catch (err) {}
  }

  var form = document.getElementById("reqForm");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var g = function (n) { var el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
    var name = g("name"), contact = g("contact"), desc = g("desc");
    var note = document.getElementById("reqNote");
    if (!name || !contact || !desc) {
      if (note) { note.textContent = "اكتب اسمك ووسيلة التواصل ووصف المشروع الأول."; note.style.color = "#ff8fa3"; }
      var first = !name ? form.elements["name"] : (!contact ? form.elements["contact"] : form.elements["desc"]);
      if (first && first.focus) first.focus();
      return;
    }
    var feats = [].slice.call(form.querySelectorAll('input[name="feat"]:checked')).map(function (i) { return i.value; });
    var lines = [
      "طلب موقع جديد — NEXORA EGYPT",
      "الاسم: " + name,
      "التواصل: " + contact,
      "نوع المشروع: " + g("type"),
      "الميزانية: " + g("budget"),
      "الخصائص: " + (feats.length ? feats.join("، ") : "لسه مش محددة"),
      "الوصف: " + desc
    ];
    // store it for the dashboard when Firestore is reachable; never block WhatsApp
    saveRequest({ name: name, contact: contact, type: g("type"), budget: g("budget"), features: feats, desc: desc });
    if (note) { note.textContent = "بنتفتح واتساب بالرسالة… لو مفتحش اضغط الزر مرة تانية."; note.style.color = ""; }
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
  });
})();
