// FASE 1B: catálogo completo de marcas con logos SVG locales.
import type { Brand } from "@/types";

/** Logo cuadrado con el nombre de la marca (SVG data URI, sin red). */
function brandLogo(name: string, hue: number): string {
  const safeName = name
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="160" viewBox="0 0 320 160" role="img" aria-label="${safeName}">
<rect width="320" height="160" rx="16" fill="hsl(${hue} 28% 13%)"/>
<rect x="12" y="12" width="296" height="136" rx="10" fill="none" stroke="hsl(${hue} 45% 40%)" stroke-opacity="0.35"/>
<text x="160" y="88" text-anchor="middle" fill="#F5F6F7" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" letter-spacing="1">${safeName}</text>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const brands: Brand[] = [
  { id: "brand-fender", slug: "fender", name: "Fender", logoUrl: brandLogo("Fender", 24) },
  { id: "brand-gibson", slug: "gibson", name: "Gibson", logoUrl: brandLogo("Gibson", 12) },
  { id: "brand-ibanez", slug: "ibanez", name: "Ibanez", logoUrl: brandLogo("Ibanez", 210) },
  {
    id: "brand-behringer",
    slug: "behringer",
    name: "Behringer",
    logoUrl: brandLogo("Behringer", 190),
  },
  { id: "brand-boss", slug: "boss", name: "Boss", logoUrl: brandLogo("Boss", 18) },
  { id: "brand-yamaha", slug: "yamaha", name: "Yamaha", logoUrl: brandLogo("Yamaha", 220) },
  { id: "brand-squier", slug: "squier", name: "Squier", logoUrl: brandLogo("Squier", 30) },
  { id: "brand-epiphone", slug: "epiphone", name: "Epiphone", logoUrl: brandLogo("Epiphone", 8) },
  {
    id: "brand-focusrite",
    slug: "focusrite",
    name: "Focusrite",
    logoUrl: brandLogo("Focusrite", 350),
  },
  { id: "brand-roland", slug: "roland", name: "Roland", logoUrl: brandLogo("Roland", 0) },
  {
    id: "brand-zildjian",
    slug: "zildjian",
    name: "Zildjian",
    logoUrl: brandLogo("Zildjian", 45),
  },
  {
    id: "brand-audio-technica",
    slug: "audio-technica",
    name: "Audio-Technica",
    logoUrl: brandLogo("Audio-Technica", 200),
  },
  { id: "brand-zoom", slug: "zoom", name: "Zoom", logoUrl: brandLogo("Zoom", 265) },
  { id: "brand-shure", slug: "shure", name: "Shure", logoUrl: brandLogo("Shure", 150) },
  { id: "brand-akai", slug: "akai", name: "Akai", logoUrl: brandLogo("Akai", 320) },
  { id: "brand-casio", slug: "casio", name: "Casio", logoUrl: brandLogo("Casio", 190) },
  {
    id: "brand-daddario",
    slug: "daddario",
    name: "D'Addario",
    logoUrl: brandLogo("D'Addario", 90),
  },
  { id: "brand-pearl", slug: "pearl", name: "Pearl", logoUrl: brandLogo("Pearl", 280) },
  {
    id: "brand-blackstar",
    slug: "blackstar",
    name: "Blackstar",
    logoUrl: brandLogo("Blackstar", 0),
  },
  {
    id: "brand-ernie-ball",
    slug: "ernie-ball",
    name: "Ernie Ball",
    logoUrl: brandLogo("Ernie Ball", 15),
  },
  { id: "brand-korg", slug: "korg", name: "Korg", logoUrl: brandLogo("Korg", 200) },
  {
    id: "brand-mansion",
    slug: "mansion",
    name: "Mansión Instrumental",
    logoUrl: brandLogo("Mansión Instrumental", 35),
  },
];
