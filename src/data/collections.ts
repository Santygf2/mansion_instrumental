// FASE 1B: colecciones editoriales, producto estrella y destacados.
import { placeholderImage } from "@/lib/placeholder-image";
import type { Collection } from "@/types";

export const collections: Collection[] = [
  {
    slug: "home-studio",
    title: "Home Studio",
    tagline: "Graba tus ideas con una interfaz, un micrófono y monitores confiables.",
    productIds: [
      "prod-focusrite-scarlett-2i2-gen4",
      "prod-audio-technica-at2020",
      "prod-yamaha-hs5",
      "prod-shure-sm58",
      "prod-akai-mpk-mini-mk3",
      "prod-fender-cable-3m",
      "bundle-home-studio-starter",
    ],
    heroImage: placeholderImage({ label: "Home Studio", hue: 265, index: 0 }),
  },
  {
    slug: "primera-guitarra",
    title: "Primera Guitarra",
    tagline: "Todo lo que necesitas para empezar a tocar sin compras de última hora.",
    productIds: [
      "prod-squier-classic-vibe-60s-tele",
      "prod-fender-frontman-10g",
      "prod-fender-cable-3m",
      "prod-fender-gig-bag",
      "prod-daddario-picks-12",
      "prod-yamaha-f310",
      "bundle-mi-primera-guitarra",
    ],
    heroImage: placeholderImage({ label: "Primera Guitarra", hue: 24, index: 1 }),
  },
  {
    slug: "pedalboard-pro",
    title: "Pedalboard Pro",
    tagline: "Del overdrive a la distorsión: arma una pedalboard completa y ordenada.",
    productIds: [
      "prod-boss-ds-1",
      "prod-boss-bd-2",
      "prod-ibanez-ts9",
      "prod-boss-gt-1",
      "prod-mansion-power-supply-9v",
      "prod-boss-cable-6m",
      "bundle-pedalboard-pro",
    ],
    heroImage: placeholderImage({ label: "Pedalboard Pro", hue: 18, index: 2 }),
  },
];

export const heroProductId: string = "prod-gibson-les-paul-standard-50s";

export const featuredProductIds: string[] = [
  "prod-fender-player-ii-strat",
  "prod-gibson-les-paul-standard-50s",
  "prod-fender-player-precision-bass",
  "prod-boss-katana-50-mk2",
  "prod-focusrite-scarlett-2i2-gen4",
  "prod-pearl-roadshow",
  "prod-yamaha-p45",
  "bundle-mi-primera-guitarra",
];
