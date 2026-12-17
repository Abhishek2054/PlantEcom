import { useCallback, useEffect, useState } from 'react';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from './lib/firebase';
import {
  cancelCloudOrder,
  clearCloudCart,
  ensureUserProfile,
  fetchCloudCart,
  fetchUserOrders,
  loadLocalCart,
  loadLocalOrders,
  loadSavedContact,
  removeCloudCartItem,
  saveLocalCart,
  saveLocalOrder,
  saveOrderToCloud,
  saveUserContact,
  syncCatalogOverrides,
  upsertCloudCartItem,
} from './lib/storeService';
import {
  CATALOG_PRODUCTS,
  FIELD_LIMITS,
  type CartItemLocal,
  type OrderLineItem,
  type PaymentMethod,
  type PaymentStatus,
  type Product,
  type ProductCategory,
  type ShippingDetails,
  type VerifiedOrder,
} from './shared/catalog';
import { CartDrawer } from './components/CartDrawer';
import { CatalogSection, type SortOption } from './components/CatalogSection';
import { CheckoutModal } from './components/CheckoutModal';
import { CraftAndOrdersSection } from './components/CraftAndOrdersSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ProductDetailModal } from './components/ProductDetailModal';

function StorefrontApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [cartItems, setCartItems] = useState<CartItemLocal[]>(() => loadLocalCart());
  const [orders, setOrders] = useState<VerifiedOrder[]>(() => loadLocalOrders());
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [savedContact, setSavedContact] = useState<Partial<ShippingDetails> | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState('');

  // Load any Firestore product overrides once on mount
  useEffect(() => {
    void syncCatalogOverrides().then(setProducts);
  }, []);

  // Auth listener and cloud sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);

      if (!nextUser) {
        setSavedContact(null);
        setOrders(loadLocalOrders());
        return;
      }

      if (!nextUser.emailVerified) {
        setAuthNotice('Please use a Google account with a verified email to sync orders.');
        return;
      }

      setAuthNotice('');
      try {
        await ensureUserProfile(nextUser);
        const [cloudCart, contact, cloudOrders] = await Promise.all([
          fetchCloudCart(nextUser.uid),
          loadSavedContact(nextUser.uid),
          fetchUserOrders(nextUser.uid),
        ]);

        // Merge guest cart items into cloud cart once
        const guestItems = loadLocalCart();
        if (guestItems.length > 0) {
          const mergedMap = new Map<string, CartItemLocal>();
          for (const c of cloudCart) {
            mergedMap.set(`${c.productId}__${c.variant}`, c);
          }
          for (const g of guestItems) {
            const key = `${g.productId}__${g.variant}`;
            const existing = mergedMap.get(key);
            const nextQty = Math.min(
              FIELD_LIMITS.maxCartQuantity,
              (existing?.quantity || 0) + g.quantity,
            );
            const nextItem = { ...g, quantity: nextQty };
            mergedMap.set(key, nextItem);
            await upsertCloudCartItem(nextUser.uid, nextItem);
          }
          const mergedList = Array.from(mergedMap.values());
          setCartItems(mergedList);
          saveLocalCart([]);
        } else {
          setCartItems(cloudCart);
        }

        setSavedContact(contact);
        const localOnly = loadLocalOrders().filter(
          (lo) => !cloudOrders.some((co) => co.orderNumber === lo.orderNumber),
        );
        setOrders([...cloudOrders, ...localOnly]);
      } catch (err) {
        console.error('Sync error:', err);
      }
    });

    return unsubscribe;
  }, []);

  const handleSignIn = async () => {
    setAuthNotice('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthNotice(
        err instanceof Error ? err.message : 'Unable to sign in with Google.',
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setCartItems(loadLocalCart());
  };

  const handleNavigateSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleAddToBag = async (product: Product, variant: string, quantity: number) => {
    const safeVariant = variant || product.variants[0] || 'Standard';
    const nextList = [...cartItems];
    const idx = nextList.findIndex(
      (i) => i.productId === product.id && i.variant === safeVariant,
    );

    let updatedItem: CartItemLocal;
    if (idx >= 0) {
      const nextQty = Math.min(FIELD_LIMITS.maxCartQuantity, nextList[idx].quantity + quantity);
      updatedItem = { ...nextList[idx], quantity: nextQty };
      nextList[idx] = updatedItem;
    } else {
      updatedItem = {
        productId: product.id,
        variant: safeVariant,
        quantity: Math.min(FIELD_LIMITS.maxCartQuantity, Math.max(1, quantity)),
      };
      nextList.push(updatedItem);
    }

    setCartItems(nextList);
    if (user && user.emailVerified) {
      await upsertCloudCartItem(user.uid, updatedItem);
    } else {
      saveLocalCart(nextList);
    }
  };

  const handleUpdateQuantity = async (
    productId: string,
    variant: string,
    nextQty: number,
  ) => {
    if (nextQty <= 0) {
      await handleRemoveItem(productId, variant);
      return;
    }
    const clamped = Math.min(FIELD_LIMITS.maxCartQuantity, nextQty);
    const nextList = cartItems.map((item) =>
      item.productId === productId && item.variant === variant
        ? { ...item, quantity: clamped }
        : item,
    );
    setCartItems(nextList);

    if (user && user.emailVerified) {
      await upsertCloudCartItem(user.uid, { productId, variant, quantity: clamped });
    } else {
      saveLocalCart(nextList);
    }
  };

  const handleRemoveItem = async (productId: string, variant: string) => {
    const nextList = cartItems.filter(
      (item) => !(item.productId === productId && item.variant === variant),
    );
    setCartItems(nextList);

    if (user && user.emailVerified) {
      await removeCloudCartItem(user.uid, productId, variant);
    } else {
      saveLocalCart(nextList);
    }
  };

  const handleClearBag = async () => {
    const snapshot = [...cartItems];
    setCartItems([]);
    if (user && user.emailVerified) {
      await clearCloudCart(user.uid, snapshot);
    } else {
      saveLocalCart([]);
    }
  };

  const handleCompleteOrder = async (result: {
    orderNumber: string;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentReference: string;
    cardLast4?: string;
    cardBrand?: string;
    shipping: ShippingDetails;
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    lineItems: OrderLineItem[];
  }): Promise<VerifiedOrder> => {
    let savedOrder: VerifiedOrder;

    if (user && user.emailVerified) {
      savedOrder = await saveOrderToCloud({
        userId: user.uid,
        ...result,
      });
      await saveUserContact(user.uid, result.shipping);
      setSavedContact(result.shipping);
    } else {
      savedOrder = {
        id: `local_${result.orderNumber}`,
        orderNumber: result.orderNumber,
        userId: 'guest',
        customerName: result.shipping.fullName,
        customerEmail: result.shipping.email,
        shippingAddress: result.shipping.address,
        shippingCity: result.shipping.city,
        shippingPostalCode: result.shipping.postalCode,
        shippingCountry: result.shipping.country,
        paymentMethod: result.paymentMethod,
        paymentStatus: result.paymentStatus,
        paymentReference: result.paymentReference,
        cardLast4: result.cardLast4,
        cardBrand: result.cardBrand,
        subtotalCents: result.subtotalCents,
        shippingCents: result.shippingCents,
        taxCents: result.taxCents,
        totalCents: result.totalCents,
        status: 'confirmed',
        items: result.lineItems,
        createdAtIso: new Date().toISOString(),
        source: 'local',
      };
      saveLocalOrder(savedOrder);
    }

    setOrders((prev) => [savedOrder, ...prev]);
    await handleClearBag();
    return savedOrder;
  };

  const handleRefreshOrders = async () => {
    if (!user || !user.emailVerified) return;
    setOrdersLoading(true);
    try {
      const cloudOrders = await fetchUserOrders(user.uid);
      const localOnly = loadLocalOrders().filter(
        (lo) => !cloudOrders.some((co) => co.orderNumber === lo.orderNumber),
      );
      setOrders([...cloudOrders, ...localOnly]);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    await cancelCloudOrder(orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' } : o)),
    );
  };

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#F8F8F6] text-[#141413]">
      <Navbar
        bagCount={totalBagCount}
        onOpenBag={() => setBagOpen(true)}
        onSelectCategory={setSelectedCategory}
        onNavigateSection={handleNavigateSection}
      />

      {authNotice && (
        <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-6 py-2.5 text-center text-xs text-[#991B1B]">
          {authNotice}
        </div>
      )}

      <main>
        <HeroSection
          onBrowseCatalog={() => handleNavigateSection('catalog')}
          onInspectFlagship={() => {
            const lamp = products.find((p) => p.id === 'monolith-halo-lamp');
            if (lamp) setInspectedProduct(lamp);
          }}
        />

        <CatalogSection
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onInspectProduct={setInspectedProduct}
          onQuickAdd={(product) =>
            void handleAddToBag(product, product.variants[0] || 'Standard', 1)
          }
          user={user}
          authLoading={authLoading}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />

        <CraftAndOrdersSection
          orders={orders}
          ordersLoading={ordersLoading}
          user={user}
          onSignIn={() => void handleSignIn()}
          onRefreshOrders={() => void handleRefreshOrders()}
          onCancelOrder={(orderId) => void handleCancelOrder(orderId)}
        />
      </main>

      <ProductDetailModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
        onAddToBag={(product, variant, quantity) => {
          void handleAddToBag(product, variant, quantity);
          setBagOpen(true);
        }}
      />

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cartItems}
        products={products}
        onUpdateQuantity={(productId, variant, nextQty) =>
          void handleUpdateQuantity(productId, variant, nextQty)
        }
        onRemoveItem={(productId, variant) => void handleRemoveItem(productId, variant)}
        onClearBag={() => void handleClearBag()}
        onProceedToCheckout={() => {
          setBagOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={cartItems}
        products={products}
        initialShipping={savedContact}
        userEmail={user?.email}
        userName={user?.displayName}
        onCompleteOrder={handleCompleteOrder}
        onViewOrders={() => handleNavigateSection('orders')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
