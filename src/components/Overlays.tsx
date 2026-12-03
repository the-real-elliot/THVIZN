import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Search,
  Heart,
  Trash2,
  ShoppingBag,
  User,
  Package,
  Truck,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { useUI } from '../context/UIContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';
import type { TicketCategory } from '../db/types';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, closeSearch } = useUI();
  const { publishedProducts } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return publishedProducts.filter((p) => p.isBestseller).slice(0, 6);
    return publishedProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.colors.some((c) => c.name.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [query, publishedProducts]);

  if (!isSearchOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    closeSearch();
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Search Catalogue"
    >
      <div className="fixed inset-0 bg-black/75 backdrop-blur-[2px]" onClick={closeSearch} />
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 w-full max-w-2xl border border-white/15 bg-[#070B13] text-white shadow-2xl"
      >
        <form onSubmit={handleSubmit} className="flex items-center border-b border-white/10 px-4">
          <Search className="h-4.5 w-4.5 text-[#8E9EB3] shrink-0" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search oversized tees, hoodies, cargos, colours..."
            className="w-full bg-transparent px-3.5 py-4 text-sm text-white placeholder:text-[#5E6D82] focus:outline-none"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="flex h-10 w-10 items-center justify-center text-[#8E9EB3] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </form>

        <div className="max-h-[65dvh] overflow-y-auto p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold tracking-[0.16em] text-[#7D8CA3] uppercase">
              {query.trim() ? `Results (${matches.length})` : 'Popular Silhouettes'}
            </span>
            {query.trim() && (
              <button
                type="button"
                onClick={handleSubmit}
                className="text-xs font-semibold text-white underline underline-offset-4 hover:text-[#FF4242]"
              >
                View all in Shop
              </button>
            )}
          </div>

          {matches.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#8E9EB3]">
              No garments matched “{query}”. Try “boxy tee”, “hoodie”, or “cargo”.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matches.map((p) => (
                <Link
                  key={p.id}
                  to={`/product/${p.slug}`}
                  onClick={closeSearch}
                  className="flex items-center gap-3 border border-white/10 bg-[#05080F] p-2 hover:border-white/35 transition-colors"
                >
                  <img
                    src={p.colors[0].images[0]}
                    alt={p.name}
                    className="h-16 w-12 shrink-0 object-cover bg-[#0C121D]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{p.name}</p>
                    <p className="text-xs text-[#7D8CA3]">{p.colors[0].name}</p>
                    <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#DCE8F8]">
                      {formatINR(p.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export const WishlistDrawer: React.FC = () => {
  const { wishlistIds, isDrawerOpen, closeDrawer, toggleWishlist } = useWishlist();
  const { publishedProducts } = useStore();
  const { addItem } = useCart();

  const savedProducts = wishlistIds
    .map((id) => publishedProducts.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Saved Wishlist"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={closeDrawer}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
            className="relative z-10 flex h-[100dvh] w-full max-w-[400px] flex-col border-l border-white/15 bg-[#070B13] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-[#05070B] px-5 py-4">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-[#FF2C2C] fill-[#FF2C2C]" />
                <h2 className="text-xs font-bold tracking-[0.16em] uppercase">
                  Wishlist ({savedProducts.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close wishlist"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#9FB0C8] hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {savedProducts.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <Heart className="mb-3 h-9 w-9 text-[#455164]" />
                  <p className="text-sm font-semibold text-white">No saved pieces yet</p>
                  <p className="mt-1 max-w-[230px] text-xs text-[#8E9EB3]">
                    Tap the heart icon on any item to save pieces for later.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/10">
                  {savedProducts.map((p) => (
                    <li key={p.id} className="flex gap-3.5 py-4">
                      <Link
                        to={`/product/${p.slug}`}
                        onClick={closeDrawer}
                        className="h-24 w-20 shrink-0 border border-white/10 bg-[#0C121D] overflow-hidden"
                      >
                        <img
                          src={p.colors[0].images[0]}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/product/${p.slug}`}
                              onClick={closeDrawer}
                              className="truncate text-sm font-semibold text-white hover:underline"
                            >
                              {p.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id)}
                              aria-label={`Remove ${p.name}`}
                              className="text-[#7D8CA3] hover:text-[#FF4242]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#DCE8F8]">
                            {formatINR(p.price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!p.inStock}
                          onClick={() => {
                            const defaultSize = p.sizes.includes('M') ? 'M' : p.sizes[0];
                            const added = addItem(p, p.colors[0].name, defaultSize, 1);
                            if (added) closeDrawer();
                          }}
                          className="mt-2 inline-flex min-h-[38px] items-center justify-center gap-1.5 border border-white/25 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#05070B] disabled:opacity-40"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          {p.inStock
                            ? `Move to Bag (${p.sizes.includes('M') ? 'M' : p.sizes[0]})`
                            : 'Sold Out'}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const AccountModal: React.FC = () => {
  const { isAccountOpen, closeAccount } = useUI();
  const { db } = useStore();
  const [signedInEmail, setSignedInEmail] = useState<string | null>(() =>
    localStorage.getItem('thvizn_demo_user')
  );
  const [emailInput, setEmailInput] = useState('');
  const [orderLookup, setOrderLookup] = useState('');

  if (!isAccountOpen) return null;

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    localStorage.setItem('thvizn_demo_user', emailInput.trim());
    setSignedInEmail(emailInput.trim());
  };

  const matchedOrders = db.orders.filter((o) => {
    if (orderLookup.trim()) {
      return o.id.toLowerCase() === orderLookup.trim().toLowerCase();
    }
    if (signedInEmail) {
      return o.customerEmail.toLowerCase() === signedInEmail.toLowerCase();
    }
    return false;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Member Account & Order Tracker"
    >
      <div className="fixed inset-0 bg-black/75 backdrop-blur-[2px]" onClick={closeAccount} />
      <div className="relative z-10 w-full max-w-lg border border-white/15 bg-[#070B13] p-6 sm:p-8 text-white shadow-2xl max-h-[88dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <User className="h-4.5 w-4.5 text-white" />
            <h2 className="text-sm font-bold uppercase tracking-[0.14em]">
              Account &amp; Order Tracking
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAccount}
            aria-label="Close account modal"
            className="flex h-10 w-10 items-center justify-center text-[#9FB0C8] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Order Tracking Lookup */}
        <div className="mt-5 border-b border-white/10 pb-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white">
            Track Order / Live Shipment Status
          </p>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={orderLookup}
              onChange={(e) => setOrderLookup(e.target.value)}
              placeholder="Enter Order ID (e.g. THV-1042)"
              className="min-h-[42px] flex-1 border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
            />
          </div>

          {matchedOrders.length > 0 && (
            <div className="mt-3 space-y-3">
              {matchedOrders.map((order) => {
                const shipment = db.shipments.find((s) => s.orderId === order.id);
                return (
                  <div
                    key={order.id}
                    className="border border-white/12 bg-[#05080F] p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5" />
                        {order.id}
                      </span>
                      <span className="bg-white px-2 py-0.5 text-[10px] font-bold text-[#05070B] uppercase">
                        {order.status}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#8E9EB3] tabular-nums">
                      <span>Total: {formatINR(order.totalAmount)}</span>
                      <span>Payment: {order.paymentStatus}</span>
                    </div>
                    {shipment && (
                      <div className="border-t border-white/10 pt-2 space-y-1">
                        <div className="flex items-center justify-between text-[#DCE8F8] font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3.5 w-3.5 text-[#FF2C2C]" />
                            {shipment.courier}
                          </span>
                          <span>{shipment.status}</span>
                        </div>
                        <p className="text-[11px] text-[#7D8CA3] font-mono">
                          AWB ({shipment.mode}): {shipment.awbNumber}
                        </p>
                        {shipment.events.slice(-2).map((ev) => (
                          <p key={ev.id} className="text-[11px] text-[#9EB0C9]">
                            · {ev.status} ({ev.location}) — {ev.description}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Member Profile */}
        {signedInEmail ? (
          <div className="mt-5 space-y-4">
            <div className="bg-[#05080F] border border-white/12 p-4">
              <p className="text-[10px] font-semibold tracking-widest text-[#7D8CA3] uppercase">
                Signed In (Demo Preview)
              </p>
              <p className="mt-1 text-sm font-semibold text-white">{signedInEmail}</p>
              <p className="mt-1 text-xs text-[#8E9EB3]">
                Cart &amp; wishlist synced locally. Enter an Order ID above to inspect shipment tracking.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem('thvizn_demo_user');
                setSignedInEmail(null);
              }}
              className="min-h-[44px] w-full border border-white/25 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#05070B]"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="mt-5 space-y-4">
            <p className="text-xs leading-relaxed text-[#94A2B7]">
              Sign in with your email to link past orders (try <code>rhea.sengupta@example.in</code>).
            </p>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#B7C4D8]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 min-h-[44px] w-full border border-white/15 bg-[#05070B] px-3.5 py-2.5 text-sm text-white placeholder:text-[#5E6D82] focus:border-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[46px] w-full bg-white py-3 text-xs font-bold uppercase tracking-wider text-[#05070B] hover:bg-[#DCE8F8]"
            >
              Continue as Member
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const PolicyModal: React.FC = () => {
  const { activePolicy, closePolicy } = useUI();
  const { db, createSupportTicket } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderId, setOrderId] = useState('');
  const [category, setCategory] = useState<TicketCategory>('Order Issues');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);

  if (!activePolicy) return null;

  const isSupportForm = activePolicy === 'support' || activePolicy === 'contact';

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) return;
    const tck = createSupportTicket({
      customerName: name,
      customerEmail: email,
      orderId,
      subject,
      category,
      message,
    });
    setCreatedTicketId(tck.id);
    setName('');
    setEmail('');
    setOrderId('');
    setSubject('');
    setMessage('');
  };

  const titleMap: Record<string, { title: string; subtitle: string; body: string }> = {
    shipping: {
      title: 'Shipping Policy',
      subtitle: 'Pan-India Express & Worldwide Dispatch',
      body: db.settings.shippingPolicy,
    },
    returns: {
      title: 'Returns & Exchanges',
      subtitle: '7-Day Exchange & Return Window',
      body: db.settings.returnPolicy,
    },
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'Client Data Protection',
      body: db.settings.privacyPolicy,
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Storefront Terms of Use',
      body: db.settings.termsPolicy,
    },
  };

  const info = titleMap[activePolicy];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isSupportForm ? 'Customer Support' : info?.title}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={() => {
          setCreatedTicketId(null);
          closePolicy();
        }}
      />
      <div className="relative z-10 w-full max-w-lg border border-white/15 bg-[#070B13] p-6 sm:p-8 text-white shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#FF4242] uppercase">
              THVIZN Client Services
            </p>
            <h2 className="mt-1 text-lg font-bold text-white">
              {isSupportForm ? 'Customer Support & Enquiries' : info?.title}
            </h2>
            <p className="text-xs text-[#8E9EB3]">
              {isSupportForm
                ? `${db.settings.storeEmail} · ${db.settings.contactPhone}`
                : info?.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreatedTicketId(null);
              closePolicy();
            }}
            aria-label="Close dialog"
            className="flex h-10 w-10 items-center justify-center text-[#9FB0C8] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isSupportForm ? (
          <div className="mt-4 space-y-4">
            <div className="border border-white/12 bg-[#05080F] p-3 text-xs text-[#B7C4D8]">
              <strong className="text-white">Studio:</strong> {db.settings.storeAddress}
            </div>

            {createdTicketId ? (
              <div className="border border-white/25 bg-[#05080F] p-5 text-center space-y-2">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[#FF2C2C]" />
                <p className="text-sm font-bold text-white">
                  Support Ticket {createdTicketId} Created
                </p>
                <p className="text-xs text-[#8E9EB3]">
                  Our support desk has received your ticket and will respond shortly.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCreatedTicketId(null);
                    closePolicy();
                  }}
                  className="mt-2 bg-white px-5 py-2 text-xs font-bold text-[#05070B] uppercase tracking-wider"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                      Topic
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as TicketCategory)}
                      className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                    >
                      <option value="Order Issues">Order Issues</option>
                      <option value="Payment Issues">Payment Issues</option>
                      <option value="Delivery Issues">Delivery Issues</option>
                      <option value="Returns">Returns</option>
                      <option value="Refunds">Refunds</option>
                      <option value="Product Questions">Product Questions</option>
                      <option value="General Enquiries">General Enquiries</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                      Order ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      placeholder="e.g. THV-1042"
                      className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your request"
                    className="mt-1 min-h-[40px] w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase text-[#9FB0C8]">
                    Message
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe your sizing question, order issue, or return request..."
                    className="mt-1 w-full border border-white/15 bg-[#05070B] px-3 py-2 text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 bg-white py-3 text-xs font-bold uppercase tracking-wider text-[#05070B] hover:bg-[#DCE8F8]"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit Support Request
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#B7C4D8]">
              <p>{info?.body}</p>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={closePolicy}
                className="bg-white px-5 py-2.5 text-xs font-bold tracking-wider text-[#05070B] uppercase hover:bg-[#DCE8F8]"
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
