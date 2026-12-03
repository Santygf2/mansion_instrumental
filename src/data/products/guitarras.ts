// FASE 1B: guitarras eléctricas, acústicas, electroacústicas y zurdas.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const DS1 = "prod-boss-ds-1";
const CABLE = "prod-fender-cable-3m";
const STRINGS = "prod-daddario-exl110";
const BAG = "prod-fender-gig-bag";
const PICKS = "prod-daddario-picks-12";
const STAND = "prod-fender-guitar-stand";

export const guitarras: Product[] = [
  defineProduct({
    id: "prod-fender-player-ii-strat",
    slug: "fender-player-ii-stratocaster",
    sku: "FEN-PII-STRAT",
    name: "Fender Player II Stratocaster",
    brandId: "brand-fender",
    categorySlug: "guitarras",
    subcategorySlug: "electricas",
    shortDescription:
      "La eléctrica versátil de Fender, con tres pastillas single-coil y mástil cómodo para estudio y tarima.",
    description:
      "La Player II Stratocaster conserva el sonido clásico de Fender con mejoras pensadas para tocar todos los días: mástil de arce con bordes redondeados, pastillas Player Series Alnico 5 y un puente tremolo de dos puntos. Ideal para quien busca una primera guitarra seria o una compañera de escenario confiable.",
    images: productImages(
      "Fender-Player-II-Stratocaster-negra-frente.png",
      "Fender-Player-II-Stratocaster-negra-atras.png",
      "Fender-Player-II-Stratocaster-roja-frente.png",
      "Fender-Player-II-Stratocaster-roja-atras.png",
    ),
    hoverImage: "/images/products/Fender-Player-II-Stratocaster-negra-atras.png",
    variants: [
      {
        id: "var-strat-negro-diestro",
        sku: "FEN-PII-STRAT-BLK-R",
        label: "Negro · Diestro",
        color: { name: "Negro", hex: "#111111" },
        orientation: "diestro",
        images: productImages(
          "Fender-Player-II-Stratocaster-negra-frente.png",
          "Fender-Player-II-Stratocaster-negra-atras.png",
        ),
        price: 3_209_000,
        compareAtPrice: 3_599_000,
        stock: 5,
      },
      {
        id: "var-strat-sunburst-diestro",
        sku: "FEN-PII-STRAT-3TS-R",
        label: "Sunburst 3 tonos · Diestro",
        color: { name: "Sunburst", hex: "#8A3B1E" },
        orientation: "diestro",
        images: productImages(
          "Fender-Player-II-Stratocaster-roja-frente.png",
          "Fender-Player-II-Stratocaster-roja-atras.png",
        ),
        price: 3_209_000,
        compareAtPrice: 3_599_000,
        stock: 0,
      },
      {
        id: "var-strat-negro-zurdo",
        sku: "FEN-PII-STRAT-BLK-L",
        label: "Negro · Zurdo",
        color: { name: "Negro", hex: "#111111" },
        orientation: "zurdo",
        images: productImages(
          "Fender-Player-II-Stratocaster-negra-frente-zurda.png",
          "Fender-Player-II-Stratocaster-negra-atras-zurda.png",
        ),
        price: 3_209_000,
        compareAtPrice: 3_599_000,
        stock: 2,
      },
    ],
    compareAtPrice: 3_599_000,
    specs: [
      {
        title: "Cuerpo y acabado",
        rows: [
          { label: "Material", value: "Aliso" },
          { label: "Acabado", value: "Poliéster brillante" },
          { label: "Forma", value: "Stratocaster" },
          { label: "Peso aproximado", value: "3,6 kg" },
        ],
      },
      {
        title: "Mástil y diapasón",
        rows: [
          { label: "Madera", value: "Arce" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "25,5 pulgadas" },
          { label: "Trastes", value: "22 medium-jumbo" },
        ],
      },
      {
        title: "Electrónica",
        rows: [
          { label: "Pastillas", value: "3x Player Series Alnico 5 single-coil" },
          { label: "Controles", value: "Volumen, tono 1, tono 2" },
          { label: "Selector", value: "5 posiciones" },
          { label: "Blindaje", value: "Cavidades apantalladas" },
        ],
      },
      {
        title: "Hardware",
        rows: [
          { label: "Puente", value: "Synchronized tremolo de 2 puntos" },
          { label: "Clavijeros", value: "Standard cast/sealed" },
          { label: "Cejilla", value: "Hueso sintético de 42 mm" },
          { label: "Incluye", value: "Funda gig bag Fender" },
        ],
      },
    ],
    filterAttributes: {
      strings: 6,
      pickups: "sss",
      colorFamily: ["Negro", "Sunburst"],
    },
    whatsInTheBox: [
      "Guitarra Fender Player II Stratocaster",
      "Funda gig bag Fender",
      "Cable instrumental de 3 m",
      "Llave Allen de ajuste",
      "Manual del propietario",
    ],
    crossSellIds: [DS1, CABLE, STRINGS, BAG],
    demoAudio: {
      cleanUrl: "/audio/demo/fender-player-ii-stratocaster-clean.mp3",
      effectsUrl: "/audio/demo/fender-player-ii-stratocaster-fx.mp3",
      durationSec: 36,
    },
    model3dUrl: "/models/stratocaster.glb",
    meshColorVariants: { negro: "#111111", sunburst: "#8A3B1E" },
    tags: ["guitarra eléctrica", "stratocaster", "fender", "principiante", "estudio"],
    createdAt: "2026-01-15T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-squier-classic-vibe-60s-tele",
    slug: "squier-classic-vibe-60s-telecaster",
    sku: "SQU-CV60-TELE",
    name: "Squier Classic Vibe '60s Telecaster",
    brandId: "brand-squier",
    categorySlug: "guitarras",
    subcategorySlug: "electricas",
    shortDescription:
      "Telecaster de inspiración sesentera con pastillas Alnico y una relación calidad-precio difícil de superar.",
    description:
      "La Classic Vibe '60s Telecaster entrega el ataque brillante y directo que hizo famosa a la Tele, con un mástil cómodo y acabados cuidados. Es una excelente primera guitarra eléctrica o una segunda guitarra para ensayos y grabaciones.",
    images: productImages(
      "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
      "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-atras.png",
      "Squier-Classic-Vibe-'60s-Telecaster-blanca-frente.png",
      "Squier-Classic-Vibe-'60s-Telecaster-blanca-atras.png",
    ),
    hoverImage: "/images/products/Squier-Classic-Vibe-'60s-Telecaster-butterscotch-atras.png",
    variants: [
      {
        id: "var-cv60-tele-butterscotch",
        sku: "SQU-CV60-TELE-BSB",
        label: "Butterscotch Blonde",
        color: { name: "Butterscotch", hex: "#D9A45B" },
        images: productImages(
          "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
          "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-atras.png",
        ),
        price: 2_049_000,
        stock: 8,
      },
      {
        id: "var-cv60-tele-olympic",
        sku: "SQU-CV60-TELE-OW",
        label: "Olympic White",
        color: { name: "Blanco", hex: "#EDEAE0" },
        images: productImages(
          "Squier-Classic-Vibe-'60s-Telecaster-blanca-frente.png",
          "Squier-Classic-Vibe-'60s-Telecaster-blanca-atras.png",
        ),
        price: 2_049_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Álamo" },
          { label: "Mástil", value: "Arce con perfil C" },
          { label: "Diapasón", value: "Laurel" },
          { label: "Escala", value: "25,5 pulgadas" },
        ],
      },
      {
        title: "Electrónica y hardware",
        rows: [
          { label: "Pastillas", value: "2x Alnico single-coil" },
          { label: "Selector", value: "3 posiciones" },
          { label: "Puente", value: "3 saddles string-through" },
          { label: "Clavijeros", value: "Vintage-style" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "ss", colorFamily: ["Butterscotch", "Blanco"] },
    whatsInTheBox: [
      "Guitarra Squier Classic Vibe '60s Telecaster",
      "Funda acolchada Squier",
      "Cable instrumental de 3 m",
      "Manual del propietario",
    ],
    crossSellIds: [DS1, CABLE, BAG],
    demoAudio: {
      cleanUrl: "/audio/demo/squier-classic-vibe-60s-telecaster-clean.mp3",
      effectsUrl: "/audio/demo/squier-classic-vibe-60s-telecaster-fx.mp3",
      durationSec: 29,
    },
    model3dUrl: "/models/stratocaster.glb",
    meshColorVariants: { butterscotch: "#D9A45B", blanco: "#EDEAE0" },
    tags: ["guitarra eléctrica", "telecaster", "squier", "principiante", "indie"],
    createdAt: "2026-01-22T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-gibson-les-paul-standard-50s",
    slug: "gibson-les-paul-standard-50s",
    sku: "GIB-LP-STD50",
    name: "Gibson Les Paul Standard '50s",
    brandId: "brand-gibson",
    categorySlug: "guitarras",
    subcategorySlug: "electricas",
    shortDescription:
      "La Les Paul tradicional: caoba con tapa de arce, pastillas Burstbucker y sustain de leyenda.",
    description:
      "Una Les Paul Standard '50s con mástil de perfil redondo, pastillas Burstbucker alineadas con el sonido clásico y acabado nitrocelulosa. Es una guitarra de nivel profesional para rock, blues y jazz que gana carácter con los años.",
    images: productImages(
      "Gibson-Les-Paul-Standard-'50s-frente.webp",
      "Gibson-Les-Paul-Standard-'50s-atras.webp",
    ),
    hoverImage: "/images/products/Gibson-Les-Paul-Standard-'50s-atras.webp",
    variants: [
      {
        id: "var-lp-standard-goldtop",
        sku: "GIB-LP-STD50-GT",
        label: "Goldtop",
        color: { name: "Goldtop", hex: "#C9A45C" },
        orientation: "diestro",
        images: productImages(
          "Gibson-Les-Paul-Standard-'50s-frente.webp",
          "Gibson-Les-Paul-Standard-'50s-atras.webp",
        ),
        price: 10_349_000,
        compareAtPrice: 11_589_000,
        stock: 3,
      },
      {
        id: "var-lp-standard-cherry",
        sku: "GIB-LP-STD50-HCS",
        label: "Heritage Cherry Sunburst",
        color: { name: "Cherry Sunburst", hex: "#7A1F1A" },
        orientation: "diestro",
        // No hay foto propia de este acabado: se reutiliza la vista real del modelo.
        images: productImages(
          "Gibson-Les-Paul-Standard-'50s-frente.webp",
          "Gibson-Les-Paul-Standard-'50s-atras.webp",
        ),
        price: 10_349_000,
        compareAtPrice: 11_589_000,
        stock: 7,
      },
    ],
    compareAtPrice: 11_589_000,
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Caoba con tapa de arce" },
          { label: "Mástil", value: "Caoba, perfil '50s Vintage" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "24,75 pulgadas" },
        ],
      },
      {
        title: "Electrónica y hardware",
        rows: [
          { label: "Pastillas", value: "Burstbucker 1 y 2" },
          { label: "Controles", value: "2 volúmenes, 2 tonos" },
          { label: "Puente", value: "Tune-o-matic con tailpiece" },
          { label: "Acabado", value: "Nitrocelulosa" },
        ],
      },
    ],
    filterAttributes: {
      strings: 6,
      pickups: "hh",
      colorFamily: ["Goldtop", "Cherry Sunburst"],
    },
    whatsInTheBox: [
      "Guitarra Gibson Les Paul Standard '50s",
      "Estuche rígido Gibson",
      "Certificado de autenticidad",
      "Llave de ajuste del alma",
      "Manual del propietario",
    ],
    crossSellIds: [DS1, CABLE, BAG, STAND],
    demoAudio: {
      cleanUrl: "/audio/demo/gibson-les-paul-standard-50s-clean.mp3",
      effectsUrl: "/audio/demo/gibson-les-paul-standard-50s-fx.mp3",
      durationSec: 42,
    },
    model3dUrl: "/models/lespaul.glb",
    meshColorVariants: { goldtop: "#C9A45C", "cherry sunburst": "#7A1F1A" },
    tags: ["guitarra eléctrica", "les paul", "gibson", "profesional", "rock"],
    createdAt: "2026-02-03T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-yamaha-f310",
    slug: "yamaha-f310",
    sku: "YAM-F310",
    name: "Yamaha F310",
    brandId: "brand-yamaha",
    categorySlug: "guitarras",
    subcategorySlug: "acusticas",
    shortDescription:
      "La acústica ideal para empezar: cuerpo dreadnought, sonido equilibrado y construcción resistente.",
    description:
      "La Yamaha F310 es una de las acústicas más recomendadas para principiantes por su comodidad y afinación estable. Su cuerpo dreadnought ofrece buen volumen y un tono cálido para acompañar canciones en casa o alrededor de una fogata.",
    images: productImages("Yamaha F310-frente.png", "Yamaha-F310-atras.png"),
    hoverImage: "/images/products/Yamaha-F310-atras.png",
    variants: [
      {
        id: "var-f310-natural",
        sku: "YAM-F310-NAT",
        label: "Natural",
        color: { name: "Natural", hex: "#C89B6A" },
        images: productImages("Yamaha F310-frente.png", "Yamaha-F310-atras.png"),
        price: 769_000,
        stock: 15,
      },
    ],
    specs: [
      {
        title: "Cuerpo",
        rows: [
          { label: "Tapa", value: "Abeto" },
          { label: "Fondo y laterales", value: "Nato" },
          { label: "Forma", value: "Dreadnought" },
          { label: "Acabado", value: "Natural mate" },
        ],
      },
      {
        title: "Mástil y hardware",
        rows: [
          { label: "Mástil", value: "Nato" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "25,6 pulgadas" },
          { label: "Afinadores", value: "Die-cast cromados" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "ninguna", colorFamily: ["Natural"] },
    whatsInTheBox: [
      "Guitarra acústica Yamaha F310",
      "Funda de transporte",
      "Juego de cuerdas de repuesto",
      "Manual del propietario",
    ],
    crossSellIds: [STRINGS, PICKS, BAG],
    model3dUrl: "/models/acustica.glb",
    meshColorVariants: { natural: "#C89B6A" },
    tags: ["guitarra acústica", "yamaha", "principiante", "campfire"],
    createdAt: "2026-02-10T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-yamaha-fgx800c",
    slug: "yamaha-fgx800c",
    sku: "YAM-FGX800C",
    name: "Yamaha FGX800C",
    brandId: "brand-yamaha",
    categorySlug: "guitarras",
    subcategorySlug: "electroacusticas",
    shortDescription:
      "Dreadnought electroacústica con tapa maciza y preamplificador System 70 para escenario y estudio.",
    description:
      "La FGX800C combina la tapa de abeto macizo de la serie FG con un corte cutaway y electrónica System 70. Es una compañera versátil para directos, grabaciones y ensayos donde necesitas amplificar el sonido acústico sin perder naturalidad.",
    images: productImages("Yamaha-FGX800C.png"),
    variants: [
      {
        id: "var-fgx800c-natural",
        sku: "YAM-FGX800C-NAT",
        label: "Natural",
        color: { name: "Natural", hex: "#C89B6A" },
        images: productImages("Yamaha-FGX800C.png"),
        price: 1_929_000,
        stock: 5,
      },
    ],
    specs: [
      {
        title: "Cuerpo",
        rows: [
          { label: "Tapa", value: "Abeto macizo" },
          { label: "Fondo y laterales", value: "Nato" },
          { label: "Forma", value: "Dreadnought cutaway" },
          { label: "Acabado", value: "Natural brillante" },
        ],
      },
      {
        title: "Electrónica",
        rows: [
          { label: "Preamplificador", value: "Yamaha System 70" },
          { label: "Pastilla", value: "Piezo bajo el puente" },
          { label: "Controles", value: "Volumen y EQ de 3 bandas" },
          { label: "Afinador", value: "Integrado" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "piezo", colorFamily: ["Natural"] },
    whatsInTheBox: [
      "Guitarra electroacústica Yamaha FGX800C",
      "Funda acolchada",
      "Llave Allen de ajuste",
      "Manual del propietario",
    ],
    crossSellIds: [STRINGS, CABLE, BAG],
    model3dUrl: "/models/acustica.glb",
    meshColorVariants: { natural: "#C89B6A" },
    demoAudio: {
      cleanUrl: "/audio/demo/yamaha-fgx800c-clean.mp3",
      effectsUrl: "/audio/demo/yamaha-fgx800c-fx.mp3",
      durationSec: 34,
    },
    tags: ["guitarra electroacústica", "yamaha", "escenario", "estudio"],
    createdAt: "2026-02-18T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-fender-player-ii-tele-left",
    slug: "fender-player-ii-telecaster-left-handed",
    sku: "FEN-PII-TELE-L",
    name: "Fender Player II Telecaster Left-Handed",
    brandId: "brand-fender",
    categorySlug: "guitarras",
    subcategorySlug: "zurdas",
    shortDescription:
      "La Telecaster Player II en versión zurda, con mástil cómodo y el ataque clásico de Fender.",
    description:
      "Versión para zurdos de la Player II Telecaster: cuerpo de aliso, mástil de arce y dos pastillas Player Series Alnico 5. Una eléctrica directa y confiable para quien necesita una guitarra zurda sin renunciar al sonido Fender.",
    images: productImages("Fender-Player-II-Telecaster-Left-Handed-atras.png"),
    variants: [
      {
        id: "var-tele-left-black",
        sku: "FEN-PII-TELE-L-BLK",
        label: "Negro · Zurdo",
        color: { name: "Negro", hex: "#111111" },
        orientation: "zurdo",
        images: productImages("Fender-Player-II-Telecaster-Left-Handed-atras.png"),
        price: 3_299_000,
        stock: 2,
      },
    ],
    specs: [
      {
        title: "Cuerpo y mástil",
        rows: [
          { label: "Cuerpo", value: "Aliso" },
          { label: "Mástil", value: "Arce moderno C" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "25,5 pulgadas" },
        ],
      },
      {
        title: "Electrónica y hardware",
        rows: [
          { label: "Pastillas", value: "2x Player Series Alnico 5" },
          { label: "Selector", value: "3 posiciones" },
          { label: "Puente", value: "String-through de 6 saddles" },
          { label: "Orientación", value: "Zurdo" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "ss", colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Guitarra Fender Player II Telecaster Left-Handed",
      "Funda gig bag Fender",
      "Cable instrumental de 3 m",
      "Llave Allen de ajuste",
    ],
    crossSellIds: [DS1, CABLE, BAG],
    model3dUrl: "/models/stratocaster.glb",
    meshColorVariants: { negro: "#111111" },
    tags: ["guitarra eléctrica", "zurda", "telecaster", "fender"],
    createdAt: "2026-03-02T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-yamaha-fg800l",
    slug: "yamaha-fg800l-left-handed",
    sku: "YAM-FG800L",
    name: "Yamaha FG800L Left-Handed",
    brandId: "brand-yamaha",
    categorySlug: "guitarras",
    subcategorySlug: "zurdas",
    shortDescription:
      "Acústica zurda con tapa de abeto macizo y el sonido equilibrado de la serie FG de Yamaha.",
    description:
      "La FG800L es la versión para zurdos de una de las acústicas más populares de Yamaha. Tapa de abeto macizo, cuerpo dreadnought y una construcción sólida que la hacen ideal para principiantes y músicos de acompañamiento.",
    images: productImages(
      "Yamaha-FG800L-Left-Handed-frente.png",
      "Yamaha-FG800L-Left-Handed-atras.png",
    ),
    hoverImage: "/images/products/Yamaha-FG800L-Left-Handed-atras.png",
    variants: [
      {
        id: "var-fg800l-natural",
        sku: "YAM-FG800L-NAT",
        label: "Natural · Zurdo",
        color: { name: "Natural", hex: "#C89B6A" },
        orientation: "zurdo",
        images: productImages(
          "Yamaha-FG800L-Left-Handed-frente.png",
          "Yamaha-FG800L-Left-Handed-atras.png",
        ),
        price: 1_389_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Cuerpo",
        rows: [
          { label: "Tapa", value: "Abeto macizo" },
          { label: "Fondo y laterales", value: "Nato" },
          { label: "Forma", value: "Dreadnought" },
          { label: "Acabado", value: "Natural mate" },
        ],
      },
      {
        title: "Mástil",
        rows: [
          { label: "Mástil", value: "Nato" },
          { label: "Diapasón", value: "Palo rosa" },
          { label: "Escala", value: "25,6 pulgadas" },
          { label: "Orientación", value: "Zurdo" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "ninguna", colorFamily: ["Natural"] },
    whatsInTheBox: [
      "Guitarra acústica Yamaha FG800L",
      "Funda de transporte",
      "Juego de cuerdas de repuesto",
      "Manual del propietario",
    ],
    crossSellIds: [STRINGS, PICKS, BAG],
    model3dUrl: "/models/acustica.glb",
    meshColorVariants: { natural: "#C89B6A" },
    tags: ["guitarra acústica", "zurda", "yamaha", "principiante"],
    createdAt: "2026-03-10T15:00:00.000Z",
  }),
];
