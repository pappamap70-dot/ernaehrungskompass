import { F, H, S, STD, SSTD, TAGE, CHK } from "./daten.js";
import { ikon } from "./bilder.js";
import * as speicher from "./speicher.js";
import { NAEHR, FotoFehler, schluesselPruefen, verkleinern, analysieren, teilePruefen, summe } from "./foto.js";

/* ---------- Helfer ---------- */
const $ = s => document.querySelector(s);
const el = (t, a = {}, ...k) => {
  const e = document.createElement(t);
  for (const [n, w] of Object.entries(a)) n.startsWith("aria-") || n == "role" ? e.setAttribute(n, w) : n == "data" ? Object.assign(e.dataset, w) : e[n] = w;
  e.append(...k.filter(x => x != null)); return e;
};
const svg = (text, klasse) => el("span", { className: klasse || "", innerHTML: text }); // nur für eigene Zeichnungen, nie für Eingaben
const alsText = d => d.toLocaleDateString("sv-SE");
const heute = () => alsText(new Date());
const mittag = d => new Date(d + "T12:00");
const plusTage = (d, n) => { const x = mittag(d); x.setDate(x.getDate() + n); return alsText(x); };
const wochentag = d => (mittag(d).getDay() + 6) % 7;
const kurz = d => mittag(d).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });
const lang = d => mittag(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const zahl = n => n.toLocaleString("de-DE", { maximumFractionDigits: 1 });
const karte = (...k) => el("section", { className: "t" }, ...k);
const kopie = x => JSON.parse(JSON.stringify(x));

/* ---------- Zustand ---------- */
const leer = () => ({
  plan: { meals: kopie(STD), snacks: kopie(SSTD), haben: [], extra: [] },
  tage: {}, werte: {},
  einst: { kcal: null, trinkziel: null, wecker: null, personen: 1, thema: "auto", sicherung: null }
});
const A = window.EKAndroid || null; // Brücke der Android-App (Ordner android), im Browser nicht vorhanden
let schluessel = null; // API-Schlüssel, bewusst getrennt von D: kommt nie in die Sicherung
let D = leer(), tab = "Heute", tag = wochentag(heute()), dat = heute(), letzterTag = heute(), bereit = true;

let meldeZeit;
function melden(text, knopf, fn) {
  const m = $("#meldung"); clearTimeout(meldeZeit);
  m.replaceChildren(el("span", {}, text), ...(knopf ? [el("button", { onclick: () => { m.replaceChildren(); fn(); } }, knopf)] : []));
  if (!knopf) meldeZeit = setTimeout(() => m.replaceChildren(), 4000);
}
const mahlzeiten = d => D.tage[d]?.mahlzeiten || [];
const leeresTagebuch = t => !t.essen.trim() && !t.ok.length && !t.mahlzeiten?.length && !t.trinken?.length;
function save(art, key) {
  if (!bereit) return;
  const wert = art == "schluessel" ? schluessel || undefined : key ? D[art][key] : D[art];
  if (art == "tage" || art == "einst") androidStand();
  return speicher.setzen(key ? art + "/" + key : art, wert && kopie(wert))
    .catch(() => melden("Speichern hat nicht geklappt. Ist der Gerätespeicher voll?"));
}

/* ---------- Android-App: Widget und Erinnerungen ---------- */
// Meldet der Android-App den heutigen Stand. uebernommen: so viele Schritte aus dem Widget sind jetzt hier gespeichert.
function androidStand(uebernommen = 0) {
  if (!A || !bereit) return;
  const w = D.einst.wecker, tag = heute();
  A.stand(JSON.stringify({ tag, liste: D.tage[tag]?.trinken || [], ziel: D.einst.trinkziel || 0, zeiten: w?.zeiten || [], werktags: !!w?.werktags, aktiv: !!w?.erstellt }), uebernommen);
}
// Übernimmt Getränke, die im Widget oder in der Erinnerung eingetragen wurden.
async function androidAbgleich() {
  if (!A || !bereit) return;
  const schritte = JSON.parse(A.offen()), tage = new Set();
  for (const { tag, ml } of schritte) {
    const l = tagDa(tag).trinken ||= []; if (ml > 0) l.length < 60 && l.push(ml); else l.pop();
    if (!l.length) delete D.tage[tag].trinken; tage.add(tag);
  }
  androidStand(schritte.length);
  for (const t of tage) speichereTag(t);
  if (tage.size && tab == "Heute") draw(true);
}
if (A) {
  window.ekAbgleich = () => { androidAbgleich(); if (tab == "Einstellungen") document.dispatchEvent(new Event("ek-rechte")); };
  window.ekZurueck = () => { // Zurück-Taste: erst das Blatt schließen, dann zur Startseite
    if ($("#blatt").open) { $("#blatt").close(); return true; }
    if (tab != "Heute" || dat != heute()) { dat = heute(); gehe("Heute"); return true; }
    return false;
  };
}

/* ---------- Dialog von unten ---------- */
function blatt(titel, ...inhalt) {
  const b = $("#blatt");
  b.replaceChildren(el("div", { className: "blattkopf" }, el("h2", { id: "blatttitel" }, titel), el("button", { className: "zu", onclick: () => b.close(), "aria-label": "Schließen" }, "×")), ...inhalt);
  b.setAttribute("aria-labelledby", "blatttitel");
  b.onclick = e => { if (e.target == b) b.close(); };
  if (!b.open) b.showModal(); b.scrollTop = 0;
}
function fragen(titel, text, ja, fn) {
  blatt(titel, el("p", {}, text), el("div", { className: "zwei" },
    el("button", { onclick: () => $("#blatt").close() }, "Abbrechen"),
    el("button", { className: "haupt", onclick: () => { $("#blatt").close(); fn(); } }, ja)));
}
function kopf(titel, unter, ...mehr) {
  $("#kopf").replaceChildren(el("div", { className: "innen" },
    el("div", { className: "kopfzeile" }, el("div", {}, el("h1", {}, titel), el("p", {}, unter)),
      el("button", { className: "rad" + (tab == "Einstellungen" ? " an" : ""), "aria-label": "Einstellungen", onclick: () => gehe("Einstellungen") }, svg(ikon("Einstellungen")))),
    ...mehr));
}

/* ---------- Mengen ---------- */
const zerlegen = z => {
  const x = z.match(/^([\d,]+) (g|ml|EL|TL|Stück|Scheiben?|Bund) (.+)$/);
  return { n: parseFloat(x[1].replace(",", ".")), u: x[2] == "Scheiben" ? "Scheibe" : x[2], name: x[3] };
};
const menge = (n, u) => zahl(n) + " " + (u == "Scheibe" && n != 1 ? "Scheiben" : u);
const portionen = n => n + (n > 1 ? " Portionen" : " Portion");

/* ---------- Plan ---------- */
// Alle fünf Mahlzeiten eines Wochentags in der Reihenfolge des Tages. bis: Uhrzeit, bis zu der sie als nächste gilt.
function plaetze(t) {
  const p = D.plan, mahl = j => ({ titel: ["Frühstück", "Mittagessen", "Abendessen"][j], liste: j ? H : F, i: p.meals[t][j], setze: n => p.meals[t][j] = n });
  const snack = j => ({ titel: "Snack am " + ["Vormittag", "Nachmittag"][j], liste: S, i: p.snacks[t][j], setze: n => p.snacks[t][j] = n });
  return [{ ...mahl(0), bis: 10 }, { ...snack(0), bis: 11.5 }, { ...mahl(1), bis: 14 }, { ...snack(1), bis: 17 }, { ...mahl(2), bis: 21 }];
}
function rezeptBlatt(x) {
  const r = x.liste[x.i];
  blatt(r[0], el("div", { className: "rezept" }, el("p", { className: "leise" }, "Für " + portionen(D.einst.personen)),
    el("ul", {}, ...r[1].split("|").map(zerlegen).map(z => el("li", {}, el("b", {}, menge(z.n * D.einst.personen, z.u)), el("span", {}, z.name)))), el("p", {}, r[2])));
}
function tauschBlatt(x) {
  blatt(x.titel + " tauschen", el("div", { className: "wahl" }, ...x.liste.map((r, n) =>
    el("button", { className: n == x.i ? "an" : "", "aria-pressed": n == x.i, onclick: () => { x.setze(n); save("plan"); $("#blatt").close(); draw(true); } }, el("span", {}, r[0]), n == x.i ? svg(ikon("Haken")) : null))));
}
const gericht = (x, titel = x.titel, klasse = "") => el("section", { className: "t gang " + klasse }, el("p", {}, titel), el("h2", {}, x.liste[x.i][0]),
  el("div", { className: "reihe" }, el("button", { "aria-label": "Rezept: " + x.liste[x.i][0], onclick: () => rezeptBlatt(x) }, "Rezept"), el("button", { "aria-label": x.titel + " tauschen", onclick: () => tauschBlatt(x) }, "Tauschen")));
function plan(v) {
  const ist = wochentag(heute());
  kopf(TAGE[tag], tag == ist ? "Das gibt es heute" : "Das ist geplant",
    el("div", { className: "tage", role: "group", "aria-label": "Wochentag" }, ...TAGE.map((t, i) =>
      el("button", { className: (i == tag ? "an" : "") + (i == ist ? " ist" : ""), "aria-label": t + (i == ist ? ", heute" : ""), "aria-pressed": i == tag, onclick: () => { tag = i; draw(); } }, t.slice(0, 2)))));
  v.append(...plaetze(tag).map(x => gericht(x)),
    el("section", { className: "t sand regel" }, el("h2", {}, "So füllst du den Teller"),
      el("p", {}, "Die Hälfte Gemüse, ein Viertel Eiweiß, ein Viertel Vollkorn oder Kartoffeln. Würze mit Kräutern statt Salz und trinke vor allem Wasser."),
      D.einst.kcal ? el("p", {}, "Dein Richtwert: ", el("b", {}, zahl(D.einst.kcal) + " kcal am Tag"), ", verteilt auf 3 Mahlzeiten und 2 Snacks.")
        : el("button", { onclick: () => gehe("Einstellungen") }, "Kalorienrichtwert eintragen")));
}

/* ---------- Einkauf ---------- */
function zutaten() {
  const m = {};
  [...D.plan.meals.flatMap(d => d.map((i, j) => (j ? H : F)[i])), ...D.plan.snacks.flat().map(i => S[i])]
    .forEach(r => r[1].split("|").map(zerlegen).forEach(z => { const k = z.name + "|" + z.u; m[k] = (m[k] || 0) + z.n; }));
  return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0], "de"))
    .map(([k, n]) => { const [name, u] = k.split("|"); return { k, name, menge: menge(n * D.einst.personen, u) }; });
}
function haken(inhalt, an, fn, klasse = "") {
  const c = el("input", { type: "checkbox", checked: an, onchange: () => fn(c.checked) });
  return el("label", { className: "haken " + klasse }, c, ...inhalt);
}
function einkauf(v) {
  const p = D.plan, liste = zutaten();
  const stand = el("p"), balken = el("progress", { max: 1, "aria-label": "Eingekauft" });
  const zeige = () => {
    const alle = [...liste.map(z => z.k), ...p.extra.map(x => "+" + x)], n = alle.filter(k => p.haben.includes(k)).length;
    stand.textContent = n == alle.length ? "Alles im Korb!" : n + " von " + alle.length + " im Korb"; balken.value = n / alle.length;
  };
  const um = k => an => { p.haben = p.haben.filter(x => x != k); if (an) p.haben.push(k); save("plan"); zeige(); };
  kopf("Einkauf", "Ganze Woche, " + (D.einst.personen > 1 ? D.einst.personen + " Personen" : "1 Person"), el("div", { className: "korb" }, stand, balken));
  v.append(karte(el("div", { className: "liste" }, ...liste.map(z => haken([el("span", {}, z.name), el("b", {}, z.menge)], p.haben.includes(z.k), um(z.k))))));

  const inp = el("input", { placeholder: "z. B. Spülmittel", maxLength: 80, "aria-label": "Eigener Artikel", enterKeyHint: "done" });
  v.append(karte(el("h2", {}, "Außerdem"),
    p.extra.length ? el("div", { className: "liste" }, ...p.extra.map(k => el("div", { className: "extra" }, haken([el("span", {}, k)], p.haben.includes("+" + k), um("+" + k)),
      el("button", { className: "zu", "aria-label": k + " entfernen", onclick: () => { p.extra = p.extra.filter(x => x != k); p.haben = p.haben.filter(x => x != "+" + k); save("plan"); draw(true); } }, "×")))) : "",
    el("form", { className: "dazu", onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return;
      if (p.extra.includes(t)) return melden("Steht schon auf der Liste."); p.extra.push(t); save("plan"); draw(true); $(".dazu input").focus(); } }, inp, el("button", { className: "haupt" }, "Dazu"))),
    el("button", { className: "breit", onclick: () => fragen("Neue Woche beginnen?", "Alle Haken und deine eigenen Artikel werden von der Liste entfernt. Der Wochenplan bleibt.", "Neue Woche", () => { p.haben = []; p.extra = []; save("plan"); draw(); }) }, "Neue Woche: Liste zurücksetzen"));
  zeige();
}

