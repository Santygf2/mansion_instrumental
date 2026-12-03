// FASE 1B: bundles con precio calculado a partir de sus componentes.
import { defineProduct, productImages } from "./helpers";
import { accesorios } from "./accesorios";
import { amplificadoresEfectos } from "./amplificadores-efectos";
import { bajos } from "./bajos";
import { bateriasPercusion } from "./baterias-percusion";
import { estudioGrabacion } from "./estudio-grabacion";
import { guitarras } from "./guitarras";
import { tecladosSintetizadores } from "./teclados-sintetizadores";
import type { Product } from "@/types";

const CATALOGUE = [
  ...guitarras,
  ...bajos,
  ...amplificadoresEfectos,
  ...estudioGrabacion,
  ...bateriasPercusion,
  ...tecladosSintetizadores,
  ...accesorios,
];

interface BundleComponent {
  productId: string;
  variantId: string;
  quantity: number;
  unitPrice: number;
  stock: number;
}

function component(productId: string, variantId: string, quantity = 1): BundleComponent {
  const product = CATALOGUE.find((candidate) => candidate.id === productId);
  const variant = product?.variants.find((candidate) => candidate.id === variantId);
  if (!product || !variant) {
    throw new Error(`Componente inválido para bundle: ${productId}/${variantId}`);
  }
  return { productId, variantId, quantity, unitPrice: variant.price, stock: variant.stock };
}

/** Precio = suma × 0,9 redondeada a miles; stock = mínimo de componentes (mín. 2). */
function bundlePricing(items: BundleComponent[]): {
  price: number;
  compareAtPrice: number;
  stock: number;
  bundleItems: { productId: string; variantId: string; quantity: number }[];
} {
  const compareAtPrice = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const price = Math.round((compareAtPrice * 0.9) / 1000) * 1000;
  const stock = Math.max(2, Math.min(...items.map((item) => item.stock)));
  return {
    price,
    compareAtPrice,
    stock,
    bundleItems: items.map(({ productId, variantId, quantity }) => ({
      productId,
      variantId,
      quantity,
    })),
  };
}

const homeStudioItems = [
  component("prod-focusrite-scarlett-2i2-gen4", "var-scarlett-2i2"),
  component("prod-yamaha-hs5", "var-hs5-single"),
  component("prod-fender-cable-3m", "var-fender-cable-3m"),
  component("prod-audio-technica-at2020", "var-at2020"),
];
const homeStudio = bundlePricing(homeStudioItems);

const primeraGuitarraItems = [
  component("prod-squier-classic-vibe-60s-tele", "var-cv60-tele-butterscotch"),
  component("prod-fender-frontman-10g", "var-frontman-10g"),
  component("prod-fender-cable-3m", "var-fender-cable-3m"),
  component("prod-fender-gig-bag", "var-fender-gig-bag"),
  component("prod-daddario-picks-12", "var-daddario-picks-12"),
];
const primeraGuitarra = bundlePricing(primeraGuitarraItems);

const pedalboardItems = [
  component("prod-boss-ds-1", "var-ds1-estandar"),
  component("prod-boss-bd-2", "var-bd2-estandar"),
  component("prod-ibanez-ts9", "var-ts9-estandar"),
  component("prod-fender-cable-3m", "var-fender-cable-3m", 2),
  component("prod-mansion-power-supply-9v", "var-mansion-psu-9v"),
];
const pedalboard = bundlePricing(pedalboardItems);

const synthItems = [
  component("prod-behringer-model-d", "var-model-d"),
  component("prod-akai-mpk-mini-mk3", "var-mpk-mini"),
  component("prod-fender-cable-3m", "var-fender-cable-3m"),
  component("prod-yamaha-keyboard-stand", "var-yamaha-keyboard-stand"),
];
const synthStart = bundlePricing(synthItems);

