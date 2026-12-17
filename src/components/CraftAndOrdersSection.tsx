import { Package, RefreshCw } from 'lucide-react';
import { formatMoney, type VerifiedOrder } from '../shared/catalog';
import type { User } from '../lib/firebase';

interface CraftAndOrdersSectionProps {
  orders: VerifiedOrder[];
  ordersLoading: boolean;
  user: User | null;
  onSignIn: () => void;
  onRefreshOrders: () => void;
  onCancelOrder: (orderId: string) => void;
}

export function CraftAndOrdersSection({
  orders,
  ordersLoading,
  user,
  onSignIn,
  onRefreshOrders,
  onCancelOrder,
}: CraftAndOrdersSectionProps) {
  return (
    <>
      {/* Craftsmanship Story */}
      <section id="craft" className="border-t border-[#E4E4E0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-16">
          <div className="max-w-xl mb-10">
            <p className="text-xs font-medium text-[#6B6B65] mb-2">
              Material Provenance
            </p>
            <h2 className="font-display text-3xl font-semibold text-[#141413]">
              Engineered for Patina, Never Planned Obsolescence
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-5 border-t border-[#E4E4E0]">
              <h3 className="text-sm font-semibold text-[#141413] mb-2">
                01. Solid C360 Brass &amp; 6061 Aluminum
              </h3>
              <p className="text-sm text-[#575751] leading-relaxed">
                Every desk valet, lighting housing, and drafting scale is CNC-machined from solid billet stock without surface plating that peels over time.
              </p>
            </div>
            <div className="pt-5 border-t border-[#E4E4E0]">
              <h3 className="text-sm font-semibold text-[#141413] mb-2">
                02. Reduction-Fired Mashiko Clay
              </h3>
              <p className="text-sm text-[#575751] leading-relaxed">
                Tabletop vessels are wheel-thrown in small runs using iron-rich clay and fired in gas reduction kilns for dense thermal retention.
              </p>
            </div>
            <div className="pt-5 border-t border-[#E4E4E0]">
              <h3 className="text-sm font-semibold text-[#141413] mb-2">
                03. Unbleached Flanders Flax &amp; Oak
              </h3>
              <p className="text-sm text-[#575751] leading-relaxed">
                Timber joinery is wedged by hand without hidden fasteners, paired with raw shuttle-loomed Belgian flax woven without optical bleaches.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Order History & Tracking */}
      <section id="orders" className="border-t border-[#E4E4E0] bg-[#F8F8F6]">
        <div className="max-w-[1200px] mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-[#6B6B65] mb-1.5">
                {user ? 'Cloud Account Orders' : 'Session Order Receipts'}
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#141413]">
                Order History &amp; Receipts
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <button
                  type="button"
                  onClick={onRefreshOrders}
                  disabled={ordersLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white border border-[#E4E4E0] rounded-lg hover:bg-[#EFECE4] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
                  <span>Refresh Orders</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-4 py-2 text-xs font-medium bg-[#141413] text-white rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer"
                >
                  Sign in with Google for Cloud Sync
                </button>
              )}
            </div>
          </div>

          {ordersLoading ? (
            <div className="bg-white border border-[#E4E4E0] rounded-xl p-10 text-center text-sm text-[#6B6B65]">
              Loading your order records...
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#E4E4E0] rounded-xl p-12 text-center">
              <Package className="w-8 h-8 text-[#9C9C94] mx-auto mb-3" />
              <p className="font-display text-xl font-semibold text-[#141413] mb-1">
                No orders placed yet
              </p>
              <p className="text-xs text-[#6B6B65] max-w-md mx-auto">
                Completed checkouts appear here with their payment verification reference, shipping destination, and itemized receipt.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="bg-white border border-[#E4E4E0] rounded-xl p-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F0EFEA]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#6B6B65] mb-1">
                        <span className="font-mono font-medium text-[#141413]">
                          Order #{order.orderNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(order.createdAtIso).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium ${
                            order.status === 'cancelled'
                              ? 'text-[#991B1B]'
                              : 'text-[#143A2F]'
                          }`}
                        >
                          Status: {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </div>
                      <p className="text-xs text-[#575751]">
                        {order.shippingAddress}, {order.shippingCity}, {order.shippingPostalCode} ·{' '}
                        {order.cardBrand || order.paymentMethod.toUpperCase()}
                        {order.cardLast4 ? ` •••• ${order.cardLast4}` : ''} · Ref{' '}
                        <span className="font-mono">{order.paymentReference}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-[#6B6B65]">
                          {order.paymentStatus === 'pending_cod' ? 'COD Due' : 'Total Paid'}
                        </p>
                        <p className="font-mono tabular-nums text-base font-semibold text-[#141413]">
                          {formatMoney(order.totalCents)}
                        </p>
                      </div>

                      {order.source === 'cloud' && order.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => onCancelOrder(order.id)}
                          className="px-3 py-1.5 text-xs font-medium text-[#991B1B] border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}_${item.productId}_${item.variant}`}
                        className="text-xs flex items-center justify-between gap-3 py-1.5 px-3 rounded-lg bg-[#F8F8F6]"
                      >
                        <span className="truncate text-[#141413]">
                          {item.quantity} × {item.productName}{' '}
                          <span className="text-[#6B6B65]">({item.variant})</span>
                        </span>
                        <span className="font-mono tabular-nums text-[#141413] shrink-0">
                          {formatMoney(item.lineTotalCents)}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-[#E4E4E0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B6B65]">
          <p className="font-display text-base font-semibold text-[#141413]">
            Kuroda Atelier
          </p>
          <p>© {new Date().getFullYear()} Kuroda Atelier Studio Objects. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
