// Ilustrasi sebaris monokrom. Dekoratif, jadi disembunyikan dari pembaca layar.
import { svg } from "./dom.js";

/** Tanda kecil di sebelah teks bantuan: selembar kertas bergaris dengan tanda centang (atau titik tiga saat "berpikir"). */
export function mascot(className = "mascot", mood = "smile") {
  const mark =
    mood === "smile"
      ? `<path d="m25 41 6 6 12-13" fill="none" stroke="#111" stroke-width="3.5" stroke-linecap="square"/>`
      : `<circle cx="27" cy="41" r="2.8" fill="#111"/><circle cx="36" cy="41" r="2.8" fill="#111"/><circle cx="45" cy="41" r="2.8" fill="#111"/>`;
  return svg(`
    <svg aria-hidden="true" viewBox="0 0 72 80" class="${className}" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 6h32l14 14v52H14Z" fill="#fff" stroke="#111" stroke-width="2.5"/>
      <path d="M46 6v14h14" fill="#e8e8e8" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M22 20h16M22 28h26" stroke="#bdbdbd" stroke-width="2.5"/>
      ${mark}
      <path d="M22 58h28M22 65h18" stroke="#d0d0d0" stroke-width="2.5"/>
    </svg>`);
}

/** Tanda merek: persegi hitam dengan lembar dan centang. */
export function brandMark() {
  return svg(`
    <svg aria-hidden="true" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="3" fill="#111"/>
      <path d="M10 6.5h9l5 5V25.5H10Z" fill="#fff"/>
      <path d="m13 17.5 3 3 5-6" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="square"/>
    </svg>`);
}

/**
 * Objek pameran di beranda: berkas dengan beberapa lembar bertumpuk, dibangun dari gradasi abu-abu
 * dan bayangan berlapis. Murni SVG, tanpa gambar eksternal.
 */
export function exhibit(className = "exhibit-art") {
  return svg(`
    <svg aria-hidden="true" viewBox="0 0 320 400" class="${className}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ex-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#d9d9d9"/><stop offset="1" stop-color="#b9b9b9"/>
        </linearGradient>
        <linearGradient id="ex-mid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f4f4f4"/><stop offset="1" stop-color="#d2d2d2"/>
        </linearGradient>
        <linearGradient id="ex-front" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#f6f6f6"/><stop offset="1" stop-color="#dcdcdc"/>
        </linearGradient>
        <linearGradient id="ex-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#050505"/>
        </linearGradient>
        <linearGradient id="ex-fold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#c8c8c8"/><stop offset="1" stop-color="#f2f2f2"/>
        </linearGradient>
        <filter id="ex-shadow" x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity="0.16"/>
          <feDropShadow dx="0" dy="14" stdDeviation="10" flood-color="#000" flood-opacity="0.16"/>
          <feDropShadow dx="0" dy="34" stdDeviation="22" flood-color="#000" flood-opacity="0.14"/>
        </filter>
      </defs>
      <g filter="url(#ex-shadow)">
        <g transform="rotate(-9 150 200)"><rect x="44" y="40" width="212" height="288" fill="url(#ex-back)"/></g>
        <g transform="rotate(5 160 200)"><rect x="56" y="34" width="212" height="288" fill="url(#ex-mid)"/></g>
        <path d="M62 30h150l54 54v268H62Z" fill="url(#ex-front)"/>
      </g>
      <path d="M212 30v54h54Z" fill="url(#ex-fold)"/>
      <path d="M212 30v54h54" fill="none" stroke="#9a9a9a" stroke-width="1"/>
      <g fill="#111">
        <rect x="88" y="62" width="64" height="8"/>
        <rect x="88" y="78" width="38" height="3" opacity="0.35"/>
      </g>
      <g fill="#bdbdbd">
        <rect x="88" y="122" width="150" height="4"/><rect x="88" y="136" width="170" height="4"/>
        <rect x="88" y="150" width="120" height="4"/><rect x="88" y="178" width="170" height="4"/>
        <rect x="88" y="192" width="140" height="4"/>
      </g>
      <g fill="none" stroke="#111" stroke-width="1" opacity="0.5">
        <path d="M88 226h170"/><path d="M88 304h170"/>
      </g>
      <g font-family="ui-monospace, Consolas, monospace" font-size="8" fill="#666" letter-spacing="1.5">
        <text x="88" y="240">PERIKSA / KLARIFIKASI</text>
        <text x="88" y="318">BD-V1.0.0</text>
      </g>
      <circle cx="222" cy="284" r="36" fill="url(#ex-dark)"/>
      <circle cx="222" cy="284" r="29" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="1"/>
      <path d="m207 285 10 10 20-22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="square"/>
    </svg>`);
}
