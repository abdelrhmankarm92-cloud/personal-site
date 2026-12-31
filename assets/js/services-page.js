/* Renders the services managed in the dashboard, in the current language. */
import { fb } from "./fb.js";
const WA = "201286656319";
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
let LIST = null;

function render() {
  const host = document.getElementById("servicesGrid");
  if (!host || !LIST || !LIST.length) return;
  const lang = document.documentElement.lang === "en" ? "en" : "ar";
  host.innerHTML = LIST.map((s) => {
    const t = lang === "en" ? (s.title_en || s.title_ar) : s.title_ar;
    const d = lang === "en" ? (s.desc_en || s.desc_ar || "") : (s.desc_ar || "");
    const label = lang === "en" ? "Ask for a quote" : "اطلب عرض سعر";
    const msg = encodeURIComponent("السلام عليكم، عايز عرض سعر لخدمة: " + (s.title_ar || t));
    return '<article class="card--flat service" style="flex-direction:column;gap:10px">' +
      '<div style="display:flex;gap:14px;align-items:flex-start">' +
      '<span class="service__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/></svg></span>' +
      '<div><h3>' + esc(t) + '</h3><p>' + esc(d) + '</p></div></div>' +
      '<a class="btn btn--ghost btn--sm" href="https://wa.me/' + WA + '?text=' + msg + '" target="_blank" rel="noopener" style="align-self:flex-start">' + label + '</a>' +
      '</article>';
  }).join("");
}

try {
  const { db, f } = await fb();
  const snap = await f.getDocs(f.collection(db, "services"));
  LIST = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.title_ar);
  render();
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
} catch (e) { /* keep the static cards */ }
