/* Renders the services managed in the dashboard. Falls back to the built-in cards. */
import { fb } from "./fb.js";
const WA = "201286656319";
const DICT = window.NEXORA_I18N || { ar: {}, en: {} };
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
try {
  const { db, f } = await fb();
  const snap = await f.getDocs(f.collection(db, "services"));
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((s) => s.title_ar);
  const host = document.getElementById("servicesGrid");
  if (host && list.length) {
    const lang = document.documentElement.lang === "en" ? "en" : "ar";
    host.innerHTML = list.map((s) => {
      const t = lang === "en" ? (s.title_en || s.title_ar) : s.title_ar;
      const d = lang === "en" ? (s.desc_en || s.desc_ar || "") : (s.desc_ar || "");
      const msg = encodeURIComponent("السلام عليكم، عايز عرض سعر لخدمة: " + (s.title_ar || t));
      return '<article class="card--flat service" style="flex-direction:column;gap:10px">' +
        '<div style="display:flex;gap:14px;align-items:flex-start">' +
        '<span class="service__ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/></svg></span>' +
        '<div><h3>' + esc(t) + '</h3><p>' + esc(d) + '</p></div></div>' +
        '<a class="btn btn--ghost btn--sm" href="https://wa.me/' + WA + '?text=' + msg + '" target="_blank" rel="noopener" style="align-self:flex-start">اطلب عرض سعر</a>' +
        '</article>';
    }).join("");
    window.dispatchEvent(new Event("nexora:services"));
  }
} catch (e) { /* keep the static cards */ }
