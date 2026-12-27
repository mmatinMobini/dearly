import type { Look, Product } from '../lib/types';
import { ONE_SIZE, APPAREL_SIZES } from '../lib/types';

const sizes = APPAREL_SIZES;

export const PRODUCTS: readonly Product[] = [
  {
    id: 'orbit-puffer',
    name: 'Orbit Puffer',
    figure: 'Fig. 01',
    category: 'Outerwear',
    price: 248,
    tagline: 'The cloud that holds its shape.',
    description:
      'A cropped, high-neck puffer built from pillowy baffles that keep their volume in orbit. Dropped shoulders and a boxy body leave room for a hoodie underneath; the funnel collar zips right up to the weather.',
    colorways: [
      { id: 'volt', name: 'Volt', hex: '#d8ff57', print: '#101114' },
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#f2efe6' },
      { id: 'chalk', name: 'Chalk', hex: '#f2efe6', print: '#101114' },
      { id: 'ember', name: 'Ember', hex: '#ff5c3a', print: '#101114' },
    ],
    sizes,
    defaultSize: 'M',
    fit: 'Boxy · cropped',
    fitNote:
      'Boxy and cropped with a dropped shoulder. Take your usual size to layer a hoodie underneath, or size down for a closer fit.',
    details: [
      'Five-baffle quilt with a tall funnel collar',
      'Two zip pockets and a two-way front zip',
      'Elastic cuffs and a softly gathered hem',
      'Recycled ripstop shell with a matte, dry hand-feel',
    ],
    composition: '100% recycled nylon shell · 100% recycled polyester fill',
    care: 'Machine wash cold on gentle. Tumble dry low with dryer balls to re-loft the fill.',
    specs: [
      { label: 'Length', value: '62 cm in size M' },
      { label: 'Weight', value: '620 g' },
      { label: 'Warmth', value: 'Cool to cold · 0–12°C' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#e2dcd1', ink: '#15140f' },
    isNew: true,
    cardOrder: 1,
  },
  {
    id: 'halo-hoodie',
    name: 'Halo Hoodie',
    figure: 'Fig. 02',
    category: 'Tops',
    price: 148,
    tagline: 'A hood with its own gravity.',
    description:
      'An oversized fleece hoodie with a rolled, sculptural hood, dropped shoulders, and a pillowy kangaroo pocket. Heavyweight loopback fleece that gets softer with every wash and never loses its slouch.',
    colorways: [
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#f2efe6' },
      { id: 'chalk', name: 'Chalk', hex: '#f2efe6', print: '#101114' },
      { id: 'moss', name: 'Moss', hex: '#3e5641', print: '#ffd75e' },
      { id: 'tomato', name: 'Tomato', hex: '#ff5c3a', print: '#101114' },
    ],
    sizes,
    defaultSize: 'M',
    fit: 'Oversized · dropped shoulder',
    fitNote:
      'Oversized through the body with a dropped shoulder. Take your usual size for the intended slouch, or size down for a cleaner line.',
    details: [
      'Heavyweight 480 gsm loopback fleece',
      'Double-layer rolled hood with flat drawcords',
      'Pillowy kangaroo pocket with bar-tacked openings',
      'Ribbed cuffs and hem that hold their shape',
    ],
    composition: '80% organic cotton · 20% recycled cotton · 480 gsm',
    care: 'Machine wash cold inside out with like colours. Dry flat or tumble low.',
    specs: [
      { label: 'Length', value: '70 cm in size M' },
      { label: 'Weight', value: '780 g' },
      { label: 'Fabric', value: '480 gsm loopback fleece' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#e7e1d5', ink: '#15140f' },
    cardOrder: 2,
  },
  {
    id: 'drape-tee',
    name: 'Drape Tee',
    figure: 'Fig. 03',
    category: 'Tops',
    price: 78,
    tagline: 'Weight where it matters.',
    description:
      'A boxy heavyweight tee cut wide through the body so the hem falls in soft, irregular folds. The ribbed crew neck keeps its shape and the studio print is original to MORPH.',
    colorways: [
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#f2efe6' },
      { id: 'ink', name: 'Ink', hex: '#14151a', print: '#d8ff57' },
      { id: 'chalk', name: 'Chalk', hex: '#f2efe6', print: '#1f3cff' },
      { id: 'tomato', name: 'Tomato', hex: '#ff5c3a', print: '#101114' },
    ],
    sizes,
    defaultSize: 'M',
    fit: 'Relaxed · boxy',
    fitNote:
      'Relaxed and boxy with a wide sleeve. Take your usual size for the full drape, or size down if you prefer a standard tee fit.',
    details: [
      '260 gsm compact organic cotton jersey',
      'Wide ribbed crew neck with a clean back-neck tape',
      'Boxy sleeve and softly curved hem',
      'Original MORPH studio print',
    ],
    composition: '100% organic cotton jersey · 260 gsm',
    care: 'Machine wash cold inside out. Line dry in shade. Warm iron on reverse.',
    specs: [
      { label: 'Length', value: '72 cm in size M' },
      { label: 'Weight', value: '290 g' },
      { label: 'Fabric', value: '260 gsm compact jersey' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#eae4da', ink: '#15140f' },
    cardOrder: 3,
  },
  {
    id: 'pleat-trouser',
    name: 'Pleat Trouser',
    figure: 'Fig. 04',
    category: 'Bottoms',
    price: 168,
    tagline: 'Volume with a waist.',
    description:
      'High-waisted, wide-leg trousers with double front pleats that open into a fluid drape. A clean waistband, belt loops, and a pressed crease down each leg keep all that volume intentional.',
    colorways: [
      { id: 'sand', name: 'Sand', hex: '#d8c7a8', print: '#101114' },
      { id: 'ink', name: 'Ink', hex: '#14151a', print: '#101114' },
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#101114' },
    ],
    sizes,
    defaultSize: 'M',
    fit: 'High rise · wide leg',
    fitNote:
      'High rise with a generous wide leg. Take your usual size; the half-elastic back panel gives about 4 cm of stretch.',
    details: [
      'Double front pleats and a pressed centre crease',
      'Half-elastic back waistband with belt loops',
      'Deep slant pockets and a concealed hook closure',
      'Fluid, weighty twill with a dry matte finish',
    ],
    composition: '68% recycled polyester · 30% viscose · 2% elastane',
    care: 'Machine wash cold on gentle. Hang to dry. Steam to release creases.',
    specs: [
      { label: 'Inseam', value: '78 cm in size M' },
      { label: 'Rise', value: '34 cm in size M' },
      { label: 'Leg opening', value: '31 cm in size M' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#e4ded3', ink: '#15140f' },
    cardOrder: 4,
  },
  {
    id: 'cloud-knit',
    name: 'Cloud Knit',
    figure: 'Fig. 05',
    category: 'Tops',
    price: 188,
    tagline: 'A sweater you can lean on.',
    description:
      'A chunky oversized crewneck knitted in broad ribs, with balloon sleeves that gather into deep cuffs. Soft, dense, and a little bit absurd — in the best way.',
    colorways: [
      { id: 'butter', name: 'Butter', hex: '#ffd75e', print: '#101114' },
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#f2efe6' },
      { id: 'moss', name: 'Moss', hex: '#3e5641', print: '#ffd75e' },
      { id: 'chalk', name: 'Chalk', hex: '#f2efe6', print: '#101114' },
    ],
    sizes,
    defaultSize: 'M',
    fit: 'Oversized · balloon sleeve',
    fitNote:
      'Oversized with a full balloon sleeve that gathers at the cuff. Take your usual size for maximum volume.',
    details: [
      'Broad 2×2 rib knit with a soft, dense hand-feel',
      'Balloon sleeve gathered into a deep ribbed cuff',
      'Rolled mock neck and ribbed hem',
      'Recycled wool blend that resists pilling',
    ],
    composition: '55% recycled wool · 30% acrylic · 15% recycled polyamide',
    care: 'Hand wash cold with wool detergent. Dry flat, reshape while damp.',
    specs: [
      { label: 'Length', value: '64 cm in size M' },
      { label: 'Weight', value: '540 g' },
      { label: 'Gauge', value: '3 gg chunky rib' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#ebe4d8', ink: '#15140f' },
    cardOrder: 5,
  },
  {
    id: 'loop-cap',
    name: 'Loop Cap',
    figure: 'Fig. 06',
    category: 'Accessories',
    price: 48,
    tagline: 'The finishing orbit.',
    description:
      'A six-panel cap with a pre-curved brim, stitched seams, and an adjustable strap at the back. Washed cotton twill with tonal MORPH embroidery on the front panel.',
    colorways: [
      { id: 'cobalt', name: 'Cobalt', hex: '#1f3cff', print: '#f2efe6' },
      { id: 'tomato', name: 'Tomato', hex: '#ff5c3a', print: '#101114' },
      { id: 'volt', name: 'Volt', hex: '#d8ff57', print: '#101114' },
    ],
    sizes: [ONE_SIZE],
    defaultSize: ONE_SIZE,
    fit: 'One size · adjustable',
    fitNote: 'One size fits most, with a metal slider strap adjusting from 54 to 60 cm.',
    details: [
      'Six-panel crown with stitched seams and a top button',
      'Pre-curved brim with a bound edge',
      'Adjustable back strap with a metal buckle',
      'Washed cotton twill with front embroidery',
    ],
    composition: '100% cotton twill · metal buckle',
    care: 'Spot clean with a damp cloth. Air dry away from direct heat.',
    specs: [
      { label: 'Fit', value: '54–60 cm adjustable' },
      { label: 'Brim', value: '7 cm pre-curved' },
      { label: 'Crown', value: 'Six panel, mid profile' },
      { label: 'Origin', value: 'Made in a small run · demo data' },
    ],
    stage: { bg: '#e6e1d7', ink: '#15140f' },
    cardOrder: 6,
  },
] as const;

export const LOOK: Look = {
  id: 'after-hours',
  index: 'Look 01',
  title: 'After Hours',
  subtitle: 'Puffer · Trouser · Cap',
  description:
    'A cropped volt cloud over wide sand trousers, finished with a tomato cap. Three pieces that hold their shape together — spin the look, then take all three home.',
  items: [
    { productId: 'orbit-puffer', colorId: 'volt', size: 'M' },
    { productId: 'pleat-trouser', colorId: 'sand', size: 'M' },
    { productId: 'loop-cap', colorId: 'tomato', size: ONE_SIZE },
  ],
};

export function getProduct(id: string): Product {
  const product = PRODUCTS.find((item) => item.id === id);
  if (!product) {
    throw new Error(`Unknown product: ${id}`);
  }
  return product;
}

export function findProduct(id: string): Product | undefined {
  return PRODUCTS.find((item) => item.id === id);
}

export function getColorway(product: Product, colorId: string): Product['colorways'][number] {
  return product.colorways.find((color) => color.id === colorId) ?? product.colorways[0];
}
