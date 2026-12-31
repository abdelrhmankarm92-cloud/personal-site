/* Request form -> Firestore (admin sees it in the dashboard) + WhatsApp message */
import { fb } from "./fb.js";

const WA = "201286656319";
const form = document.getElementById("reqForm");
const note = document.getElementById("reqNote");

async function saveToFirestore(payload) {
  try {
    const { db, f } = await fb();
    await f.addDoc(f.collection(db, "requests"), {
      ...payload, status: "new", createdAt: f.serverTimestamp(), source: "request.html"
    });
    return true;
  } catch (e) {
    return false;
  }
}

if (form) {
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const g = (n) => { const el = form.elements[n]; return el ? String(el.value || "").trim() : ""; };
    const name = g("name"), contact = g("contact"), desc = g("desc");
    if (!name || !contact || !desc) {
      if (note) { note.textContent = "اكتب اسمك ووسيلة التواصل ووصف المشروع الأول."; note.style.color = "#ff8fa3"; }
      const first = !name ? form.elements["name"] : (!contact ? form.elements["contact"] : form.elements["desc"]);
      if (first && first.focus) first.focus();
      return;
    }
    const feats = [].slice.call(form.querySelectorAll('input[name="feat"]:checked')).map((i) => i.value);
    const payload = { name, contact, type: g("type"), budget: g("budget"), features: feats, desc };
    const lines = [
      "طلب موقع جديد — NEXORA EGYPT",
      "الاسم: " + name, "التواصل: " + contact,
      "نوع المشروع: " + g("type"), "الميزانية: " + g("budget"),
      "الخصائص: " + (feats.length ? feats.join("، ") : "لسه مش محددة"),
      "الوصف: " + desc
    ];
    const saved = await saveToFirestore(payload);
    if (note) {
      note.textContent = saved
        ? "الطلب اتسجّل في اللوحة، وبنتفتح واتساب بالرسالة…"
        : "بنتفتح واتساب بالرسالة… لو مفتحش اضغط الزر مرة تانية.";
      note.style.color = "";
    }
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
  });
}