/* ---------- Heute ---------- */
const SPRUCH = ["Ein Haken genügt für den Anfang.", "Der erste Schritt ist gemacht.", "Zwei geschafft, weiter so.", "Du bist auf Kurs.", "Mehr als die Hälfte. Stark!", "Das wird ein richtig guter Tag.", "Nur noch eins fehlt.", "Alle sieben geschafft. Großartig!"];
const zieleAn = d => CHK.filter(c => D.tage[d]?.ok.includes(c)).length;
function speichereTag(d) { if (D.tage[d] && leeresTagebuch(D.tage[d])) delete D.tage[d]; return save("tage", d); }
const tagDa = d => D.tage[d] ||= { essen: "", ok: [] };

function datum() {
  return el("input", { type: "date", value: dat, max: heute(), "aria-label": "Datum", onchange: e => { const d = e.target.value; setzeDatum(d && d <= heute() ? d : heute()); } });
}
function setzeDatum(d) { dat = d; draw(true); }
function datumsname(d) {
  const m = mittag(d).toLocaleDateString("de-DE", { day: "numeric", month: "long", ...(d.slice(0, 4) != heute().slice(0, 4) && { year: "numeric" }) });
  return d == heute() ? "Heute, " + m : d == plusTage(heute(), -1) ? "Gestern, " + m : m;
}
const felder7 = n => el("div", { className: "sieben", "aria-hidden": "true" }, ...CHK.map((_, i) => el("i", { className: i < n ? "an" : "" })));

