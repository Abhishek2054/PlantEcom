export type ProductCategory =
  | 'Lighting'
  | 'Tabletop'
  | 'Hardware'
  | 'Furniture'
  | 'Textiles';

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  priceCents: number;
  stock: number;
  shortDescription: string;
  description: string;
  dimensions: string;
  materials: string;
  variants: string[];
  imageUrl: string;
  editionTag?: string;
  published: boolean;
}

export interface CartItemLocal {
  productId: string;
  variant: string;
  quantity: number;
}

export interface ShippingDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export type PaymentMethod = 'card' | 'wallet' | 'cod';
export type PaymentStatus = 'authorized' | 'paid' | 'pending_cod';
export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderLineItem {
  productId: string;
  productName: string;
  sku: string;
  variant: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
}

export interface VerifiedOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  cardLast4?: string;
  cardBrand?: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  status: OrderStatus;
  items: OrderLineItem[];
  createdAtIso: string;
  source: 'cloud' | 'local';
}

export const FIELD_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  skuPattern: /^[A-Z0-9-]+$/,
  fullNameMax: 100,
  emailMax: 160,
  phoneMax: 32,
  addressMax: 240,
  cityMax: 80,
  postalCodeMax: 24,
  countryMax: 80,
  variantMax: 64,
  maxCartQuantity: 20,
} as const;

export const FREE_SHIPPING_THRESHOLD_CENTS = 25000;
export const STANDARD_SHIPPING_CENTS = 1800;
export const TAX_RATE = 0.0825;

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_atelier_collection_1797427211784.jpg';

