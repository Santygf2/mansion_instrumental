// FASE 1B: interfaces, monitores, micrófonos y controladores MIDI.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const SCARLETT = "prod-focusrite-scarlett-2i2-gen4";
const UMC22 = "prod-behringer-umc22";
const HS5 = "prod-yamaha-hs5";
const SM58 = "prod-shure-sm58";
const AT2020 = "prod-audio-technica-at2020";
const MODEL_D = "prod-behringer-model-d";
const CABLE = "prod-fender-cable-3m";

export const estudioGrabacion: Product[] = [
  defineProduct({
    id: SCARLETT,
    slug: "focusrite-scarlett-2i2-4th-gen",
    sku: "FOC-SCAR2I2G4",
    name: "Focusrite Scarlett 2i2 4th Gen",
    brandId: "brand-focusrite",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "interfaces",
    shortDescription:
      "Interfaz de audio USB-C de 2 entradas y 2 salidas, con preamplificadores de alta ganancia.",
    description:
      "La Scarlett 2i2 de cuarta generación es la interfaz de referencia para home studio. Ofrece dos preamplificadores transparentes, conversión de 24 bits y conectividad USB-C, además de controles de monitoreo intuitivos para grabar voz e instrumentos.",
    images: productImages(
      "Focusrite-Scarlett-2i2-4th-Gen-frente.webp",
      "Focusrite-Scarlett-2i2-4th-Gen-atras.png",
    ),
    hoverImage: "/images/products/Focusrite-Scarlett-2i2-4th-Gen-atras.png",
    variants: [
      {
        id: "var-scarlett-2i2",
        sku: "FOC-SCAR2I2G4-STD",
        label: "Estándar",
        price: 1_199_000,
        compareAtPrice: 1_349_000,
        stock: 9,
      },
    ],
    compareAtPrice: 1_349_000,
    specs: [
      {
        title: "Audio",
        rows: [
          { label: "Entradas", value: "2 combo XLR/TRS" },
          { label: "Salidas", value: "2 TRS balanceadas" },
          { label: "Conversión", value: "24 bits / 192 kHz" },
          { label: "Preamps", value: "2 con 69 dB de ganancia" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "Conexión", value: "USB-C" },
          { label: "Phantom power", value: "48 V conmutable" },
          { label: "Monitoreo", value: "Directo y auriculares" },
          { label: "Software", value: "Ableton Live Lite incluido" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Rojo"] },
    whatsInTheBox: [
      "Interfaz Focusrite Scarlett 2i2 4th Gen",
      "Cable USB-C",
      "Licencia de Ableton Live Lite",
      "Guía de inicio rápido",
    ],
    crossSellIds: [AT2020, HS5, SM58, CABLE],
    demoAudio: {
      cleanUrl: "/audio/demo/focusrite-scarlett-2i2-4th-gen-clean.mp3",
      effectsUrl: "/audio/demo/focusrite-scarlett-2i2-4th-gen-fx.mp3",
      durationSec: 28,
    },
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#b7322b",
      roughness: 0.34,
      metalness: 0.3,
    },
    tags: ["interfaz de audio", "home-studio", "focusrite", "grabación", "usb-c"],
    createdAt: "2026-05-22T15:00:00.000Z",
  }),
  defineProduct({
    id: UMC22,
    slug: "behringer-umc22",
    sku: "BEH-UMC22",
    name: "Behringer UMC22",
    brandId: "brand-behringer",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "interfaces",
    shortDescription:
      "Interfaz USB asequible de 2 entradas con preamplificador MIDAS y phantom power.",
    description:
      "La UMC22 es una puerta de entrada al home studio por su precio y su preamplificador MIDAS de calidad. Graba voz e instrumentos con una interfaz sencilla que incluye salida de auriculares y monitoreo directo.",
    images: productImages("Behringer-UMC22-frente.png", "Behringer-UMC22-atras.png"),
    hoverImage: "/images/products/Behringer-UMC22-atras.png",
    variants: [
      {
        id: "var-umc22",
        sku: "BEH-UMC22-STD",
        label: "Estándar",
        price: 399_000,
        compareAtPrice: 449_000,
        stock: 15,
      },
    ],
    compareAtPrice: 449_000,
    specs: [
      {
        title: "Audio",
        rows: [
          { label: "Entradas", value: "1 XLR + 1 combo XLR/TRS" },
          { label: "Salidas", value: "2 TRS y auriculares" },
          { label: "Resolución", value: "24 bits / 48 kHz" },
          { label: "Preamplificador", value: "MIDAS" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "Conexión", value: "USB" },
          { label: "Phantom power", value: "48 V" },
          { label: "Monitoreo", value: "Directo" },
          { label: "Software", value: "Descarga de plugins" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Interfaz Behringer UMC22",
      "Cable USB",
      "Guía de inicio rápido",
    ],
    crossSellIds: [AT2020, SM58, CABLE, HS5],
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#2b2d31",
      roughness: 0.4,
      metalness: 0.26,
    },
    tags: ["interfaz de audio", "home-studio", "behringer", "económica"],
    createdAt: "2026-05-24T15:00:00.000Z",
  }),
  defineProduct({
    id: HS5,
    slug: "yamaha-hs5",
    sku: "YAM-HS5",
    name: "Yamaha HS5 Monitor de Estudio",
    brandId: "brand-yamaha",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "monitores",
    shortDescription:
      "Monitor activo de 5 pulgadas con respuesta plana y sonido de referencia para mezcla.",
    description:
      "El HS5 es un monitor de estudio conocido por su respuesta neutral y su capacidad para revelar detalles. Su woofer de 5 pulgadas y tweeter de domo lo hacen ideal para mezclar en espacios pequeños con resultados confiables.",
    images: productImages("Yamaha-HS5-Monitor-de-Estudio-frente.png"),
    variants: [
      {
        id: "var-hs5-single",
        sku: "YAM-HS5-STD",
        label: "Unidad",
        price: 1_499_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Audio",
        rows: [
          { label: "Woofer", value: "5 pulgadas" },
          { label: "Tweeter", value: "1 pulgada con domo" },
          { label: "Respuesta", value: "54 Hz – 30 kHz" },
          { label: "Potencia", value: "70 W biamplificado" },
        ],
      },
      {
        title: "Conexiones",
        rows: [
          { label: "Entrada XLR", value: "Balanceada" },
          { label: "Entrada TRS", value: "Balanceada 1/4 pulgada" },
          { label: "Controles", value: "Volumen y room control" },
          { label: "Alimentación", value: "110-240 V" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Monitor Yamaha HS5",
      "Cable de alimentación",
      "Manual del propietario",
    ],
    crossSellIds: [SCARLETT, UMC22, AT2020, CABLE],
    demoAudio: {
      cleanUrl: "/audio/demo/yamaha-hs5-clean.mp3",
      effectsUrl: "/audio/demo/yamaha-hs5-fx.mp3",
      durationSec: 27,
    },
    tags: ["monitor", "home-studio", "yamaha", "mezcla", "profesional"],
    createdAt: "2026-05-26T15:00:00.000Z",
  }),
  defineProduct({
    id: SM58,
    slug: "shure-sm58",
    sku: "SHU-SM58",
    name: "Shure SM58",
    brandId: "brand-shure",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "microfonos",
    shortDescription:
      "El micrófono dinámico vocal más usado del mundo, resistente y con patrón cardioide.",
    description:
      "El SM58 es un estándar en escenarios y estudios por su robustez y su capacidad para captar voces con claridad. Su patrón cardioide reduce el feedback y su construcción aguanta giras y ensayos sin problemas.",
    images: productImages("Shure-SM58.png", "Shure-SM58-zoom.png"),
    hoverImage: "/images/products/Shure-SM58-zoom.png",
    variants: [
      {
        id: "var-sm58",
        sku: "SHU-SM58-STD",
        label: "Estándar",
        price: 699_000,
        stock: 20,
      },
    ],
    specs: [
      {
        title: "Cápsula",
        rows: [
          { label: "Tipo", value: "Dinámico" },
          { label: "Patrón", value: "Cardioide" },
          { label: "Respuesta", value: "50 Hz – 15 kHz" },
          { label: "Impedancia", value: "150 ohmios" },
        ],
      },
      {
        title: "Físico",
        rows: [
          { label: "Conector", value: "XLR" },
          { label: "Peso", value: "298 g" },
          { label: "Soporte", value: "Clip incluido" },
          { label: "Estuche", value: "Bolsa de transporte" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Gris"] },
    whatsInTheBox: [
      "Micrófono Shure SM58",
      "Clip para soporte",
      "Bolsa de transporte",
      "Guía del usuario",
    ],
    crossSellIds: [SCARLETT, UMC22, CABLE, AT2020],
    tags: ["micrófono", "dinámico", "voz", "shure", "directo"],
    createdAt: "2026-05-28T15:00:00.000Z",
  }),
  defineProduct({
    id: AT2020,
    slug: "audio-technica-at2020",
    sku: "AT-AT2020",
    name: "Audio-Technica AT2020",
    brandId: "brand-audio-technica",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "microfonos",
    shortDescription:
      "Micrófono condensador cardioide de estudio con sonido detallado y precio accesible.",
    description:
      "El AT2020 es un condensador de gran diafragma muy popular para grabación de voz e instrumentos acústicos. Su respuesta detallada y su patrón cardioide lo convierten en una excelente primera opción para home studio.",
    images: productImages("Audio-Technica-AT2020.svg"),
    variants: [
      {
        id: "var-at2020",
        sku: "AT-AT2020-STD",
        label: "Estándar",
        price: 549_000,
        compareAtPrice: 599_000,
        stock: 10,
      },
    ],
    compareAtPrice: 599_000,
    specs: [
      {
        title: "Cápsula",
        rows: [
          { label: "Tipo", value: "Condensador" },
          { label: "Patrón", value: "Cardioide" },
          { label: "Respuesta", value: "20 Hz – 20 kHz" },
          { label: "Sensibilidad", value: "-37 dB" },
        ],
      },
      {
        title: "Físico",
        rows: [
          { label: "Conector", value: "XLR" },
          { label: "Alimentación", value: "48 V phantom" },
          { label: "Soporte", value: "Montura de araña" },
          { label: "Estuche", value: "Bolsa acolchada" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Micrófono Audio-Technica AT2020",
      "Montura de araña",
      "Bolsa acolchada",
      "Guía del usuario",
    ],
    crossSellIds: [SCARLETT, UMC22, CABLE, SM58],
    tags: ["micrófono", "condensador", "estudio", "home-studio", "audio-technica"],
    createdAt: "2026-05-30T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-akai-mpk-mini-mk3",
    slug: "akai-mpk-mini-mk3",
    sku: "AKA-MPKMINI3",
    name: "Akai MPK Mini MK3",
    brandId: "brand-akai",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "controladores-midi",
    shortDescription:
      "Controlador MIDI compacto con 25 teclas, 8 pads y 8 perillas para producción en cualquier lugar.",
    description:
      "El MPK Mini MK3 reúne teclas sensibles a la velocidad, pads retroiluminados y perillas asignables en un formato portátil. Incluye software de producción y es ideal para beatmakers y productores que trabajan fuera del estudio.",
    images: productImages("Akai-MPK-Mini-MK3-arriba.png", "Akai-MPK-Mini-MK3-atras.png"),
    hoverImage: "/images/products/Akai-MPK-Mini-MK3-atras.png",
    variants: [
      {
        id: "var-mpk-mini",
        sku: "AKA-MPKMINI3-STD",
        label: "Estándar",
        price: 749_000,
        stock: 7,
      },
    ],
    specs: [
      {
        title: "Controles",
        rows: [
          { label: "Teclas", value: "25 mini sensibles a velocidad" },
          { label: "Pads", value: "8 retroiluminados" },
          { label: "Perillas", value: "8 asignables" },
          { label: "Joystick", value: "Control de pitch y mod" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "Conexión", value: "USB-C" },
          { label: "MIDI", value: "Clase compliant" },
          { label: "Arpegiador", value: "Integrado" },
          { label: "Software", value: "MPC Beats y plugins" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Controlador Akai MPK Mini MK3",
      "Cable USB-C",
      "Licencia de MPC Beats",
      "Guía de inicio rápido",
    ],
    crossSellIds: [MODEL_D, CABLE, SCARLETT],
    model3dUrl: "/models/teclado.glb",
    demoAudio: {
      cleanUrl: "/audio/demo/akai-mpk-mini-mk3-clean.mp3",
      effectsUrl: "/audio/demo/akai-mpk-mini-mk3-fx.mp3",
      durationSec: 26,
    },
    tags: ["controlador midi", "producción", "akai", "beatmaking", "portátil"],
    createdAt: "2026-06-02T15:00:00.000Z",
  }),
];