function zieleBlatt(d) {
  const stand = el("p", { className: "stand", "aria-live": "polite" }), zeige = () => { const n = zieleAn(d); stand.replaceChildren(el("b", {}, n + " von 7"), " " + SPRUCH[n]); };
  zeige();
  blatt("Ziele", stand, el("div", { className: "liste check" }, ...CHK.map(c => haken([el("span", {}, c)], !!D.tage[d]?.ok.includes(c), an => {
    const t = tagDa(d); t.ok = t.ok.filter(x => x != c); if (an) t.ok.push(c); speichereTag(d); zeige(); draw(true); }))));
}
function wocheKarte(d) {
  const montag = plusTage(d, -wochentag(d)), ziel = D.einst.trinkziel, tage = TAGE.map((_, i) => plusTage(montag, i));
  const saeule = (teil, klasse) => { const i = el("i", { className: klasse }); i.style.height = Math.min(1, teil) * 100 + "%"; return el("span", {}, i); };
  const n = ziel ? tage.filter(x => getrunken(x) >= ziel).length : 0;
  return karte(el("div", { className: "kopfzeile" }, el("h2", {}, "Woche ab " + kurz(montag) + (kurz(montag).endsWith(".") ? "" : ".")), el("div", { className: "pfeile" },
      el("button", { "aria-label": "Woche zurück", onclick: () => setzeDatum(plusTage(d, -7)) }, "‹"),
      el("button", { "aria-label": "Woche vor", disabled: plusTage(montag, 7) > heute(), onclick: () => { const z = plusTage(d, 7); setzeDatum(z > heute() ? heute() : z); } }, "›"))),
    el("div", { className: "woche" }, ...tage.map((x, i) => el("button", { className: x == d ? "an" : "", disabled: x > heute(), "aria-pressed": x == d, "aria-label": `${TAGE[i]} ${kurz(x)}, ${liter(getrunken(x))} getrunken, ${zieleAn(x)} von 7 Zielen`, onclick: () => { setzeDatum(x); scrollTo(0, 0); } },
      el("span", { className: "saeulen" }, ziel ? saeule(getrunken(x) / ziel, "nass") : null, saeule(zieleAn(x) / 7, "")), TAGE[i].slice(0, 2)))),
    el("p", { className: "legende" }, ziel ? el("span", { className: "nass" }, "Getrunken") : null, el("span", {}, "Ziele")),
    n ? el("p", { className: "leise" }, `An ${n} ${n == 1 ? "Tag" : "Tagen"} dieser Woche war dein Trinkziel erreicht.`) : null);
}
function heuteSeite(v) {
  const d = dat, ziel = D.einst.kcal, liste = mahlzeiten(d), n = zieleAn(d), h = new Date().getHours() + new Date().getMinutes() / 60;
  kopf(TAGE[wochentag(d)], datumsname(d), d != heute() ? el("button", { className: "zurueck", onclick: () => setzeDatum(heute()) }, "Zurück zu heute") : "");
  const kacheln = el("div", { className: "kacheln" }, trinken(d),
    el("button", { className: "t zahl essen", onclick: () => essenBlatt(d) }, el("span", {}, "Gegessen"), el("b", {}, liste.length ? kcalZahl(liste) : "0"), el("span", {}, ziel ? "von " + zahl(ziel) + " kcal" : "kcal"), ziel ? el("progress", { max: ziel, value: Math.min(summe(liste.flatMap(m => m.teile)).kcal, ziel), "aria-hidden": "true" }) : null),
    el("button", { className: "t zahl ziele", onclick: () => zieleBlatt(d) }, el("span", {}, "Ziele"), el("span", { className: "zaehler" }, el("b", {}, String(n)), " von 7"), felder7(n)));
  const a = el("textarea", { value: D.tage[d]?.essen || "", placeholder: "Was war heute sonst noch?", "aria-label": "Notizen",
    oninput: () => { tagDa(d).essen = a.value; speichereTag(d); /* sofort, damit beim Schließen nichts verloren geht */ } });
  v.append(kacheln, fotoLeiste(d));
  if (d == heute()) { const x = plaetze(wochentag(d)).find(p => h < p.bis); v.append(x ? gericht(x, "Als Nächstes: " + x.titel, "sand") : gericht(plaetze(wochentag(plusTage(d, 1)))[0], "Morgen zum Frühstück", "sand")); }
  v.append(karte(el("h2", {}, "Notizen"), a), wocheKarte(d));
  if (D.einst.trinkziel && !D.einst.wecker?.erstellt) v.append(el("button", { className: "breit erinnern", onclick: () => { gehe("Einstellungen"); $("#wecker").scrollIntoView(); } }, "Ans Trinken erinnern lassen"));
  const l = Object.keys(D.tage).sort().reverse().slice(0, 7);
  v.append(karte(el("h2", {}, "Frühere Tage"), ...(l.length ? [el("div", { className: "liste" }, ...l.map(x =>
      el("button", { className: "eintrag", onclick: () => { setzeDatum(x); scrollTo(0, 0); } }, el("span", {}, el("b", {}, lang(x)),
        el("small", {}, [mahlzeiten(x).length ? "ca. " + kcalText(mahlzeiten(x)) : "", getrunken(x) ? liter(getrunken(x)) + " getrunken" : "", D.tage[x].essen].filter(Boolean).join(" · "))), el("span", {}, zieleAn(x) + " von 7"))))] : []),
    el("label", { className: "feld" }, "Anderen Tag öffnen", datum())));
}

/* ---------- Trinken ---------- */
const GEFAESSE = [["Glas", 200], ["Becher", 300], ["Flasche", 500]], TRINKZIEL = { min: 500, max: 4000, schritt: 100, vorschlag: 1500 };
const liter = ml => (ml / 1000).toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + " l";
const getrunken = d => (D.tage[d]?.trinken || []).reduce((a, b) => a + b, 0);
// Verteilt das Ziel gleichmäßig auf 7 bis 20 Uhr. Drängt abends und nach dem Ziel bewusst nicht weiter.
function trinkSpruch(d, ml, ziel) {
  if (ml >= ziel) return d == heute() ? "Ziel erreicht! Mehr musst du heute nicht trinken." : "Ziel erreicht!";
  if (d != heute()) return ml ? "Etwas vergessen? Du kannst es nachtragen." : "Nichts eingetragen. Du kannst es nachtragen.";
  const jetzt = new Date(), h = jetzt.getHours() + jetzt.getMinutes() / 60, bis = 7 + 13 * Math.min(1, (ml + 200) / ziel);
  if (h >= 20) return "Der Tag ist fast geschafft. Morgen geht es neu los.";
  if (h > bis) return ml ? "Zeit für ein Glas. Hol dir gleich eins!" : "Hol dir jetzt dein erstes Glas.";
  return ml ? `Du liegst gut in der Zeit. Nächstes Glas bis etwa ${Math.ceil(bis)} Uhr.` : "Starte mit einem Glas Wasser in den Tag.";
}
let trinkZeige = null; // frischt den Hinweis auf, wenn die App wieder geöffnet wird
function trinken(d) {
  trinkZeige = null;
  if (!D.einst.trinkziel) return el("section", { className: "t trinken neu", "aria-label": "Trinken" }, el("h2", {}, "Wie viel möchtest du trinken?"),
    el("p", {}, "1,5 Liter am Tag sind für gesunde Erwachsene ein guter Richtwert. Bei Herz- oder Nierenschwäche gilt die Menge, die deine Arztpraxis nennt."),
    el("div", { className: "zwei" }, el("button", { className: "haupt", onclick: () => { D.einst.trinkziel = TRINKZIEL.vorschlag; save("einst"); draw(true); } }, "1,5 l nehmen"),
      el("button", { onclick: () => { gehe("Einstellungen"); $("#trinkziel").scrollIntoView({ block: "center" }); } }, "Anderes Ziel")));
  const ziel = D.einst.trinkziel, wasser = el("div", { className: "wasser" }), stand = el("p", { className: "stand" }), spruch = el("p", { className: "spruch", "aria-live": "polite" });
  const weg = el("button", { className: "weg", onclick: () => aendere(l => l.pop()) });
  const zeige = () => {
    const ml = getrunken(d), letztes = D.tage[d]?.trinken?.at(-1);
    wasser.style.transform = `translateY(${100 - 100 * Math.min(1, ml / ziel)}%)`;
    stand.replaceChildren(el("b", {}, liter(ml)), " von " + liter(ziel)); spruch.textContent = trinkSpruch(d, ml, ziel);
    weg.hidden = !letztes; weg.textContent = letztes ? liter(letztes) + " zurücknehmen" : "";
  };
  const box = el("section", { className: "t trinken", "aria-label": "Trinken" }, wasser, el("p", {}, "Getrunken"), stand, spruch,
    el("div", { className: "gefaesse" }, ...GEFAESSE.map(([n, ml]) => el("button", { "aria-label": `${n}, ${liter(ml)} eintragen`, onclick: () => aendere(l => l.length < 60 ? l.push(ml) : melden("Mehr Einträge passen nicht in einen Tag.")) }, el("span", {}, "+ " + n), el("small", {}, liter(ml))))), weg);
  const aendere = fn => {
    const t = tagDa(d), vorher = getrunken(d); fn(t.trinken ||= []); if (!t.trinken.length) delete t.trinken;
    speichereTag(d); zeige(); box.classList.toggle("feier", vorher < ziel && getrunken(d) >= ziel);
    document.querySelector(".woche")?.closest(".t").replaceWith(wocheKarte(d));
  };
  trinkZeige = zeige; zeige(); return box;
}

