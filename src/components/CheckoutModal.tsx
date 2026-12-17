import {
  CheckCircle2,
  CreditCard,
  Lock,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  FIELD_LIMITS,
  calculateTotals,
  formatMoney,
  type CartItemLocal,
  type OrderLineItem,
  type PaymentMethod,
  type Product,
  type ShippingDetails,
  type VerifiedOrder,
} from '../shared/catalog';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  items: CartItemLocal[];
  products: Product[];
  initialShipping: Partial<ShippingDetails> | null;
  userEmail?: string | null;
  userName?: string | null;
  onCompleteOrder: (result: {
    orderNumber: string;
    paymentMethod: PaymentMethod;
    paymentStatus: 'authorized' | 'paid' | 'pending_cod';
    paymentReference: string;
    cardLast4?: string;
    cardBrand?: string;
    shipping: ShippingDetails;
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    lineItems: OrderLineItem[];
  }) => Promise<VerifiedOrder>;
  onViewOrders: () => void;
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

export function CheckoutModal({
  open,
  onClose,
  items,
  products,
  initialShipping,
  userEmail,
  userName,
  onCompleteOrder,
  onViewOrders,
}: CheckoutModalProps) {
  const [gatewayMode, setGatewayMode] = useState<'stripe' | 'sandbox'>('sandbox');
  const [shipping, setShipping] = useState<ShippingDetails>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'United States',
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [walletProvider, setWalletProvider] = useState<'Apple Pay' | 'Google Pay'>('Apple Pay');
  const [quotedTotals, setQuotedTotals] = useState<{
    subtotalCents: number;
    shippingCents: number;
    taxCents: number;
    totalCents: number;
    lineItems: OrderLineItem[];
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<VerifiedOrder | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmedOrder(null);
      setErrorMessage('');
      return;
    }

    setShipping((prev) => ({
      fullName: initialShipping?.fullName || prev.fullName || userName || '',
      email: initialShipping?.email || prev.email || userEmail || '',
      phone: initialShipping?.phone || prev.phone || '',
      address: initialShipping?.address || prev.address || '',
      city: initialShipping?.city || prev.city || '',
      postalCode: initialShipping?.postalCode || prev.postalCode || '',
      country: initialShipping?.country || prev.country || 'United States',
    }));

    fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.gatewayMode === 'stripe' || data?.gatewayMode === 'sandbox') {
          setGatewayMode(data.gatewayMode);
        }
      })
      .catch(() => {
        // Fallback silently to sandbox mode display
      });

    if (items.length > 0) {
      fetch('/api/payments/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && typeof data.totalCents === 'number') {
            setQuotedTotals(data);
          }
        })
        .catch(() => {
          setQuotedTotals(calculateTotals(items, products));
        });
    }
  }, [open, items, products, initialShipping, userEmail, userName]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const fallbackTotals =
    items.length > 0
      ? calculateTotals(items, products)
      : { subtotalCents: 0, shippingCents: 0, taxCents: 0, totalCents: 0, lineItems: [] };
  const summary = quotedTotals ?? fallbackTotals;

  const fillTestVisa = () => {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/29');
    setCardCvc('424');
    setErrorMessage('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || items.length === 0) return;

    setErrorMessage('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/payments/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items,
          shipping,
          paymentMethod,
          walletProvider,
          card:
            paymentMethod === 'card'
              ? {
                  number: cardNumber,
                  expiry: cardExpiry,
                  cvc: cardCvc,
                }
              : undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Payment could not be authorized.');
      }

      const saved = await onCompleteOrder({
        orderNumber: payload.orderNumber,
        paymentMethod: payload.paymentMethod,
        paymentStatus: payload.paymentStatus,
        paymentReference: payload.paymentReference,
        cardLast4: payload.cardLast4,
        cardBrand: payload.cardBrand,
        shipping: payload.shipping,
        subtotalCents: payload.subtotalCents,
        shippingCents: payload.shippingCents,
        taxCents: payload.taxCents,
        totalCents: payload.totalCents,
        lineItems: payload.lineItems,
      });

      setConfirmedOrder(saved);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to process checkout right now.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-[2px]"
    >
      <div className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto bg-[#F8F8F6] border border-[#E4E4E0] rounded-2xl shadow-2xl">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 px-6 py-4 bg-white border-b border-[#E4E4E0] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#143A2F]" />
            <h2 className="font-display text-2xl font-semibold text-[#141413]">
              {confirmedOrder ? 'Order Confirmation' : 'Secure Checkout'}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close checkout"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#141413] hover:bg-[#EFECE4] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-10 max-w-2xl mx-auto">
            <div className="bg-white border border-[#E4E4E0] rounded-xl p-6 sm:p-8">
              <div className="flex items-start gap-3 mb-6">
                <CheckCircle2 className="w-6 h-6 text-[#143A2F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono text-[#143A2F] font-medium mb-1">
                    {confirmedOrder.paymentStatus === 'pending_cod'
                      ? 'Cash on Delivery Verified'
                      : 'Payment Authorized'}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#141413]">
                    Order #{confirmedOrder.orderNumber} Confirmed — Preparing Shipment
                  </h3>
                  <p className="text-xs text-[#6B6B65] mt-1">
                    Reference: <span className="font-mono">{confirmedOrder.paymentReference}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#F0EFEA] text-xs mb-6">
                <div>
                  <p className="text-[#6B6B65] mb-1">Shipping Destination</p>
                  <p className="font-medium text-[#141413]">{confirmedOrder.customerName}</p>
                  <p className="text-[#52524C]">{confirmedOrder.shippingAddress}</p>
                  <p className="text-[#52524C]">
                    {confirmedOrder.shippingCity}, {confirmedOrder.shippingPostalCode} ·{' '}
                    {confirmedOrder.shippingCountry}
                  </p>
                </div>
                <div>
                  <p className="text-[#6B6B65] mb-1">Payment Method</p>
                  <p className="font-medium text-[#141413]">
                    {confirmedOrder.cardBrand || 'Card'}
                    {confirmedOrder.cardLast4 ? ` · •••• ${confirmedOrder.cardLast4}` : ''}
                  </p>
                  <p className="text-[#52524C] mt-1">
                    Receipt sent to {confirmedOrder.customerEmail}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 mb-6">
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}_${item.variant}`}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-[#141413]">
                      {item.quantity} × {item.productName}{' '}
                      <span className="text-[#6B6B65]">({item.variant})</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {formatMoney(item.lineTotalCents)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E4E4E0] space-y-1.5 text-xs mb-7">
                <div className="flex justify-between text-[#575751]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(confirmedOrder.subtotalCents)}
                  </span>
                </div>
                <div className="flex justify-between text-[#575751]">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {confirmedOrder.shippingCents === 0
                      ? 'Complimentary'
                      : formatMoney(confirmedOrder.shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between text-[#575751]">
                  <span>Tax</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(confirmedOrder.taxCents)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#141413] pt-2 border-t border-[#F0EFEA]">
                  <span>Total {confirmedOrder.paymentStatus === 'pending_cod' ? 'Due on Delivery' : 'Paid'}</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(confirmedOrder.totalCents)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOrders();
                  }}
                  className="flex-1 py-3 px-4 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer"
                >
                  View Order History
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 px-4 bg-white border border-[#E4E4E0] text-[#141413] text-xs font-medium rounded-lg hover:bg-[#EFECE4] transition-colors cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Form */}
            <div className="lg:col-span-7 p-6 sm:p-8 space-y-8">
              {errorMessage && (
                <div
                  role="alert"
                  className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] font-medium"
                >
                  {errorMessage}
                </div>
              )}

              {/* Shipping Info */}
              <div>
                <h3 className="text-sm font-semibold text-[#141413] mb-4">
                  01. Shipping &amp; Contact Verification
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.fullNameMax}
                      value={shipping.fullName}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, fullName: e.target.value }))
                      }
                      placeholder="Kenji Takahashi"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={FIELD_LIMITS.emailMax}
                      value={shipping.email}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, email: e.target.value }))
                      }
                      placeholder="studio@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required={paymentMethod === 'cod'}
                      maxLength={FIELD_LIMITS.phoneMax}
                      value={shipping.phone}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, phone: e.target.value }))
                      }
                      placeholder="+1 (555) 234-5678"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.addressMax}
                      value={shipping.address}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, address: e.target.value }))
                      }
                      placeholder="418 Mercer Street, Suite 4B"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.cityMax}
                      value={shipping.city}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, city: e.target.value }))
                      }
                      placeholder="New York"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.postalCodeMax}
                      value={shipping.postalCode}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, postalCode: e.target.value }))
                      }
                      placeholder="10013"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                      Country
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.countryMax}
                      value={shipping.country}
                      onChange={(e) =>
                        setShipping((s) => ({ ...s, country: e.target.value }))
                      }
                      placeholder="United States"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="pt-6 border-t border-[#E4E4E0]">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <h3 className="text-sm font-semibold text-[#141413]">
                    02. Payment Method
                  </h3>
                  <span className="text-xs text-[#6B6B65]">
                    {gatewayMode === 'stripe'
                      ? 'Stripe PaymentIntents Gateway'
                      : 'Verified Sandbox Payment Gateway'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 mb-5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#141413] border-[#E4E4E0] hover:border-[#141413]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 mb-1.5" />
                    <p className="text-xs font-medium whitespace-nowrap">Credit / Debit</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'wallet'
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#141413] border-[#E4E4E0] hover:border-[#141413]'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 mb-1.5" />
                    <p className="text-xs font-medium whitespace-nowrap">Express Wallet</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'cod'
                        ? 'bg-[#141413] text-white border-[#141413]'
                        : 'bg-white text-[#141413] border-[#E4E4E0] hover:border-[#141413]'
                    }`}
                  >
                    <Truck className="w-4 h-4 mb-1.5" />
                    <p className="text-xs font-medium whitespace-nowrap">Cash on Delivery</p>
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="bg-white border border-[#E4E4E0] rounded-xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#52524C]">
                        Card Details
                      </span>
                      <button
                        type="button"
                        onClick={fillTestVisa}
                        className="text-xs font-medium text-[#143A2F] underline underline-offset-4 cursor-pointer"
                      >
                        Fill Test Visa 4242
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                        Card Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                        placeholder="4242 4242 4242 4242"
                        className="w-full px-3.5 py-2.5 font-mono text-sm bg-[#F8F8F6] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                          Expiration (MM/YY)
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                          placeholder="12/29"
                          className="w-full px-3.5 py-2.5 font-mono text-sm bg-[#F8F8F6] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#52524C] mb-1.5">
                          Security Code (CVC)
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          required
                          value={cardCvc}
                          onChange={(e) =>
                            setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="424"
                          className="w-full px-3.5 py-2.5 font-mono text-sm bg-[#F8F8F6] border border-[#E4E4E0] rounded-lg focus:outline-none focus:border-[#143A2F]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'wallet' && (
                  <div className="bg-white border border-[#E4E4E0] rounded-xl p-5 space-y-3">
                    <p className="text-xs font-medium text-[#52524C]">
                      Select Express Wallet Provider
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {(['Apple Pay', 'Google Pay'] as const).map((provider) => (
                        <button
                          key={provider}
                          type="button"
                          onClick={() => setWalletProvider(provider)}
                          className={`py-2.5 px-4 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            walletProvider === provider
                              ? 'bg-[#143A2F] text-white border-[#143A2F]'
                              : 'bg-[#F8F8F6] text-[#141413] border-[#E4E4E0]'
                          }`}
                        >
                          {provider}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#6B6B65]">
                      Tokenized instant authorization will complete upon order submission.
                    </p>
                  </div>
                )}

                {paymentMethod === 'cod' && (
                  <div className="bg-white border border-[#E4E4E0] rounded-xl p-5 space-y-2 text-xs text-[#52524C]">
                    <p className="font-semibold text-[#141413]">
                      Cash on Delivery Verification
                    </p>
                    <p>
                      Total payable to courier upon arrival:{' '}
                      <span className="font-mono font-semibold text-[#141413]">
                        {formatMoney(summary.totalCents)}
                      </span>
                      . Complimentary courier delivery applies automatically above $250.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Summary */}
            <div className="lg:col-span-5 p-6 sm:p-8 bg-white border-t lg:border-t-0 lg:border-l border-[#E4E4E0] flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#141413] mb-4">
                  Order Summary
                </h3>
                <div className="divide-y divide-[#F0EFEA] mb-6">
                  {summary.lineItems.map((line) => (
                    <div
                      key={`${line.productId}_${line.variant}`}
                      className="py-3 flex items-start justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#141413]">
                          {line.productName} × {line.quantity}
                        </p>
                        <p className="text-[#6B6B65]">
                          {line.variant} · {line.sku}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-[#141413]">
                        {formatMoney(line.lineTotalCents)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-4 border-t border-[#E4E4E0] text-xs">
                  <div className="flex justify-between text-[#575751]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {formatMoney(summary.subtotalCents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#575751]">
                    <span>Express Shipping</span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {summary.shippingCents === 0
                        ? 'Complimentary'
                        : formatMoney(summary.shippingCents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#575751]">
                    <span>Estimated Tax (8.25%)</span>
                    <span className="font-mono tabular-nums text-[#141413]">
                      {formatMoney(summary.taxCents)}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-[#E4E4E0] flex justify-between text-base font-semibold text-[#141413]">
                    <span>Total</span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(summary.totalCents)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="submit"
                  disabled={submitting || items.length === 0}
                  className="w-full py-3.5 px-5 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? 'Authorizing Order...'
                    : paymentMethod === 'cod'
                      ? `Confirm COD Order · ${formatMoney(summary.totalCents)}`
                      : `Pay ${formatMoney(summary.totalCents)}`}
                </button>
                <p className="text-[11px] text-center text-[#6B6B65]">
                  Server-verified SKU pricing and encrypted transport.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