export const bundles: Product[] = [
  defineProduct({
    id: "bundle-home-studio-starter",
    slug: "home-studio-starter",
    sku: "BND-HOME-STUDIO",
    name: "Home Studio Starter",
    brandId: "brand-mansion",
    categorySlug: "estudio-grabacion",
    subcategorySlug: "interfaces",
    shortDescription:
      "Todo lo necesario para grabar en casa: interfaz, micrófono, monitor y cable.",
    description:
      "Este bundle reúne una interfaz Focusrite, un micrófono condensador Audio-Technica, un monitor Yamaha y el cable para conectar todo. Es la forma más rápida de montar un home studio funcional con equipos de calidad.",
    images: productImages(
      "Focusrite-Scarlett-2i2-4th-Gen-frente.webp",
      "Yamaha-HS5-Monitor-de-Estudio-frente.png",
      "Fender-Cable-Instrumental-3m-arriba.png",
      "Audio-Technica-AT2020.svg",
    ),
    variants: [
      {
        id: "var-bundle-home-studio",
        sku: "BND-HOME-STUDIO-STD",
        label: "Bundle completo",
        price: homeStudio.price,
        compareAtPrice: homeStudio.compareAtPrice,
        stock: homeStudio.stock,
      },
    ],
    compareAtPrice: homeStudio.compareAtPrice,
    specs: [
      {
        title: "Contenido",
        rows: [
          { label: "Interfaz", value: "Focusrite Scarlett 2i2 4th Gen" },
          { label: "Micrófono", value: "Audio-Technica AT2020" },
          { label: "Monitor", value: "Yamaha HS5" },
          { label: "Cable", value: "Fender instrumental de 3 m" },
        ],
      },
      {
        title: "Beneficios",
        rows: [
          { label: "Ahorro", value: "10% frente a comprar por separado" },
          { label: "Listo para", value: "Grabar voz e instrumentos" },
          { label: "Garantía", value: "1 año en todos los componentes" },
          { label: "Envío", value: "Gratis" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Rojo"] },
    whatsInTheBox: [
      "Focusrite Scarlett 2i2 4th Gen",
      "Audio-Technica AT2020",
      "Yamaha HS5",
      "Cable Fender de 3 m",
    ],
    crossSellIds: [
      "prod-focusrite-scarlett-2i2-gen4",
      "prod-audio-technica-at2020",
      "prod-yamaha-hs5",
    ],
    tags: ["bundle", "home-studio", "grabación", "oferta", "principiante"],
    isBundle: true,
    bundleItems: homeStudio.bundleItems,
    createdAt: "2026-06-26T15:00:00.000Z",
  }),
  defineProduct({
    id: "bundle-mi-primera-guitarra",
    slug: "mi-primera-guitarra",
    sku: "BND-PRIMERA-GUITARRA",
    name: "Mi Primera Guitarra",
    brandId: "brand-mansion",
    categorySlug: "guitarras",
    subcategorySlug: "electricas",
    shortDescription:
      "Guitarra, amplificador y accesorios esenciales para empezar a tocar el mismo día.",
    description:
      "Un paquete pensado para quien compra su primera guitarra eléctrica: Squier Telecaster, amplificador Fender de práctica, cable, gig bag y púas. Todo lo necesario para ensayar en casa sin compras adicionales.",
    images: productImages(
      "Squier-Classic-Vibe-'60s-Telecaster-butterscotch-frente.png",
      "Fender-Frontman-10G-frente.png",
      "Fender-Cable-Instrumental-3m-arriba.png",
      "Fender-Gig-Bag-Guitarra-fe1225-frente.png",
      "D'Addario-Púas-12-unidades-todas.png",
    ),
    variants: [
      {
        id: "var-bundle-primera-guitarra",
        sku: "BND-PRIMERA-GUITARRA-STD",
        label: "Bundle completo",
        price: primeraGuitarra.price,
        compareAtPrice: primeraGuitarra.compareAtPrice,
        stock: primeraGuitarra.stock,
      },
    ],
    compareAtPrice: primeraGuitarra.compareAtPrice,
    specs: [
      {
        title: "Contenido",
        rows: [
          { label: "Guitarra", value: "Squier Classic Vibe '60s Telecaster" },
          { label: "Amplificador", value: "Fender Frontman 10G" },
          { label: "Estuche", value: "Fender gig bag" },
          { label: "Accesorios", value: "Cable de 3 m y 12 púas" },
        ],
      },
      {
        title: "Beneficios",
        rows: [
          { label: "Ahorro", value: "10% frente a comprar por separado" },
          { label: "Listo para", value: "Practicar desde el primer día" },
          { label: "Garantía", value: "1 año en todos los componentes" },
          { label: "Envío", value: "Gratis" },
        ],
      },
    ],
    filterAttributes: { strings: 6, pickups: "ss", colorFamily: ["Butterscotch"] },
    whatsInTheBox: [
      "Squier Classic Vibe '60s Telecaster",
      "Fender Frontman 10G",
      "Fender gig bag",
      "Cable Fender de 3 m",
      "12 púas D'Addario",
    ],
    crossSellIds: [
      "prod-squier-classic-vibe-60s-tele",
      "prod-fender-frontman-10g",
      "prod-fender-gig-bag",
    ],
    tags: ["bundle", "primera guitarra", "principiante", "oferta"],
    isBundle: true,
    bundleItems: primeraGuitarra.bundleItems,
    createdAt: "2026-06-27T15:00:00.000Z",
  }),
  defineProduct({
    id: "bundle-pedalboard-pro",
    slug: "pedalboard-pro",
    sku: "BND-PEDALBOARD-PRO",
    name: "Pedalboard Pro",
    brandId: "brand-mansion",
    categorySlug: "amplificadores-efectos",
    subcategorySlug: "pedales",
    shortDescription:
      "Tres pedales clásicos, cables y fuente aislada para montar una pedalboard completa.",
    description:
      "El Pedalboard Pro combina distorsión, overdrive y un Tube Screamer con los cables y la fuente necesarios para alimentarlos. Es una base sólida para armar tu primera pedalboard profesional.",
    images: productImages(
      "Boss-DS-1-Distortion-frente.png",
      "Boss-BD-2-Blues-Driver-frente.png",
      "Ibanez-TS9-Tube-Screamer-frente.png",
      "Fender-Cable-Instrumental-3m-arriba.png",
      "Fuente-9V.png",
    ),
    variants: [
      {
        id: "var-bundle-pedalboard-pro",
        sku: "BND-PEDALBOARD-PRO-STD",
        label: "Bundle completo",
        price: pedalboard.price,
        compareAtPrice: pedalboard.compareAtPrice,
        stock: pedalboard.stock,
      },
    ],
    compareAtPrice: pedalboard.compareAtPrice,
    specs: [
      {
        title: "Contenido",
        rows: [
          { label: "Pedales", value: "Boss DS-1, Boss BD-2 e Ibanez TS9" },
          { label: "Cables", value: "2 cables Fender de 3 m" },
          { label: "Fuente", value: "Mansión Instrumental 9 V aislada" },
          { label: "Salidas", value: "6 salidas para pedales" },
        ],
      },
      {
        title: "Beneficios",
        rows: [
          { label: "Ahorro", value: "10% frente a comprar por separado" },
          { label: "Listo para", value: "Armar la pedalboard" },
          { label: "Garantía", value: "1 año en todos los componentes" },
          { label: "Envío", value: "Gratis" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Naranja"] },
    whatsInTheBox: [
      "Boss DS-1 Distortion",
      "Boss BD-2 Blues Driver",
      "Ibanez TS9 Tube Screamer",
      "Fuente de 9 V con 6 salidas",
      "2 cables instrumentales",
    ],
    crossSellIds: ["prod-boss-ds-1", "prod-boss-bd-2", "prod-ibanez-ts9"],
    tags: ["bundle", "pedalboard", "pedales", "oferta", "guitarra"],
    isBundle: true,
    bundleItems: pedalboard.bundleItems,
    createdAt: "2026-06-28T15:00:00.000Z",
  }),
  defineProduct({
    id: "bundle-synth-starter",
    slug: "synth-starter",
    sku: "BND-SYNTH-STARTER",
    name: "Synth Starter",
    brandId: "brand-mansion",
    categorySlug: "teclados-sintetizadores",
    subcategorySlug: "sintetizadores",
    shortDescription:
      "Sintetizador analógico, controlador MIDI, cable y soporte para empezar a producir.",
    description:
      "Synth Starter une el carácter del Behringer Model D con el control práctico del Akai MPK Mini, más el cable y el soporte para dejar el setup listo. Ideal para quienes quieren explorar síntesis y producción sin complicaciones.",
    variants: [
      {
        id: "var-bundle-synth-starter",
        sku: "BND-SYNTH-STARTER-STD",
        label: "Bundle completo",
        price: synthStart.price,
        compareAtPrice: synthStart.compareAtPrice,
        stock: synthStart.stock,
      },
    ],
    compareAtPrice: synthStart.compareAtPrice,
    specs: [
      {
        title: "Contenido",
        rows: [
          { label: "Sintetizador", value: "Behringer Model D" },
          { label: "Controlador", value: "Akai MPK Mini MK3" },
          { label: "Cable", value: "Fender instrumental de 3 m" },
          { label: "Soporte", value: "Yamaha para teclado" },
        ],
      },
      {
        title: "Beneficios",
        rows: [
          { label: "Ahorro", value: "10% frente a comprar por separado" },
          { label: "Listo para", value: "Producir y experimentar" },
          { label: "Garantía", value: "1 año en todos los componentes" },
          { label: "Envío", value: "Gratis" },
        ],
      },
    ],
    filterAttributes: { colorFamily: ["Negro"] },
    whatsInTheBox: [
      "Behringer Model D",
      "Akai MPK Mini MK3",
      "Cable Fender de 3 m",
      "Soporte Yamaha para teclado",
    ],
    crossSellIds: [
      "prod-behringer-model-d",
      "prod-akai-mpk-mini-mk3",
      "prod-yamaha-keyboard-stand",
    ],
    tags: ["bundle", "sintetizador", "producción", "oferta", "home-studio"],
    isBundle: true,
    bundleItems: synthStart.bundleItems,
    createdAt: "2026-06-29T15:00:00.000Z",
  }),
];
