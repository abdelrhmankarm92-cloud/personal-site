/* Applies the WhatsApp number and email saved in the dashboard to every public page. */
import { fb } from "./fb.js";
try {
  const { db, f } = await fb();
  const snap = await f.getDoc(f.doc(db, "site", "settings"));
  if (snap.exists()) {
    const s = snap.data();
    if (s.whatsapp) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
        a.href = a.href.replace(/wa\.me\/\d+/, "wa.me/" + String(s.whatsapp).replace(/\D/g, ""));
      });
    }
    if (s.email) {
      document.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
        a.href = "mailto:" + s.email;
        if (/@/.test(a.textContent)) a.textContent = s.email;
      });
    }
  }
} catch (e) { /* keep the built-in values */ }