export const CATALOG_PRODUCTS: Product[] = [
  {
    id: 'monolith-halo-lamp',
    sku: 'KA-LT-01',
    name: 'Monolith Halo Desk Lamp',
    category: 'Lighting',
    priceCents: 34000,
    stock: 14,
    shortDescription:
      'CNC-turned aluminum task lamp with warm 2700K optical diffuser.',
    description:
      'Machined from solid 6061 aerospace aluminum and finished in bead-blasted anodizing, the Monolith Halo Desk Lamp casts glare-free indirect illumination across studio work surfaces. Features a weighted solid base, braided textile cord, and stepless rotary dimming.',
    dimensions: '380 mm H × 145 mm Ø Shade × 130 mm Base',
    materials: 'Bead-blasted 6061 aluminum, opal polycarbonate diffuser',
    variants: ['Brushed Aluminum', 'Anodized Graphite'],
    imageUrl: '/src/assets/images/product_monolith_lamp_1797427211991.jpg',
    editionTag: 'In Stock',
    published: true,
  },
  {
    id: 'kuro-pour-over-set',
    sku: 'KA-TB-02',
    name: 'Kuro Charcoal Pour-Over Set',
    category: 'Tabletop',
    priceCents: 16500,
    stock: 22,
    shortDescription:
      'Hand-thrown iron-rich stoneware dripper, glass-windowed carafe, and cup.',
    description:
      'Wheel-thrown in small batches using iron-flecked Mashiko clay and fired in reduction atmosphere for a dry matte basalt exterior. Includes a precision-ribbed conical dripper, borosilicate inspection carafe sleeve, and matching 240 ml tasting cup.',
    dimensions: '215 mm H × 115 mm Ø Carafe (550 ml capacity)',
    materials: 'Reduction-fired stoneware, heat-resistant borosilicate',
    variants: ['Matte Basalt', 'Raw Ash'],
    imageUrl: '/src/assets/images/product_stoneware_carafe_1797427212040.jpg',
    editionTag: 'Small Batch',
    published: true,
  },
  {
    id: 'brass-desk-valet',
    sku: 'KA-HW-03',
    name: 'Machined Brass Desk Valet',
    category: 'Hardware',
    priceCents: 21000,
    stock: 9,
    shortDescription:
      'Milled C360 solid brass tray with integrated pen channel and notebook bay.',
    description:
      'Milled from a single 1.9 kg billet of C360 architectural brass, this desktop valet organizes A6 notebooks, precision scales, and fountain pens with zero rattles. Cork underside pads protect timber and stone desk surfaces while the unlacquered brass develops a quiet patina.',
    dimensions: '260 mm W × 175 mm D × 18 mm H',
    materials: 'Unlacquered C360 solid brass, natural Portuguese cork base',
    variants: ['Raw Brushed Brass', 'Aged Bronze'],
    imageUrl: '/src/assets/images/product_brass_tray_1797427211853.jpg',
    editionTag: 'Limited Run',
    published: true,
  },
  {
    id: 'sora-oak-stool',
    sku: 'KA-FN-04',
    name: 'Sora Smoked Oak Low Stool',
    category: 'Furniture',
    priceCents: 58000,
    stock: 6,
    shortDescription:
      'Hand-dished solid white oak stool with exposed wedged tenon joinery.',
    description:
      'Crafted from kiln-dried quarter-sawn white oak and fumed with organic tannins for a deep umber grain. A subtle concave saddle seat and wedged mortise-and-tenon stretchers lend sculptural poise whether used as occasional seating or an architectural bedside plinth.',
    dimensions: '440 mm W × 290 mm D × 430 mm H',
    materials: 'Fumed solid white oak, hand-rubbed linseed oil finish',
    variants: ['Smoked Oak', 'Natural Soaped Oak'],
    imageUrl: '/src/assets/images/product_oak_stool_1797427212626.jpg',
    editionTag: 'Made to Order',
    published: true,
  },
  {
    id: 'flanders-linen-throw',
    sku: 'KA-TX-05',
    name: 'Flanders Heavyweight Linen Throw',
    category: 'Textiles',
    priceCents: 19500,
    stock: 18,
    shortDescription:
      'Shuttle-loomed 540 gsm undyed Belgian flax throw with raw selvedge fringe.',
    description:
      'Woven on historic shuttle looms from long-staple West Flanders flax without optical brighteners or synthetic softeners. Stonewashed once for supple drape while preserving crisp slub texture and breathable thermal weight across all seasons.',
    dimensions: '1450 mm × 2050 mm',
    materials: '100% unbleached Belgian flax linen (540 gsm)',
    variants: ['Undyed Oatmeal', 'Mineral Charcoal'],
    imageUrl: '/src/assets/images/product_linen_throw_1797427212372.jpg',
    editionTag: 'In Stock',
    published: true,
  },
  {
    id: 'vernier-brass-scale',
    sku: 'KA-HW-06',
    name: 'Vernier Brass Drafting Scale',
    category: 'Hardware',
    priceCents: 12500,
    stock: 16,
    shortDescription:
      'Laser-etched 300 mm architectural metric & imperial scale in solid brass.',
    description:
      'Engineered for architects, modelmakers, and studio draughtsmen. Precision laser-etched graduations in 1:20, 1:50, 1:100, and metric millimeters remain legible for decades. Chamfered bevel edges lift cleanly from drafting vellum without smudging ink.',
    dimensions: '312 mm L × 24 mm W × 4.5 mm H',
    materials: 'Solid C360 architectural brass, black oxide infill',
    variants: ['Metric 300mm', 'Architectural Dual'],
    imageUrl: '',
    editionTag: 'Blueprint Edition',
    published: true,
  },
];

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function calculateTotals(
  items: { productId: string; variant: string; quantity: number }[],
  products: Product[] = CATALOG_PRODUCTS,
) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let subtotalCents = 0;
  const lineItems: OrderLineItem[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product || !product.published) {
      throw new Error(`Unknown or unavailable product: ${item.productId}`);
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > FIELD_LIMITS.maxCartQuantity) {
      throw new Error(`Invalid quantity for ${product.name}`);
    }
    const validVariant = product.variants.includes(item.variant)
      ? item.variant
      : product.variants[0];
    const lineTotalCents = product.priceCents * item.quantity;
    subtotalCents += lineTotalCents;
    lineItems.push({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      variant: validVariant,
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      lineTotalCents,
    });
  }

  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : STANDARD_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  return {
    lineItems,
    subtotalCents,
    shippingCents,
    taxCents,
    totalCents,
  };
}

export function makeCartItemDocId(productId: string, variant: string): string {
  const slug = variant
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `${productId}__${slug}`.slice(0, FIELD_LIMITS.idMax);
}