/* ---------- Mahlzeiten und Fotoanalyse ---------- */
const kcalZahl = liste => zahl(Math.round(summe(liste.flatMap(m => m.teile)).kcal / 10) * 10), kcalText = liste => kcalZahl(liste) + " kcal";
const naehrListe = s => el("dl", { className: "naehr" }, ...Object.entries(NAEHR).filter(([k]) => k != "kcal").map(([k, [n, e]]) => el("div", {}, el("dt", {}, n), el("dd", {}, zahl(k == "salz" ? s[k] : Math.round(s[k])) + " " + e))));
function essenBlatt(d) {
  const liste = mahlzeiten(d), s = summe(liste.flatMap(m => m.teile)), ziel = D.einst.kcal;
  blatt("Gegessen", ...(liste.length ? [el("div", { className: "bilanz" }, el("p", {}, el("b", {}, "ca. " + kcalText(liste)), ziel ? " von " + zahl(ziel) + " kcal Richtwert" : ""),
      ziel ? el("progress", { max: ziel, value: Math.min(s.kcal, ziel), "aria-label": "Kalorien am Tag" }) : null, naehrListe(s)),
    el("div", { className: "liste" }, ...liste.map((m, i) => el("button", { className: "eintrag", onclick: () => mahlzeitBlatt(m, d, i) }, el("span", {}, el("b", {}, m.name), el("small", {}, m.zeit + " Uhr")), el("span", {}, kcalText([m])))))]
    : [el("p", {}, "Noch nichts eingetragen. Fotografiere dein Essen, dann schätzt die KI Kalorien und Nährwerte.")]),
    ...(ziel ? [] : [el("button", { className: "breit abstand", onclick: () => { $("#blatt").close(); gehe("Einstellungen"); } }, "Kalorienrichtwert eintragen")]));
}
// Kamera öffnet sich direkt, die Galerie ist für schon vorhandene Bilder.
function fotoLeiste(d) {
  const feld = kamera => { const w = el("input", { type: "file", accept: "image/*", hidden: true, onchange: () => { const f = w.files[0]; w.value = ""; if (f) fotoBlatt(f, d); } }); if (kamera) w.setAttribute("capture", "environment"); return w; };
  const kamera = feld(true), galerie = feld(false);
  const start = w => () => schluessel ? w.click() : blatt("Fotoanalyse einrichten",
    el("p", {}, "Eine KI schätzt Kalorien und Nährwerte aus deinem Foto. Dafür brauchst du einen eigenen API-Schlüssel von Anthropic. Jede Analyse kostet ein paar Cent."),
    el("button", { className: "haupt breit abstand", onclick: () => { $("#blatt").close(); gehe("Einstellungen"); $("#ki").scrollIntoView(); } }, "Zu den Einstellungen"));
  return el("div", { className: "fotoleiste" }, el("button", { className: "haupt foto", onclick: start(kamera) }, svg(ikon("Kamera")), "Essen fotografieren"), el("button", { onclick: start(galerie) }, "Galerie"), kamera, galerie);
}
async function fotoBlatt(datei, d) {
  let bild; try { bild = await verkleinern(datei); } catch (x) { return blatt("Foto", el("p", {}, x.message)); }
  const notiz = el("input", { maxLength: 300, placeholder: "z. B. 200 g Nudeln, Soße mit Sahne", "aria-label": "Angaben zur Mahlzeit" });
  const fehler = el("p", { className: "fehler", role: "alert" }), knopf = el("button", { className: "haupt breit abstand" }, "Analysieren");
  let ab = null;
  knopf.onclick = async () => {
    ab = new AbortController(); const meins = ab; let zuLang = false;
    const uhr = setTimeout(() => { zuLang = true; meins.abort(); }, 120000);
    fehler.textContent = ""; knopf.disabled = notiz.disabled = true; knopf.textContent = "Wird analysiert …"; bild.classList.add("laeuft");
    try { const e = await analysieren(bild, notiz.value.trim(), schluessel, meins.signal); if (!meins.signal.aborted) { ab = null; mahlzeitBlatt(e, d); } return; }
    catch (x) { fehler.textContent = x instanceof FotoFehler ? x.message : zuLang ? "Das hat zu lange gedauert. Bitte noch einmal versuchen." : x.name == "AbortError" ? "" : "Die Analyse hat nicht geklappt. Bitte noch einmal versuchen."; }
    finally { clearTimeout(uhr); knopf.disabled = notiz.disabled = false; knopf.textContent = "Noch einmal analysieren"; bild.classList.remove("laeuft"); }
  };
  blatt("Essen analysieren", bild, el("label", { className: "feld" }, "Weißt du Mengen oder Zutaten? (freiwillig)", notiz), fehler, knopf,
    el("p", { className: "leise abstand" }, "Das Foto wird ohne Standortdaten an Anthropic gesendet und in der App nicht gespeichert."));
  $("#blatt").addEventListener("close", () => ab?.abort(), { once: true });
}
// Ergebnis prüfen und korrigieren. Mit i: vorhandene Mahlzeit bearbeiten.
function mahlzeitBlatt(m, d, i = -1) {
  const name = el("input", { value: m.name, maxLength: 80 }), gesamt = el("div", { className: "bilanz" }), zeilen = el("div", { className: "liste" });
  let teile = m.teile.map(t => ({ basis: t, jetzt: { ...t } }));
  const fertig = el("button", { className: "haupt" }, i < 0 ? "Eintragen" : "Speichern");
  const zeige = () => { const s = summe(teile.map(t => t.jetzt)); gesamt.replaceChildren(el("p", {}, el("b", {}, "ca. " + zahl(Math.round(s.kcal / 10) * 10) + " kcal")), naehrListe(s)); fertig.disabled = !teile.length; };
  const baue = () => { zeilen.replaceChildren(...teile.map(t => {
    const kcal = el("small", {}), setze = () => kcal.textContent = zahl(Math.round(t.jetzt.kcal)) + " kcal";
    const g = el("input", { inputMode: "decimal", autocomplete: "off", value: String(t.jetzt.gramm).replace(".", ","), "aria-label": t.basis.name + " in Gramm", oninput: () => {
      const n = +g.value.trim().replace(",", "."); if (!g.value.trim() || !(n >= 0 && n <= 5000)) return;
      const f = t.basis.gramm ? n / t.basis.gramm : 1; t.jetzt = { name: t.basis.name, gramm: n, ...Object.fromEntries(Object.keys(NAEHR).map(k => [k, t.basis[k] * f])) }; setze(); zeige(); },
      onblur: () => g.value = String(t.jetzt.gramm).replace(".", ",") });
    setze();
    return el("div", { className: "teil" }, el("span", {}, t.basis.name, kcal), el("span", { className: "mitEinheit" }, g, el("small", {}, "g")), el("button", { className: "zu", "aria-label": t.basis.name + " entfernen", onclick: () => { teile = teile.filter(x => x != t); baue(); } }, "×"));
  })); zeige(); };
  const sichere = fn => { const t = D.tage[d] ||= { essen: "", ok: [] }; t.mahlzeiten ||= []; fn(t.mahlzeiten); speichereTag(d); $("#blatt").close();
    if (tab == "Heute") draw(true); else { dat = d; gehe("Heute"); } };
  fertig.onclick = () => {
    const neu = { name: name.value.trim() || "Mahlzeit", zeit: m.zeit || new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }), teile: teilePruefen(teile.map(t => t.jetzt)) };
    if (!neu.teile) return melden("Eine Menge ist zu groß. Bitte prüfen.");
    sichere(l => i < 0 ? l.push(neu) : l.splice(i, 1, neu));
  };
  baue();
  blatt(i < 0 ? "Stimmt das so?" : "Mahlzeit", ...(i < 0 ? [el("p", {}, "Das ist eine Schätzung, sie kann deutlich danebenliegen. Passe die Mengen an, wenn du es besser weißt."),
      el("p", { className: "leise abstand" }, "Sicherheit: " + m.sicherheit + ". " + m.hinweis)] : []),
    el("label", { className: "feld" }, "Name", name), gesamt, zeilen,
    el("div", { className: "zwei" }, i < 0 ? el("button", { onclick: () => $("#blatt").close() }, "Verwerfen") : el("button", { onclick: () => sichere(l => l.splice(i, 1)) }, "Löschen"), fertig),
    ...(i < 0 ? [el("p", { className: "leise abstand" }, "Kosten dieser Analyse: etwa " + (m.kosten * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " US-Cent")] : []));
  if (i < 0) $("#blatt").onclick = null; // Tippen daneben soll eine bezahlte Auswertung nicht verwerfen
}

