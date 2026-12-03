import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Minus,
  Plus,
  Trash2,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import type { OrderRecord, PaymentRecord } from '../db/types';

export const CartPage: React.FC = () => {
  const {
    items,
    totalCount,
    subtotal,
    discountCode,
    discountAmount,
    shippingFee,
    finalTotal,
    amountToFreeShipping,
    freeShippingThreshold,
    stockWarning,
    updateQuantity,
    removeItem,
    clearCart,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const { placeStorefrontOrder } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const [promoInput, setPromoInput] = useState('');
  const [promoStatus, setPromoStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(
    searchParams.get('checkout') === 'open' || searchParams.get('checkout') === 'preview'
  );

  // Demo Checkout State
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('400013');
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['method']>('UPI');
  const [simulateOutcome, setSimulateOutcome] = useState<'Paid' | 'Pending' | 'Failed'>('Paid');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [placedReceipt, setPlacedReceipt] = useState<{
    order: OrderRecord;
    payment: PaymentRecord;
  } | null>(null);

  useEffect(() => {
    const param = searchParams.get('checkout');
    if ((param === 'open' || param === 'preview') && items.length > 0) {
      setIsCheckoutOpen(true);
    }
  }, [searchParams, items.length]);

  const handlePromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput, customerEmail || undefined);
    setPromoStatus(res);
    if (res.ok) setPromoInput('');
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    const res = placeStorefrontOrder({
      customerName,
      customerEmail,
      customerPhone,
      address: {
        line1,
        city,
        state: stateName,
        pincode,
        country: 'India',
      },
      items,
      couponCode: discountCode,
      paymentMethod,
      simulateOutcome,
    });

    if (!res.ok) {
      setCheckoutError(res.error);
      return;
    }

    setPlacedReceipt({ order: res.order, payment: res.payment });
    clearCart();
    setIsCheckoutOpen(false);
    setSearchParams({});
  };

  const progressPct = Math.min(
    100,
    Math.round(((subtotal - discountAmount) / Math.max(1, freeShippingThreshold)) * 100)
  );

  return (
    <div className="bg-[#05070B] text-[#F4F7FA] min-h-[75vh]">
      <div className="border-b border-white/10 bg-[#060910]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8">
          <p className="text-[10.5px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
            THVIZN Storefront
          </p>
          <h1 className="mt-1 font-extended text-2xl sm:text-4xl font-bold text-white uppercase">
            Shopping Bag ({totalCount})
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
        {placedReceipt && (
          <div className="mb-8 border border-white/25 bg-[#080C15] p-6 sm:p-8 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-[#FF2C2C] shrink-0" />
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FF4242]">
                    Order Recorded · Razorpay Demo Mode
                  </p>
                  <h2 className="text-xl font-bold text-white">
                    Order {placedReceipt.order.id} ({placedReceipt.order.status})
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPlacedReceipt(null)}
                className="text-xs text-[#8E9EB3] underline hover:text-white"
              >
                Dismiss
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-[#7D8CA3]">Razorpay Demo Transaction</p>
                <p className="font-mono font-semibold text-white">
                  {placedReceipt.payment.transactionId} ({placedReceipt.payment.status})
                </p>
              </div>
              <div>
                <p className="text-[#7D8CA3]">Total Amount</p>
                <p className="font-semibold tabular-nums text-white">
                  {formatINR(placedReceipt.order.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-[#7D8CA3]">Live Leaderboard &amp; Stock Sync</p>
                <p className="text-[#C8D3E3]">
                  Variant stock &amp; Hero Top Buyers Leaderboard updated live.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/"
                className="bg-white px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#05070B] hover:bg-[#DCE8F8]"
              >
                View Live Leaderboard
              </Link>
              <Link
                to="/shop"
                className="border border-white/25 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-white"
              >
                Continue Shopping
              </Link>
              <Link
                to="/admin/orders"
                className="border border-white/15 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#9FB0C8] hover:text-white"
              >
                View in Admin Orders
              </Link>
            </div>
          </div>
        )}

        {stockWarning && (
          <div className="mb-4 flex items-center gap-2 border border-[#FF2C2C]/35 bg-[#FF2C2C]/10 px-4 py-2.5 text-xs font-medium text-[#FF6B6B]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{stockWarning}</span>
          </div>
        )}

        {items.length === 0 ? (
          <div className="mx-auto max-w-md border border-white/12 bg-[#080C15] px-6 py-16 text-center">
            <ShoppingBag className="mx-auto mb-4 h-11 w-11 text-[#455164]" />
            <h2 className="text-lg font-bold text-white">Your bag is currently empty</h2>
            <p className="mt-1.5 text-sm text-[#8E9EB3]">
              Add oversized tees, heavyweight hoodies, or wide-leg cargos to continue.
            </p>
            <Link
              to="/shop"
              className="mt-6 inline-flex min-h-[46px] items-center gap-2 bg-white px-6 py-3 text-xs font-bold tracking-[0.14em] text-[#05070B] uppercase hover:bg-[#DCE8F8]"
            >
              Continue Shopping <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-8">
              <div className="mb-4 border border-white/12 bg-[#080C15] px-4 py-3">
                <p className="text-xs font-medium text-[#DCE4F0]">
                  {amountToFreeShipping === 0
                    ? 'Complimentary express shipping unlocked across India.'
                    : `Add ${formatINR(amountToFreeShipping)} more to qualify for free express shipping.`}
                </p>
                <div className="mt-2 h-1.5 w-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-white transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="divide-y divide-white/10 border-t border-b border-white/10">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-5"
                  >
                    <div className="flex gap-4">
                      <Link
                        to={`/product/${item.slug}`}
                        className="h-28 w-22 shrink-0 overflow-hidden border border-white/12 bg-[#0C121D]"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-col justify-between py-0.5">
                        <div>
                          <Link
                            to={`/product/${item.slug}`}
                            className="text-sm sm:text-base font-semibold text-white hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="mt-1 text-xs text-[#8E9EB3]">
                            Colour: {item.colorName} · Size: {item.size}
                          </p>
                          <p className="mt-1 text-xs font-medium tabular-nums text-[#C8D3E3]">
                            {formatINR(item.price)} each
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="mt-2 inline-flex min-h-[34px] items-center gap-1 text-xs text-[#7D8CA3] hover:text-[#FF4242] w-fit"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6">
                      <div className="inline-flex items-center border border-white/20 bg-[#080C15]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-10 w-10 items-center justify-center text-[#DCE4F0] hover:bg-white/10"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-9 text-center text-sm font-semibold tabular-nums text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-10 w-10 items-center justify-center text-[#DCE4F0] hover:bg-white/10"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="w-24 text-right text-sm sm:text-base font-bold tabular-nums text-white">
                        {formatINR(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B7C4D8] hover:text-white"
                >
                  &lt;- Continue Shopping
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 border border-white/12 bg-[#080C15] p-6 space-y-5">
              <h2 className="font-extended text-sm font-bold uppercase tracking-wider text-white">
                Order Summary
              </h2>

              <form onSubmit={handlePromo} className="space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#9FB0C8]">
                  Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="WELCOME10, THVIZN200, DROP15"
                    className="min-h-[42px] flex-1 border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#6B7990] focus:border-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-white/25 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#05070B] transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {promoStatus && (
                  <p className={`text-[11px] ${promoStatus.ok ? 'text-[#DCE8F8]' : 'text-[#FF4242]'}`}>
                    {promoStatus.message}
                  </p>
                )}
              </form>

              <div className="space-y-2.5 border-t border-white/10 pt-4 text-sm">
                <div className="flex justify-between text-[#8E9EB3]">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-white">{formatINR(subtotal)}</span>
                </div>

                {discountCode && (
                  <div className="flex justify-between text-[#C8D3E3]">
                    <span>
                      Coupon ({discountCode}){' '}
                      <button
                        type="button"
                        onClick={removePromoCode}
                        className="ml-1 text-xs underline text-[#8E9EB3] hover:text-white"
                      >
                        remove
                      </button>
                    </span>
                    <span className="tabular-nums font-medium text-[#FF4242]">
                      -{formatINR(discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-[#8E9EB3]">
                  <span>Shipping Estimate</span>
                  <span className="tabular-nums font-medium text-white">
                    {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-white/15 pt-3 text-base font-bold text-white">
                  <span>Final Total</span>
                  <span className="tabular-nums">{formatINR(finalTotal)}</span>
                </div>
                <p className="text-[11px] text-[#7D8CA3]">Inclusive of all Indian GST taxes.</p>
              </div>

              <button
                type="button"
                onClick={() => setIsCheckoutOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 bg-white py-3.5 text-xs font-bold tracking-[0.16em] text-[#05070B] uppercase hover:bg-[#DCE8F8] transition-colors press-feedback"
              >
                Proceed to Checkout <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-center gap-2 text-[11px] text-[#7D8CA3]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#9FB0C8]" />
                <span>Razorpay Demo Checkout · Instant Live Leaderboard sync</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Connected Demo Checkout Modal */}
      {isCheckoutOpen && items.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="THVIZN Demo Checkout"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => {
              setIsCheckoutOpen(false);
              setSearchParams({});
            }}
          />
          <div className="relative z-10 w-full max-w-xl border border-white/15 bg-[#070B13] p-5 sm:p-8 text-white shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.16em] text-[#FF4242] uppercase">
                  Razorpay Demo Checkout — No Real Charges
                </p>
                <h2 className="mt-1 font-extended text-lg font-bold text-white uppercase">
                  Complete Order ({formatINR(finalTotal)})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutOpen(false);
                  setSearchParams({});
                }}
                aria-label="Close checkout"
                className="flex h-10 w-10 items-center justify-center text-[#9FB0C8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="mt-5 space-y-4">
              {checkoutError && (
                <div className="border border-[#FF2C2C]/40 bg-[#FF2C2C]/12 px-3 py-2 text-xs font-medium text-[#FF6B6B]">
                  {checkoutError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Mehta"
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="rohan@example.in"
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Phone
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98200 12345"
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Pincode
                  </label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                  Shipping Address
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Flat / Street / Locality"
                  className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    State
                  </label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-white/10 pt-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Razorpay Demo Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentRecord['method'])}
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  >
                    <option value="UPI">UPI (Demo)</option>
                    <option value="Card">Debit / Credit Card (Demo)</option>
                    <option value="NetBanking">NetBanking (Demo)</option>
                    <option value="Wallet">Wallet (Demo)</option>
                    <option value="COD">Cash on Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Demo Payment Result
                  </label>
                  <select
                    value={simulateOutcome}
                    onChange={(e) =>
                      setSimulateOutcome(e.target.value as 'Paid' | 'Pending' | 'Failed')
                    }
                    className="mt-1 min-h-[42px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  >
                    <option value="Paid">Simulate Paid (Success)</option>
                    <option value="Pending">Simulate Pending</option>
                    <option value="Failed">Simulate Failed</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="min-h-[48px] w-full bg-white py-3.5 text-xs font-bold uppercase tracking-[0.16em] text-[#05070B] hover:bg-[#DCE8F8] transition-colors press-feedback"
              >
                Place Demo Order ({formatINR(finalTotal)})
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
