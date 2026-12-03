// FASE 1B: baterías acústicas, electrónicas y set de platillos.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const ROADSHOW = "prod-pearl-roadshow";
const TD1K = "prod-roland-td-1k";
const ZILDJIAN = "prod-zildjian-s-series-set";
const DTX = "prod-yamaha-dtx402k";

export const bateriasPercusion: Product[] = [
  defineProduct({
    id: ROADSHOW,
    slug: "pearl-roadshow",
    sku: "PEA-RS525",
    name: "Pearl Roadshow 5 piezas",
    brandId: "brand-pearl",
    categorySlug: "baterias-percusion",
    subcategorySlug: "acusticas",
    shortDescription:
      "Batería acústica completa de 5 piezas con herrajes y platillos, lista para empezar a tocar.",
    description:
      "La Pearl Roadshow es una batería acústica pensada para principiantes y estudiantes que necesitan un kit completo y resistente. Incluye cascos de álamo, herrajes de doble refuerzo, banco y platillos para montar y tocar desde el primer día.",
    images: productImages("Pearl-Roadshow-5-piezas-frente.png", "Pearl-Roadshow-5-piezas-atras.png"),
    hoverImage: "/images/products/Pearl-Roadshow-5-piezas-atras.png",
    variants: [
      {
        id: "var-roadshow-standard",
        sku: "PEA-RS525-STD",
        label: "Kit 5 piezas",
        price: 3_209_000,
        stock: 3,
      },
    ],
    specs: [
      {
        title: "Cascos",
        rows: [
          { label: "Material", value: "Álamo" },
          { label: "Bombo", value: "22 pulgadas" },
          { label: "Toms", value: "10, 12 y 16 pulgadas" },
          { label: "Redoblante", value: "14 pulgadas" },
        ],
      },
      {
        title: "Herrajes y platillos",
        rows: [
          { label: "Herrajes", value: "Doble refuerzo" },
          { label: "Pedal de bombo", value: "Incluido" },
          { label: "Hi-hat", value: "14 pulgadas" },
          { label: "Crash y ride", value: "16 y 20 pulgadas" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Batería Pearl Roadshow 5 piezas",
      "Herrajes y pedal de bombo",
      "Set de platillos",
      "Banco y baquetas",
    ],
    crossSellIds: [ZILDJIAN, DTX],
    tags: ["batería acústica", "pearl", "principiante", "kit completo"],
    createdAt: "2026-03-12T15:00:00.000Z",
  }),
  defineProduct({
    id: TD1K,
    slug: "roland-td-1k",
    sku: "ROL-TD1K",
    name: "Roland TD-1K Batería Electrónica",
    brandId: "brand-roland",
    categorySlug: "baterias-percusion",
    subcategorySlug: "electronicas",
    shortDescription:
      "Batería electrónica compacta con módulo TD-1 y pads sensibles para practicar con auriculares.",
    description:
      "La TD-1K ofrece la respuesta y los sonidos de Roland en un kit electrónico accesible. Es perfecta para estudiar en apartamentos, grabar ideas por USB MIDI y tocar con auriculares sin molestar a los vecinos.",
    images: productImages(
      "Roland-TD-1K-Batería-Electrónica-core.png",
      "Roland-TD-1K-Batería-Electrónica.png",
    ),
    hoverImage: "/images/products/Roland-TD-1K-Batería-Electrónica.png",
    variants: [
      {
        id: "var-td1k",
        sku: "ROL-TD1K-STD",
        label: "Kit electrónico",
        price: 2_649_000,
        stock: 5,
      },
    ],
    specs: [
      {
        title: "Kit de batería",
        rows: [
          { label: "Módulo", value: "Roland TD-1" },
          { label: "Redoblante", value: "8 pulgadas" },
          { label: "Toms", value: "6,5 pulgadas" },
          { label: "Bombo y hi-hat", value: "Incluidos" },
        ],
      },
      {
        title: "Sonidos y conectividad",
        rows: [
          { label: "Kits", value: "15 presets" },
          { label: "Sonidos", value: "Más de 100" },
          { label: "Salida", value: "Auriculares estéreo" },
          { label: "USB", value: "MIDI" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Batería electrónica Roland TD-1K",
      "Módulo de sonido TD-1",
      "Cable de alimentación",
      "Baquetas",
    ],
    crossSellIds: [DTX, ZILDJIAN],
    demoAudio: {
      cleanUrl: "/audio/demo/roland-td-1k-clean.mp3",
      effectsUrl: "/audio/demo/roland-td-1k-fx.mp3",
      durationSec: 35,
    },
    tags: ["batería electrónica", "roland", "práctica", "home-studio"],
    createdAt: "2026-03-20T15:00:00.000Z",
  }),
  defineProduct({
    id: ZILDJIAN,
    slug: "zildjian-s-series-set",
    sku: "ZIL-S390",
    name: "Zildjian S Series Set de Platillos",
    brandId: "brand-zildjian",
    categorySlug: "baterias-percusion",
    subcategorySlug: "platillos",
    shortDescription:
      "Set de platillos B8 con hi-hat, crash y ride para baterías acústicas de estudio y directo.",
    description:
      "El set S Series de Zildjian ofrece un sonido brillante y equilibrado a un precio accesible. Incluye los platillos esenciales para rock, pop y blues, con la durabilidad de una marca de referencia.",
    images: productImages("Zildjian-S-Series-Set-de-Platillos.png"),
    variants: [
      {
        id: "var-zildjian-s-set",
        sku: "ZIL-S390-STD",
        label: "Set de 3 platillos",
        price: 1_999_000,
        compareAtPrice: 2_239_000,
        stock: 0,
      },
    ],
    compareAtPrice: 2_239_000,
    specs: [
      {
        title: "Platillos",
        rows: [
          { label: "Hi-hat", value: "14 pulgadas" },
          { label: "Crash", value: "16 pulgadas" },
          { label: "Ride", value: "20 pulgadas" },
          { label: "Aleación", value: "B8" },
        ],
      },
      {
        title: "Acabado",
        rows: [
          { label: "Terminado", value: "Brillante tradicional" },
          { label: "Uso", value: "Rock, pop y blues" },
          { label: "Incluye", value: "Bolsa de transporte" },
          { label: "Garantía", value: "1 año contra defectos" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Dorado"] },
    whatsInTheBox: [
      "Set de platillos Zildjian S Series",
      "Hi-hat de 14 pulgadas",
      "Crash de 16 pulgadas",
      "Ride de 20 pulgadas",
      "Bolsa de transporte",
    ],
    crossSellIds: [ROADSHOW, DTX],
    tags: ["platillos", "zildjian", "set", "batería", "oferta"],
    createdAt: "2026-03-26T15:00:00.000Z",
  }),
  defineProduct({
    id: DTX,
    slug: "yamaha-dtx402k",
    sku: "YAM-DTX402K",
    name: "Yamaha DTX402K Batería Electrónica",
    brandId: "brand-yamaha",
    categorySlug: "baterias-percusion",
    subcategorySlug: "electronicas",
    shortDescription:
      "Kit electrónico con pads de goma, app de entrenamiento y sonidos de estudio Yamaha.",
    description:
      "La DTX402K combina un módulo fácil de usar con pads silenciosos y una app que guía la práctica. Es una batería electrónica ideal para aprender ritmos, grabar por USB y ensayar con auriculares.",
    images: productImages(
      "Yamaha-DTX402K-Batería-Electrónica-frente.png",
      "Yamaha-DTX402K-Batería-Electrónica-atras.png",
      "Yamaha-DTX402K-Batería-Electrónica-core.png",
    ),
    hoverImage: "/images/products/Yamaha-DTX402K-Batería-Electrónica-atras.png",
    variants: [
      {
        id: "var-dtx402k",
        sku: "YAM-DTX402K-STD",
        label: "Kit electrónico",
        price: 2_569_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Kit de batería",
        rows: [
          { label: "Módulo", value: "Yamaha DTX402" },
          { label: "Pads", value: "Goma silenciosa" },
          { label: "Bombo", value: "Pad de bombo" },
          { label: "Platillos", value: "Hi-hat, crash y ride" },
        ],
      },
      {
        title: "Sonidos y conectividad",
        rows: [
          { label: "Kits", value: "10 presets" },
          { label: "Sonidos", value: "287 voces" },
          { label: "Salida", value: "Auriculares estéreo" },
          { label: "USB", value: "MIDI y audio" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Batería electrónica Yamaha DTX402K",
      "Módulo DTX402",
      "Cable de alimentación",
      "Baquetas",
    ],
    crossSellIds: [TD1K, ZILDJIAN],
    demoAudio: {
      cleanUrl: "/audio/demo/yamaha-dtx402k-clean.mp3",
      effectsUrl: "/audio/demo/yamaha-dtx402k-fx.mp3",
      durationSec: 33,
    },
    tags: ["batería electrónica", "yamaha", "práctica", "app"],
    createdAt: "2026-04-04T15:00:00.000Z",
  }),
];
