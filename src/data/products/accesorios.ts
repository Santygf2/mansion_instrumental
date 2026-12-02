// FASE 1B: cuerdas, cables, estuches, púas, soportes y fuente de alimentación.
import { defineProduct, productImages } from "./helpers";
import type { Product } from "@/types";

const STRAT = "prod-fender-player-ii-strat";
const SQUIER = "prod-squier-classic-vibe-60s-tele";
const GIBSON = "prod-gibson-les-paul-standard-50s";
const PBASS = "prod-fender-player-precision-bass";
const DS1 = "prod-boss-ds-1";
const BD2 = "prod-boss-bd-2";
const TS9 = "prod-ibanez-ts9";
const P45 = "prod-yamaha-p45";
const KROSS = "prod-korg-kross-2-61";

export const accesorios: Product[] = [
  defineProduct({
    id: "prod-daddario-exl110",
    slug: "daddario-exl110",
    sku: "DAD-EXL110",
    name: "D'Addario EXL110 Nickel Wound",
    brandId: "brand-daddario",
    categorySlug: "accesorios",
    subcategorySlug: "cuerdas",
    shortDescription:
      "Juego de cuerdas de guitarra eléctrica con entorchado de níquel y calibres clásicos.",
    description:
      "Las EXL110 son un estándar para guitarra eléctrica por su equilibrio entre tensión, durabilidad y tono. El entorchado de níquel ofrece un sonido cálido y definido para rock, blues y pop.",
    images: productImages("D'Addario-EXL110-Nickel-Wound-frente.jpg", "D'Addario-EXL110-Nickel-Wound-atras.jpg"),
    hoverImage: "/images/products/D'Addario-EXL110-Nickel-Wound-atras.jpg",
    variants: [
      {
        id: "var-exl110-10-46",
        sku: "DAD-EXL110-1046",
        label: "Calibre .010–.046",
        price: 32_000,
        stock: 30,
      },
      {
        id: "var-exl110-11-49",
        sku: "DAD-EXL110-1149",
        label: "Calibre .011–.049",
        price: 35_000,
        stock: 25,
      },
    ],
    specs: [
      {
        title: "Calibre y material",
        rows: [
          { label: "Calibre", value: ".010, .013, .017, .026, .036, .046" },
          { label: "Material", value: "Acero con entorchado de níquel" },
          { label: "Cuerdas", value: "6" },
          { label: "Tensión", value: "Regular" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumento", value: "Guitarra eléctrica" },
          { label: "Géneros", value: "Rock, blues y pop" },
          { label: "Durabilidad", value: "Uso diario" },
          { label: "Empaque", value: "1 juego sellado" },
        ],
      },
    ],
    filterAttributes: { strings: 6, colorFamily: ["Plateado"] },
    whatsInTheBox: [
      "Juego de cuerdas D'Addario EXL110",
      "Empaque sellado",
      "Guía de calibres",
    ],
    crossSellIds: [STRAT, SQUIER, GIBSON],
    tags: ["cuerdas", "guitarra", "daddario", "níquel", "repuesto"],
    createdAt: "2026-06-05T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-ernie-ball-super-slinky",
    slug: "ernie-ball-super-slinky",
    sku: "EB-SLINKY",
    name: "Ernie Ball Super Slinky",
    brandId: "brand-ernie-ball",
    categorySlug: "accesorios",
    subcategorySlug: "cuerdas",
    shortDescription:
      "Cuerdas de guitarra eléctrica con entorchado de níquel y tres calibres para distintos estilos.",
    description:
      "Las Super Slinky de Ernie Ball son conocidas por su tacto suave y su tono brillante. Disponibles en calibres ligeros y medios, se adaptan desde solos rápidos hasta ritmos con afinaciones estándar.",
    images: productImages("Ernie-Ball-Super-Slinky-frente.png"),
    variants: [
      {
        id: "var-slinky-9-42",
        sku: "EB-SLINKY-0942",
        label: "Calibre .009–.042",
        price: 28_000,
        stock: 25,
      },
      {
        id: "var-slinky-10-46",
        sku: "EB-SLINKY-1046",
        label: "Calibre .010–.046",
        price: 29_000,
        stock: 20,
      },
      {
        id: "var-slinky-11-48",
        sku: "EB-SLINKY-1148",
        label: "Calibre .011–.048",
        price: 31_000,
        stock: 18,
      },
    ],
    specs: [
      {
        title: "Calibre y material",
        rows: [
          { label: "Calibres", value: ".009–.042, .010–.046, .011–.048" },
          { label: "Material", value: "Acero con entorchado de níquel" },
          { label: "Cuerdas", value: "6" },
          { label: "Tacto", value: "Suave" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumento", value: "Guitarra eléctrica" },
          { label: "Tonos", value: "Brillantes y definidos" },
          { label: "Géneros", value: "Rock, pop y metal" },
          { label: "Empaque", value: "1 juego sellado" },
        ],
      },
    ],
    filterAttributes: { strings: 6, colorFamily: ["Plateado"] },
    whatsInTheBox: [
      "Juego de cuerdas Ernie Ball Super Slinky",
      "Empaque sellado",
      "Guía de calibres",
    ],
    crossSellIds: [STRAT, SQUIER, GIBSON],
    tags: ["cuerdas", "guitarra", "ernie-ball", "repuesto", "slinky"],
    createdAt: "2026-06-08T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-fender-cable-3m",
    slug: "fender-cable-3m",
    sku: "FEN-CABLE3",
    name: "Fender Cable Instrumental 3 m",
    brandId: "brand-fender",
    categorySlug: "accesorios",
    subcategorySlug: "cables",
    shortDescription:
      "Cable de instrumento de 3 metros con conectores reforzados y blindaje contra ruido.",
    description:
      "Cable de instrumento confiable para conectar guitarra, bajo o pedales. Su blindaje reduce el ruido y sus conectores metálicos resisten el uso constante en estudio y directo.",
    images: productImages("Fender-Cable-Instrumental-3m-arriba.png", "Fender-Cable-Instrumental-3m-arriba2.png"),
    hoverImage: "/images/products/Fender-Cable-Instrumental-3m-arriba2.png",
    variants: [
      {
        id: "var-fender-cable-3m",
        sku: "FEN-CABLE3-STD",
        label: "3 metros",
        price: 59_000,
        stock: 25,
      },
    ],
    specs: [
      {
        title: "Construcción",
        rows: [
          { label: "Longitud", value: "3 metros" },
          { label: "Conectores", value: "Jack 1/4 pulgada recto" },
          { label: "Blindaje", value: "Malla de cobre" },
          { label: "Cubierta", value: "PVC flexible" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumentos", value: "Guitarra y bajo" },
          { label: "Pedales", value: "Compatible" },
          { label: "Color", value: "Negro" },
          { label: "Garantía", value: "1 año" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Cable Fender de 3 m",
      "Correa de velcro para cable",
      "Guía de uso",
    ],
    crossSellIds: [STRAT, DS1, BD2],
    tags: ["cable", "instrumento", "fender", "accesorio", "pedalboard"],
    createdAt: "2026-06-10T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-boss-cable-6m",
    slug: "boss-cable-6m",
    sku: "BOSS-CABLE6",
    name: "Boss Cable Instrumental 6 m",
    brandId: "brand-boss",
    categorySlug: "accesorios",
    subcategorySlug: "cables",
    shortDescription:
      "Cable de 6 metros con blindaje de alta densidad para escenarios grandes y pedalboards.",
    description:
      "El cable Boss de 6 metros ofrece señal limpia en recorridos largos. Su blindaje de alta densidad y sus conectores robustos lo hacen ideal para escenarios y ensayos.",
    images: productImages("Boss-Cable-Instrumental-6m.png"),
    variants: [
      {
        id: "var-boss-cable-6m",
        sku: "BOSS-CABLE6-STD",
        label: "6 metros",
        price: 89_000,
        stock: 20,
      },
    ],
    specs: [
      {
        title: "Construcción",
        rows: [
          { label: "Longitud", value: "6 metros" },
          { label: "Conectores", value: "Jack 1/4 pulgada" },
          { label: "Blindaje", value: "Alta densidad" },
          { label: "Cubierta", value: "PVC reforzado" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumentos", value: "Guitarra y bajo" },
          { label: "Escenarios", value: "Recorridos largos" },
          { label: "Color", value: "Negro" },
          { label: "Garantía", value: "1 año" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Cable Boss de 6 m",
      "Correa de velcro para cable",
      "Guía de uso",
    ],
    crossSellIds: [PBASS, DS1, TS9],
    tags: ["cable", "instrumento", "boss", "accesorio", "escenario"],
    createdAt: "2026-06-12T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-fender-gig-bag",
    slug: "fender-gig-bag",
    sku: "FEN-GIGBAG",
    name: "Fender Gig Bag para Guitarra",
    brandId: "brand-fender",
    categorySlug: "accesorios",
    subcategorySlug: "estuches",
    shortDescription:
      "Funda acolchada con asas y bolsillos para transportar una guitarra eléctrica o acústica.",
    description:
      "Gig bag acolchada de Fender con cierre reforzado y bolsillos para accesorios. Protege la guitarra en trayectos urbanos y ensayos sin el peso de un estuche rígido.",
    images: productImages("Fender-Gig-Bag-Guitarra-fe1225-frente.png", "Fender-Gig-Bag-Guitarra-fe1225-atras.png", "Fender-Gig-Bag-Guitarra-fe1225-abajo.png"),
    hoverImage: "/images/products/Fender-Gig-Bag-Guitarra-fe1225-atras.png",
    variants: [
      {
        id: "var-fender-gig-bag",
        sku: "FEN-GIGBAG-STD",
        label: "Negro",
        price: 179_000,
        stock: 10,
      },
    ],
    specs: [
      {
        title: "Protección",
        rows: [
          { label: "Acolchado", value: "20 mm" },
          { label: "Interior", value: "Forro suave" },
          { label: "Cierre", value: "Doble cremallera" },
          { label: "Asas", value: "Mano y hombro" },
        ],
      },
      {
        title: "Capacidad",
        rows: [
          { label: "Instrumento", value: "Guitarra eléctrica o acústica" },
          { label: "Bolsillos", value: "2 frontales" },
          { label: "Color", value: "Negro" },
          { label: "Peso", value: "1,2 kg" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Gig bag Fender",
      "Correa de hombro desmontable",
      "Etiqueta de identificación",
    ],
    crossSellIds: [STRAT, SQUIER, GIBSON],
    tags: ["estuche", "gig bag", "fender", "transporte", "accesorio"],
    createdAt: "2026-06-14T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-yamaha-hard-case",
    slug: "yamaha-hard-case",
    sku: "YAM-HARDCASE",
    name: "Yamaha Estuche Rígido para Guitarra",
    brandId: "brand-yamaha",
    categorySlug: "accesorios",
    subcategorySlug: "estuches",
    shortDescription:
      "Estuche rígido con interior moldeado para proteger la guitarra en giras y viajes.",
    description:
      "Estuche rígido de Yamaha con exterior resistente e interior moldeado. Ofrece protección superior contra golpes y cambios de temperatura para guitarras eléctricas y acústicas.",
    images: productImages("Yamaha-Estuche-Rígido-Guitarra-yamaha-cerrado.png", "Yamaha-Estuche-Rígido-Guitarra-yamaha-lado.png"),
    hoverImage: "/images/products/Yamaha-Estuche-Rígido-Guitarra-yamaha-lado.png",
    variants: [
      {
        id: "var-yamaha-hard-case",
        sku: "YAM-HARDCASE-STD",
        label: "Negro",
        price: 199_000,
        stock: 6,
      },
    ],
    specs: [
      {
        title: "Protección",
        rows: [
          { label: "Exterior", value: "ABS resistente" },
          { label: "Interior", value: "Espuma moldeada" },
          { label: "Cierres", value: "Metálicos" },
          { label: "Asa", value: "Reforzada" },
        ],
      },
      {
        title: "Capacidad",
        rows: [
          { label: "Instrumento", value: "Guitarra eléctrica" },
          { label: "Compartimento", value: "Accesorios" },
          { label: "Color", value: "Negro" },
          { label: "Peso", value: "3,4 kg" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Estuche rígido Yamaha",
      "Llave de seguridad",
      "Paño de limpieza",
    ],
    crossSellIds: [STRAT, SQUIER, GIBSON],
    tags: ["estuche", "rígido", "yamaha", "gira", "protección"],
    createdAt: "2026-06-16T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-daddario-picks-12",
    slug: "daddario-picks-12",
    sku: "DAD-PICK12",
    name: "D'Addario Púas 12 unidades",
    brandId: "brand-daddario",
    categorySlug: "accesorios",
    subcategorySlug: "puas",
    shortDescription:
      "Paquete de 12 púas de celuloide en calibre medio para guitarra y bajo.",
    description:
      "Púas D'Addario de celuloide con tacto cómodo y ataque equilibrado. El paquete de 12 unidades es práctico para tener repuestos en el estuche, la pedalera o el bolsillo.",
    images: productImages("D'Addario-Púas-12-unidades-todas.png", "D'Addario-Púas-12-unidades-una.png"),
    hoverImage: "/images/products/D'Addario-Púas-12-unidades-una.png",
    variants: [
      {
        id: "var-daddario-picks-12",
        sku: "DAD-PICK12-STD",
        label: "Calibre medio",
        price: 29_000,
        stock: 40,
      },
    ],
    specs: [
      {
        title: "Detalles",
        rows: [
          { label: "Cantidad", value: "12 unidades" },
          { label: "Material", value: "Celuloide" },
          { label: "Calibre", value: "Medio (0,73 mm)" },
          { label: "Forma", value: "Estándar" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumentos", value: "Guitarra y bajo" },
          { label: "Tacto", value: "Equilibrado" },
          { label: "Colores", value: "Surtidos" },
          { label: "Empaque", value: "Blíster de 12" },
        ],
      },
    ],
    filterAttributes: {},
    whatsInTheBox: [
      "12 púas D'Addario",
      "Estuche de plástico",
      "Guía de calibres",
    ],
    crossSellIds: [STRAT, SQUIER, GIBSON],
    tags: ["púas", "daddario", "repuesto", "guitarra", "accesorio"],
    createdAt: "2026-06-18T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-fender-guitar-stand",
    slug: "fender-guitar-stand",
    sku: "FEN-STAND-G",
    name: "Fender Soporte de Guitarra",
    brandId: "brand-fender",
    categorySlug: "accesorios",
    subcategorySlug: "soportes",
    shortDescription:
      "Soporte plegable con protección de goma para exhibir o descansar la guitarra.",
    description:
      "Soporte de guitarra estable y plegable, con puntos de apoyo acolchados que protegen el acabado. Ideal para el estudio, la sala de ensayo o la vitrina de la tienda.",
    images: productImages("Fender-Soporte-Guitarra-pared-frente.png", "Fender-Soporte-Guitarra-pared-lado.png"),
    hoverImage: "/images/products/Fender-Soporte-Guitarra-pared-lado.png",
    variants: [
      {
        id: "var-fender-guitar-stand",
        sku: "FEN-STAND-G-STD",
        label: "Negro",
        price: 129_000,
        stock: 12,
      },
    ],
    specs: [
      {
        title: "Construcción",
        rows: [
          { label: "Material", value: "Acero tubular" },
          { label: "Apoyos", value: "Goma protectora" },
          { label: "Plegable", value: "Sí" },
          { label: "Altura", value: "Ajustable" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Instrumentos", value: "Guitarra y bajo" },
          { label: "Color", value: "Negro" },
          { label: "Peso", value: "1,8 kg" },
          { label: "Garantía", value: "1 año" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: ["Soporte Fender", "Correa de seguridad", "Guía de armado"],
    crossSellIds: [STRAT, SQUIER, PBASS],
    tags: ["soporte", "guitarra", "fender", "estudio", "accesorio"],
    createdAt: "2026-06-20T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-yamaha-keyboard-stand",
    slug: "yamaha-keyboard-stand",
    sku: "YAM-STAND-K",
    name: "Yamaha Soporte de Teclado",
    brandId: "brand-yamaha",
    categorySlug: "accesorios",
    subcategorySlug: "soportes",
    shortDescription:
      "Soporte de teclado en X, plegable y ajustable para pianos digitales y sintetizadores.",
    description:
      "Soporte en X de Yamaha con altura ajustable y construcción estable. Se pliega fácilmente para transportarlo a ensayos y presentaciones, y soporta pianos digitales de 61 a 88 teclas.",
    images: productImages("Yamaha-Soporte-Teclado-frente.png", "Yamaha-Soporte-Teclado-plegado.png"),
    hoverImage: "/images/products/Yamaha-Soporte-Teclado-plegado.png",
    variants: [
      {
        id: "var-yamaha-keyboard-stand",
        sku: "YAM-STAND-K-STD",
        label: "Negro",
        price: 199_000,
        stock: 8,
      },
    ],
    specs: [
      {
        title: "Construcción",
        rows: [
          { label: "Tipo", value: "Soporte en X" },
          { label: "Material", value: "Acero" },
          { label: "Altura", value: "Ajustable" },
          { label: "Plegable", value: "Sí" },
        ],
      },
      {
        title: "Uso",
        rows: [
          { label: "Teclados", value: "61 a 88 teclas" },
          { label: "Carga máxima", value: "40 kg" },
          { label: "Color", value: "Negro" },
          { label: "Peso", value: "4,2 kg" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Soporte Yamaha para teclado",
      "Correa de seguridad",
      "Guía de armado",
    ],
    crossSellIds: [P45, KROSS],
    tags: ["soporte", "teclado", "yamaha", "estudio", "accesorio"],
    createdAt: "2026-06-22T15:00:00.000Z",
  }),
  defineProduct({
    id: "prod-mansion-power-supply-9v",
    slug: "mansion-power-supply-9v",
    sku: "MAN-PSU9V",
    name: "Mansión Instrumental Fuente 9 V",
    brandId: "brand-mansion",
    categorySlug: "accesorios",
    subcategorySlug: "cables",
    shortDescription:
      "Fuente de alimentación de 9 V con 6 salidas aisladas para pedalboards.",
    description:
      "Fuente compacta para alimentar pedales de efectos sin depender de baterías. Sus salidas aisladas reducen el ruido y los cables incluidos facilitan montar una pedalboard ordenada.",
    images: productImages("Fuente-9V.png"),
    variants: [
      {
        id: "var-mansion-psu-9v",
        sku: "MAN-PSU9V-STD",
        label: "6 salidas",
        price: 129_000,
        stock: 15,
      },
    ],
    specs: [
      {
        title: "Alimentación",
        rows: [
          { label: "Salidas", value: "6 aisladas" },
          { label: "Voltaje", value: "9 V DC" },
          { label: "Corriente", value: "100 mA por salida" },
          { label: "Polaridad", value: "Centro negativo" },
        ],
      },
      {
        title: "Incluye",
        rows: [
          { label: "Cables", value: "6 cables de pedal" },
          { label: "Adaptador", value: "110-240 V" },
          { label: "Protección", value: "Corto circuito" },
          { label: "Uso", value: "Pedalboard" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Fuente Mansión Instrumental 9 V",
      "6 cables para pedales",
      "Adaptador de corriente",
    ],
    crossSellIds: [DS1, BD2, TS9],
    tags: ["fuente", "pedalboard", "9v", "aislada", "accesorio"],
    createdAt: "2026-06-24T15:00:00.000Z",
  }),
];