/* ---------- Verlauf ---------- */
const WERTE = { kg: ["Gewicht", "kg", 20, 400], bauch: ["Bauchumfang", "cm", 30, 300], sys: ["Blutdruck oben", "mmHg", 50, 300], dia: ["Blutdruck unten", "mmHg", 20, 200] };
function kurve(titel, einheit, keys, namen) {
  const ds = Object.keys(D.werte).sort().filter(d => keys.some(k => D.werte[d][k]));
  const box = el("section", { className: "t kurve" }, el("h2", {}, titel));
  if (!ds.length) { box.append(el("p", { className: "leise" }, "Noch keine Werte. Die Kurve erscheint ab zwei Einträgen.")); return box; }
  const wertText = d => keys.map(k => D.werte[d][k] ? zahl(D.werte[d][k]) : "–").join("/") + " " + einheit;
  const ablesung = el("p", { className: "ablesung" }), zeige = d => ablesung.replaceChildren(el("b", {}, wertText(d)), " am " + lang(d));
  zeige(ds.at(-1)); box.append(ablesung);
  if (ds.length < 2) { box.append(el("p", { className: "leise" }, "Die Kurve erscheint ab zwei Einträgen.")); return box; }
  const all = ds.flatMap(d => keys.map(k => D.werte[d][k]).filter(Boolean)), spanne = Math.max(...all) - Math.min(...all);
  const s = [1, 2, 5, 10, 20, 50, 100].find(x => (spanne + 2) / x <= 4) || 100;
  const lo = Math.floor((Math.min(...all) - s * .2) / s) * s, hi = Math.ceil((Math.max(...all) + s * .2) / s) * s;
  const zeit = d => mittag(d).getTime(), t0 = zeit(ds[0]), sp = zeit(ds.at(-1)) - t0;
  const X = d => 38 + (zeit(d) - t0) / sp * 288, Y = w => 158 - (w - lo) / (hi - lo) * 146;
  let g = ""; for (let y = lo; y <= hi; y += s) g += `<path class="gitter" d="M38 ${Y(y)}H326"/><text x="30" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  g += `<text x="38" y="180">${kurz(ds[0])}</text><text x="326" y="180" text-anchor="end">${kurz(ds.at(-1))}</text><path class="lot" d="M0 12V158" visibility="hidden"/>`;
  keys.forEach((k, i) => { const da = ds.filter(d => D.werte[d][k]);
    g += `<polyline class="linie r${i}" points="${da.map(d => X(d) + "," + Y(D.werte[d][k])).join(" ")}"/>` + (da.length <= 20 ? da : da.slice(-1)).map(d => `<circle class="punkt r${i}" cx="${X(d)}" cy="${Y(D.werte[d][k])}" r="4"/>`).join(""); });
  const bild = svg(`<svg viewBox="0 0 340 186" role="img" aria-label="Kurve ${titel}, Werte stehen in der Tabelle darunter">${g}</svg>`, "bild");
  bild.onpointermove = bild.onpointerdown = e => { const r = bild.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 340;
    const d = ds.reduce((a, b) => Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a); zeige(d);
    const l = bild.querySelector(".lot"); l.setAttribute("transform", `translate(${X(d)} 0)`); l.setAttribute("visibility", "visible"); };
  bild.onpointerleave = () => { zeige(ds.at(-1)); bild.querySelector(".lot").setAttribute("visibility", "hidden"); };
  if (namen) box.append(el("p", { className: "legende" }, ...namen.map((n, i) => el("span", { className: "r" + i }, n))));
  box.append(bild, el("details", {}, el("summary", {}, "Alle Werte"), el("div", { className: "liste" }, ...[...ds].reverse().map(d =>
    el("button", { className: "eintrag", onclick: () => { dat = d; draw(); } }, el("span", {}, lang(d)), el("b", {}, wertText(d)))))));
  return box;
}
function verlauf(v) {
  const w = D.werte[dat] || {}, felder = {};
  kopf("Verlauf", "Kleine Schritte zählen");
  const feld = k => { const [n, e] = WERTE[k]; felder[k] = el("input", { inputMode: "decimal", autocomplete: "off", value: w[k] ? String(w[k]).replace(".", ",") : "" }); return el("label", { className: "feld" }, n, el("span", { className: "mitEinheit" }, felder[k], el("small", {}, e))); };
  const fehler = el("p", { className: "fehler", role: "alert" });
  const speichern = e => {
    e.preventDefault(); fehler.textContent = ""; const n = {};
    for (const [k, [name, einheit, lo, hi]] of Object.entries(WERTE)) {
      const t = felder[k].value.trim().replace(",", "."); if (!t) continue;
      if (!/^\d+(\.\d+)?$/.test(t) || +t < lo || +t > hi) { fehler.textContent = `${name}: Bitte eine Zahl zwischen ${lo} und ${hi} ${einheit} eingeben.`; felder[k].focus(); return; }
      n[k] = Math.round(+t * 10) / 10;
    }
    if (!n.sys != !n.dia) { fehler.textContent = "Bitte beide Blutdruckwerte eintragen, oben und unten."; felder[n.sys ? "dia" : "sys"].focus(); return; }
    if (n.sys && n.sys <= n.dia) { fehler.textContent = "Der obere Blutdruckwert muss größer sein als der untere."; felder.sys.focus(); return; }
    if (Object.keys(n).length) D.werte[dat] = n;
    else if (D.werte[dat]) delete D.werte[dat]; else { fehler.textContent = "Bitte mindestens einen Wert eintragen."; return; }
    Promise.resolve(save("werte", dat)).then(() => bereit && melden(Object.keys(n).length ? "Gespeichert." : "Eintrag gelöscht.")); draw(true);
  };
  v.append(el("form", { className: "t messung", onsubmit: speichern, noValidate: true }, el("label", { className: "feld" }, "Tag", datum()),
    el("div", { className: "zwei" }, feld("kg"), feld("bauch")), el("div", { className: "zwei" }, feld("sys"), feld("dia")), fehler,
    el("button", { className: "haupt breit" }, "Werte speichern"),
    el("p", { className: "leise" }, "Wiegen: einmal pro Woche, gleicher Tag, morgens. Blutdruck: nach 5 Minuten Ruhe.")));
  if (w.sys >= 180 || w.dia >= 110) v.prepend(el("div", { className: "t warnung", role: "alert" }, el("h2", {}, "Dieser Blutdruck ist sehr hoch"), el("p", {}, "Nach 5 Minuten Ruhe neu messen. Bleibt er so, heute noch ärztlich melden. Bei Brustschmerz, Atemnot, Seh- oder Sprachstörung sofort 112.")));
  v.append(kurve("Gewicht", "kg", ["kg"]), kurve("Blutdruck", "mmHg", ["sys", "dia"], ["oben", "unten"]), kurve("Bauchumfang", "cm", ["bauch"]));
}

/* ---------- Einstellungen und Backup ---------- */
function einstellungen(v) {
  const e = D.einst; kopf("Einstellungen", "So passt die App zu dir");
  const fehler = el("p", { className: "fehler", role: "alert" });
  const kcal = el("input", { inputMode: "numeric", autocomplete: "off", value: e.kcal ?? "", onchange: () => {
    const t = kcal.value.trim().replace(/[.\s]/g, ""); fehler.textContent = "";
    if (t && !(/^\d+$/.test(t) && +t >= 800 && +t <= 6000)) { fehler.textContent = "Bitte eine Zahl zwischen 800 und 6.000 eingeben oder das Feld leer lassen."; return; }
    e.kcal = t ? +t : null; kcal.value = t; save("einst"); melden(t ? "Richtwert gespeichert." : "Richtwert entfernt."); } });
  const anz = el("output", {}, String(e.personen));
  const pers = n => { e.personen = Math.min(8, Math.max(1, e.personen + n)); anz.textContent = e.personen; save("einst"); };
  const datei = el("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: () => { const f = datei.files[0]; datei.value = ""; if (f) importieren(f); } });
  v.append(karte(
    el("label", { className: "feld" }, "Kalorienrichtwert am Tag", el("span", { className: "mitEinheit" }, kcal, el("small", {}, "kcal"))), fehler,
    el("p", { className: "leise" }, "Freiwillig. Der Wert wird im Plan und auf der Seite „Heute“ angezeigt, die Rezeptmengen ändert er nicht. Einen passenden Wert kennt deine Arztpraxis oder Ernährungsberatung.")),
    karte(...trinkEinstellung()), karte(...weckerEinstellung()),
    karte(el("div", { className: "feld", id: "personen" }, "Personen für Rezepte und Einkauf", el("div", { className: "stufen" },
      el("button", { "aria-label": "Eine Person weniger", onclick: () => pers(-1) }, "−"), anz, el("button", { "aria-label": "Eine Person mehr", onclick: () => pers(1) }, "+"))),
    el("div", { className: "feld" }, "Darstellung", el("div", { className: "drei", role: "group", "aria-label": "Darstellung" }, ...[["auto", "Automatisch"], ["hell", "Hell"], ["dunkel", "Dunkel"]].map(([k, n]) =>
      el("button", { className: e.thema == k ? "an" : "", "aria-pressed": e.thema == k, onclick: () => { e.thema = k; save("einst"); thema(); draw(true); } }, n))))),
    karte(...kiEinstellung()), karte(
    el("h2", {}, "Sicherung"),
    el("p", {}, "Deine Einträge liegen nur auf diesem Gerät. Sichere sie ab und zu als Datei, zum Beispiel vor einem Handywechsel."),
    el("p", { className: "leise" }, e.sicherung ? "Letzte Sicherung: " + lang(e.sicherung) : "Noch keine Sicherung erstellt."),
    el("div", { className: "zwei" }, el("button", { className: "haupt", onclick: exportieren }, "Daten exportieren"), el("button", { onclick: () => datei.click() }, "Daten importieren")), datei,
    el("p", { className: "leise" }, "Die Datei ist nicht verschlüsselt und enthält dein Tagebuch und deine Messwerte, aber nicht den API-Schlüssel. Bewahre sie an einem sicheren Ort auf.")),
    el("button", { className: "breit", onclick: nachUpdateSuchen }, "Nach Update suchen"),
    el("p", { className: "version" }, `Ernährungskompass · Version ${HK_VERSION.nr} · ${HK_VERSION.datum}`, el("br"), "Ersetzt keine ärztliche Beratung."));
}
function trinkEinstellung() {
  const e = D.einst, T = TRINKZIEL, anz = el("output", {}), zeige = () => anz.textContent = e.trinkziel ? liter(e.trinkziel) : "–";
  const um = n => { e.trinkziel = e.trinkziel ? Math.min(T.max, Math.max(T.min, e.trinkziel + n)) : T.vorschlag; zeige(); save("einst"); };
  zeige();
  return [el("div", { className: "feld", id: "trinkziel" }, "Trinkziel am Tag", el("div", { className: "stufen" },
      el("button", { "aria-label": "Trinkziel senken", onclick: () => um(-T.schritt) }, "−"), anz, el("button", { "aria-label": "Trinkziel erhöhen", onclick: () => um(T.schritt) }, "+"))),
    el("p", { className: "leise" }, "Wasser, Tee, Schorle und Kaffee zählen, Alkohol nicht. Bei Herz- oder Nierenschwäche und bei Entwässerungstabletten gilt die Menge, die deine Arztpraxis nennt.")];
}
// Eine Web-App kann keinen Wecker stellen. Deshalb übernimmt der Kalender des Handys: eine Datei mit täglichen Terminen samt Alarm.
const zeitOk = z => typeof z == "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(z), MAXZEITEN = 15;
// Liefert gültige Erinnerungen oder null. Version 5 speicherte nur eine Liste voller Stunden.
function weckerPruefen(w) {
  if (Array.isArray(w)) w = { zeiten: w.map(h => String(h).padStart(2, "0") + ":00"), werktags: false, erstellt: true };
  if (!w || !Array.isArray(w.zeiten) || w.zeiten.length > MAXZEITEN || !w.zeiten.every(zeitOk)) return null;
  return { zeiten: [...new Set(w.zeiten)].sort(), werktags: w.werktags === true, erstellt: w.erstellt === true };
}
function kalenderDatei({ zeiten, werktags }) {
  const jetzt = new Date().toISOString().replace(/[-:]|\.\d+/g, ""); let start = heute();
  while (werktags && wochentag(start) > 4) start = plusTage(start, 1); // erster Termin muss zur Wiederholung passen
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ernaehrungskompass//Trinken//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...zeiten.flatMap(z => { const k = z.replace(":", ""); return ["BEGIN:VEVENT", `UID:trinken-${k}@ernaehrungskompass`, "DTSTAMP:" + jetzt, `DTSTART:${start.replaceAll("-", "")}T${k}00`, "DURATION:PT1M",
      werktags ? "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" : "RRULE:FREQ=DAILY", "SUMMARY:Zeit für ein Glas Wasser", "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Zeit für ein Glas Wasser", "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"]; }), "END:VCALENDAR", ""].join("\r\n");
}
function weckerEinstellung() {
  const w = D.einst.wecker ? kopie(D.einst.wecker) : { zeiten: ["10:00", "13:00", "16:00"], werktags: false, erstellt: false };
  const sichere = () => { D.einst.wecker = weckerPruefen(w); save("einst"); };
  const liste = el("div", { className: "zeiten" });
  const mehr = el("button", { className: "breit", onclick: () => {
    const [h, m] = (w.zeiten.at(-1) || "08:00").split(":"); let neu = Math.min(23, +h + 1) + ":" + m; neu = neu.padStart(5, "0");
    w.zeiten.push(neu); sichere(); zeige(); liste.lastChild.querySelector("input").focus(); } }, "Uhrzeit hinzufügen");
  const knopf = el("button", { className: "haupt breit", onclick: () => {
    w.erstellt = true; w.zeiten = [...new Set(w.zeiten)].sort(); sichere(); zeige(); laden(new File([kalenderDatei(w)], "trink-erinnerung.ics", { type: "text/calendar" }));
    blatt("Noch ein Schritt", el("p", {}, "Öffne die Datei „trink-erinnerung.ics“ aus deinen Downloads und speichere die Termine im Kalender. Danach erinnert dich der Kalender " + (w.werktags ? "von Montag bis Freitag" : "jeden Tag") + ", auch wenn diese App geschlossen ist."),
      el("p", { className: "leise abstand" }, "Kommt kein Ton, erlaube der Kalender-App in den Handy-Einstellungen Benachrichtigungen."));
  } }, "Für den Kalender erstellen");
  const rechte = el("div");
  const zeigeRechte = () => { if (A) rechte.replaceChildren(w.erstellt && !A.darfMelden() ? el("button", { className: "haupt breit", onclick: () => A.erlauben() }, "Benachrichtigungen erlauben") : ""); };
  if (A) document.addEventListener("ek-rechte", function f() { rechte.isConnected ? zeigeRechte() : document.removeEventListener("ek-rechte", f); });
  const zeige = () => {
    zeigeRechte();
    liste.replaceChildren(...w.zeiten.map((z, i) => {
      const f = el("input", { type: "time", value: z, "aria-label": "Erinnerung " + (i + 1), onchange: () => { if (!zeitOk(f.value)) { f.value = w.zeiten[i]; return; } w.zeiten[i] = f.value; sichere(); } });
      return el("div", {}, f, el("button", { className: "zu", "aria-label": z + " Uhr entfernen", onclick: () => { w.zeiten.splice(i, 1); sichere(); zeige(); } }, "×")); }));
    knopf.disabled = !w.zeiten.length; mehr.disabled = w.zeiten.length >= MAXZEITEN;
  };
  zeige();
  if (A) return [el("h2", { id: "wecker" }, "Ans Trinken erinnern"),
    haken([el("span", {}, "Erinnerungen an")], w.erstellt, an => { w.erstellt = an; sichere(); zeigeRechte(); if (an && !A.darfMelden()) A.erlauben(); }), rechte,
    liste, mehr, haken([el("span", {}, "Nur Montag bis Freitag")], w.werktags, an => { w.werktags = an; sichere(); }),
    el("button", { className: "breit", onclick: () => { if (!A.darfMelden()) return A.erlauben(); A.probe(); melden("In einer Minute kommt eine Probe. Du kannst die App schließen."); } }, "Probe in einer Minute"),
    el("p", { className: "leise" }, "Ist dein Trinkziel erreicht, bleibt es still. Kommt die Probe nicht oder zu spät, erlaube der App „Autostart“ und stelle den Akku auf „Keine Beschränkungen“."),
    el("button", { className: "breit", onclick: () => A.appInfo() }, "App-Info des Handys öffnen"),
    el("h2", { className: "abstand" }, "Widget"), el("p", {}, "Trage Getränke direkt auf dem Startbildschirm ein."),
    el("button", { className: "breit", onclick: () => A.widget() || melden("Halte den Startbildschirm gedrückt und wähle Widgets, dann Ernährungskompass.") }, "Widget hinzufügen")];
  return [el("div", { className: "feld", id: "wecker" }, "Ans Trinken erinnern", liste), mehr,
    haken([el("span", {}, "Nur Montag bis Freitag")], w.werktags, an => { w.werktags = an; sichere(); }), knopf,
    el("p", { className: "leise" }, "Stelle zum Beispiel deine Pausenzeiten ein. Eine Web-App darf keinen Wecker stellen, das übernimmt dein Kalender. Nach einer Änderung lösche die alten Termine im Kalender und erstelle die Datei neu.")];
}
function kiEinstellung() {
  const feld = el("input", { type: "password", autocomplete: "off", spellcheck: false, placeholder: "sk-ant-…", "aria-label": "API-Schlüssel" }), stand = el("p", { className: "fehler", role: "alert" });
  const setze = async w => { schluessel = w; await save("schluessel"); draw(true); };
  const knopf = el("button", { className: "haupt breit", onclick: async () => {
    const k = feld.value.trim(); stand.textContent = ""; if (!/^sk-ant-[\w-]{10,}$/.test(k)) { stand.textContent = "Ein API-Schlüssel beginnt mit „sk-ant-“."; return; }
    knopf.disabled = true; knopf.textContent = "Wird geprüft …";
    try { await schluesselPruefen(k); await setze(k); melden("Schlüssel gespeichert. Die Fotoanalyse ist bereit."); }
    catch (x) { stand.textContent = x instanceof FotoFehler ? x.message : "Die Prüfung hat nicht geklappt. Bitte noch einmal versuchen."; knopf.disabled = false; knopf.textContent = "Schlüssel speichern"; } } }, "Schlüssel speichern");
  return [el("h2", { id: "ki" }, "Fotoanalyse"),
    el("p", {}, "Die KI Claude von Anthropic schätzt Nährwerte aus deinen Essensfotos. Dafür brauchst du einen eigenen API-Schlüssel mit Guthaben aus der Claude Console (platform.claude.com)."),
    ...(schluessel ? [el("p", {}, el("b", {}, "Eingerichtet"), " mit Schlüssel …" + schluessel.slice(-4)), el("button", { className: "breit", onclick: () => setze(null) }, "Schlüssel entfernen")]
      : [feld, stand, knopf]),
    el("p", { className: "leise" }, "Gesendet werden nur das Foto und deine Angaben dazu, kein Tagebuch und keine Messwerte. Der Schlüssel bleibt auf diesem Gerät. Setze in der Console ein Ausgabenlimit.")];
}
async function laden(f) { if (A) return A.datei(f.name, f.type, await f.text()); const u = URL.createObjectURL(f), a = el("a", { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
async function exportieren() {
  const name = `ernaehrungskompass-backup-${heute()}.json`;
  const { sicherung, ...einst } = D.einst;
  const text = JSON.stringify({ app: "ernaehrungskompass", format: 1, erstellt: new Date().toISOString(), daten: { ...D, einst } }, null, 1);
  const f = new File([text], name, { type: "application/json" });
  let geteilt = false;
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); geteilt = true; } catch (x) { if (x.name == "AbortError") return; }
  }
  if (!geteilt) laden(f);
  D.einst.sicherung = heute(); await save("einst"); if (tab == "Einstellungen") draw(true);
  if (!A) melden(geteilt ? "Sicherung weitergegeben." : "Sicherung erstellt. Sie liegt bei deinen Downloads.");
}

// Nimmt nur bekannte, gültige Felder an. Wirft einen Fehler, wenn die Datei nicht passt.
function pruefen(roh) {
  const schlecht = t => { throw new Error(t); }, obj = x => x && typeof x == "object" && !Array.isArray(x);
  if (!obj(roh) || roh.app != "ernaehrungskompass" || !obj(roh.daten)) schlecht("Das ist keine Ernährungskompass-Sicherung.");
  if (roh.format !== 1) schlecht("Die Sicherung stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.");
  const d = roh.daten, n = leer(), texte = x => Array.isArray(x) && x.every(t => typeof t == "string") ? [...new Set(x)] : schlecht("Die Sicherung ist beschädigt (Textliste).");
  const raster = (x, breite, listen) => Array.isArray(x) && x.length == 7 && x.every(z => Array.isArray(z) && z.length == breite && z.every((i, j) => Number.isInteger(i) && i >= 0 && i < listen(j).length)) ? kopie(x) : schlecht("Die Sicherung ist beschädigt (Wochenplan).");
  const tagOk = k => /^\d{4}-\d\d-\d\d$/.test(k) && !isNaN(mittag(k)) && alsText(mittag(k)) == k || schlecht("Die Sicherung ist beschädigt (Datum).");
  if (!obj(d.plan) || !obj(d.tage) || !obj(d.werte) || !obj(d.einst)) schlecht("Die Sicherung ist unvollständig.");
  n.plan = { meals: raster(d.plan.meals, 3, j => j ? H : F), snacks: raster(d.plan.snacks, 2, () => S), haben: texte(d.plan.haben), extra: texte(d.plan.extra) };
  for (const [k, t] of Object.entries(d.tage)) { tagOk(k); if (!obj(t) || typeof t.essen != "string") schlecht("Die Sicherung ist beschädigt (Tagebuch)."); n.tage[k] = { essen: t.essen, ok: texte(t.ok).filter(c => CHK.includes(c)) };
    if (t.mahlzeiten !== undefined) n.tage[k].mahlzeiten = Array.isArray(t.mahlzeiten) ? t.mahlzeiten.map(m => { const teile = teilePruefen(m?.teile);
      return teile && typeof m.name == "string" && /^\d\d:\d\d$/.test(m.zeit) ? { name: m.name.slice(0, 80), zeit: m.zeit, teile } : schlecht("Die Sicherung ist beschädigt (Mahlzeiten)."); }) : schlecht("Die Sicherung ist beschädigt (Mahlzeiten)."); }
  for (const [k, t] of Object.entries(d.tage)) if (t.trinken !== undefined) {
    if (!Array.isArray(t.trinken) || t.trinken.length > 60 || !t.trinken.every(x => Number.isInteger(x) && x > 0 && x <= 2000)) schlecht("Die Sicherung ist beschädigt (Trinken).");
    if (t.trinken.length) n.tage[k].trinken = [...t.trinken]; }
  for (const [k, w] of Object.entries(d.werte)) { tagOk(k); if (!obj(w)) schlecht("Die Sicherung ist beschädigt (Messwerte)."); n.werte[k] = {};
    for (const f of Object.keys(WERTE)) if (w[f] !== undefined) { if (typeof w[f] != "number" || !(w[f] >= WERTE[f][2] && w[f] <= WERTE[f][3])) schlecht("Die Sicherung ist beschädigt (Messwerte)."); n.werte[k][f] = w[f]; } }
  const e = d.einst;
  if (Number.isInteger(e.kcal) && e.kcal >= 800 && e.kcal <= 6000) n.einst.kcal = e.kcal;
  if (Number.isInteger(e.trinkziel) && e.trinkziel >= TRINKZIEL.min && e.trinkziel <= TRINKZIEL.max) n.einst.trinkziel = e.trinkziel;
  n.einst.wecker = weckerPruefen(e.wecker);
  if (Number.isInteger(e.personen) && e.personen >= 1 && e.personen <= 8) n.einst.personen = e.personen;
  if (["auto", "hell", "dunkel"].includes(e.thema)) n.einst.thema = e.thema;
  return n;
}
async function importieren(f) {
  let n;
  try {
    let roh; try { roh = JSON.parse(await f.text()); } catch { throw new Error("Die Datei ist nicht lesbar."); }
    n = pruefen(roh);
  } catch (x) { return blatt("Import nicht möglich", el("p", {}, x.message + " Deine bisherigen Daten sind unverändert.")); }
  const z = (k, eins, viele) => { const a = Object.keys(k).length; return a + " " + (a == 1 ? eins : viele); };
  const was = x => z(x.tage, "Tagebuchtag", "Tagebuchtage") + " und " + z(x.werte, "Tag mit Messwerten", "Tage mit Messwerten");
  fragen("Alle Daten ersetzen?", `In der Datei: ${was(n)}. Jetzt auf diesem Gerät: ${was(D)}. Der Import ersetzt alles, auch Plan, Einkaufsliste und Einstellungen.`, "Ersetzen", async () => {
    n.einst.sicherung = D.einst.sicherung;
    try { await speicher.ersetzen([["plan", n.plan], ["einst", n.einst], ...(schluessel ? [["schluessel", schluessel]] : []), ...Object.entries(n.tage).map(([k, w]) => ["tage/" + k, w]), ...Object.entries(n.werte).map(([k, w]) => ["werte/" + k, w])]); }
    catch { return melden("Import fehlgeschlagen. Deine bisherigen Daten sind unverändert."); }
    D = n; thema(); draw(); androidStand(); melden("Daten importiert.");
  });
}

/* ---------- Rahmen ---------- */
const SEITEN = { Heute: heuteSeite, Plan: plan, Einkauf: einkauf, Verlauf: verlauf, Einstellungen: einstellungen };
const thema = () => {
  document.documentElement.dataset.thema = D.einst.thema;
  document.querySelectorAll("meta[name=theme-color]").forEach((m, i) => m.content = ["#e3ebf3", "#16202e"][D.einst.thema == "auto" ? i : +(D.einst.thema == "dunkel")]);
  A?.farbe(D.einst.thema == "dunkel" || D.einst.thema == "auto" && matchMedia("(prefers-color-scheme:dark)").matches);
};
function gehe(t) { tab = t; draw(); }
function draw(bleiben) {
  $("#nav").replaceChildren(...["Heute", "Plan", "Einkauf", "Verlauf"].map(n => el("button", { className: n == tab ? "an" : "", ...(n == tab && { "aria-current": "page" }), onclick: () => { if (n == "Heute") dat = heute(); gehe(n); } }, svg(ikon(n)), n)));
  const v = $("#inhalt"), y = scrollY; v.replaceChildren(); v.className = tab.toLowerCase(); SEITEN[tab](v); scrollTo(0, bleiben ? y : 0);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (heute() == letzterTag) { if ($(".trinken")) trinkZeige?.(); return; } // Nach Mitternacht geöffnet: auf den neuen Tag springen
  if (dat == letzterTag) dat = heute();
  if (tag == wochentag(letzterTag)) tag = wochentag(heute());
  letzterTag = heute(); if (!$("#blatt").open) draw(true);
});

let suche = null; // sucht nach einer neuen Version, sobald der Service Worker bereit ist
async function nachUpdateSuchen(e) {
  const b = e.currentTarget; if (!suche) return melden("Updates sind in diesem Browser nicht möglich.");
  b.disabled = true; b.textContent = "Wird gesucht …";
  try { if (!await suche()) melden("Du hast die neueste Version."); else if (!$("#meldung button")) melden("Neue Version gefunden, sie wird geladen …"); }
  catch { melden("Keine Verbindung. Bitte mit Internet noch einmal versuchen."); }
  b.disabled = false; b.textContent = "Nach Update suchen";
}
async function start() {
  try {
    await speicher.oeffnen();
    for (const [k, w] of await speicher.alles()) { if (k == "schluessel") { schluessel = w; continue; } const [art, key] = k.split("/"); if (key) D[art][key] = w; else Object.assign(D[art], w); }
    D.einst.wecker = weckerPruefen(D.einst.wecker);
    navigator.storage?.persist?.().catch(() => {});
  } catch { bereit = false; }
  thema(); draw(); androidAbgleich();
  if (!bereit) melden("Dieser Browser lässt kein Speichern zu (privater Modus?). Einträge gehen beim Schließen verloren.", "Verstanden", () => {});
  if ("serviceWorker" in navigator) {
    let neu = false; const hatte = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hatte && !neu) { neu = true; location.reload(); } });
    const r = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => null); if (!r) return;
    // updateViaCache: Sonst kommt version.js bis zu 10 Minuten lang aus dem Browser-Cache und das Update bleibt unbemerkt.
    suche = () => r.update().then(() => !!(r.installing || r.waiting));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) suche().catch(() => {}); });
    const anbieten = () => r.waiting && navigator.serviceWorker.controller && melden("Eine neue Version ist da.", "Jetzt laden", () => r.waiting?.postMessage("aktualisieren"));
    anbieten(); r.addEventListener("updatefound", () => { const s = r.installing; s?.addEventListener("statechange", () => s.state == "installed" && anbieten()); });
  }
}
start();
