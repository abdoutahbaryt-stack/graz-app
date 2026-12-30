// Avatar-Baukasten: eigene gezeichnete Tiere mit Zubehör (keine Fotos nötig).
// Gespeichert wird nur ein kurzer Text, z. B. "av:fennec,ffe08a,cap,round,none".
const DEFS = `<defs>
  <radialGradient id="av-shine" cx="35%" cy="28%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="av-shade" cx="50%" cy="40%" r="65%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient>
  <linearGradient id="av-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff3341"/><stop offset="1" stop-color="#c40410"/></linearGradient>
  <linearGradient id="av-navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#174a8c"/><stop offset="1" stop-color="#062a55"/></linearGradient>
  <linearGradient id="av-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e09a00"/></linearGradient>
  <linearGradient id="av-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b4a6b"/><stop offset="1" stop-color="#0d1426"/></linearGradient>
</defs>`;
const OUT = 'stroke="rgba(20,33,61,.18)" stroke-width="2"';
const eyes = (y = 106, x1 = 80, x2 = 120, s = 10) => [x1, x2].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 1.15}" fill="#14213d"/><circle cx="${x + 3.5}" cy="${y - 4}" r="${s * .38}" fill="#fff"/><circle cx="${x - 3}" cy="${y + 4}" r="${s * .16}" fill="#fff" opacity=".8"/>`).join("");
const blush = (c = "#ff8f9e", y = 126) => `<ellipse cx="60" cy="${y}" rx="10" ry="6" fill="${c}" opacity=".45"/><ellipse cx="140" cy="${y}" rx="10" ry="6" fill="${c}" opacity=".45"/>`;
const smile = (y = 140, w = 12) => `<path d="M${100 - w} ${y} Q100 ${y + 10} ${100 + w} ${y}" stroke="#14213d" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
const head = (rx, ry, fill, cy = 114) => `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${OUT}/><ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#av-shade)"/><ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#av-shine)"/>`;

