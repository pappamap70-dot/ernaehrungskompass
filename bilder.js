// Einfache Strichsymbole als SVG-Text ohne Nutzereingaben.
export const IKON = {
  Heute: `<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>`,
  Plan: `<path d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4"/>`,
  Einkauf: `<path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6"/>`,
  Verlauf: `<path d="M4 17l5-6 4 3 7-8"/>`,
  Kamera: `<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>`,
  Haken: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  Einstellungen: `<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>`
};
export const ikon = n => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ikon">${IKON[n]}</svg>`;
