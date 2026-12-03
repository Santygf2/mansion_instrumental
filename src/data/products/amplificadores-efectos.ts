// FASE 1B: amplificadores combos, cabezal, pedales y multiefectos.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const STRAT = "prod-fender-player-ii-strat";
const CABLE = "prod-fender-cable-3m";
const DS1 = "prod-boss-ds-1";
const BD2 = "prod-boss-bd-2";
const TS9 = "prod-ibanez-ts9";

export const amplificadoresEfectos: Product[] = [
  defineProduct({
    id: "prod-fender-frontman-10g",
    slug: "fender-frontman-10g",
    sku: "FEN-FM10G",
    name: "Fender Frontman 10G",
    brandId: "brand-fender",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "combos",
    shortDescription:
      "Combo de práctica de 10 vatios con sonido Fender y entrada para auriculares.",
    description:
      "El Frontman 10G es un amplificador compacto ideal para estudiar en casa o ensayar sin molestar. Ofrece dos canales con overdrive, control de ganancia y salida de auriculares para practicar de noche.",
    images: productImages("Fender-Frontman-10G-frente.png"),
    variants: [
      {
        id: "var-frontman-10g",
        sku: "FEN-FM10G-STD",
        label: "Estándar",
        price: 449_000,
        stock: 14,
      },
    ],
    specs: [
      {
        title: "Potencia y sonido",
        rows: [
          { label: "Potencia", value: "10 W" },
          { label: "Altavoz", value: "6 pulgadas" },
          { label: "Canales", value: "Clean y overdrive" },
          { label: "Controles", value: "Ganancia, volumen, EQ" },
        ],
      },
      {
        title: "Conexiones",
        rows: [
          { label: "Entrada", value: "Jack 1/4 pulgada" },
          { label: "Auriculares", value: "Salida 1/8 pulgada" },
          { label: "Alimentación", value: "110-240 V" },
          { label: "Dimensiones", value: "31 x 34 x 18 cm" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Amplificador Fender Frontman 10G",
      "Cable de alimentación",
      "Manual del propietario",
    ],
    crossSellIds: [STRAT, CABLE, DS1],
    model3dUrl: "/models/amplificador.glb",
    tags: ["amplificador", "práctica", "principiante", "fender"],
    createdAt: "2026-04-16T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-boss-katana-50-mk2",
    slug: "boss-katana-50-mkii",
    sku: "BOSS-KTN50MK2",
    name: "Boss Katana-50 MkII",
    brandId: "brand-boss",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "combos",
    shortDescription:
      "Combo de 50 vatios con cinco voicings, efectos integrados y conectividad USB para grabar.",
    description:
      "El Katana-50 MkII es un amplificador versátil que combina sonidos clean, crunch y lead con efectos Boss a bordo. Su conexión USB y el software Boss Tone Studio permiten editar presets y grabar directamente al computador.",
    images: productImages(
      "Boss-Katana-50-MkII-frente.png",
      "Boss-Katana-50-MkII-arriba.png",
      "Boss-Katana-50-MkII-atras.png",
    ),
    hoverImage: "/images/products/Boss-Katana-50-MkII-arriba.png",
    variants: [
      {
        id: "var-katana-50-mk2",
        sku: "BOSS-KTN50MK2-STD",
        label: "Estándar",
        price: 1_629_000,
        compareAtPrice: 1_829_000,
        stock: 8,
      },
    ],
    compareAtPrice: 1_829_000,
    specs: [
      {
        title: "Potencia y sonido",
        rows: [
          { label: "Potencia", value: "50 W" },
          { label: "Altavoz", value: "12 pulgadas" },
          { label: "Voicings", value: "5 (acoustic a brown)" },
          { label: "Efectos", value: "Booster, delay, reverb" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "USB", value: "Grabación y edición" },
          { label: "Auriculares", value: "Salida estéreo" },
          { label: "Entrada auxiliar", value: "Jack 1/8 pulgada" },
          { label: "Software", value: "Boss Tone Studio" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Amplificador Boss Katana-50 MkII",
      "Cable de alimentación",
      "Guía de inicio rápido",
    ],
    crossSellIds: [STRAT, DS1, CABLE],
    demoAudio: {
      cleanUrl: "/audio/demo/boss-katana-50-mkii-clean.mp3",
      effectsUrl: "/audio/demo/boss-katana-50-mkii-fx.mp3",
      durationSec: 40,
    },
    model3dUrl: "/models/amplificador.glb",
    tags: ["amplificador", "boss", "combos", "grabación", "versátil"],
    createdAt: "2026-04-22T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-blackstar-ht-5rh",
    slug: "blackstar-ht-5rh",
    sku: "BST-HTRH5",
    name: "Blackstar HT-5RH",
    brandId: "brand-blackstar",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "cabezales",
    shortDescription:
      "Cabezal de válvulas de 5 vatios con sonido británico y potencia reducida para estudio.",
    description:
      "El HT-5RH ofrece el carácter cálido de un amplificador a válvulas en un formato compacto. Con canales clean y overdrive, emulación de salida y entrada para efectos, es ideal para grabar en casa sin sacrificar tono.",
    images: productImages("Blackstar-HT-5RH-frente.png", "Blackstar-HT-5RH-atras.png"),
    hoverImage: "/images/products/Blackstar-HT-5RH-atras.png",
    variants: [
      {
        id: "var-ht5rh-head",
        sku: "BST-HTRH5-STD",
        label: "Cabezal",
        price: 2_299_000,
        stock: 5,
      },
    ],
    specs: [
      {
        title: "Potencia y válvulas",
        rows: [
          { label: "Potencia", value: "5 W" },
          { label: "Válvulas de potencia", value: "1x 12BH7" },
          { label: "Válvulas de preamp", value: "2x ECC83" },
          { label: "Canales", value: "Clean y overdrive" },
        ],
      },
      {
        title: "Conexiones",
        rows: [
          { label: "Salida de parlante", value: "8 y 16 ohmios" },
          { label: "Loop de efectos", value: "Send y return" },
          { label: "Salida emulada", value: "Jack 1/4 pulgada" },
          { label: "Dimensiones", value: "40 x 22 x 21 cm" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Cabezal Blackstar HT-5RH",
      "Cable de alimentación",
      "Manual del propietario",
    ],
    crossSellIds: [CABLE, DS1, BD2],
    model3dUrl: "/models/amplificador.glb",
    demoAudio: {
      cleanUrl: "/audio/demo/blackstar-ht-5rh-clean.mp3",
      effectsUrl: "/audio/demo/blackstar-ht-5rh-fx.mp3",
      durationSec: 41,
    },
    tags: ["amplificador", "cabezal", "válvulas", "estudio", "blackstar"],
    createdAt: "2026-05-03T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-boss-ds-1",
    slug: "boss-ds-1",
    sku: "BOSS-DS1",
    name: "Boss DS-1 Distortion",
    brandId: "brand-boss",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "pedales",
    shortDescription:
      "El pedal de distorsión más vendido de Boss: carácter nítido, sustain largo y tres controles simples.",
    description:
      "El DS-1 lleva décadas en pedalboards de todo el mundo por una razón: entrega una distorsión definida y agresiva sin perder la dinámica de la guitarra. Sus controles Level, Tone y Dist permiten desde un crunch suave hasta un lead con sustain para solos.",
    images: productImages("Boss-DS-1-Distortion-frente.png", "Boss-DS-1-Distortion-arriba.png"),
    hoverImage: "/images/products/Boss-DS-1-Distortion-arriba.png",
    variants: [
      {
        id: "var-ds1-estandar",
        sku: "BOSS-DS1-STD",
        label: "Estándar",
        price: 319_000,
        compareAtPrice: 359_000,
        stock: 12,
      },
    ],
    compareAtPrice: 359_000,
    specs: [
      {
        title: "Sonido",
        rows: [
          { label: "Tipo", value: "Distorsión analógica" },
          { label: "Controles", value: "Level, Tone, Dist" },
          { label: "Bypass", value: "Buffered" },
          { label: "Nivel de salida", value: "Ajustable" },
        ],
      },
      {
        title: "Conexiones y alimentación",
        rows: [
          { label: "Entrada", value: "Jack 1/4 pulgada" },
          { label: "Salida", value: "Jack 1/4 pulgada" },
          { label: "Batería", value: "9 V incluida" },
          { label: "Consumo", value: "4 mA" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Naranja"] },
    whatsInTheBox: [
      "Pedal Boss DS-1 Distortion",
      "Batería de 9 V",
      "Guía de inicio rápido",
      "Sticker Boss",
    ],
    crossSellIds: [STRAT, CABLE, BD2, TS9],
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#e46a1b",
      roughness: 0.36,
      metalness: 0.24,
    },
    demoAudio: {
      cleanUrl: "/audio/demo/boss-ds-1-clean.mp3",
      effectsUrl: "/audio/demo/boss-ds-1-fx.mp3",
      durationSec: 38,
    },
    tags: ["pedal", "distorsión", "boss", "pedalboard", "rock"],
    createdAt: "2026-05-08T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-boss-bd-2",
    slug: "boss-bd-2-blues-driver",
    sku: "BOSS-BD2",
    name: "Boss BD-2 Blues Driver",
    brandId: "brand-boss",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "pedales",
    shortDescription:
      "Overdrive dinámico que responde al toque y va del blues limpio al crunch cálido.",
    description:
      "El BD-2 Blues Driver es un overdrive sensible a la dinámica de la púa y al volumen de la guitarra. Es una excelente base para blues, rock suave y como siempre encendido para dar cuerpo al amplificador.",
    images: productImages("Boss-BD-2-Blues-Driver-frente.png", "Boss-BD-2-Blues-Driver-arriba.png"),
    hoverImage: "/images/products/Boss-BD-2-Blues-Driver-arriba.png",
    variants: [
      {
        id: "var-bd2-estandar",
        sku: "BOSS-BD2-STD",
        label: "Estándar",
        price: 679_000,
        stock: 10,
      },
    ],
    specs: [
      {
        title: "Sonido",
        rows: [
          { label: "Tipo", value: "Overdrive analógico" },
          { label: "Controles", value: "Level, Tone, Gain" },
          { label: "Bypass", value: "Buffered" },
          { label: "Respuesta", value: "Dinámica al toque" },
        ],
      },
      {
        title: "Conexiones y alimentación",
        rows: [
          { label: "Entrada", value: "Jack 1/4 pulgada" },
          { label: "Salida", value: "Jack 1/4 pulgada" },
          { label: "Batería", value: "9 V incluida" },
          { label: "Consumo", value: "13 mA" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Azul"] },
    whatsInTheBox: [
      "Pedal Boss BD-2 Blues Driver",
      "Batería de 9 V",
      "Guía de inicio rápido",
      "Sticker Boss",
    ],
    crossSellIds: [DS1, TS9, CABLE, STRAT],
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#2f6fb2",
      roughness: 0.36,
      metalness: 0.24,
    },
    demoAudio: {
      cleanUrl: "/audio/demo/boss-bd-2-blues-driver-clean.mp3",
      effectsUrl: "/audio/demo/boss-bd-2-blues-driver-fx.mp3",
      durationSec: 32,
    },
    tags: ["pedal", "overdrive", "blues", "boss", "pedalboard"],
    createdAt: "2026-05-12T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-ibanez-ts9",
    slug: "ibanez-ts9-tube-screamer",
    sku: "IBA-TS9",
    name: "Ibanez TS9 Tube Screamer",
    brandId: "brand-ibanez",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "pedales",
    shortDescription:
      "El overdrive verde que definió el sonido de miles de guitarristas: medios cálidos y compresión musical.",
    description:
      "El TS9 Tube Screamer es un clásico para empujar amplificadores y dar foco a los solos. Su mezcla de overdrive suave y realce de medios lo convierte en un pedal indispensable en blues, rock y pop.",
    images: productImages("Ibanez-TS9-Tube-Screamer-frente.png", "Ibanez-TS9-Tube-Screamer-arriba.png"),
    hoverImage: "/images/products/Ibanez-TS9-Tube-Screamer-arriba.png",
    variants: [
      {
        id: "var-ts9-estandar",
        sku: "IBA-TS9-STD",
        label: "Estándar",
        price: 779_000,
        stock: 3,
      },
    ],
    specs: [
      {
        title: "Sonido",
        rows: [
          { label: "Tipo", value: "Overdrive analógico" },
          { label: "Controles", value: "Drive, Tone, Level" },
          { label: "Bypass", value: "True bypass" },
          { label: "Carácter", value: "Medios cálidos" },
        ],
      },
      {
        title: "Conexiones y alimentación",
        rows: [
          { label: "Entrada", value: "Jack 1/4 pulgada" },
          { label: "Salida", value: "Jack 1/4 pulgada" },
          { label: "Batería", value: "9 V (no incluida)" },
          { label: "Consumo", value: "6 mA" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Verde"] },
    whatsInTheBox: [
      "Pedal Ibanez TS9 Tube Screamer",
      "Guía de inicio rápido",
      "Sticker Ibanez",
    ],
    crossSellIds: [DS1, BD2, CABLE, STRAT],
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#2e7d4f",
      roughness: 0.36,
      metalness: 0.24,
    },
    demoAudio: {
      cleanUrl: "/audio/demo/ibanez-ts9-tube-screamer-clean.mp3",
      effectsUrl: "/audio/demo/ibanez-ts9-tube-screamer-fx.mp3",
      durationSec: 30,
    },
    tags: ["pedal", "overdrive", "ibanez", "pedalboard", "clásico"],
    createdAt: "2026-05-16T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-boss-gt-1",
    slug: "boss-gt-1",
    sku: "BOSS-GT1",
    name: "Boss GT-1 Guitar Effects Processor",
    brandId: "brand-boss",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "multiefectos",
    shortDescription:
      "Multiefectos compacto con más de 100 efectos, simulaciones de amplificador y batería de larga duración.",
    description:
      "El GT-1 reúne lo mejor de los procesadores Boss en un pedal compacto. Ofrece cadenas de efectos configurables, simulaciones de amplificadores reconocidas y conectividad USB para editar presets desde el computador.",
    images: productImages(
      "Boss-GT-1-Guitar-Effects-Processor-arriba.png",
      "Boss-GT-1-Guitar-Effects-Processor-atras.png",
    ),
    hoverImage: "/images/products/Boss-GT-1-Guitar-Effects-Processor-atras.png",
    variants: [
      {
        id: "var-gt1-estandar",
        sku: "BOSS-GT1-STD",
        label: "Estándar",
        price: 1_449_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Procesamiento",
        rows: [
          { label: "Efectos", value: "Más de 100" },
          { label: "Simulaciones", value: "Amplificadores y cajas" },
          { label: "Presets", value: "99 de usuario" },
          { label: "Looper", value: "Hasta 32 segundos" },
        ],
      },
      {
        title: "Conectividad",
        rows: [
          { label: "USB", value: "Edición y audio" },
          { label: "Salida", value: "Estéreo 1/4 pulgada" },
          { label: "Auriculares", value: "Salida 1/8 pulgada" },
          { label: "Alimentación", value: "4 pilas AA o adaptador" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Procesador Boss GT-1",
      "Adaptador de corriente",
      "Guía de inicio rápido",
      "Sticker Boss",
    ],
    crossSellIds: [DS1, BD2, CABLE],
    model3dUrl: "/models/pedal_fuzz.glb",
    model3dConfig: {
      paintNodes: ["Object_2"],
      preserveTexture: true,
      defaultColor: "#1b1d21",
      roughness: 0.42,
      metalness: 0.2,
    },
    demoAudio: {
      cleanUrl: "/audio/demo/boss-gt-1-clean.mp3",
      effectsUrl: "/audio/demo/boss-gt-1-fx.mp3",
      durationSec: 44,
    },
    tags: ["multiefectos", "boss", "pedalboard", "grabación", "versátil"],
    createdAt: "2026-05-20T15:00:00.000Z",
  }),
];
