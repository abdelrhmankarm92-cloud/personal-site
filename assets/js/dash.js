/* NEXORA EGYPT — dashboard: Firebase Auth + Firestore CRUD. */
import { fb } from "./fb.js";

const el = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let DB, A, F, uid = null;
let projects = [], services = [], requests = [], settings = {};

const CATS = [["apps", "تطبيقات"], ["client", "موقع عميل"], ["free", "مواقع مجانية"], ["landing", "صفحات تعريفية"]];
const STATUS = [["new", "جديد"], ["contacted", "تم التواصل"], ["done", "تم"]];

function msg(text, kind = "ok") {
  const box = el("dashMsg");
  box.textContent = text;
  box.className = "dash__msg is-" + kind;
  box.hidden = false;
  clearTimeout(msg._t);
  msg._t = setTimeout(() => (box.hidden = true), 4000);
}

async function init() {
  const { auth, db, a, f } = await fb();
  A = a; F = f; DB = db;
  A.onAuthStateChanged(auth, (user) => {
    uid = user ? user.uid : null;
    el("loginCard").hidden = !!user;
    el("appShell").hidden = !user;
    if (user) {
      el("whoami").textContent = user.email;
      loadAll();
    }
  });
  el("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = el("lEmail").value.trim();
    const pass = el("lPass").value;
    el("loginErr").textContent = "";
    try {
      await A.signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
      el("loginErr").textContent = "البريد أو كلمة السر غلط، أو الإيميل مش مسجّل.";
    }
  });
  el("signOut").addEventListener("click", () => A.signOut(auth));
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
}

function showTab(name) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("is-on", b.dataset.tab === name));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== name));
}

async function loadAll() {
  try {
    const [p, s, r, st] = await Promise.all([
      F.getDocs(F.collection(DB, "projects")),
      F.getDocs(F.collection(DB, "services")),
      F.getDocs(F.query(F.collection(DB, "requests"), F.orderBy("createdAt", "desc"))),
      F.getDoc(F.doc(DB, "site", "settings"))
    ]);
    projects = p.docs.map((d) => ({ id: d.id, ...d.data() }));
    services = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    requests = r.docs.map((d) => ({ id: d.id, ...d.data() }));
    settings = st.exists() ? st.data() : {};
  } catch (err) {
    msg("مش قادر أقرأ البيانات: " + (err.code || err.message), "err");
  }
  renderProjects(); renderServices(); renderRequests(); fillSettings();
}

/* ---------------------------------------------------------------- projects */
function renderProjects() {
  const host = el("projectsList");
  if (!projects.length) { host.innerHTML = '<p class="dash__empty">مفيش مشاريع في قاعدة البيانات. استخدم زر «استورد المشاريع الحالية».</p>'; return; }
  host.innerHTML = projects.map((p) => `
    <div class="row">
      <img src="${esc(p.img ? "assets/img/projects/" + p.img : "")}" alt="" onerror="this.style.visibility='hidden'">
      <div class="row__main">
        <b>${esc(p.name_ar || "")}</b>
        <span>${esc(p.name_en || "")} · ${esc((CATS.find(c => c[0] === p.cat) || [, p.cat])[1])}</span>
        <a href="${esc(p.url || "#")}" target="_blank" rel="noopener">${esc(p.url || "")}</a>
      </div>
      <div class="row__acts">
        <button class="btn btn--ghost btn--sm" data-edit-project="${p.id}">تعديل</button>
        <button class="btn btn--ghost btn--sm" data-del-project="${p.id}">حذف</button>
      </div>
    </div>`).join("");
  host.querySelectorAll("[data-del-project]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("تحذف المشروع ده؟")) return;
    await F.deleteDoc(F.doc(DB, "projects", b.dataset.delProject));
    msg("اتحذف."); loadAll();
  }));
  host.querySelectorAll("[data-edit-project]").forEach((b) => b.addEventListener("click", () => {
    const p = projects.find((x) => x.id === b.dataset.editProject);
    fillProjectForm(p);
  }));
}

function fillProjectForm(p) {
  el("pId").value = p ? p.id : "";
  el("pNameAr").value = p ? p.name_ar || "" : "";
  el("pNameEn").value = p ? p.name_en || "" : "";
  el("pCat").value = p ? p.cat || "apps" : "apps";
  el("pUrl").value = p ? p.url || "" : "";
  el("pImg").value = p ? p.img || "" : "";
  el("pDescAr").value = p ? p.desc_ar || "" : "";
  el("pDescEn").value = p ? p.desc_en || "" : "";
  el("projectFormTitle").textContent = p ? "تعديل مشروع" : "مشروع جديد";
  el("pNameAr").focus();
}

