import { htmlToNode } from "./dom.js";

export function mascot(className = "mascot", mood = "smile") {
  const mouth = mood === "smile" ? "M33 47q7.5 8 15 0" : "M35 50h11";
  const svg = htmlToNode(`<svg aria-hidden="true" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="40" cy="73" rx="22" ry="4" fill="#dbe8ff"/>
    <path d="M18 12a6 6 0 0 1 6-6h24l16 16v42a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6Z" fill="#fff" stroke="#2864c7" stroke-width="3"/>
    <path d="M48 6v11a5 5 0 0 0 5 5h11" fill="#cfe0ff" stroke="#2864c7" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="32" cy="38" r="3" fill="#172b4d"/><circle cx="49" cy="38" r="3" fill="#172b4d"/>
    <circle cx="26" cy="46" r="3.5" fill="#ffc9b8"/><circle cx="55" cy="46" r="3.5" fill="#ffc9b8"/>
    <path d="${mouth}" fill="none" stroke="#172b4d" stroke-width="3" stroke-linecap="round"/>
    <path d="M28 59h24" stroke="#4f8ef7" stroke-width="3" stroke-linecap="round"/>
  </svg>`);
  svg.style.cssText = sizeFor(className);
  return svg;
}

function sizeFor(className) {
  const sizes = { "mascot-lg": "6rem", "mascot-md": "4rem", "mascot-sm": "3.5rem", "mascot-xs": "2.25rem", "mascot-xl": "5rem", mascot: "5rem" };
  const size = sizes[className] ?? "5rem";
  return `width:${size};height:${size};flex-shrink:0`;
}

function person(x, y, scale, shirt, hair) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M-22 62V44a22 22 0 0 1 44 0v18Z" fill="${shirt}"/>
    <circle cy="6" r="17" fill="#f2c29b"/>
    <path d="M-17 6a17 17 0 0 1 34 0q-9-2-14-9-7 8-20 9Z" fill="${hair}"/>
    <circle cx="-6" cy="8" r="1.8" fill="#172b4d"/><circle cx="6" cy="8" r="1.8" fill="#172b4d"/>
    <path d="M-5 14q5 4 10 0" fill="none" stroke="#172b4d" stroke-width="1.8" stroke-linecap="round"/>
  </g>`;
}

export function familyScene(className = "hero-art") {
  const svg = htmlToNode(`<svg aria-hidden="true" viewBox="0 26 320 144" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 170C6 92 74 34 160 34s154 58 148 136Z" fill="#eaf2ff"/>
    <circle cx="262" cy="48" r="16" fill="#ffd98a"/>
    <path d="M34 94 72 64l38 30v60H34Z" fill="#fff" stroke="#bcd3fb" stroke-width="3" stroke-linejoin="round"/>
    <path d="M26 98 72 62l46 36" fill="none" stroke="#2864c7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="62" y="122" width="20" height="32" rx="4" fill="#4f8ef7"/>
    ${person(146, 94, 1, "#2864c7", "#2b2b3a")}
    ${person(196, 98, 0.95, "#4f8ef7", "#3d2a24")}
    ${person(171, 122, 0.68, "#f0a93a", "#2b2b3a")}
    <g transform="translate(236 92) rotate(8)">
      <rect width="46" height="60" rx="7" fill="#fff" stroke="#2864c7" stroke-width="3"/>
      <path d="M10 16h26M10 27h26M10 38h16" stroke="#bcd3fb" stroke-width="4" stroke-linecap="round"/>
      <circle cx="36" cy="48" r="11" fill="#25855a"/>
      <path d="m31 48 4 4 7-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <path d="M4 163h312" stroke="#bcd3fb" stroke-width="4" stroke-linecap="round"/>
  </svg>`);
  svg.setAttribute("class", className);
  return svg;
}

export const LOGO = `<svg aria-hidden="true" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect width="32" height="32" rx="10" fill="#2864c7"/><path d="M10 7h9l5 5v13H10Z" fill="#fff"/><path d="m13 18 3 3 5-6" fill="none" stroke="#2864c7" stroke-width="2.6" stroke-linecap="round"/></svg>`;
