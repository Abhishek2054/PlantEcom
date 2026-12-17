import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  CATALOG_PRODUCTS,
  FIELD_LIMITS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  TAX_RATE,
  calculateTotals,
  type PaymentMethod,
  type PaymentStatus,
  type ShippingDetails,
} from './src/shared/catalog.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function luhnCheck(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function validateCardExpiry(expiry: string): boolean {
  const match = /^(\d{2})\s*\/\s*(\d{2,4})$/.exec(expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const rawYear = Number(match[2]);
  if (month < 1 || month > 12) return false;
  const fullYear = rawYear < 100 ? 2000 + rawYear : rawYear;
  const now = new Date();
  const expDate = new Date(fullYear, month, 0, 23, 59, 59);
  return expDate >= now;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateShipping(raw: unknown): { ok: true; data: ShippingDetails } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Shipping details are required.' };
  }
  const obj = raw as Record<string, unknown>;
  const fullName = sanitizeString(obj.fullName, FIELD_LIMITS.fullNameMax);
  const email = sanitizeString(obj.email, FIELD_LIMITS.emailMax);
  const phone = sanitizeString(obj.phone, FIELD_LIMITS.phoneMax);
  const address = sanitizeString(obj.address, FIELD_LIMITS.addressMax);
  const city = sanitizeString(obj.city, FIELD_LIMITS.cityMax);
  const postalCode = sanitizeString(obj.postalCode, FIELD_LIMITS.postalCodeMax);
  const country = sanitizeString(obj.country, FIELD_LIMITS.countryMax);

  if (fullName.length < 2) return { ok: false, error: 'Please enter a valid recipient full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Please enter a valid email address.' };
  if (address.length < 3) return { ok: false, error: 'Please enter a complete street address.' };
  if (city.length < 1) return { ok: false, error: 'Please enter a city.' };
  if (postalCode.length < 2) return { ok: false, error: 'Please enter a valid postal code.' };
  if (country.length < 2) return { ok: false, error: 'Please enter a destination country.' };

  return {
    ok: true,
    data: { fullName, email, phone, address, city, postalCode, country },
  };
}

async function createStripePaymentIntent(amountCents: number, currency: string, orderNumber: string, email: string) {
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) return null;

  const body = new URLSearchParams({
    amount: String(amountCents),
    currency: currency.toLowerCase(),
    'metadata[order_number]': orderNumber,
    receipt_email: email,
    'automatic_payment_methods[enabled]': 'true',
  });

  const resp = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Stripe gateway declined request (${resp.status}): ${errText.slice(0, 180)}`);
  }

  return (await resp.json()) as { id: string; status: string };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kuroda-atelier-api' });
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({ products: CATALOG_PRODUCTS });
  });

  app.get('/api/payments/config', (_req, res) => {
    const hasStripe = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
    res.json({
      gatewayMode: hasStripe ? 'stripe' : 'sandbox',
      supportedMethods: ['card', 'wallet', 'cod'],
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      standardShippingCents: STANDARD_SHIPPING_CENTS,
      taxRate: TAX_RATE,
    });
  });

  app.post('/api/payments/quote', (req, res) => {
    try {
      const items = req.body?.items;
      if (!Array.isArray(items) || items.length === 0 || items.length > 25) {
        return res.status(400).json({ error: 'Cart must contain between 1 and 25 items.' });
      }
      const sanitized = items.map((entry: unknown) => {
        const obj = (entry ?? {}) as Record<string, unknown>;
        return {
          productId: sanitizeString(obj.productId, FIELD_LIMITS.idMax),
          variant: sanitizeString(obj.variant, FIELD_LIMITS.variantMax),
          quantity: Number(obj.quantity),
        };
      });
      const totals = calculateTotals(sanitized, CATALOG_PRODUCTS);
      return res.json(totals);
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to compute quote.',
      });
    }
  });

  app.post('/api/payments/process', async (req, res) => {
    try {
      const rawItems = req.body?.items;
      if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > 25) {
        return res.status(400).json({ error: 'Order must contain between 1 and 25 line items.' });
      }

      const sanitizedItems = rawItems.map((entry: unknown) => {
        const obj = (entry ?? {}) as Record<string, unknown>;
        return {
          productId: sanitizeString(obj.productId, FIELD_LIMITS.idMax),
          variant: sanitizeString(obj.variant, FIELD_LIMITS.variantMax),
          quantity: Number(obj.quantity),
        };
      });

      const totals = calculateTotals(sanitizedItems, CATALOG_PRODUCTS);
      const shippingCheck = validateShipping(req.body?.shipping);
      if (!shippingCheck.ok) {
        return res.status(400).json({ error: shippingCheck.error });
      }

      const paymentMethod = req.body?.paymentMethod as PaymentMethod;
      if (!['card', 'wallet', 'cod'].includes(paymentMethod)) {
        return res.status(400).json({ error: 'Unsupported payment method.' });
      }

      const orderNumber = `KA-${crypto.randomInt(10000, 99999)}`;
      let paymentStatus: PaymentStatus = 'paid';
      let paymentReference = '';
      let cardLast4 = '';
      let cardBrand = '';
      let gatewayMode: 'stripe' | 'sandbox' = 'sandbox';

      if (paymentMethod === 'card') {
        const card = (req.body?.card ?? {}) as Record<string, unknown>;
        const rawDigits = typeof card.number === 'string' ? card.number.replace(/\D/g, '') : '';
        const expiry = typeof card.expiry === 'string' ? card.expiry : '';
        const cvc = typeof card.cvc === 'string' ? card.cvc.replace(/\D/g, '') : '';

        if (!luhnCheck(rawDigits)) {
          return res.status(400).json({ error: 'Card number failed validation. Check digits and try again.' });
        }
        if (!validateCardExpiry(expiry)) {
          return res.status(400).json({ error: 'Card expiration date must be a valid future MM/YY.' });
        }
        if (!/^\d{3,4}$/.test(cvc)) {
          return res.status(400).json({ error: 'Security code (CVC) must be 3 or 4 digits.' });
        }

        cardLast4 = rawDigits.slice(-4);
        cardBrand = detectCardBrand(rawDigits);

        const stripeIntent = await createStripePaymentIntent(
          totals.totalCents,
          'usd',
          orderNumber,
          shippingCheck.data.email,
        );

        if (stripeIntent) {
          gatewayMode = 'stripe';
          paymentReference = stripeIntent.id;
          paymentStatus = 'authorized';
        } else {
          paymentReference = `pay_ka_${crypto.randomBytes(8).toString('hex')}`;
          paymentStatus = 'paid';
        }
      } else if (paymentMethod === 'wallet') {
        const walletProvider = sanitizeString(req.body?.walletProvider, 24) || 'Express Pay';
        cardBrand = walletProvider;
        cardLast4 = '8842';
        paymentReference = `wal_ka_${crypto.randomBytes(8).toString('hex')}`;
        paymentStatus = 'paid';
      } else {
        // Cash on Delivery
        paymentReference = `cod_ka_${crypto.randomBytes(6).toString('hex')}`;
        paymentStatus = 'pending_cod';
        cardBrand = 'Cash on Delivery';
      }

      return res.json({
        verified: true,
        gatewayMode,
        orderNumber,
        paymentMethod,
        paymentStatus,
        paymentReference,
        cardLast4,
        cardBrand,
        shipping: shippingCheck.data,
        ...totals,
        authorizedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(400).json({
        error: err instanceof Error ? err.message : 'Payment authorization failed.',
      });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kuroda Atelier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