async function saveProject(e) {
  e.preventDefault();
  const data = {
    name_ar: el("pNameAr").value.trim(), name_en: el("pNameEn").value.trim(),
    cat: el("pCat").value, url: el("pUrl").value.trim(), img: el("pImg").value.trim(),
    desc_ar: el("pDescAr").value.trim(), desc_en: el("pDescEn").value.trim(),
    updatedAt: F.serverTimestamp()
  };
  if (!data.name_ar || !data.url) { msg("الاسم العربي والرابط مطلوبين.", "err"); return; }
  const id = el("pId").value;
  try {
    if (id) await F.updateDoc(F.doc(DB, "projects", id), data);
    else await F.addDoc(F.collection(DB, "projects"), { ...data, createdAt: F.serverTimestamp() });
    msg(id ? "اتحدّث المشروع." : "اتضاف المشروع.");
    fillProjectForm(null); loadAll();
  } catch (err) { msg("مش قادر أحفظ: " + (err.code || err.message), "err"); }
}

async function seedProjects() {
  const src = window.NEXORA_PROJECTS || [];
  if (!src.length) { msg("مفيش بيانات محلية للاستيراد.", "err"); return; }
  if (projects.length && !confirm("فيه مشاريع موجودة بالفعل. أضيف الـ20 مشروع الأساسي برضه؟")) return;
  let n = 0;
  for (const p of src) {
    await F.addDoc(F.collection(DB, "projects"), {
      name_ar: p.name.ar, name_en: p.name.en, cat: p.cat, url: p.url, img: p.img,
      desc_ar: p.desc.ar, desc_en: p.desc.en, createdAt: F.serverTimestamp()
    });
    n++;
  }
  msg("اتضاف " + n + " مشروع."); loadAll();
}

/* ---------------------------------------------------------------- services */
function renderServices() {
  const host = el("servicesList");
  if (!services.length) { host.innerHTML = '<p class="dash__empty">مفيش خدمات في قاعدة البيانات.</p>'; return; }
  host.innerHTML = services.map((s) => `
    <div class="row">
      <div class="row__main"><b>${esc(s.title_ar || "")}</b><span>${esc(s.title_en || "")}</span><span>${esc(s.desc_ar || "")}</span></div>
      <div class="row__acts">
        <button class="btn btn--ghost btn--sm" data-edit-svc="${s.id}">تعديل</button>
        <button class="btn btn--ghost btn--sm" data-del-svc="${s.id}">حذف</button>
      </div>
    </div>`).join("");
  host.querySelectorAll("[data-del-svc]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("تحذف الخدمة؟")) return;
    await F.deleteDoc(F.doc(DB, "services", b.dataset.delSvc)); msg("اتحذفت."); loadAll();
  }));
  host.querySelectorAll("[data-edit-svc]").forEach((b) => b.addEventListener("click", () => {
    const s = services.find((x) => x.id === b.dataset.editSvc);
    el("sId").value = s.id; el("sTitleAr").value = s.title_ar || ""; el("sTitleEn").value = s.title_en || "";
    el("sDescAr").value = s.desc_ar || ""; el("sDescEn").value = s.desc_en || "";
  }));
}

async function saveService(e) {
  e.preventDefault();
  const data = {
    title_ar: el("sTitleAr").value.trim(), title_en: el("sTitleEn").value.trim(),
    desc_ar: el("sDescAr").value.trim(), desc_en: el("sDescEn").value.trim(), updatedAt: F.serverTimestamp()
  };
  if (!data.title_ar) { msg("اسم الخدمة مطلوب.", "err"); return; }
  const id = el("sId").value;
  try {
    if (id) await F.updateDoc(F.doc(DB, "services", id), data);
    else await F.addDoc(F.collection(DB, "services"), { ...data, createdAt: F.serverTimestamp() });
    el("serviceForm").reset(); el("sId").value = ""; msg("اتحفظت."); loadAll();
  } catch (err) { msg("مش قادر أحفظ: " + (err.code || err.message), "err"); }
}

