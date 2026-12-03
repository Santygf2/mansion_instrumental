// FASE 1B: bajos de 4 y 5 cuerdas, y bajo acústico.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const DS1 = "prod-boss-ds-1";
const CABLE = "prod-fender-cable-3m";
const STRINGS = "prod-daddario-exl110";
const BAG = "prod-fender-gig-bag";

export const bajos: Product[] = [
  defineProduct({
    id: "prod-fender-player-precision-bass",
    slug: "fender-player-precision-bass",
    sku: "FEN-PPB",
    name: "Fender Player Precision Bass",
    brandId: "brand-fender",
    categorySlug: "bajos",
    subcategorySlug: "4-cuerdas",
    shortDescription:
      "El bajo eléctrico que definió el sonido del rock y el funk, con pastilla split-coil y mástil cómodo.",
    description:
      "El Player Precision Bass entrega el pulso sólido y reconocible de la serie P. Su pastilla split-coil Alnico 5 y el mástil de perfil moderno C lo hacen ideal tanto para principiantes como para bajistas de sesión que buscan un sonido directo.",
    images: productImages(
      "Fender-Player-Precision-Bass-negro-frente.png",
      "Fender-Player-Precision-Bass-negro-atras.png",
      "Fender-Player-Precision-Bass-Sunburst-frente.png",
      "Fender-Player-Precision-Bass-Sunburst-atras.png",
    ),
    hoverImage: "/images/products/Fender-Player-Precision-Bass-negro-atras.png",
    variants: [
      {
        id: "var-pbass-black",
        sku: "FEN-PPB-BLK",
        label: "Negro",
        color: { name: "Negro", hex: "#111111" },
        images: productImages(
          "Fender-Player-Precision-Bass-negro-frente.png",
          "Fender-Player-Precision-Bass-negro-atras.png",
        ),
        price: 4_829_000,
        compareAtPrice: 5_409_000,
        stock: 6,
      },
      {
        id: "var-pbass-sunburst",
        sku: "FEN-PPB-3TS",
        label: "Sunburst 3 tonos",
        color: { name: "Sunburst", hex: "#8A3B1E" },
        images: productImages(
          "Fender-Player-Precision-Bass-Sunburst-frente.png",
          "Fender-Player-Precision-Bass-Sunburst-atras.png",
        ),
        price: 4_829_000,
        compareAtPrice: 5_409_000,
        stock: 0,
      },
    ],
    compareAtPrice: 5_409_000,
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Aliso" },
          { label: "Mástil", value: "Arce, perfil moderno C" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "34 pulgadas" },
        ],
      },
      {
        title: "Electrónica y hardware",
        rows: [
          { label: "Pastilla", value: "Split-coil Alnico 5" },
          { label: "Controles", value: "Volumen y tono" },
          { label: "Puente", value: "4 saddles" },
          { label: "Clavijeros", value: "Vintage-style" },
        ],
      },
    ],
    filterAttributes: { strings: 4, pickups: "single", colorFamily: ["Negro", "Sunburst"] },
    whatsInTheBox: [
      "Bajo Fender Player Precision Bass",
      "Funda gig bag Fender",
      "Cable instrumental de 3 m",
      "Llave Allen de ajuste",
    ],
    crossSellIds: [DS1, CABLE, STRINGS, BAG],
    demoAudio: {
      cleanUrl: "/audio/demo/fender-player-precision-bass-clean.mp3",
      effectsUrl: "/audio/demo/fender-player-precision-bass-fx.mp3",
      durationSec: 38,
    },
    model3dUrl: "/models/bajo.glb",
    meshColorVariants: { negro: "#111111", sunburst: "#8A3B1E" },
    tags: ["bajo eléctrico", "precision bass", "fender", "funk", "rock"],
    createdAt: "2026-03-18T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-ibanez-sr300e",
    slug: "ibanez-sr300e",
    sku: "IBA-SR300E",
    name: "Ibanez SR300E",
    brandId: "brand-ibanez",
    categorySlug: "bajos",
    subcategorySlug: "4-cuerdas",
    shortDescription:
      "Bajo moderno de 4 cuerdas con pastillas dual coil y preamplificador activo de 3 bandas.",
    description:
      "El SR300E es un bajo ligero y rápido, pensado para bajistas que necesitan versatilidad tonal. Sus pastillas PowerSpan y el preamplificador activo permiten desde un sonido vintage hasta un ataque moderno para rock y metal.",
    images: productImages(
      "Ibanez-SR300E-azul-frente.png",
      "Ibanez-SR300E-azul-atras.png",
      "Ibanez-SR300E-gris-frente.png",
      "Ibanez-SR300E-gris-atras.png",
    ),
    hoverImage: "/images/products/Ibanez-SR300E-azul-atras.png",
    variants: [
      {
        id: "var-sr300e-cerulean",
        sku: "IBA-SR300E-CB",
        label: "Cerulean Blue",
        color: { name: "Azul", hex: "#2E5C8A" },
        images: productImages(
          "Ibanez-SR300E-azul-frente.png",
          "Ibanez-SR300E-azul-atras.png",
        ),
        price: 2_349_000,
        stock: 9,
      },
      {
        id: "var-sr300e-pewter",
        sku: "IBA-SR300E-IP",
        label: "Iron Pewter",
        color: { name: "Gris", hex: "#5B6066" },
        images: productImages(
          "Ibanez-SR300E-gris-frente.png",
          "Ibanez-SR300E-gris-atras.png",
        ),
        price: 2_349_000,
        stock: 7,
      },
    ],
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Caoba" },
          { label: "Mástil", value: "Jatoba, perfil SR4" },
          { label: "Diapasón", value: "Jatoba" },
          { label: "Escala", value: "34 pulgadas" },
        ],
      },
      {
        title: "Electrónica",
        rows: [
          { label: "Pastillas", value: "PowerSpan dual coil" },
          { label: "Preamplificador", value: "Ibanez Custom 3 bandas" },
          { label: "Selector", value: "3 vías" },
          { label: "Ecualización", value: "Graves, medios, agudos" },
        ],
      },
    ],
    filterAttributes: { strings: 4, pickups: "hh", colorFamily: ["Azul", "Gris"] },
    whatsInTheBox: [
      "Bajo Ibanez SR300E",
      "Funda acolchada Ibanez",
      "Cable instrumental de 3 m",
      "Manual del propietario",
    ],
    crossSellIds: [CABLE, STRINGS, BAG],
    demoAudio: {
      cleanUrl: "/audio/demo/ibanez-sr300e-clean.mp3",
      effectsUrl: "/audio/demo/ibanez-sr300e-fx.mp3",
      durationSec: 33,
    },
    model3dUrl: "/models/bajo.glb",
    meshColorVariants: { azul: "#2E5C8A", gris: "#5B6066" },
    tags: ["bajo eléctrico", "ibanez", "moderno", "rock", "metal"],
    createdAt: "2026-03-24T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-ibanez-sr305e",
    slug: "ibanez-sr305e",
    sku: "IBA-SR305E",
    name: "Ibanez SR305E",
    brandId: "brand-ibanez",
    categorySlug: "bajos",
    subcategorySlug: "5-mas-cuerdas",
    shortDescription:
      "Bajo de 5 cuerdas con registro extendido, pastillas dual coil y electrónica activa versátil.",
    description:
      "El SR305E añade una cuerda grave al formato SR sin sacrificar comodidad. Es ideal para bajistas que necesitan mayor rango para rock progresivo, funk o música cristiana contemporánea, con un preamplificador activo fácil de ajustar.",
    images: productImages("Ibanez-SR305E-frente.png", "Ibanez-SR305E-atras.png"),
    hoverImage: "/images/products/Ibanez-SR305E-atras.png",
    variants: [
      {
        id: "var-sr305e-black",
        sku: "IBA-SR305E-BK",
        label: "Black",
        color: { name: "Negro", hex: "#111111" },
        images: productImages("Ibanez-SR305E-frente.png", "Ibanez-SR305E-atras.png"),
        price: 2_789_000,
        stock: 5,
      },
    ],
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Caoba" },
          { label: "Mástil", value: "Jatoba, perfil SR5" },
          { label: "Diapasón", value: "Jatoba" },
          { label: "Escala", value: "34 pulgadas" },
        ],
      },
      {
        title: "Electrónica",
        rows: [
          { label: "Pastillas", value: "PowerSpan dual coil" },
          { label: "Preamplificador", value: "Ibanez Custom 3 bandas" },
          { label: "Selector", value: "3 vías" },
          { label: "Cuerdas", value: "5 cuerdas" },
        ],
      },
    ],
    filterAttributes: { strings: 5, pickups: "hh", colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Bajo Ibanez SR305E",
      "Funda acolchada Ibanez",
      "Cable instrumental de 3 m",
      "Manual del propietario",
    ],
    crossSellIds: [CABLE, STRINGS, BAG],
    model3dUrl: "/models/bajo.glb",
    meshColorVariants: { negro: "#111111" },
    demoAudio: {
      cleanUrl: "/audio/demo/ibanez-sr305e-clean.mp3",
      effectsUrl: "/audio/demo/ibanez-sr305e-fx.mp3",
      durationSec: 35,
    },
    tags: ["bajo eléctrico", "5 cuerdas", "ibanez", "progresivo"],
    createdAt: "2026-04-02T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-fender-cb-60sce",
    slug: "fender-cb-60sce",
    sku: "FEN-CB60SCE",
    name: "Fender CB-60SCE Acoustic Bass",
    brandId: "brand-fender",
    categorySlug: "bajos",
    subcategorySlug: "acusticos",
    shortDescription:
      "Bajo acústico con corte cutaway y electrónica Fishman para tocar sin amplificador en cualquier lugar.",
    description:
      "El CB-60SCE ofrece el cuerpo compacto de un bajo acústico con la comodidad de una escala corta y la practicidad de una pastilla piezo con preamplificador Fishman. Perfecto para ensayos acústicos, iglesias y presentaciones íntimas.",
    images: productImages(
      "Fender-CB-60SCE-Acoustic-Bass-frente.png",
      "Fender-CB-60SCE-Acoustic-Bass-atras.png",
    ),
    hoverImage: "/images/products/Fender-CB-60SCE-Acoustic-Bass-atras.png",
    variants: [
      {
        id: "var-cb60sce-natural",
        sku: "FEN-CB60SCE-NAT",
        label: "Natural",
        color: { name: "Natural", hex: "#C89B6A" },
        images: productImages(
          "Fender-CB-60SCE-Acoustic-Bass-frente.png",
          "Fender-CB-60SCE-Acoustic-Bass-atras.png",
        ),
        price: 2_209_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Cuerpo",
        rows: [
          { label: "Tapa", value: "Abeto" },
          { label: "Fondo y laterales", value: "Caoba" },
          { label: "Forma", value: "Concert cutaway" },
          { label: "Escala", value: "32 pulgadas" },
        ],
      },
      {
        title: "Electrónica",
        rows: [
          { label: "Preamplificador", value: "Fishman" },
          { label: "Pastilla", value: "Piezo" },
          { label: "Controles", value: "Volumen, tono y fase" },
          { label: "Afinador", value: "Integrado" },
        ],
      },
    ],
    filterAttributes: { strings: 4, pickups: "piezo", colorFamily: ["Natural"] },
    whatsInTheBox: [
      "Bajo acústico Fender CB-60SCE",
      "Funda acolchada Fender",
      "Cable instrumental de 3 m",
      "Manual del propietario",
    ],
    crossSellIds: [CABLE, STRINGS, BAG],
    model3dUrl: "/models/bajo.glb",
    meshColorVariants: { natural: "#C89B6A" },
    // Bajo acústico natural: conserva la veta de madera en lugar de pintar el cuerpo.
    model3dConfig: { paintNodes: [], roughness: 0.62, metalness: 0.02 },
    demoAudio: {
      cleanUrl: "/audio/demo/fender-cb-60sce-clean.mp3",
      effectsUrl: "/audio/demo/fender-cb-60sce-fx.mp3",
      durationSec: 37,
    },
    tags: ["bajo acústico", "fender", "unplugged", "iglesia"],
    createdAt: "2026-04-10T15:00:00.000Z",
  }),
];
