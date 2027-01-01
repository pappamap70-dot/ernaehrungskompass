// Essensfoto mit der Claude-API schätzen. Der Schlüssel kommt aus den Einstellungen und steht nie im Code.
const API = "https://api.anthropic.com/v1/", MODELL = "claude-opus-5-6", PREIS = [4, 20]; // US-Dollar je Million Token: Eingabe, Ausgabe
export const NAEHR = { kcal: ["Kalorien", "kcal", 5000], eiweiss: ["Eiweiß", "g", 500], kh: ["Kohlenhydrate", "g", 1000], fett: ["Fett", "g", 500], ballast: ["Ballaststoffe", "g", 200], salz: ["Salz", "g", 100] };

const zahl = { type: "number" }, text = { type: "string" };
const objekt = p => ({ type: "object", properties: p, required: Object.keys(p), additionalProperties: false });
const SCHEMA = objekt({
  essen_erkannt: { type: "boolean" }, name: text,
  teile: { type: "array", items: objekt({ name: text, gramm: zahl, ...Object.fromEntries(Object.keys(NAEHR).map(k => [k, zahl])) }) },
  sicherheit: { type: "string", enum: ["hoch", "mittel", "niedrig"] }, hinweis: text
});
const AUFTRAG = `Du schätzt Nährwerte von Mahlzeiten auf Fotos für ein privates Ernährungstagebuch.
Zerlege die Mahlzeit in ihre Bestandteile, auch Getränke, Soßen und wahrscheinlich verwendetes Öl oder Butter. Schätze für jeden Bestandteil die verzehrfertige Menge in Gramm und die Nährwerte genau dieser Menge: kcal, eiweiss, kh (Kohlenhydrate), fett, ballast (Ballaststoffe) und salz, jeweils in Gramm außer kcal. Nutze Teller, Besteck und Verpackung als Größenvergleich und lies Nährwertangaben ab, wenn sie lesbar sind. Angaben der Person zur Mahlzeit haben Vorrang vor deiner Schätzung.
name: kurzer deutscher Name der Mahlzeit. sicherheit: wie verlässlich die Schätzung ist. hinweis: ein kurzer deutscher Satz, was die Schätzung am stärksten unsicher macht. Keine Ernährungs- oder Gesundheitsratschläge.
Ist kein Essen oder Getränk zu sehen, setze essen_erkannt auf false und lasse teile leer.`;

export class FotoFehler extends Error {}
const kopfzeilen = key => ({ "content-type": "application/json", "x-api-key": key, "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01", "anthropic-dangerous-direct-browser-access": "true" });

async function rufe(pfad, key, optionen) {
  let r;
  try { r = await fetch(API + pfad, { ...optionen, headers: kopfzeilen(key), credentials: "omit" }); }
  catch (x) { if (x.name == "AbortError" || x.name == "TimeoutError") throw x; throw new FotoFehler("Keine Verbindung. Die Fotoanalyse braucht Internet."); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const m = j.error?.message || "";
  throw new FotoFehler(
    r.status == 401 ? "Der API-Schlüssel wird nicht akzeptiert. Bitte in den Einstellungen prüfen." :
    r.status == 402 || /credit|billing/i.test(m) ? "Dein API-Guthaben reicht nicht aus. Du kannst es in der Claude Console aufladen." :
    r.status == 403 || r.status == 404 ? "Dieser API-Schlüssel hat keinen Zugriff auf das KI-Modell." :
    r.status == 413 ? "Das Foto ist zu groß." :
    r.status == 429 ? "Zu viele Anfragen oder Limit erreicht. Bitte später noch einmal versuchen." :
    r.status >= 500 ? "Der KI-Dienst ist gerade überlastet. Bitte gleich noch einmal versuchen." :
    "Die Anfrage wurde abgelehnt (" + r.status + "). " + m);
}
export const schluesselPruefen = key => rufe("models/" + MODELL, key, { signal: AbortSignal.timeout(20000) });

// Verkleinert das Foto. Durch das Neuzeichnen fallen auch Standort und andere Metadaten weg.
export async function verkleinern(datei) {
  let b; try { b = await createImageBitmap(datei); } catch { throw new FotoFehler("Dieses Bild lässt sich nicht öffnen. Bitte ein anderes Foto wählen."); }
  const f = Math.min(1, 1280 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(b.width * f)); c.height = Math.max(1, Math.round(b.height * f));
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c;
}

export async function analysieren(bild, notiz, key, abbruch) {
  const body = JSON.stringify({
    model: MODELL, max_tokens: 8000, fallbacks: "default", system: AUFTRAG,
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
    messages: [{ role: "user", content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: bild.toDataURL("image/jpeg", .85).split(",")[1] } },
      { type: "text", text: notiz ? "Schätze diese Mahlzeit. Angaben zur Mahlzeit: " + notiz : "Schätze diese Mahlzeit." }] }]
  });
  let kosten = 0;
  for (let versuch = 0; versuch < 2; versuch++) {
    const a = await rufe("messages", key, { method: "POST", body, signal: abbruch }), u = a.usage || {};
    kosten += ((u.input_tokens || 0) * PREIS[0] + (u.output_tokens || 0) * PREIS[1]) / 1e6;
    if (a.stop_reason == "schema_enforcement_failed") continue;
    if (a.stop_reason == "refusal") throw new FotoFehler("Die KI hat dieses Foto nicht ausgewertet. Bitte ein anderes versuchen.");
    if (a.stop_reason != "end_turn") break;
    let j; try { j = JSON.parse(a.content.filter(c => c.type == "text").at(-1).text); } catch { break; }
    if (!j.essen_erkannt) throw new FotoFehler("Auf dem Foto ist kein Essen zu erkennen. Versuche es von schräg oben und mit mehr Licht.");
    const teile = teilePruefen(j.teile); if (!teile?.length) break;
    return { name: String(j.name).slice(0, 80) || "Mahlzeit", teile, sicherheit: j.sicherheit, hinweis: String(j.hinweis || ""), kosten };
  }
  throw new FotoFehler("Die Auswertung war unvollständig. Bitte noch einmal versuchen.");
}

// Gilt für KI-Antworten und für importierte Sicherungen. Gibt null zurück, wenn etwas nicht passt.
export function teilePruefen(liste) {
  if (!Array.isArray(liste) || liste.length > 40) return null;
  const ok = (n, max) => typeof n == "number" && n >= 0 && n <= max, rund = n => Math.round(n * 100) / 100;
  const neu = [];
  for (const t of liste) {
    if (!t || typeof t.name != "string" || !ok(t.gramm, 5000) || !Object.entries(NAEHR).every(([k, [, , max]]) => ok(t[k], max))) return null;
    neu.push({ name: t.name.slice(0, 80), gramm: rund(t.gramm), ...Object.fromEntries(Object.keys(NAEHR).map(k => [k, rund(t[k])])) });
  }
  return neu;
}
export const summe = teile => Object.fromEntries(Object.keys(NAEHR).map(k => [k, teile.reduce((a, t) => a + t[k], 0)]));
