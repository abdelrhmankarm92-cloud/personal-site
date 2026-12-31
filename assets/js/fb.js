/* Shared Firebase loader (modular SDK from the official CDN). */
const V = "10.12.2";
export async function fb() {
  const cfg = window.NEXORA_FIREBASE;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`)
  ]);
  const app = initializeApp(cfg);
  return { app, auth: auth.getAuth(app), db: fs.getFirestore(app), a: auth, f: fs };
}