// ---------- Tiere ----------
export const ANIMALS = {
  fennec: { n: "av_fennec", d: () => `
    <path d="M46 98 Q22 40 34 14 Q70 40 86 76Z" fill="#e7a85d" ${OUT}/><path d="M50 88 Q36 50 42 30 Q66 50 76 74Z" fill="#ffd8ad"/>
    <path d="M154 98 Q178 40 166 14 Q130 40 114 76Z" fill="#e7a85d" ${OUT}/><path d="M150 88 Q164 50 158 30 Q134 50 124 74Z" fill="#ffd8ad"/>
    ${head(62, 54, "#f0b874")}<path d="M54 122 Q100 190 146 122 Q126 156 100 156 Q74 156 54 122Z" fill="#fff4e6"/>
    ${eyes()}<path d="M92 128 Q100 122 108 128 Q104 136 100 136 Q96 136 92 128Z" fill="#14213d"/>${blush()}${smile(143, 8)}` },
  camel: { n: "av_camel", d: () => `
    <ellipse cx="50" cy="72" rx="13" ry="18" fill="#c78c4b" ${OUT} transform="rotate(-20 50 72)"/><ellipse cx="150" cy="72" rx="13" ry="18" fill="#c78c4b" ${OUT} transform="rotate(20 150 72)"/>
    ${head(58, 62, "#dda766", 110)}<path d="M76 54 Q88 36 100 46 Q112 34 124 54 Q112 48 100 52 Q88 48 76 54Z" fill="#b5773a"/>
    <ellipse cx="100" cy="142" rx="42" ry="30" fill="#f3d3a1"/>
    ${eyes(104)}<ellipse cx="88" cy="138" rx="5" ry="3.5" fill="#7a4b1e"/><ellipse cx="112" cy="138" rx="5" ry="3.5" fill="#7a4b1e"/>${smile(153, 10)}${blush("#f59e7b", 122)}` },
  cat: { n: "av_cat", d: () => `
    <path d="M42 96 Q38 50 50 28 Q76 46 88 66Z" fill="#9aa7b8" ${OUT}/><path d="M50 84 Q48 56 54 42 Q70 54 78 66Z" fill="#ffc6d2"/>
    <path d="M158 96 Q162 50 150 28 Q124 46 112 66Z" fill="#9aa7b8" ${OUT}/><path d="M150 84 Q152 56 146 42 Q130 54 122 66Z" fill="#ffc6d2"/>
    ${head(64, 56, "#b3becd")}<path d="M86 62 Q88 72 90 78 M100 58 V76 M114 62 Q112 72 110 78" stroke="#8b97a8" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="100" cy="138" rx="26" ry="18" fill="#e9eef4"/>
    ${eyes()}<path d="M94 128 H106 L100 135Z" fill="#ff7a90"/>${blush()}
    <path d="M100 135 Q93 145 86 140 M100 135 Q107 145 114 140" stroke="#14213d" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M36 126 L66 130 M38 140 L66 137 M164 126 L134 130 M162 140 L134 137" stroke="#6b7685" stroke-width="2.2" stroke-linecap="round"/>` },
  owl: { n: "av_owl", d: () => `
    <path d="M44 72 Q44 40 58 30 Q72 48 82 60Z" fill="#7a5233"/><path d="M156 72 Q156 40 142 30 Q128 48 118 60Z" fill="#7a5233"/>
    ${head(66, 62, "#a06e45", 112)}<ellipse cx="100" cy="132" rx="42" ry="40" fill="#efdbbf"/>
    <path d="M78 148 Q86 142 94 148 M106 148 Q114 142 122 148 M88 160 Q96 154 104 160 M104 160 Q112 154 120 160" stroke="#d9bf9b" stroke-width="3" fill="none"/>
    <circle cx="78" cy="104" r="24" fill="#fff" ${OUT}/><circle cx="122" cy="104" r="24" fill="#fff" ${OUT}/>${eyes(106, 78, 122, 11)}
    <path d="M92 122 L108 122 Q104 136 100 138 Q96 136 92 122Z" fill="#f59e0b"/>` },
  dolphin: { n: "av_dolphin", d: () => `
    <path d="M100 38 Q124 42 128 66 L94 62Z" fill="#2f7fb8" ${OUT}/>
    ${head(64, 58, "#4ea8e2", 112)}<ellipse cx="100" cy="146" rx="46" ry="26" fill="#e1f2fc"/>
    ${eyes(104, 78, 122)}${smile(148, 18)}${blush("#ff9ab0", 124)}<circle cx="100" cy="64" r="4" fill="#2f7fb8"/>
    <path d="M40 124 Q30 118 34 108" stroke="#fff" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>` },
  turtle: { n: "av_turtle", d: () => `
    ${head(60, 58, "#72c476")}<path d="M62 78 Q100 50 138 78" stroke="#4e9a52" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>
    <circle cx="70" cy="88" r="6" fill="#4e9a52" opacity=".45"/><circle cx="132" cy="86" r="5" fill="#4e9a52" opacity=".45"/><circle cx="118" cy="72" r="4" fill="#4e9a52" opacity=".45"/>
    ${eyes()}${smile(142, 14)}${blush()}` },
  lion: { n: "av_lion", d: () => `
    <circle cx="100" cy="108" r="86" fill="#c9752e" ${OUT}/><circle cx="100" cy="108" r="86" fill="url(#av-shade)"/>
    <circle cx="52" cy="66" r="13" fill="#e9a45a"/><circle cx="148" cy="66" r="13" fill="#e9a45a"/>
    ${head(58, 54, "#f1b96b", 112)}<ellipse cx="100" cy="140" rx="30" ry="20" fill="#fff0d9"/>
    ${eyes()}<path d="M92 128 Q100 122 108 128 Q104 136 100 136 Q96 136 92 128Z" fill="#7a3e12"/>${smile(146, 9)}${blush("#f59e7b")}` },
};
// ---------- Zubehör ----------
export const HATS = {
  none: { n: "av_none", d: () => "" },
  cap: { n: "av_cap", d: () => `<path d="M46 80 Q46 30 100 28 Q154 30 154 80 Z" fill="url(#av-red)" ${OUT}/><path d="M100 76 Q152 72 182 84 Q164 94 100 86Z" fill="#a8030d"/><circle cx="100" cy="30" r="6" fill="#a8030d"/><path d="M60 52 Q80 36 100 34" stroke="#fff" stroke-width="4" opacity=".35" fill="none" stroke-linecap="round"/><text x="100" y="66" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="Readex Pro, sans-serif">G</text>` },
  beanie: { n: "av_beanie", d: () => `<path d="M44 84 Q44 28 100 26 Q156 28 156 84 Z" fill="url(#av-navy)" ${OUT}/><path d="M64 40 V80 M82 32 V80 M100 30 V80 M118 32 V80 M136 40 V80" stroke="#fff" stroke-width="3" opacity=".12"/><rect x="40" y="72" width="120" height="18" rx="9" fill="url(#av-red)"/><circle cx="100" cy="22" r="12" fill="#fff"/><circle cx="100" cy="22" r="12" fill="url(#av-shade)"/>` },
  phones: { n: "av_phones", d: () => `<path d="M40 112 Q40 34 100 32 Q160 34 160 112" stroke="url(#av-navy)" stroke-width="10" fill="none" stroke-linecap="round"/><rect x="26" y="96" width="26" height="40" rx="12" fill="url(#av-red)"/><rect x="148" y="96" width="26" height="40" rx="12" fill="url(#av-red)"/><rect x="31" y="102" width="6" height="26" rx="3" fill="#fff" opacity=".35"/>` },
  flower: { n: "av_flower", d: () => `<g transform="translate(142 58)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="9" ry="14" fill="#ff7aa2" transform="rotate(${a}) translate(0 -12)"/>`).join("")}<circle r="8" fill="url(#av-gold)"/></g>` },
  grad: { n: "av_grad", lock: true, d: () => `<path d="M24 54 L100 28 L176 54 L100 80 Z" fill="url(#av-navy)" ${OUT}/><path d="M62 64 L62 84 Q100 98 138 84 L138 64 L100 80Z" fill="#0b3d7a"/><path d="M156 60 L156 90" stroke="url(#av-red)" stroke-width="4"/><circle cx="156" cy="95" r="7" fill="url(#av-red)"/>` },
  crown: { n: "av_crown", lock: true, d: () => `<path d="M54 74 L60 32 L80 54 L100 22 L120 54 L140 32 L146 74 Z" fill="url(#av-gold)" stroke="#c98200" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="56" r="6" fill="url(#av-red)"/><circle cx="72" cy="64" r="4" fill="#4ea8e2"/><circle cx="128" cy="64" r="4" fill="#4ea8e2"/>` },
};
export const EYES = {
  none: { n: "av_none", d: () => "" },
  round: { n: "av_round", d: () => `<circle cx="80" cy="106" r="19" fill="rgba(255,255,255,.28)" stroke="url(#av-navy)" stroke-width="5.5"/><circle cx="120" cy="106" r="19" fill="rgba(255,255,255,.28)" stroke="url(#av-navy)" stroke-width="5.5"/><path d="M98 104 Q100 100 102 104" stroke="#062a55" stroke-width="5" fill="none"/><path d="M70 98 L76 94" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>` },
  sun: { n: "av_sun", d: () => `<path d="M56 96 H98 V110 Q98 126 82 126 H72 Q56 126 56 110Z" fill="url(#av-glass)"/><path d="M102 96 H144 V110 Q144 126 128 126 H118 Q102 126 102 110Z" fill="url(#av-glass)"/><path d="M98 100 H102" stroke="#0d1426" stroke-width="5"/><path d="M62 102 L76 102 M108 102 L122 102" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>` },
  red: { n: "av_red", d: () => `<rect x="58" y="94" width="40" height="26" rx="13" fill="rgba(255,255,255,.22)" stroke="url(#av-red)" stroke-width="5.5"/><rect x="102" y="94" width="40" height="26" rx="13" fill="rgba(255,255,255,.22)" stroke="url(#av-red)" stroke-width="5.5"/><path d="M98 104 H102" stroke="#c40410" stroke-width="5"/>` },
  star: { n: "av_star", d: () => [80, 120].map((x) => `<path transform="translate(${x} 106)" d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6Z" fill="rgba(255,226,122,.35)" stroke="#e09a00" stroke-width="4" stroke-linejoin="round"/>`).join("") },
};
export const NECKS = {
  none: { n: "av_none", d: () => "" },
  scarf: { n: "av_scarf", d: () => `<path d="M46 160 Q100 186 154 160 L154 178 Q100 200 46 178Z" fill="url(#av-red)"/><path d="M118 172 L126 204 L142 200 L134 170Z" fill="#a8030d"/><path d="M60 170 Q100 186 140 170" stroke="#fff" stroke-width="3" opacity=".3" fill="none"/>` },
  bow: { n: "av_bow", d: () => `<path d="M100 170 L72 156 Q66 170 72 184Z" fill="url(#av-navy)"/><path d="M100 170 L128 156 Q134 170 128 184Z" fill="url(#av-navy)"/><circle cx="100" cy="170" r="8" fill="url(#av-red)"/>` },
  tie: { n: "av_tie", d: () => `<path d="M92 160 H108 L104 170 L110 196 L100 204 L90 196 L96 170Z" fill="url(#av-red)"/><path d="M84 158 L100 166 L116 158" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>` },
  medal: { n: "av_medal", lock: true, d: () => `<path d="M80 150 L100 178 L120 150" stroke="url(#av-navy)" stroke-width="7" fill="none"/><circle cx="100" cy="184" r="14" fill="url(#av-gold)" stroke="#c98200" stroke-width="3"/><text x="100" y="189" text-anchor="middle" font-size="14" font-weight="800" fill="#7c2d12" font-family="Readex Pro, sans-serif">1</text>` },
};
export const COLORS = ["#ffe08a", "#bfe0ff", "#ffc9d0", "#c4f2d2", "#e4d4ff", "#ffd7b0", "#1d3f73", "#ffffff"];

