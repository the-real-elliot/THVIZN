import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';

export const CartDrawer: React.FC = () => {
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
    isDrawerOpen,
    lastAddedMessage,
    stockWarning,
    closeDrawer,
    updateQuantity,
    removeItem,
    applyPromoCode,
    removePromoCode,
  } = useCart();

  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const navigate = useNavigate();

  const progressPct = Math.min(
    100,
    Math.round(((subtotal - discountAmount) / Math.max(1, freeShippingThreshold)) * 100)
  );

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput);
    setPromoFeedback(res);
    if (res.ok) setPromoInput('');
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          {/* Dimmed Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={closeDrawer}
          />

          {/* Sliding Drawer Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            className="relative z-10 flex h-[100dvh] w-full max-w-[440px] flex-col border-l border-white/15 bg-[#070B13] text-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-[#05070B] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4.5 w-4.5 text-white" />
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase">
                  Shopping Bag ({totalCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close shopping bag"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#9FB0C8] hover:bg-white/10 hover:text-white press-feedback"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Added Confirmation */}
            <AnimatePresence>
              {lastAddedMessage && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden border-b border-white/10 bg-[#0C121D] text-white"
                >
                  <div className="flex items-center gap-2 px-5 py-2.5 text-xs font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF2C2C]" />
                    <span className="truncate">{lastAddedMessage}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {stockWarning && (
              <div className="flex items-center gap-2 border-b border-[#FF2C2C]/30 bg-[#FF2C2C]/12 px-5 py-2.5 text-xs font-medium text-[#FF6B6B]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{stockWarning}</span>
              </div>
            )}

            {/* Free Express Shipping Meter */}
            <div className="border-b border-white/10 bg-[#05080F] px-5 py-3">
              <p className="text-xs font-medium text-[#B7C4D8]">
                {amountToFreeShipping === 0
                  ? 'Free express shipping unlocked across India.'
                  : `Add ${formatINR(amountToFreeShipping)} more for free express shipping.`}
              </p>
              <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
                <motion.div
                  className="h-full bg-white"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
                />
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <ShoppingBag className="mb-3 h-10 w-10 text-[#455164]" />
                  <p className="text-sm font-semibold text-white">Your bag is empty</p>
                  <p className="mt-1 max-w-[240px] text-xs text-[#8E9EB3]">
                    Explore Drop 04 oversized silhouettes, heavy fleece hoodies, and ripstop cargos.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                    className="mt-5 border border-white/25 bg-white px-6 py-2.5 text-xs font-bold tracking-[0.14em] text-[#05070B] uppercase hover:bg-[#DCE8F8]"
                  >
                    Shop Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.key}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 20, transition: { duration: 0.18 } }}
                        className="flex gap-3.5 py-4"
                      >
                        <Link
                          to={`/product/${item.slug}`}
                          onClick={closeDrawer}
                          className="group h-24 w-20 shrink-0 overflow-hidden border border-white/10 bg-[#0C121D]"
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>
                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={`/product/${item.slug}`}
                                onClick={closeDrawer}
                                className="block truncate text-sm font-semibold text-white hover:underline"
                              >
                                {item.name}
                              </Link>
                              <p className="mt-0.5 text-xs text-[#8E9EB3]">
                                {item.colorName} · Size {item.size}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.key)}
                              aria-label={`Remove ${item.name}`}
                              className="flex h-8 w-8 items-center justify-center text-[#7D8CA3] hover:text-[#FF4242] transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center border border-white/15 bg-[#05070B]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity - 1)}
                                aria-label="Decrease quantity"
                                className="flex h-8 w-8 items-center justify-center text-[#B7C4D8] hover:bg-white/10 hover:text-white"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.key, item.quantity + 1)}
                                aria-label="Increase quantity"
                                className="flex h-8 w-8 items-center justify-center text-[#B7C4D8] hover:bg-white/10 hover:text-white"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <span className="text-sm font-semibold tabular-nums text-white">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer Summary */}
            {items.length > 0 && (
              <div className="border-t border-white/10 bg-[#05070B] px-5 py-4 space-y-3">
                <form onSubmit={handlePromoSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Coupon (WELCOME10, DROP15, FREESHIP)"
                    aria-label="Discount code"
                    className="min-h-[40px] flex-1 border border-white/15 bg-[#080C15] px-3 py-2 text-xs text-white placeholder:text-[#6B7990] focus:border-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-white/25 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#05070B] transition-colors"
                  >
                    Apply
                  </button>
                </form>

                {promoFeedback && (
                  <p className={`text-[11px] ${promoFeedback.ok ? 'text-[#DCE8F8]' : 'text-[#FF4242]'}`}>
                    {promoFeedback.message}
                  </p>
                )}

                {discountCode && (
                  <div className="flex items-center justify-between text-xs text-[#C8D3E3]">
                    <span>
                      Coupon <strong className="font-semibold text-white">{discountCode}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums text-[#FF4242]">-{formatINR(discountAmount)}</span>
                      <button
                        type="button"
                        onClick={removePromoCode}
                        className="underline text-[#8E9EB3] hover:text-white"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1.5 text-xs text-[#8E9EB3]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium text-white">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="tabular-nums text-white">
                      {shippingFee === 0 ? 'Free' : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-bold text-white">
                    <span>Total</span>
                    <span className="tabular-nums">{formatINR(finalTotal)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    to="/cart"
                    onClick={closeDrawer}
                    className="flex min-h-[44px] items-center justify-center border border-white/25 py-3 text-xs font-bold tracking-wider text-white uppercase hover:border-white"
                  >
                    View Bag
                  </Link>
                  <Link
                    to="/cart?checkout=open"
                    onClick={closeDrawer}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 bg-white py-3 text-xs font-bold tracking-wider text-[#05070B] uppercase hover:bg-[#DCE8F8]"
                  >
                    Checkout <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
