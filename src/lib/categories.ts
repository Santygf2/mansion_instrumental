// Árbol de categorías y subcategorías de la tienda.
import type { CategorySlug } from "@/types";

export const CATEGORY_TREE: Record<
  CategorySlug,
  { name: string; subcategories: { slug: string; name: string }[] }
> = {
  guitarras: {
    name: "Guitarras",
    subcategories: [
      { slug: "electricas", name: "Eléctricas" },
      { slug: "acusticas", name: "Acústicas" },
      { slug: "electroacusticas", name: "Electroacústicas" },
      { slug: "zurdas", name: "Zurdas" },
    ],
  },
  bajos: {
    name: "Bajos",
    subcategories: [
      { slug: "4-cuerdas", name: "4 cuerdas" },
      { slug: "5-mas-cuerdas", name: "5 o más cuerdas" },
      { slug: "acusticos", name: "Acústicos" },
    ],
  },
  "amplificadores-efectos": {
    name: "Amplificadores y efectos",
    subcategories: [
      { slug: "combos", name: "Combos" },
      { slug: "cabezales", name: "Cabezales" },
      { slug: "pedales", name: "Pedales" },
      { slug: "multiefectos", name: "Multiefectos" },
    ],
  },
  "estudio-grabacion": {
    name: "Estudio y grabación",
    subcategories: [
      { slug: "interfaces", name: "Interfaces" },
      { slug: "monitores", name: "Monitores" },
      { slug: "microfonos", name: "Micrófonos" },
      { slug: "controladores-midi", name: "Controladores MIDI" },
    ],
  },
  "baterias-percusion": {
    name: "Baterías y percusión",
    subcategories: [
      { slug: "acusticas", name: "Acústicas" },
      { slug: "electronicas", name: "Electrónicas" },
      { slug: "platillos", name: "Platillos" },
    ],
  },
  "teclados-sintetizadores": {
    name: "Teclados y sintetizadores",
    subcategories: [
      { slug: "pianos-digitales", name: "Pianos digitales" },
      { slug: "sintetizadores", name: "Sintetizadores" },
      { slug: "workstation", name: "Workstations" },
    ],
  },
  accesorios: {
    name: "Accesorios",
    subcategories: [
      { slug: "cuerdas", name: "Cuerdas" },
      { slug: "cables", name: "Cables" },
      { slug: "estuches", name: "Estuches" },
      { slug: "puas", name: "Púas" },
      { slug: "soportes", name: "Soportes" },
    ],
  },
};
