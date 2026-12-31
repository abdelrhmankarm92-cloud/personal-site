/* Reads projects managed in the NEXORA dashboard. Silent if Firestore is unavailable. */
import { fb } from "./fb.js";
try {
  const { db, f } = await fb();
  const snap = await f.getDocs(f.collection(db, "projects"));
  const list = snap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id, cat: v.cat || "apps", url: v.url || "", img: v.img || "",
      name: { ar: v.name_ar || "", en: v.name_en || "" },
      desc: { ar: v.desc_ar || "", en: v.desc_en || "" }
    };
  }).filter((p) => p.name.ar && p.url);
  if (list.length) window.dispatchEvent(new CustomEvent("nexora:projects", { detail: list }));
} catch (e) { /* keep the built-in list */ }