async function seedServices() {
  const SRC = [
    ["تصميم وتطوير مواقع الويب","Website design and development","موقع تعريفي سريع لمشروعك أو شركتك: صفحات واضحة، نموذج تواصل، وظهور محترم على جوجل.","A fast site for your project or company: clear pages, a contact form and a proper presence on Google."],
    ["تصميم المتاجر الإلكترونية","Online store design","متجر يعرض منتجاتك بالأقسام والأسعار، ويستقبل الطلبات على واتساب أو داخل الموقع.","A store that shows your products with categories and prices and takes orders on WhatsApp or on the site."],
    ["صفحات الهبوط","Landing pages","صفحة واحدة مركّزة على هدف واحد: يبعتلك رسالة، يحجز، أو يشتري.","One page focused on one goal: a message, a booking or a sale."],
    ["تطبيقات الويب","Web apps","تطبيق يفتح من المتصفح على الموبايل من غير تحميل من متجر، ويشتغل زي التطبيق.","An app that opens in the phone browser with no store download, and feels like an app."],
    ["أنظمة إدارة المحلات","Shop management systems","دفتر حسابات، بضاعة، عملاء وتقارير — الأرقام بتتجمّع لوحدها.","Ledger, stock, customers and reports — the numbers add themselves up."],
    ["الكتالوجات الإلكترونية","Digital catalogues","كتالوج بالصور والأسعار، والعميل يختار ويبعت الطلب كله في رسالة واحدة.","A catalogue with photos and prices, and the whole order sent in one message."],
    ["مواقع طبية وتعليمية","Medical and education sites","حجز مواعيد للعيادات، ومنصات كورسات ودروس للتعليم.","Appointment booking for clinics, and course or lesson platforms."],
    ["صيانة وتحديث المواقع","Maintenance and updates","إصلاح مشاكل، تحديث محتوى، وتحسين سرعة موقعك الحالي.","Fixing problems, updating content and speeding up your current site."]
  ];
  let n = 0;
  for (const [ar, en, dar, den] of SRC) {
    await F.addDoc(F.collection(DB, "services"), { title_ar: ar, title_en: en, desc_ar: dar, desc_en: den, createdAt: F.serverTimestamp() });
    n++;
  }
  msg("اتضاف " + n + " خدمة."); loadAll();
}

/* ---------------------------------------------------------------- requests */
function renderRequests() {
  const host = el("requestsList");
  if (!requests.length) { host.innerHTML = '<p class="dash__empty">مفيش طلبات لسه.</p>'; return; }
  host.innerHTML = requests.map((r) => `
    <div class="row">
      <div class="row__main">
        <b>${esc(r.name || "")} · ${esc(r.contact || "")}</b>
        <span>${esc(r.type || "")} · ${esc(r.budget || "")} · ${esc((r.features || []).join("، "))}</span>
        <span>${esc(r.desc || "")}</span>
        <span class="tag tag--${esc(r.status || "new")}">${esc((STATUS.find(s => s[0] === (r.status || "new")) || [, "جديد"])[1])}</span>
      </div>
      <div class="row__acts">
        <select data-status="${r.id}">${STATUS.map(s => `<option value="${s[0]}"${(r.status || "new") === s[0] ? " selected" : ""}>${s[1]}</option>`).join("")}</select>
        <button class="btn btn--ghost btn--sm" data-del-req="${r.id}">حذف</button>
      </div>
    </div>`).join("");
  host.querySelectorAll("[data-status]").forEach((sel) => sel.addEventListener("change", async () => {
    await F.updateDoc(F.doc(DB, "requests", sel.dataset.status), { status: sel.value, updatedAt: F.serverTimestamp() });
    msg("اتحدّثت الحالة.");
  }));
  host.querySelectorAll("[data-del-req]").forEach((b) => b.addEventListener("click", async () => {
    if (!confirm("تحذف الطلب؟")) return;
    await F.deleteDoc(F.doc(DB, "requests", b.dataset.delReq)); msg("اتحذف."); loadAll();
  }));
}

/* ---------------------------------------------------------------- settings */
function fillSettings() {
  el("stWhatsapp").value = settings.whatsapp || "201286656319";
  el("stEmail").value = settings.email || "abdelrhmankarm92@gmail.com";
}
async function saveSettings(e) {
  e.preventDefault();
  try {
    await F.setDoc(F.doc(DB, "site", "settings"), {
      whatsapp: el("stWhatsapp").value.trim(), email: el("stEmail").value.trim(), updatedAt: F.serverTimestamp()
    }, { merge: true });
    msg("اتحفظت الإعدادات.");
  } catch (err) { msg("مش قادر أحفظ: " + (err.code || err.message), "err"); }
}

document.addEventListener("DOMContentLoaded", () => {
  el("projectForm").addEventListener("submit", saveProject);
  el("serviceForm").addEventListener("submit", saveService);
  el("settingsForm").addEventListener("submit", saveSettings);
  el("seedBtn").addEventListener("click", seedProjects);
  el("seedSvcBtn").addEventListener("click", seedServices);
  el("newProjectBtn").addEventListener("click", () => fillProjectForm(null));
  init().catch((e) => msg("Firebase مش محمّل: " + e.message, "err"));
});
