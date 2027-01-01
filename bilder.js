// Gezeichnete Motive und die Kompassrose, alles als SVG-Text ohne Nutzereingaben.
const B = "#1c3f94", G = "#ffcb2e", R = "#d93a26", L = "#2c7a45", W = "#fff", N = "#14204a", O = "#f08a24", H = "#a9c4f5", K = "#8a5a33";
// Motiv: [Grundfarbe, Eckfarbe, Zeichnung im Feld 100 x 100]
const M = {
  beeren: [H, B, `<path fill="${W}" d="M20 50h60a30 30 0 0 1-60 0z"/><path fill="${B}" d="M37 78h26v5H37z"/><circle cx="34" cy="44" r="9" fill="${R}"/><circle cx="50" cy="39" r="10" fill="${B}"/><circle cx="66" cy="44" r="9" fill="${R}"/><path fill="${L}" d="M50 30q2-12 14-12-1 12-14 12z"/>`],
  brot: [G, R, `<path fill="${K}" d="M24 44a14 14 0 0 1 12-20h28a14 14 0 0 1 12 20v33H24z"/><path fill="#f3d9a8" d="M30 42a9 9 0 0 1 7-12h26a9 9 0 0 1 7 12v29H30z"/><g fill="${L}"><path d="M38 42l8-4-3 8zM54 46l8 3-7 4zM40 58l9 2-6 5zM57 62l5-5 2 8z"/></g>`],
  apfel: [W, L, `<path fill="${R}" d="M50 36c-8-8-28-5-28 16 0 17 12 30 20 30 4 0 5-2 8-2s4 2 8 2c8 0 20-13 20-30 0-21-20-24-28-16z"/><path fill="none" stroke="${N}" stroke-width="4" stroke-linecap="round" d="M50 36q0-10 5-16"/><path fill="${L}" d="M55 30q4-13 20-12-4 14-20 12z"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M31 50q1-7 7-8"/>`],
  birne: [B, H, `<path fill="${G}" d="M50 24c9 0 12 8 13 18 1 9 13 13 13 25 0 11-11 17-26 17s-26-6-26-17c0-12 12-16 13-25 1-10 4-18 13-18z"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M50 25q0-7 4-11"/><path fill="${L}" stroke="${B}" d="M54 22q5-10 20-7-6 11-20 7z"/><g fill="${O}"><circle cx="40" cy="66" r="2"/><circle cx="48" cy="73" r="2"/><circle cx="58" cy="68" r="2"/></g>`],
  suppe: [O, B, `<path fill="${W}" d="M18 48h64a32 30 0 0 1-64 0z"/><path fill="${W}" d="M36 76h28v6H36z"/><path fill="${R}" d="M24 48h52l-3 6H27z"/><path fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round" d="M38 40q-6-7 0-13t0-12M52 40q-6-7 0-13t0-12M66 40q-6-7 0-13t0-12"/>`],
  lachs: [B, G, `<path fill="${O}" d="M14 50q24-28 54-6l16-14v40L68 56q-30 22-54-6z"/><circle cx="29" cy="47" r="3.500" fill="${N}"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M42 38q7 12 0 24M54 39q6 11 0 22"/>`],
  pfanne: [W, R, `<path stroke="${N}" stroke-width="9" stroke-linecap="round" d="M66 34l18-18"/><circle cx="44" cy="56" r="31" fill="${N}"/><circle cx="44" cy="56" r="25" fill="${B}"/><path fill="${G}" d="M28 50q9-12 17 0-7 10-17 0z"/><path fill="${G}" d="M44 66q10-9 16 1-7 9-16-1z"/><circle cx="34" cy="67" r="6" fill="${R}"/><circle cx="54" cy="49" r="6" fill="#7cc08f"/>`],
  tomate: [G, L, `<ellipse cx="50" cy="56" rx="31" ry="27" fill="${R}"/><path fill="${L}" d="M50 20l4 11 15-4-9 10 12 8-17-1-5 12-5-12-17 1 12-8-9-10 15 4z"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M27 60q1 9 8 13"/>`],
  salat: [H, L, `<path fill="${L}" d="M22 48q-6-20 14-20 4-14 18-8 16-6 18 10 14 2 6 18z"/><path fill="${B}" d="M16 48h68a34 32 0 0 1-68 0z"/><circle cx="40" cy="40" r="7" fill="${R}"/><circle cx="58" cy="36" r="5" fill="${G}"/><circle cx="66" cy="43" r="5" fill="${G}"/><path fill="${W}" d="M46 42l9-5 3 9-9 2z"/>`],
  moehre: [W, O, `<g fill="${L}"><path d="M62 38q-8-16 2-26 8 12-2 26z"/><path d="M62 38q2-18 17-21-1 16-17 21z"/><path d="M62 38q11-13 25-6-9 12-25 6z"/></g><path fill="${O}" d="M70 46Q56 74 18 84 26 46 54 30q12-1 16 16z"/><path fill="none" stroke="${W}" stroke-width="3.500" stroke-linecap="round" d="M44 38l8 9M34 51l7 8M50 62l-6-7"/>`],
  forelle: [L, H, `<path fill="${W}" d="M14 50q24-26 54-6l16-14v40L68 56q-30 20-54-6z"/><path fill="${H}" d="M14 50q26-9 56 0l-2 6q-30 20-54-6z"/><circle cx="29" cy="45" r="3.500" fill="${N}"/><g fill="${R}"><circle cx="43" cy="42" r="2.500"/><circle cx="53" cy="44" r="2.500"/><circle cx="48" cy="53" r="2.500"/><circle cx="60" cy="52" r="2.500"/></g>`],
  paprika: [B, L, `<path fill="${G}" d="M50 34c-10-8-28-3-26 16 1 15 8 33 16 33 5 0 6-4 10-4s5 4 10 4c8 0 15-18 16-33 2-19-16-24-26-16z"/><path fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round" d="M43 40q-6 16 0 32M57 40q6 16 0 32"/><path fill="#7cc08f" d="M36 34q14-10 28 0l-9 5H45z"/><path fill="none" stroke="#7cc08f" stroke-width="6" stroke-linecap="round" d="M50 32q0-9 8-14"/>`],
  chili: [G, B, `<path fill="${R}" d="M66 30q12 6 8 24-7 28-52 28 30-10 32-36 1-14 12-16z"/><path fill="${L}" d="M54 38q2-14 14-12 10 2 9 14-7-6-12-5t-11 3z"/><path fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round" d="M68 27q0-8 8-11"/><path fill="none" stroke="${W}" stroke-width="3.500" stroke-linecap="round" d="M66 50q-2 11-11 18"/>`],
  ei: [R, G, `<path fill="${W}" d="M28 30q14-16 30-6 8 5 16 8 12 8 6 24-3 9-12 12-7 14-22 12-10-2-16-10-16-4-12-20 1-12 10-20z"/><circle cx="50" cy="52" r="15" fill="${G}"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M41 51q1-7 8-8"/>`],
  nuss: [L, G, `<path fill="#d9a066" d="M22 46q28-14 56 0 0 26-28 40-28-14-28-40z"/><path fill="${K}" d="M18 46q4-24 32-26 28 2 32 26-32-14-64 0z"/><path stroke="${K}" stroke-width="6" stroke-linecap="round" d="M50 21v-8"/><path fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round" d="M33 54q2 9 8 14"/>`]
};
export function motiv(name) {
  const [g, e, z] = M[name];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="${g}" d="M0 0h100v100H0z"/><path fill="${e}" d="M0 0h17A17 17 0 0 1 0 17zM100 0v17A17 17 0 0 1 83 0zM0 100V83a17 17 0 0 1 17 17zM100 100H83a17 17 0 0 1 17-17z"/>${z}</svg>`;
}

// Karaffe: Das Wasser steigt mit, je Viertel des Trinkziels kommt eine Zutat dazu (Minze, Zitrone, Beeren, Zitrone am Rand).
const scheibe = `<circle r="11" fill="${G}"/><circle r="8.5" fill="#fff6cf"/><path stroke="${G}" stroke-width="2" d="M-8 0H8M-4-7L4 7M4-7L-4 7"/>`;
export const karaffe = () => `<svg viewBox="0 0 100 130" aria-hidden="true" class="karaffe"><defs><clipPath id="bauch"><path d="M37 10h28l-4 24c2 11 20 21 20 49 0 19-5 32-9 37H30c-4-5-9-18-9-37 0-28 18-38 20-49z"/></clipPath></defs>
<path class="glas" d="M37 10h28l-4 24c2 11 20 21 20 49 0 19-5 32-9 37H30c-4-5-9-18-9-37 0-28 18-38 20-49z"/>
<g clip-path="url(#bauch)"><path class="wasser" d="M-20 0q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0V130H-20z"/></g>
<g class="zutat"><g transform="translate(37 110)"><path fill="${L}" d="M0 0q2-11 13-9-1 10-13 9zM0 0q-9-7-3-14 8 5 3 14z"/></g></g>
<g class="zutat"><g transform="translate(60 97)">${scheibe}</g></g>
<g class="zutat"><g transform="translate(38 81)"><circle r="6" fill="${R}"/><circle cx="10" cy="-6" r="5" fill="${B}"/><circle cx="11" cy="5" r="4.500" fill="${R}"/></g></g>
<path class="rand" d="M34 10h34M37 10l4 24c-2 11-20 21-20 49 0 19 5 32 9 37h42c4-5 9-18 9-37 0-28-18-38-20-49l4-24"/>
<g class="zutat"><g transform="translate(68 13)">${scheibe}</g></g></svg>`;

// Kompassrose mit einem Blatt je Tages-Haken, in der Mitte das Herz.
const punkt = (r, grad) => { const a = (grad - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(1) + " " + (r * Math.sin(a)).toFixed(1); };
export function rose(an, { klein = false } = {}) {
  const t = 360 / an.length;
  return `<svg viewBox="-100 -100 200 200" aria-hidden="true" class="rose${klein ? " klein" : ""}">` +
    (klein ? "" : `<circle r="97" class="ring"/>`) +
    an.map((ja, i) => { const w = i * t;
      return `<g class="blatt${ja ? " an" : ""}" data-i="${i}"><path class="hell" d="M0 0L${punkt(40, w - t / 2)}L${punkt(92, w)}z"/><path class="dunkel" d="M0 0L${punkt(40, w + t / 2)}L${punkt(92, w)}z"/></g>`; }).join("") +
    (klein ? "" : `<circle r="31" class="nabe"/><path class="herz" d="M0 19C-26 2-19-17-8-17-3-17 0-13 0-10 0-13 3-17 8-17 19-17 26 2 0 19z"/>`) + `</svg>`;
}
export const IKON = {
  Kamera: `<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>`,
  Plan: `<path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M18 21v-7h-3V8c0-3 1-5 3-5z"/>`,
  Einkauf: `<path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6"/>`,
  Tagebuch: `<path d="M12 2l2.500 7.500L22 12l-7.500 2.500L12 22l-2.500-7.500L2 12l7.500-2.500z"/>`,
  Verlauf: `<path d="M3 3v18h18M7 15l4-5 4 3 5-7"/>`,
  Einstellungen: `<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>`
};
export const ikon = n => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ikon">${IKON[n]}</svg>`;