export const AV_PARTS = [["animal", ANIMALS], ["hat", HATS], ["eyes", EYES], ["neck", NECKS]];
export const AV_DEFAULT = { animal: "fennec", bg: "#ffe08a", hat: "none", eyes: "none", neck: "none" };
export const isAv = (u) => typeof u === "string" && u.startsWith("av:");
export function parseAv(u) {
  const [animal, bg, hat, eyes, neck] = String(u || "").slice(3).split(",");
  const ok = (o, k) => (k && o[k] ? k : "none");
  return { animal: ANIMALS[animal] ? animal : "fennec", bg: /^[0-9a-f]{6}$/i.test(bg || "") ? "#" + bg : "#ffe08a", hat: ok(HATS, hat), eyes: ok(EYES, eyes), neck: ok(NECKS, neck) };
}
export const avCode = (c) => `av:${c.animal},${String(c.bg).replace("#", "")},${c.hat},${c.eyes},${c.neck}`;
// Ganzes Bild (rund) als SVG-Text.
export function avSvg(c, only) {
  const inner = only ? `<circle cx="100" cy="100" r="100" fill="#eef2f8"/>${ANIMALS[c.animal].d()}`
    : `<circle cx="100" cy="100" r="100" fill="${c.bg}"/><circle cx="100" cy="100" r="100" fill="url(#av-shine)"/>${ANIMALS[c.animal].d()}${NECKS[c.neck].d()}${EYES[c.eyes].d()}${HATS[c.hat].d()}`;
  return `<svg viewBox="0 0 200 200" class="av-svg" aria-hidden="true">${DEFS}${inner}</svg>`;
}
