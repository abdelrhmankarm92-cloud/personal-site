/* Request form -> WhatsApp message */
(function () {
  var WA = "201286656319";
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
    var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
    if (note) { note.textContent = "بنتفتح واتساب بالرسالة… لو مفتحش اضغط الزر مرة تانية."; note.style.color = ""; }
    window.open(url, "_blank", "noopener");
  });
})();
