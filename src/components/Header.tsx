import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Search, User, Heart, ShoppingBag, ChevronDown, X, ArrowRight } from 'lucide-react';
import { Logo } from './Logo';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useUI } from '../context/UIContext';
import { useStore } from '../context/StoreContext';

export const Header: React.FC = () => {
  const { db } = useStore();
  const { totalCount, openDrawer: openCart } = useCart();
  const { wishlistIds, openDrawer: openWishlist } = useWishlist();
  const { openSearch, openAccount, isMobileNavOpen, openMobileNav, closeMobileNav } = useUI();

  const [isScrolled, setIsScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'shop' | 'collections' | null>(null);
  const [hoveredCatIndex, setHoveredCatIndex] = useState(0);
  const [hoveredColIndex, setHoveredColIndex] = useState(0);
  const location = useLocation();

  const activeCategories = db.categories.filter((c) => c.active);
  const activeCollections = db.collections.filter((c) => c.active);
  const announcements = db.cms.announcementMessages.length
    ? db.cms.announcementMessages
    : ['NEW SEASON DROP 04 NOW LIVE'];

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    closeMobileNav();
  }, [location.pathname, location.search]);

  const previewCategory = activeCategories[hoveredCatIndex] ?? activeCategories[0];
  const previewCollection = activeCollections[hoveredColIndex] ?? activeCollections[0];

  return (
    <>
      {/* Slim Atmospheric Announcement Marquee */}
      <div className="bg-[#04060A] text-[#C8D3E3] h-[32px] overflow-hidden border-b border-white/10 select-none">
        <div className="animate-marquee flex h-full items-center whitespace-nowrap text-[10px] font-medium tracking-[0.18em] uppercase">
          {[...announcements, ...announcements, ...announcements].map((msg, idx) => (
            <span key={idx} className="inline-flex items-center gap-6 px-6">
              <span>{msg}</span>
              <span className="h-1 w-1 rounded-full bg-[#FF2C2C]" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>

      {/* Main Sticky Obsidian Navigation Bar */}
      <header
        className={`sticky top-0 z-40 w-full transition-colors duration-200 border-b ${
          isScrolled
            ? 'bg-[#05070B]/92 backdrop-blur-md border-white/14 shadow-[0_12px_36px_rgba(0,0,0,0.55)]'
            : 'bg-[#05070B]/88 backdrop-blur-sm border-white/10'
        }`}
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <div className="mx-auto flex h-16 md:h-[72px] max-w-[1440px] items-center justify-between px-3 sm:px-6 lg:px-10">
          {/* Mobile Left Menu & Search */}
          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={openMobileNav}
              aria-label="Open navigation menu"
              className="flex h-11 w-11 items-center justify-center text-[#F4F7FA] hover:bg-white/10 rounded-md press-feedback"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={openSearch}
              aria-label="Open search"
              className="flex h-11 w-11 items-center justify-center text-[#F4F7FA] hover:bg-white/10 rounded-md press-feedback"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Left Desktop Logo + Official THVIZN Wordmark */}
          <Link
            to="/"
            aria-label="THVIZN Home"
            className="flex items-center justify-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 transition-transform duration-200 hover:scale-[1.02]"
          >
            <Logo className="h-10 sm:h-11 md:h-12" />
          </Link>

          {/* Center Desktop Navigation Links */}
          <nav
            aria-label="Primary Desktop Navigation"
            className="hidden lg:flex items-center gap-8 text-[11.5px] font-semibold tracking-[0.16em] uppercase"
          >
            <div className="relative py-5" onMouseEnter={() => setOpenDropdown('shop')}>
              <Link
                to="/shop"
                className="group inline-flex items-center gap-1 text-[#DCE4F0] hover:text-white transition-colors"
              >
                <span className="relative">
                  SHOP
                  <span className="absolute -bottom-1 left-0 h-[1.5px] w-0 bg-[#FF2C2C] transition-all duration-200 group-hover:w-full" />
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openDropdown === 'shop' ? 'rotate-180 text-[#FF2C2C]' : ''
                  }`}
                />
              </Link>
            </div>

            <Link
              to="/collections?c=new-season"
              className="group relative py-5 text-[#DCE4F0] hover:text-white transition-colors"
            >
              <span className="relative">
                NEW ARRIVALS
                <span className="absolute -bottom-1 left-0 h-[1.5px] w-0 bg-[#FF2C2C] transition-all duration-200 group-hover:w-full" />
              </span>
            </Link>

            <div className="relative py-5" onMouseEnter={() => setOpenDropdown('collections')}>
              <Link
                to="/collections"
                className="group inline-flex items-center gap-1 text-[#DCE4F0] hover:text-white transition-colors"
              >
                <span className="relative">
                  COLLECTIONS
                  <span className="absolute -bottom-1 left-0 h-[1.5px] w-0 bg-[#FF2C2C] transition-all duration-200 group-hover:w-full" />
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    openDropdown === 'collections' ? 'rotate-180 text-[#FF2C2C]' : ''
                  }`}
                />
              </Link>
            </div>

            <Link
              to="/about"
              className="group relative py-5 text-[#DCE4F0] hover:text-white transition-colors"
            >
              <span className="relative">
                ABOUT
                <span className="absolute -bottom-1 left-0 h-[1.5px] w-0 bg-[#FF2C2C] transition-all duration-200 group-hover:w-full" />
              </span>
            </Link>
          </nav>

          {/* Desktop Right Utilities */}
          <div className="hidden lg:flex items-center gap-5 text-[11.5px] font-semibold tracking-[0.14em] uppercase">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search Catalogue"
              className="inline-flex h-10 items-center gap-1.5 px-1.5 text-[#DCE4F0] hover:text-white transition-colors press-feedback"
            >
              <Search className="h-4 w-4" />
              <span className="hidden xl:inline">SEARCH</span>
            </button>

            <button
              type="button"
              onClick={openAccount}
              aria-label="Open Account"
              className="inline-flex h-10 items-center gap-1.5 px-1.5 text-[#DCE4F0] hover:text-white transition-colors press-feedback"
            >
              <User className="h-4 w-4" />
              <span className="hidden xl:inline">ACCOUNT</span>
            </button>

            <button
              type="button"
              onClick={openWishlist}
              aria-label="Open Wishlist"
              className="inline-flex h-10 items-center gap-1.5 px-1.5 text-[#DCE4F0] hover:text-white transition-colors press-feedback"
            >
              <Heart className="h-4 w-4" />
              <span className="hidden xl:inline">WISHLIST</span>
              {wishlistIds.length > 0 && (
                <span className="tabular-nums text-[10.5px] text-[#FF2C2C]">
                  ({wishlistIds.length})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open Shopping Bag"
              className="inline-flex h-10 items-center gap-2 border border-white/18 bg-white/[0.04] px-3 text-white hover:border-white/40 transition-colors press-feedback"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>BAG</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF2C2C] px-1.5 text-[10px] font-bold text-white tabular-nums">
                {totalCount}
              </span>
            </button>
          </div>

          {/* Mobile Right Utilities */}
          <div className="flex lg:hidden items-center gap-1">
            <button
              type="button"
              onClick={openWishlist}
              aria-label="Wishlist"
              className="relative flex h-11 w-11 items-center justify-center text-[#F4F7FA] press-feedback"
            >
              <Heart className="h-4.5 w-4.5" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-2.5 right-2 h-2 w-2 rounded-full bg-[#FF2C2C]" />
              )}
            </button>
            <button
              type="button"
              onClick={openCart}
              aria-label="Shopping Bag"
              className="relative flex h-11 items-center gap-1.5 px-2 text-[#F4F7FA] press-feedback"
            >
              <ShoppingBag className="h-4.5 w-4.5" />
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF2C2C] px-1 text-[10px] font-bold text-white tabular-nums">
                {totalCount}
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Mega Menu Overlay */}
        <AnimatePresence>
          {openDropdown && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="hidden lg:block fixed inset-x-0 top-[104px] bottom-0 bg-black/60 backdrop-blur-[2px] -z-10"
                onClick={() => setOpenDropdown(null)}
              />

              <motion.div
                key={openDropdown}
                initial={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
                animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
                exit={{ opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
                transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
                className="hidden lg:block absolute left-0 right-0 top-full border-b border-white/15 bg-[#080C14] text-white shadow-[0_28px_60px_rgba(0,0,0,0.8)] overflow-hidden"
              >
                {openDropdown === 'shop' && (
                  <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-8 px-10 py-8">
                    <div className="col-span-4 border-r border-white/10 pr-6">
                      <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                        Silhouettes &amp; Categories
                      </p>
                      <ul className="space-y-2">
                        <li>
                          <Link
                            to="/shop"
                            onClick={() => setOpenDropdown(null)}
                            className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-[#FF2C2C]"
                          >
                            Shop All Pieces
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </li>
                        {activeCategories.map((cat, idx) => (
                          <li key={cat.id} onMouseEnter={() => setHoveredCatIndex(idx)}>
                            <Link
                              to={`/shop?category=${cat.slug}`}
                              onClick={() => setOpenDropdown(null)}
                              className={`flex items-center justify-between py-1 text-sm transition-colors ${
                                idx === hoveredCatIndex
                                  ? 'font-semibold text-white'
                                  : 'text-[#96A3B8] hover:text-white'
                              }`}
                            >
                              <span>{cat.name}</span>
                              <span className="text-[11px] text-[#6B7990]">{cat.tagline}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="col-span-3 flex flex-col justify-between">
                      <div>
                        <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                          Quick Filter
                        </p>
                        <ul className="space-y-2.5 text-sm text-[#A5B2C6]">
                          <li>
                            <Link
                              to="/shop?sort=newest"
                              onClick={() => setOpenDropdown(null)}
                              className="hover:text-white transition-colors"
                            >
                              Drop 04 New Releases
                            </Link>
                          </li>
                          <li>
                            <Link
                              to="/shop?sort=popular"
                              onClick={() => setOpenDropdown(null)}
                              className="hover:text-white transition-colors"
                            >
                              Most Claimed Silhouettes
                            </Link>
                          </li>
                          <li>
                            <Link
                              to="/collections?c=monolith"
                              onClick={() => setOpenDropdown(null)}
                              className="hover:text-white transition-colors"
                            >
                              440 GSM Heavyweight Fleece
                            </Link>
                          </li>
                          <li>
                            <Link
                              to="/shop?category=cargos"
                              onClick={() => setOpenDropdown(null)}
                              className="hover:text-white transition-colors"
                            >
                              Utility &amp; Ripstop Cargos
                            </Link>
                          </li>
                        </ul>
                      </div>
                      <Link
                        to="/shop"
                        onClick={() => setOpenDropdown(null)}
                        className="inline-flex w-fit items-center gap-2 border border-white/25 px-4 py-2 text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:border-white hover:bg-white hover:text-[#05070B] transition-colors"
                      >
                        Browse All
                      </Link>
                    </div>

                    <div className="col-span-5">
                      {previewCategory && (
                        <Link
                          to={`/shop?category=${previewCategory.slug}`}
                          onClick={() => setOpenDropdown(null)}
                          className="group relative block h-60 w-full overflow-hidden border border-white/10 bg-[#0C121D]"
                        >
                          <img
                            src={previewCategory.image}
                            alt={previewCategory.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#05070B] via-[#05070B]/25 to-transparent" />
                          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                            <div>
                              <p className="text-[10px] tracking-[0.16em] text-[#9EB0C9] uppercase">
                                {previewCategory.tagline}
                              </p>
                              <p className="font-extended text-base font-bold uppercase">
                                {previewCategory.name}
                              </p>
                            </div>
                            <span className="border-b border-white/60 pb-0.5 text-[10.5px] font-semibold tracking-wider uppercase">
                              Shop
                            </span>
                          </div>
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {openDropdown === 'collections' && (
                  <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-8 px-10 py-8">
                    <div className="col-span-4 border-r border-white/10 pr-6">
                      <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                        Seasonal Capsules
                      </p>
                      <ul className="space-y-3">
                        {activeCollections.map((col, idx) => (
                          <li key={col.id} onMouseEnter={() => setHoveredColIndex(idx)}>
                            <Link
                              to={`/collections?c=${col.slug}`}
                              onClick={() => setOpenDropdown(null)}
                              className={`block py-1 transition-colors ${
                                idx === hoveredColIndex
                                  ? 'text-white'
                                  : 'text-[#96A3B8] hover:text-white'
                              }`}
                            >
                              <span className="block text-sm font-semibold">{col.title}</span>
                              <span className="block text-[11px] text-[#6B7990]">{col.eyebrow}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="col-span-8">
                      {previewCollection && (
                        <Link
                          to={`/collections?c=${previewCollection.slug}`}
                          onClick={() => setOpenDropdown(null)}
                          className="group relative block h-60 w-full overflow-hidden border border-white/10 bg-[#0C121D]"
                        >
                          <img
                            src={previewCollection.image}
                            alt={previewCollection.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-[#05070B]/90 via-[#05070B]/35 to-transparent" />
                          <div className="absolute bottom-6 left-7 right-7 max-w-lg text-white">
                            <p className="text-[10px] tracking-[0.16em] text-[#FF2C2C] uppercase font-semibold">
                              {previewCollection.eyebrow}
                            </p>
                            <h3 className="mt-1 font-extended text-xl font-bold uppercase">
                              {previewCollection.title}
                            </h3>
                            <p className="mt-1.5 text-xs text-[#C2CEDE] line-clamp-2">
                              {previewCollection.description}
                            </p>
                          </div>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile Slide-Out Navigation Drawer (100dvh, dark obsidian theme) */}
      <AnimatePresence>
        {isMobileNavOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
              onClick={closeMobileNav}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              className="relative z-10 flex h-[100dvh] w-[86vw] max-w-[360px] flex-col border-r border-white/15 bg-[#070B12] text-white shadow-2xl overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-[#05070B] px-5 py-4">
                <Logo className="h-10" />
                <button
                  type="button"
                  onClick={closeMobileNav}
                  aria-label="Close navigation menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#C8D3E3] hover:bg-white/10 hover:text-white press-feedback"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 px-5 py-6 space-y-6">
                <div>
                  <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                    Explore
                  </p>
                  <ul className="space-y-1.5 text-base font-semibold text-white">
                    {[
                      { to: '/', label: 'Home' },
                      { to: '/shop', label: 'Shop All' },
                      { to: '/collections?c=new-season', label: 'New Arrivals', accent: true },
                      { to: '/collections', label: 'Collections' },
                      { to: '/about', label: 'About THVIZN' },
                    ].map((link) => (
                      <li key={link.to + link.label}>
                        <Link
                          to={link.to}
                          onClick={closeMobileNav}
                          className={`flex min-h-[44px] items-center justify-between px-2 hover:bg-white/5 ${
                            link.accent ? 'text-[#FF4242]' : 'text-[#F4F7FA]'
                          }`}
                        >
                          <span>{link.label}</span>
                          <ArrowRight className="h-4 w-4 text-[#7D8CA3]" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-white/10 pt-5">
                  <p className="mb-3 text-[10px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                    Categories
                  </p>
                  <ul className="grid grid-cols-2 gap-2 text-xs font-medium text-[#C8D3E3]">
                    {activeCategories.map((cat) => (
                      <li key={cat.id}>
                        <Link
                          to={`/shop?category=${cat.slug}`}
                          onClick={closeMobileNav}
                          className="flex min-h-[42px] items-center border border-white/12 bg-white/[0.02] px-3 py-2 hover:border-white/35 hover:text-white"
                        >
                          {cat.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-white/10 pt-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileNav();
                      openAccount();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-3 px-2 text-sm font-medium text-[#DCE4F0] hover:bg-white/5"
                  >
                    <User className="h-4 w-4" />
                    Account &amp; Track Orders
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileNav();
                      openWishlist();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-3 px-2 text-sm font-medium text-[#DCE4F0] hover:bg-white/5"
                  >
                    <Heart className="h-4 w-4" />
                    Wishlist ({wishlistIds.length})
                  </button>
                  <Link
                    to="/cart"
                    onClick={closeMobileNav}
                    className="flex min-h-[44px] w-full items-center gap-3 px-2 text-sm font-medium text-[#DCE4F0] hover:bg-white/5"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Shopping Bag ({totalCount})
                  </Link>
                </div>
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
