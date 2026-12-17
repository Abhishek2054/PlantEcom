import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  calculateTotals,
  formatMoney,
  type CartItemLocal,
  type Product,
} from '../shared/catalog';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItemLocal[];
  products: Product[];
  onUpdateQuantity: (productId: string, variant: string, nextQty: number) => void;
  onRemoveItem: (productId: string, variant: string) => void;
  onClearBag: () => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  products,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onProceedToCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals =
    items.length > 0
      ? calculateTotals(items, products)
      : { subtotalCents: 0, shippingCents: 0, taxCents: 0, totalCents: 0, lineItems: [] };

  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - totals.subtotalCents,
  );
  const freeShippingProgress = Math.min(
    100,
    Math.round((totals.subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-[#F8F8F6] border-l border-[#E4E4E0] flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-white border-b border-[#E4E4E0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#141413]">
              Shopping Bag
            </h2>
            <p className="text-xs text-[#6B6B65] tabular-nums">
              {items.reduce((sum, i) => sum + i.quantity, 0)} items selected
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#141413] hover:bg-[#EFECE4] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Meter */}
        <div className="px-6 py-3.5 bg-[#EFECE4]/70 border-b border-[#E4E4E0]">
          <p className="text-xs font-medium text-[#141413] mb-2">
            {items.length === 0
              ? 'Complimentary courier shipping on orders over $250'
              : remainingForFreeShipping === 0
                ? 'Complimentary express courier shipping unlocked'
                : `${formatMoney(remainingForFreeShipping)} away from complimentary express shipping`}
          </p>
          <div className="w-full h-1.5 bg-[#DCD9CE] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#143A2F] transition-all duration-200"
              style={{ width: `${freeShippingProgress}%` }}
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-9 h-9 text-[#9C9C94] mb-3" />
              <p className="font-display text-xl font-semibold text-[#141413] mb-1">
                Your bag is empty
              </p>
              <p className="text-xs text-[#6B6B65] max-w-xs mb-6">
                Explore anodized desk lighting, Mashiko stoneware, and brass objects in the studio catalog.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer"
              >
                Explore Objects
              </button>
            </div>
          ) : (
            items.map((item) => {
              const product = productMap.get(item.productId);
              if (!product) return null;
              return (
                <div
                  key={`${item.productId}__${item.variant}`}
                  className="bg-white border border-[#E4E4E0] rounded-xl p-3.5 flex gap-4"
                >
                  <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#E4E4E0] bg-[#EFECE4] shrink-0">
                    <ProductArtwork product={product} />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#141413] truncate">
                          {product.name}
                        </h3>
                        <p className="text-xs text-[#6B6B65] truncate">{item.variant}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.variant)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1 text-[#8C8C84] hover:text-[#B91C1C] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-3">
                      <div className="inline-flex items-center border border-[#E4E4E0] rounded-md">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.productId, item.variant, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#EFECE4] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono tabular-nums text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(item.productId, item.variant, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="w-7 h-7 flex items-center justify-center text-[#141413] hover:bg-[#EFECE4] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="font-mono tabular-nums text-sm font-medium text-[#141413]">
                        {formatMoney(product.priceCents * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="px-6 py-5 bg-white border-t border-[#E4E4E0] space-y-4">
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#575751]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums text-[#141413]">
                  {formatMoney(totals.subtotalCents)}
                </span>
              </div>
              <div className="flex justify-between text-[#575751]">
                <span>Shipping</span>
                <span className="font-mono tabular-nums text-[#141413]">
                  {totals.shippingCents === 0 ? 'Complimentary' : formatMoney(totals.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between text-[#575751]">
                <span>Estimated Tax (8.25%)</span>
                <span className="font-mono tabular-nums text-[#141413]">
                  {formatMoney(totals.taxCents)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#F0EFEA] flex justify-between text-sm font-semibold text-[#141413]">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(totals.totalCents)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onProceedToCheckout}
                className="w-full py-3 px-4 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <button
                type="button"
                onClick={onClearBag}
                className="w-full py-2 text-xs font-medium text-[#6B6B65] hover:text-[#141413] transition-colors cursor-pointer"
              >
                Clear Shopping Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
