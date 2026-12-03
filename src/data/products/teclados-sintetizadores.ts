// FASE 1B: pianos digitales, sintetizador y workstation.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const KEYBOARD_STAND = "prod-yamaha-keyboard-stand";
const CABLE = "prod-fender-cable-3m";
const AKAI = "prod-akai-mpk-mini-mk3";
const MODEL_D = "prod-behringer-model-d";

export const tecladosSintetizadores: Product[] = [
  defineProduct({
    id: "prod-yamaha-p45",
    slug: "yamaha-p45",
    sku: "YAM-P45",
    name: "Yamaha P-45 Piano Digital",
    brandId: "brand-yamaha",
    categorySlug: "teclados-sintetizadores",
    subcategorySlug: "pianos-digitales",
    shortDescription:
      "Piano digital de 88 teclas con acción contrapesada y sonido de piano acústico Yamaha.",
    description:
      "El P-45 ofrece la sensación de un piano acústico en un formato compacto y liviano. Su acción GHS y su sonido de piano de cola lo hacen ideal para estudiantes y pianistas que necesitan practicar o presentarse con facilidad.",
    images: productImages("yamaha-p45-arriba.png", "yamaha-p45-atras.png"),
    hoverImage: "/images/products/yamaha-p45-atras.png",
    variants: [
      {
        id: "var-p45",
        sku: "YAM-P45-STD",
        label: "Negro",
        color: { name: "Negro", hex: "#111111" },
        images: productImages("yamaha-p45-arriba.png", "yamaha-p45-atras.png"),
        price: 2_499_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Teclado y sonido",
        rows: [
          { label: "Teclas", value: "88 con acción GHS" },
          { label: "Polifonía", value: "64 voces" },
          { label: "Sonidos", value: "10 voces" },
          { label: "Efectos", value: "Reverb y coro" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "MIDI", value: "USB to host" },
          { label: "Auriculares", value: "2 salidas" },
          { label: "Pedal", value: "Entrada de sustain" },
          { label: "Peso", value: "11,5 kg" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Piano digital Yamaha P-45",
      "Pedal de sustain",
      "Fuente de alimentación",
      "Manual del propietario",
    ],
    crossSellIds: [KEYBOARD_STAND, CABLE, AKAI],
    model3dUrl: "/models/teclado.glb",
    meshColorVariants: { negro: "#111111" },
    tags: ["piano digital", "yamaha", "88 teclas", "principiante", "estudio"],
    createdAt: "2026-04-12T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-casio-cdp-s160",
    slug: "casio-cdp-s160",
    sku: "CAS-CDPS160",
    name: "Casio CDP-S160 Piano Digital",
    brandId: "brand-casio",
    categorySlug: "teclados-sintetizadores",
    subcategorySlug: "pianos-digitales",
    shortDescription:
      "Piano digital portátil de 88 teclas con acción escalada y sonidos Casio AiR.",
    description:
      "El CDP-S160 es un piano digital delgado y liviano, pensado para quienes necesitan moverse entre casa y escenario. Su teclado escalado y su motor de sonido AiR ofrecen una experiencia expresiva a un precio accesible.",
    images: productImages("CDP-S160BK.png", "CDP-S160BK-arriba.png"),
    hoverImage: "/images/products/CDP-S160BK-arriba.png",
    variants: [
      {
        id: "var-cdp-s160",
        sku: "CAS-CDPS160-STD",
        label: "Negro",
        color: { name: "Negro", hex: "#111111" },
        images: productImages("CDP-S160BK.png", "CDP-S160BK-arriba.png"),
        price: 2_199_000,
        compareAtPrice: 2_399_000,
        stock: 8,
      },
    ],
    compareAtPrice: 2_399_000,
    specs: [
      {
        title: "Teclado y sonido",
        rows: [
          { label: "Teclas", value: "88 escaladas" },
          { label: "Polifonía", value: "64 voces" },
          { label: "Sonidos", value: "10" },
          { label: "Efectos", value: "Reverb y chorus" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "MIDI", value: "USB" },
          { label: "Auriculares", value: "Salida estéreo" },
          { label: "Pedal", value: "Entrada de sustain" },
          { label: "Peso", value: "10,5 kg" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Piano digital Casio CDP-S160",
      "Pedal de sustain",
      "Fuente de alimentación",
      "Manual del propietario",
    ],
    crossSellIds: [KEYBOARD_STAND, CABLE],
    model3dUrl: "/models/teclado.glb",
    meshColorVariants: { negro: "#111111" },
    tags: ["piano digital", "casio", "88 teclas", "portátil", "oferta"],
    createdAt: "2026-04-20T15:00:00.000Z",
  }),
  defineProduct({ 
    id: MODEL_D,
    slug: "behringer-model-d",
    sku: "BEH-MODELD",
    name: "Behringer Model D Sintetizador Analógico",
    brandId: "brand-behringer",
    categorySlug: "teclados-sintetizadores",
    subcategorySlug: "sintetizadores",
    shortDescription:
      "Sintetizador analógico monofónico con tres osciladores y filtro ladder inspirado en un clásico.",
    description:
      "El Model D trae el carácter cálido de los sintetizadores analógicos clásicos en un formato Eurorack. Sus tres osciladores, el filtro ladder y los dos generadores de envolvente permiten crear bajos, leads y texturas con mucha personalidad.",
    images: productImages("behringer-model-d-arriba.png", "behringer-model-d-atras.png"),
    hoverImage: "/images/products/behringer-model-d-atras.png",
    variants: [
      {
        id: "var-model-d",
        sku: "BEH-MODELD-STD",
        label: "Estándar",
        price: 1_499_000,
        stock: 5,
      },
    ],
    specs: [
      {
        title: "Síntesis",
        rows: [
          { label: "Osciladores", value: "3 analógicos" },
          { label: "Filtro", value: "Ladder 24 dB" },
          { label: "Envolventes", value: "2 ADSR" },
          { label: "LFO", value: "1 con múltiples formas" },
        ],
      },
      {
        title: "Conexiones",
        rows: [
          { label: "Salida", value: "Jack 1/4 pulgada" },
          { label: "MIDI", value: "DIN IN y USB" },
          { label: "CV/Gate", value: "Compatible Eurorack" },
          { label: "Alimentación", value: "Adaptador 12 V incluido" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Sintetizador Behringer Model D",
      "Adaptador de corriente",
      "Cable MIDI",
      "Guía de inicio rápido",
    ],
    crossSellIds: [AKAI, CABLE, KEYBOARD_STAND],
    model3dUrl: "/models/teclado.glb",
    demoAudio: {
      cleanUrl: "/audio/demo/behringer-model-d-clean.mp3",
      effectsUrl: "/audio/demo/behringer-model-d-fx.mp3",
      durationSec: 39,
    },
    tags: ["sintetizador", "analógico", "behringer", "eurorack", "estudio"],
    createdAt: "2026-04-28T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-korg-kross-2-61",
    slug: "korg-kross-2-61",
    sku: "KOR-KROSS2-61",
    name: "Korg Kross 2 61 Workstation",
    brandId: "brand-korg",
    categorySlug: "teclados-sintetizadores",
    subcategorySlug: "workstation",
    shortDescription:
      "Workstation de 61 teclas con más de 1000 sonidos, sampler y secuenciador para producción en vivo.",
    description:
      "La Kross 2 61 reúne sonidos de alta calidad, sampler, secuenciador y efectos en un teclado liviano. Es una workstation versátil para compositores y músicos de directo que necesitan cubrir múltiples sonidos con un solo instrumento.",
    images: productImages(
      "Korg-Kross-2-61-Workstation-arriba.png",
      "Korg-Kross-2-61-Workstation-atras.png",
    ),
    hoverImage: "/images/products/Korg-Kross-2-61-Workstation-atras.png",
    variants: [
      {
        id: "var-kross2",
        sku: "KOR-KROSS2-61-STD",
        label: "61 teclas",
        price: 3_999_000,
        stock: 3,
      },
    ],
    specs: [
      {
        title: "Teclado y sonido",
        rows: [
          { label: "Teclas", value: "61 sensibles a velocidad" },
          { label: "Sonidos", value: "Más de 1000" },
          { label: "Polifonía", value: "128 voces" },
          { label: "Sampler", value: "Integrado con pads" },
        ],
      },
      {
        title: "Producción y conexiones",
        rows: [
          { label: "Secuenciador", value: "16 pistas" },
          { label: "Efectos", value: "2 procesadores" },
          { label: "USB", value: "Audio y MIDI" },
          { label: "Almacenamiento", value: "Tarjeta SD" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Workstation Korg Kross 2 61",
      "Fuente de alimentación",
      "Guía de inicio rápido",
      "Tarjeta SD de demostración",
    ],
    crossSellIds: [KEYBOARD_STAND, CABLE, AKAI],
    model3dUrl: "/models/teclado.glb",
    demoAudio: {
      cleanUrl: "/audio/demo/korg-kross-2-61-clean.mp3",
      effectsUrl: "/audio/demo/korg-kross-2-61-fx.mp3",
      durationSec: 43,
    },
    tags: ["workstation", "korg", "producción", "directo", "profesional"],
    createdAt: "2026-05-06T15:00:00.000Z",
  }),
];
