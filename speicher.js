// Alle Einträge liegen in IndexedDB auf diesem Gerät. Schlüssel: "plan", "einst", "schluessel", "tage/JJJJ-MM-TT", "werte/JJJJ-MM-TT".
let db = null;

export function oeffnen() {
  return new Promise((ok, fehler) => {
    const r = indexedDB.open("ernaehrungskompass", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("daten");
    r.onerror = () => fehler(r.error);
    r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); ok(); };
  });
}

function schreiben(fn) {
  return new Promise((ok, fehler) => {
    if (!db) return fehler(new Error("Kein Speicher"));
    const t = db.transaction("daten", "readwrite");
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => fehler(t.error);
    fn(t.objectStore("daten"));
  });
}

export const setzen = (key, wert) => schreiben(s => wert === undefined ? s.delete(key) : s.put(wert, key));

// Ersetzt alles in einem Schritt: Entweder gelingt der ganze Import oder der alte Stand bleibt.
export const ersetzen = eintraege => schreiben(s => { s.clear(); for (const [k, w] of eintraege) s.put(w, k); });

export function alles() {
  return new Promise((ok, fehler) => {
    const s = db.transaction("daten").objectStore("daten"), k = s.getAllKeys(), w = s.getAll();
    w.onsuccess = () => ok(k.result.map((key, i) => [key, w.result[i]]));
    w.onerror = () => fehler(w.error);
  });
}
