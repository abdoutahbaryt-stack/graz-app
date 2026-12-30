// "Dakhi" – das Kamel-Maskottchen des Graz Language Center (eigene Zeichnung)
// Stimmungen: idle, happy, sad, cheer
export function mascot(mood = "idle", size = 120) {
  const eye = {
    idle: '<circle cx="95" cy="37" r="3" fill="#1b2433"/><circle cx="96" cy="36" r="1" fill="#fff"/>',
    happy: '<circle cx="95" cy="37" r="3.2" fill="#1b2433"/><circle cx="96" cy="35.8" r="1.1" fill="#fff"/>',
    cheer: '<path d="M91 38q4-5 8 0" stroke="#1b2433" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    sad: '<circle cx="95" cy="38" r="2.6" fill="#1b2433"/><path d="M90 32l8 2" stroke="#1b2433" stroke-width="2" stroke-linecap="round"/>',
  }[mood];
  const mouth = {
    idle: '<path d="M103 48q3 2 6 0" stroke="#7a4a22" stroke-width="2" fill="none" stroke-linecap="round"/>',
    happy: '<path d="M101 47q5 6 10 0z" fill="#7a2b22"/>',
    cheer: '<path d="M100 46q6 9 12 0z" fill="#7a2b22"/><path d="M103 49q3 2 6 0" fill="#e86a6a"/>',
    sad: '<path d="M103 50q3-3 6 0" stroke="#7a4a22" stroke-width="2" fill="none" stroke-linecap="round"/>',
  }[mood];
  const extra = {
    idle: "", happy: "",
    cheer: '<g fill="#f4c20d"><path d="M18 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M40 8l1.5 3.5 3.5 1.5-3.5 1.5L40 18l-1.5-3.5L35 13l3.5-1.5z"/></g>',
    sad: '<path d="M92 43q-2 4 0 6q2-2 0-6z" fill="#4a8cff"/>',
  }[mood];
  return `<svg class="mascot m-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
    ${extra}
    <ellipse cx="60" cy="112" rx="38" ry="5" fill="rgba(0,0,0,.12)"/>
    <g fill="#c98f52"><rect x="34" y="88" width="8" height="22" rx="4"/><rect x="72" y="88" width="8" height="22" rx="4"/></g>
    <path d="M26 76q-8 4-6 14" stroke="#c98f52" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="57" cy="80" rx="33" ry="18" fill="#e3ad6c"/>
    <path d="M38 70q6-26 22-26t20 26z" fill="#e3ad6c"/>
    <g fill="#e3ad6c"><rect x="42" y="88" width="8" height="22" rx="4"/><rect x="62" y="88" width="8" height="22" rx="4"/></g>
    <path d="M80 80q8-22 8-38l12 0q0 20-8 40z" fill="#e3ad6c"/>
    <ellipse cx="96" cy="40" rx="14" ry="11" fill="#e3ad6c"/>
    <ellipse cx="106" cy="45" rx="8" ry="6.5" fill="#f2cf9c"/>
    <circle cx="109" cy="43" r="1.2" fill="#7a4a22"/>
    <ellipse cx="85" cy="33" rx="3" ry="5" fill="#c98f52" transform="rotate(-25 85 33)"/>
    ${eye}${mouth}
    <path d="M78 25l18-9 18 9-18 9z" fill="#e8141b"/>
    <path d="M86 28v6q10 5 20 0v-6l-10 5z" fill="#c10f15"/>
    <path d="M112 26v10" stroke="#e8141b" stroke-width="1.8"/><circle cx="112" cy="37.5" r="2.2" fill="#e8141b"/>
  </svg>`;
}
