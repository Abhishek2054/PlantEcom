import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CATALOG_PRODUCTS,
  FIELD_LIMITS,
  makeCartItemDocId,
  type CartItemLocal,
  type OrderLineItem,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type ShippingDetails,
  type VerifiedOrder,
} from '../shared/catalog';
import { OperationType, db, handleFirestoreError, type User } from './firebase';

const LOCAL_CART_KEY = 'kuroda_atelier_cart_v1';
const LOCAL_ORDERS_KEY = 'kuroda_atelier_orders_v1';

export function loadLocalCart(): CartItemLocal[] {
  try {
    const raw = localStorage.getItem(LOCAL_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItemLocal =>
        typeof item?.productId === 'string' &&
        typeof item?.variant === 'string' &&
        Number.isInteger(item?.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= FIELD_LIMITS.maxCartQuantity,
    );
  } catch {
    return [];
  }
}

export function saveLocalCart(items: CartItemLocal[]) {
  try {
    localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalOrders(): VerifiedOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrder(order: VerifiedOrder) {
  try {
    const existing = loadLocalOrders();
    const next = [order, ...existing.filter((o) => o.orderNumber !== order.orderNumber)].slice(0, 20);
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) return;
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(userRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Customer').slice(0, 80);
    if (!snap.exists()) {
      await setDoc(userRef, {
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadSavedContact(uid: string): Promise<Partial<ShippingDetails> | null> {
  const path = `users/${uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      fullName: typeof data.fullName === 'string' ? data.fullName : '',
      email: typeof data.email === 'string' ? data.email : '',
      phone: typeof data.phone === 'string' ? data.phone : '',
      address: typeof data.address === 'string' ? data.address : '',
      city: typeof data.city === 'string' ? data.city : '',
      postalCode: typeof data.postalCode === 'string' ? data.postalCode : '',
      country: typeof data.country === 'string' ? data.country : '',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserContact(uid: string, shipping: ShippingDetails): Promise<void> {
  const path = `users/${uid}/private/contact`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'contact'), {
      fullName: shipping.fullName.slice(0, FIELD_LIMITS.fullNameMax),
      email: shipping.email.slice(0, FIELD_LIMITS.emailMax),
      phone: shipping.phone.slice(0, FIELD_LIMITS.phoneMax),
      address: shipping.address.slice(0, FIELD_LIMITS.addressMax),
      city: shipping.city.slice(0, FIELD_LIMITS.cityMax),
      postalCode: shipping.postalCode.slice(0, FIELD_LIMITS.postalCodeMax),
      country: shipping.country.slice(0, FIELD_LIMITS.countryMax),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCloudCart(uid: string): Promise<CartItemLocal[]> {
  const path = `users/${uid}/cartItems`;
  try {
    const q = query(collection(db, 'users', uid, 'cartItems'), limit(25));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          productId: String(data.productId || ''),
          variant: String(data.variant || ''),
          quantity: Number(data.quantity || 1),
        };
      })
      .filter(
        (item) =>
          FIELD_LIMITS.idPattern.test(item.productId) &&
          item.quantity >= 1 &&
          item.quantity <= FIELD_LIMITS.maxCartQuantity,
      );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertCloudCartItem(uid: string, item: CartItemLocal): Promise<void> {
  const docId = makeCartItemDocId(item.productId, item.variant);
  const path = `users/${uid}/cartItems/${docId}`;
  const ref = doc(db, 'users', uid, 'cartItems', docId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        variant: item.variant.slice(0, FIELD_LIMITS.variantMax),
        quantity: Math.min(FIELD_LIMITS.maxCartQuantity, Math.max(1, Math.trunc(item.quantity))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        productId: item.productId,
        variant: item.variant.slice(0, FIELD_LIMITS.variantMax),
        quantity: Math.min(FIELD_LIMITS.maxCartQuantity, Math.max(1, Math.trunc(item.quantity))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeCloudCartItem(uid: string, productId: string, variant: string): Promise<void> {
  const docId = makeCartItemDocId(productId, variant);
  const path = `users/${uid}/cartItems/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cartItems', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearCloudCart(uid: string, items: CartItemLocal[]): Promise<void> {
  if (items.length === 0) return;
  const path = `users/${uid}/cartItems`;
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      const docId = makeCartItemDocId(item.productId, item.variant);
      batch.delete(doc(db, 'users', uid, 'cartItems', docId));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export interface CreateOrderInput {
  userId: string;
  orderNumber: string;
  shipping: ShippingDetails;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  cardLast4?: string;
  cardBrand?: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  lineItems: OrderLineItem[];
}

export async function saveOrderToCloud(input: CreateOrderInput): Promise<VerifiedOrder> {
  const orderId = `ord_${input.orderNumber.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now()}`;
  const path = `orders/${orderId}`;

  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);

    const orderPayload: Record<string, unknown> = {
      orderNumber: input.orderNumber,
      userId: input.userId,
      customerName: input.shipping.fullName.slice(0, FIELD_LIMITS.fullNameMax),
      customerEmail: input.shipping.email.slice(0, FIELD_LIMITS.emailMax),
      shippingAddress: input.shipping.address.slice(0, FIELD_LIMITS.addressMax),
      shippingCity: input.shipping.city.slice(0, FIELD_LIMITS.cityMax),
      shippingPostalCode: input.shipping.postalCode.slice(0, FIELD_LIMITS.postalCodeMax),
      shippingCountry: input.shipping.country.slice(0, FIELD_LIMITS.countryMax),
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      paymentReference: input.paymentReference.slice(0, 120),
      subtotalCents: input.subtotalCents,
      shippingCents: input.shippingCents,
      taxCents: input.taxCents,
      totalCents: input.totalCents,
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (input.cardLast4) {
      orderPayload.cardLast4 = input.cardLast4.slice(0, 4);
    }
    if (input.cardBrand) {
      orderPayload.cardBrand = input.cardBrand.slice(0, 32);
    }

    batch.set(orderRef, orderPayload);

    input.lineItems.forEach((line, index) => {
      const itemId = `item_${index + 1}_${line.productId}`.slice(0, FIELD_LIMITS.idMax);
      const itemRef = doc(db, 'orders', orderId, 'items', itemId);
      batch.set(itemRef, {
        orderId,
        productId: line.productId,
        productName: line.productName.slice(0, 120),
        sku: line.sku.slice(0, 32),
        variant: line.variant.slice(0, 64),
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: line.lineTotalCents,
      });
    });

    await batch.commit();

    return {
      id: orderId,
      orderNumber: input.orderNumber,
      userId: input.userId,
      customerName: input.shipping.fullName,
      customerEmail: input.shipping.email,
      shippingAddress: input.shipping.address,
      shippingCity: input.shipping.city,
      shippingPostalCode: input.shipping.postalCode,
      shippingCountry: input.shipping.country,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
      paymentReference: input.paymentReference,
      cardLast4: input.cardLast4,
      cardBrand: input.cardBrand,
      subtotalCents: input.subtotalCents,
      shippingCents: input.shippingCents,
      taxCents: input.taxCents,
      totalCents: input.totalCents,
      status: 'confirmed',
      items: input.lineItems,
      createdAtIso: new Date().toISOString(),
      source: 'cloud',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<VerifiedOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(25));
    const snap = await getDocs(q);

    const orders: VerifiedOrder[] = await Promise.all(
      snap.docs.map(async (orderDoc) => {
        const data = orderDoc.data();
        const itemsSnap = await getDocs(
          query(collection(db, 'orders', orderDoc.id, 'items'), limit(25)),
        );
        const items: OrderLineItem[] = itemsSnap.docs.map((itemDoc) => {
          const item = itemDoc.data();
          return {
            productId: String(item.productId || ''),
            productName: String(item.productName || ''),
            sku: String(item.sku || ''),
            variant: String(item.variant || ''),
            quantity: Number(item.quantity || 1),
            unitPriceCents: Number(item.unitPriceCents || 0),
            lineTotalCents: Number(item.lineTotalCents || 0),
          };
        });

        const createdAtIso =
          typeof data.createdAt?.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();

        return {
          id: orderDoc.id,
          orderNumber: String(data.orderNumber || ''),
          userId: String(data.userId || ''),
          customerName: String(data.customerName || ''),
          customerEmail: String(data.customerEmail || ''),
          shippingAddress: String(data.shippingAddress || ''),
          shippingCity: String(data.shippingCity || ''),
          shippingPostalCode: String(data.shippingPostalCode || ''),
          shippingCountry: String(data.shippingCountry || ''),
          paymentMethod: data.paymentMethod as PaymentMethod,
          paymentStatus: data.paymentStatus as PaymentStatus,
          paymentReference: String(data.paymentReference || ''),
          cardLast4: typeof data.cardLast4 === 'string' ? data.cardLast4 : undefined,
          cardBrand: typeof data.cardBrand === 'string' ? data.cardBrand : undefined,
          subtotalCents: Number(data.subtotalCents || 0),
          shippingCents: Number(data.shippingCents || 0),
          taxCents: Number(data.taxCents || 0),
          totalCents: Number(data.totalCents || 0),
          status: data.status as VerifiedOrder['status'],
          items,
          createdAtIso,
          source: 'cloud',
        };
      }),
    );

    return orders.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function cancelCloudOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function syncCatalogOverrides(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, 'products'), where('published', '==', true), limit(24));
    const snap = await getDocs(q);
    if (snap.empty) return CATALOG_PRODUCTS;

    const overrideMap = new Map<string, Partial<Product>>();
    for (const d of snap.docs) {
      const data = d.data();
      overrideMap.set(d.id, {
        priceCents: typeof data.priceCents === 'number' ? data.priceCents : undefined,
        stock: typeof data.stock === 'number' ? data.stock : undefined,
        editionTag: typeof data.editionTag === 'string' ? data.editionTag : undefined,
      });
    }

    return CATALOG_PRODUCTS.map((p) => {
      const override = overrideMap.get(p.id);
      return override
        ? {
            ...p,
            priceCents: override.priceCents ?? p.priceCents,
            stock: override.stock ?? p.stock,
            editionTag: override.editionTag ?? p.editionTag,
          }
        : p;
    });
  } catch {
    return CATALOG_PRODUCTS;
  }
}
