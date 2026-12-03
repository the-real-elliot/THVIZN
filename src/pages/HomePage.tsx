import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, Check, Play, Plus } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { useCart } from '../context/CartContext';
import { formatINR, CATEGORY_LABELS } from '../utils/format';
import type { Product, SizeOption } from '../types/store';

gsap.registerPlugin(ScrollTrigger);

const Hero3DLogoScene = lazy(() => import('../components/webgl/Hero3DLogoScene'));

const HERO_FEATURED_IDS = ['p19', 'p20', 'p08', 'p01'];

export const HomePage: React.FC = () => {
  const { db, publishedProducts, addNewsletterSubscriber, getVariantStock } = useStore();
  const { addItem } = useCart();

  const [heroIndex, setHeroIndex] = useState(0);
  const [heroColorIdx, setHeroColorIdx] = useState(0);
  const [isQuickSizeOpen, setIsQuickSizeOpen] = useState(false);
  const [justAddedSize, setJustAddedSize] = useState<SizeOption | null>(null);
  const [dropsPage, setDropsPage] = useState(0);
  const [email, setEmail] = useState('');
  const [subscribeMsg, setSubscribeMsg] = useState<string | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  // Build refined curated Hero showcase lineup anchored by black technical jacket centerpiece
  const heroProducts = useMemo<Product[]>(() => {
    const picked: Product[] = [];
    for (const id of HERO_FEATURED_IDS) {
      const found = publishedProducts.find((p) => p.id === id);
      if (found) picked.push(found);
    }
    if (picked.length < 4) {
      for (const p of publishedProducts) {
        if (!picked.some((x) => x.id === p.id)) picked.push(p);
        if (picked.length >= 4) break;
      }
    }
    return picked;
  }, [publishedProducts]);

  const safeHeroIndex = heroProducts.length ? heroIndex % heroProducts.length : 0;
  const activeHeroProduct = heroProducts[safeHeroIndex] ?? publishedProducts[0];
  const activeHeroColor =
    activeHeroProduct?.colors[heroColorIdx] ?? activeHeroProduct?.colors[0];

  const selectHeroSlide = (nextIdx: number) => {
    const count = Math.max(1, heroProducts.length);
    setHeroIndex((nextIdx + count) % count);
    setHeroColorIdx(0);
    setIsQuickSizeOpen(false);
    setJustAddedSize(null);
  };

  const handleHeroQuickAdd = (size: SizeOption) => {
    if (!activeHeroProduct || !activeHeroColor) return;
    const ok = addItem(activeHeroProduct, activeHeroColor.name, size, 1);
    if (ok) {
      setJustAddedSize(size);
      window.setTimeout(() => {
        setJustAddedSize(null);
        setIsQuickSizeOpen(false);
      }, 900);
    }
  };

  const latestDropProducts = useMemo(() => {
    const newFirst = publishedProducts.filter((p) => p.isNewArrival);
    const rest = publishedProducts.filter((p) => !p.isNewArrival);
    return [...newFirst, ...rest].slice(0, 12);
  }, [publishedProducts]);

  const dropPages = useMemo(() => {
    const chunks: typeof latestDropProducts[] = [];
    for (let i = 0; i < latestDropProducts.length; i += 3) {
      chunks.push(latestDropProducts.slice(i, i + 3));
    }
    return chunks.length ? chunks : [[]];
  }, [latestDropProducts]);

  const activeDropCards = dropPages[dropsPage % dropPages.length] ?? [];
  const totalDropPages = dropPages.length;
  const activeCategories = db.categories.filter((c) => c.active);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.js-category-tile', {
        opacity: 0,
        y: 22,
        duration: 0.65,
        stagger: 0.06,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.js-category-band',
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.js-story-visual', {
        scale: 1.06,
        duration: 0.9,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '.js-story-section',
          start: 'top 82%',
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addNewsletterSubscriber(email);
    setSubscribeMsg(res.message);
    if (res.ok) setEmail('');
  };

  const scrollToDrops = () => {
    const target = document.getElementById('latest-drops');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div ref={pageRef} className="bg-[#05070B] text-[#F4F7FA] overflow-x-clip">
      {/* Optional CMS Promo Bar */}
      {db.cms.promoBannerEnabled && (
        <div className="border-b border-white/10 bg-[#0A0E17] px-4 py-2 text-center text-[11px] font-medium tracking-[0.14em] text-[#DCE4F0] uppercase">
          <Link
            to={db.cms.promoBannerLink || '/shop'}
            className="hover:text-white underline-offset-4 hover:underline"
          >
            {db.cms.promoBannerText}
          </Link>
        </div>
      )}

      {/* CINEMATIC DEEP BLACK 3D HERO — OVERSIZED LEFT EDITORIAL + RIGHT PRODUCT SELECTOR */}
      <section
        data-cursor="3D STAGE"
        className="relative w-full min-h-[100svh] sm:min-h-[680px] lg:h-[90vh] lg:min-h-[680px] lg:max-h-[900px] overflow-hidden bg-[#020305] border-b border-white/10"
      >
        {/* Genuine Three.js 3D Chrome & Crimson THVIZN Logo Stage */}
        <div className="absolute inset-0">
          <Suspense
            fallback={
              <div className="relative flex h-full w-full items-center justify-center bg-[#020305]">
                <img
                  src="/logos/thvizn-emblem.png"
                  alt="THVIZN Emblem"
                  className="h-56 w-56 object-contain opacity-85"
                />
              </div>
            }
          >
            <Hero3DLogoScene
              impulseKey={`${safeHeroIndex}-${heroColorIdx}`}
              alt="THVIZN 3D Orbit Starburst Logo"
            />
          </Suspense>

          {/* Subtle Left Editorial Scrim (Desktop) & Deep Black Ground Vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block absolute inset-0 bg-gradient-to-r from-[#020305]/88 via-[#020305]/25 to-transparent lg:w-[54%]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070B] via-[#05070B]/40 lg:via-transparent to-[#020305]/30"
          />
        </div>

        {/* Clean Uncluttered Foreground Grid */}
        <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-between px-4 pt-8 pb-6 sm:px-6 sm:pt-12 lg:px-10 lg:py-10">
          <div className="my-auto grid grid-cols-1 lg:grid-cols-12 items-end lg:items-center gap-8 pt-60 sm:pt-48 lg:pt-0">
            {/* LEFT: Oversized Editorial Streetwear Typography */}
            <div className="lg:col-span-5">
              <p className="text-[11px] font-semibold tracking-[0.28em] text-[#9EB0C9] uppercase">
                THVIZN // ARCHIVE 04
              </p>

              <h1 className="mt-3 font-extended text-[32px] sm:text-[46px] lg:text-[52px] xl:text-[58px] leading-[1.04] tracking-[-0.025em] text-white uppercase">
                BEYOND
                <br />
                STREETWEAR.
              </h1>

              <p className="mt-4 text-[11px] sm:text-xs font-medium tracking-[0.3em] text-[#98A6BA] uppercase">
                WEAR THE VISION
              </p>

              <div className="mt-8">
                <Link
                  to="/collections?c=new-season"
                  className="group inline-flex min-h-[48px] items-center gap-4 text-xs font-bold tracking-[0.2em] text-white uppercase press-feedback"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-[#05070B]/75 backdrop-blur-sm transition-colors duration-200 group-hover:border-white group-hover:bg-white group-hover:text-[#05070B]">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                  <span className="border-b border-white/0 pb-0.5 transition-colors group-hover:border-white">
                    EXPLORE COLLECTION
                  </span>
                </Link>
              </div>
            </div>

            {/* CENTER: Open Negative Space Over Floating 3D Technical Jacket */}
            <div className="hidden lg:block lg:col-span-4" aria-hidden="true" />

            {/* RIGHT: Refined Minimalist Product Selector (Desktop) */}
            {activeHeroProduct && (
              <div className="hidden lg:flex lg:col-span-3 justify-end">
                <div
                  data-testid="hero-product-selector"
                  className="w-full max-w-[300px] border border-white/15 bg-[#05070B]/78 p-4 text-white backdrop-blur-md"
                >
                  {/* Step Header & Controls */}
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-white tabular-nums">
                      {String(safeHeroIndex + 1).padStart(2, '0')}{' '}
                      <span className="text-[#5E6D82]">
                        / {String(heroProducts.length).padStart(2, '0')}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => selectHeroSlide(safeHeroIndex - 1)}
                        aria-label="Previous featured garment"
                        className="flex h-8 w-8 items-center justify-center border border-white/15 bg-white/[0.02] text-[#B8C6DA] hover:border-white/50 hover:text-white transition-colors press-feedback"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => selectHeroSlide(safeHeroIndex + 1)}
                        aria-label="Next featured garment"
                        className="flex h-8 w-8 items-center justify-center border border-white/15 bg-white/[0.02] text-[#B8C6DA] hover:border-white/50 hover:text-white transition-colors press-feedback"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Selected Product Preview Row */}
                  <div className="mt-3.5 flex items-center gap-3.5">
                    <Link
                      to={`/product/${activeHeroProduct.slug}`}
                      className="relative h-20 w-16 shrink-0 overflow-hidden border border-white/12 bg-[#090D16]"
                    >
                      <img
                        src={activeHeroColor?.images[0] || ''}
                        alt={activeHeroProduct.name}
                        className="h-full w-full object-cover brightness-[0.82] contrast-[1.12]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(5,7,11,0.88)_100%)]"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <p className="text-[9.5px] font-semibold tracking-[0.16em] text-[#7D8CA3] uppercase truncate">
                        {CATEGORY_LABELS[activeHeroProduct.category] ?? activeHeroProduct.category}
                      </p>
                      <Link
                        to={`/product/${activeHeroProduct.slug}`}
                        className="mt-0.5 block text-xs font-bold tracking-[0.06em] text-white uppercase hover:text-[#DCE8F8] line-clamp-2"
                      >
                        {activeHeroProduct.name}
                      </Link>
                      <p className="mt-1 font-mono text-xs font-semibold text-[#DCE8F8] tabular-nums">
                        {formatINR(activeHeroProduct.price)}
                      </p>
                    </div>
                  </div>

                  {/* Swatch & Spec Strip */}
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <div className="flex items-center gap-2">
                      {activeHeroProduct.colors.map((c, idx) => (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setHeroColorIdx(idx)}
                          aria-label={`Preview ${c.name}`}
                          className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                            idx === heroColorIdx
                              ? 'border-white ring-1 ring-white ring-offset-2 ring-offset-[#05070B] scale-110'
                              : 'border-white/30 hover:scale-110'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                      <span className="ml-1 text-[10px] text-[#8E9EB3] truncate max-w-[95px]">
                        {activeHeroColor?.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-[#7D8CA3] tabular-nums">
                      {activeHeroProduct.specs.gsm}
                    </span>
                  </div>

                  {/* Quick Size Picker when triggered */}
                  {isQuickSizeOpen && activeHeroProduct.inStock && (
                    <div className="mt-3 border-t border-white/10 pt-2.5">
                      <div className="grid grid-cols-5 gap-1">
                        {activeHeroProduct.sizes.slice(0, 5).map((size) => {
                          const stock = getVariantStock(
                            activeHeroProduct.id,
                            activeHeroColor?.name || '',
                            size
                          );
                          const added = justAddedSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              disabled={stock <= 0}
                              onClick={() => handleHeroQuickAdd(size)}
                              className={`h-8 border text-[10.5px] font-bold transition-colors ${
                                added
                                  ? 'border-white bg-white text-[#05070B]'
                                  : stock <= 0
                                  ? 'border-white/5 text-[#455164] line-through cursor-not-allowed'
                                  : 'border-white/18 text-white hover:border-white hover:bg-white hover:text-[#05070B]'
                              }`}
                            >
                              {added ? <Check className="mx-auto h-3 w-3" /> : size === 'ONE SIZE' ? 'OS' : size}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="mt-3.5 flex items-center gap-2">
                    <Link
                      to={`/product/${activeHeroProduct.slug}`}
                      className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 border border-white/25 bg-white/[0.03] px-3 text-[10.5px] font-bold tracking-[0.14em] text-white uppercase hover:bg-white hover:text-[#05070B] transition-colors"
                    >
                      View Piece <ArrowRight className="h-3 w-3" />
                    </Link>
                    {activeHeroProduct.inStock && (
                      <button
                        type="button"
                        onClick={() => setIsQuickSizeOpen((prev) => !prev)}
                        aria-label="Quick add size to bag"
                        aria-expanded={isQuickSizeOpen}
                        className="flex h-[38px] w-[38px] shrink-0 items-center justify-center border border-white/25 bg-white/[0.03] text-white hover:border-white hover:bg-white hover:text-[#05070B] transition-colors press-feedback"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Refined Bottom Product Selector */}
          {activeHeroProduct && (
            <div
              data-testid="hero-product-selector-mobile"
              className="mt-6 lg:hidden border border-white/15 bg-[#05070B]/88 p-3.5 backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative h-14 w-11 shrink-0 overflow-hidden border border-white/10 bg-[#090D16]">
                    <img
                      src={activeHeroColor?.images[0] || ''}
                      alt={activeHeroProduct.name}
                      className="h-full w-full object-cover brightness-[0.82] contrast-[1.12]"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(5,7,11,0.86)_100%)]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-[#7D8CA3] tabular-nums">
                      {String(safeHeroIndex + 1).padStart(2, '0')} /{' '}
                      {String(heroProducts.length).padStart(2, '0')}
                    </p>
                    <Link
                      to={`/product/${activeHeroProduct.slug}`}
                      className="block truncate text-xs font-bold tracking-wide text-white uppercase"
                    >
                      {activeHeroProduct.name}
                    </Link>
                    <p className="text-[11px] font-mono text-[#B7C4D8] tabular-nums">
                      {formatINR(activeHeroProduct.price)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => selectHeroSlide(safeHeroIndex - 1)}
                    aria-label="Previous piece"
                    className="flex h-10 w-10 items-center justify-center border border-white/20 text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => selectHeroSlide(safeHeroIndex + 1)}
                    aria-label="Next piece"
                    className="flex h-10 w-10 items-center justify-center border border-white/20 text-white"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Subtle Desktop Hero Base Strip */}
          <div className="mt-4 hidden lg:flex items-center justify-between border-t border-white/10 pt-3.5 text-[10px] font-semibold tracking-[0.22em] text-[#8E9EB3] uppercase">
            <button
              type="button"
              onClick={scrollToDrops}
              className="inline-flex items-center gap-2.5 hover:text-white transition-colors"
            >
              <span>SCROLL TO DISCOVER</span>
              <Plus className="h-3.5 w-3.5 text-white" />
            </button>

            <div className="flex items-center gap-5">
              {heroProducts.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectHeroSlide(idx)}
                  className={`font-mono text-[10px] tracking-[0.16em] uppercase transition-colors ${
                    idx === safeHeroIndex
                      ? 'text-white font-bold'
                      : 'text-[#66768D] hover:text-[#B8C6DA]'
                  }`}
                >
                  {String(idx + 1).padStart(2, '0')} · {item.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* LATEST DROPS — DARK EDITORIAL SPLIT & INTERACTIVE CAROUSEL */}
      <section
        id="latest-drops"
        className="relative border-b border-white/10 bg-[#060910] py-14 sm:py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-[radial-gradient(ellipse_at_bottom_right,rgba(105,140,205,0.12),transparent_65%)]"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-4 flex flex-col justify-between lg:min-h-[420px]">
              <div>
                <h2 className="font-extended text-2xl sm:text-3xl lg:text-[34px] leading-[1.1] text-white uppercase">
                  LATEST
                  <br />
                  DROPS
                </h2>
                <p className="mt-4 max-w-xs text-xs sm:text-sm tracking-[0.12em] text-[#8E9EB3] uppercase leading-relaxed">
                  HEAVYWEIGHT PIECES.
                  <br />
                  LIMITED DROP QUANTITIES.
                </p>

                <Link
                  to="/shop?sort=newest"
                  className="mt-7 inline-flex min-h-[44px] items-center gap-3 border border-white/25 bg-white/[0.02] px-5 py-2.5 text-[11px] font-bold tracking-[0.18em] text-white uppercase hover:border-white hover:bg-white hover:text-[#05070B] transition-colors press-feedback"
                >
                  VIEW ALL <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-8 lg:mt-16 flex items-center gap-4">
                <span className="font-mono text-xs font-semibold tracking-[0.18em] text-white tabular-nums">
                  {String(dropsPage + 1).padStart(2, '0')}{' '}
                  <span className="text-[#6B7990]">/ {String(totalDropPages).padStart(2, '0')}</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDropsPage((prev) => (prev - 1 + totalDropPages) % totalDropPages)
                    }
                    aria-label="Previous latest drop page"
                    className="flex h-10 w-10 items-center justify-center border border-white/18 bg-[#0A0E17] text-[#C8D3E3] hover:border-white hover:text-white transition-colors press-feedback"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDropsPage((prev) => (prev + 1) % totalDropPages)}
                    aria-label="Next latest drop page"
                    className="flex h-10 w-10 items-center justify-center border border-white/18 bg-[#0A0E17] text-[#C8D3E3] hover:border-white hover:text-white transition-colors press-feedback"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {activeDropCards.map((product, idx) => (
                <ProductCard key={product.id} product={product} priorityImage={idx < 3} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SILHOUETTE ARCHIVE */}
      <section className="js-category-band border-b border-white/10 bg-[#05070B] py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-extended text-xl sm:text-2xl lg:text-3xl text-white uppercase">
                SILHOUETTE ARCHIVE
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#8B9BB2]">
                Browse by garment weight, block cut, and outer shell construction.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex min-h-[40px] items-center gap-2 text-xs font-bold tracking-[0.16em] text-[#DCE4F0] uppercase hover:text-[#FF2C2C] transition-colors"
            >
              Full Catalogue <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {activeCategories.slice(0, 4).map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="js-category-tile group relative aspect-[3/4] overflow-hidden border border-white/12 bg-[#090D16]"
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover object-center brightness-90 transition-transform duration-500 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05070B] via-[#05070B]/20 to-transparent" />
                <div className="absolute inset-x-3.5 bottom-3.5 sm:inset-x-4 sm:bottom-4 flex items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-medium tracking-[0.14em] text-[#95A4BA] uppercase">
                      {cat.tagline}
                    </p>
                    <h3 className="mt-0.5 text-sm sm:text-base font-bold tracking-wide text-white uppercase">
                      {cat.name}
                    </h3>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#05070B]/70 text-white group-hover:border-white group-hover:bg-white group-hover:text-[#05070B] transition-colors">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED CAPSULE MONOLITH BAND */}
      <section className="border-b border-white/10 bg-[#070B13] py-14 sm:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 border border-white/12 bg-[#05080F] p-5 sm:p-8 lg:p-10">
            <div className="lg:col-span-6 space-y-5">
              <span className="inline-block border border-white/20 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-[#DCE8F8] uppercase">
                SEASON 04 CAPSULE
              </span>
              <h2 className="font-extended text-2xl sm:text-3xl lg:text-4xl leading-tight text-white uppercase">
                {db.cms.featuredTitle}
              </h2>
              <p className="max-w-lg text-sm leading-relaxed text-[#94A2B7]">
                {db.cms.featuredDescription}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={db.cms.featuredCtaLink || '/collections?c=new-season'}
                  className="inline-flex min-h-[46px] items-center gap-2.5 bg-white px-6 py-3 text-xs font-bold tracking-[0.16em] text-[#05070B] uppercase hover:bg-[#DCE8F8] transition-colors press-feedback"
                >
                  {db.cms.featuredCtaText || 'SHOP COLLECTION'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to="/collections"
                  className="inline-flex min-h-[46px] items-center gap-2 border border-white/25 px-5 py-3 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:border-white transition-colors"
                >
                  All Capsules
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative aspect-[16/10] overflow-hidden border border-white/12 studio-spotlight">
              <img
                src={db.cms.featuredImage}
                alt={db.cms.featuredTitle}
                loading="lazy"
                className="h-full w-full object-cover object-center opacity-90"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#05070B]/70 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* MORE THAN FASHION EDITORIAL STORY + DISPATCH SIGNUP */}
      <section className="js-story-section relative overflow-hidden bg-[#05070B] py-14 sm:py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_60%_50%,rgba(128,158,214,0.16),transparent_60%)]"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-extended text-2xl sm:text-4xl lg:text-[40px] leading-[1.08] text-white uppercase">
                MORE
                <br />
                THAN
                <br />
                FASHION.
              </h2>

              <p className="text-xs sm:text-sm font-medium tracking-[0.22em] text-[#98A6BA] uppercase">
                A CULTURE. A MOVEMENT.
              </p>

              <p className="max-w-md text-xs sm:text-sm leading-relaxed text-[#8896AC]">
                Built in Lower Parel, Mumbai around 280 GSM combed jersey, 440 GSM fleece, and
                durable ripstop utility outerwear engineered for everyday city rotation.
              </p>

              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex min-h-[46px] items-center gap-3 border border-white/25 bg-white/[0.03] px-5 py-2.5 text-[11px] font-bold tracking-[0.18em] text-white uppercase hover:border-white hover:bg-white hover:text-[#05070B] transition-colors press-feedback"
                >
                  OUR STORY <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative aspect-[3/4] sm:aspect-[4/5] overflow-hidden border border-white/12 bg-[#090D16]">
              <img
                src="/images/editorial/brand-intro.webp"
                alt="THVIZN Backlit Editorial Portrait"
                loading="lazy"
                className="js-story-visual h-full w-full object-cover object-center contrast-110"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070B] via-transparent to-[#05070B]/25" />
            </div>

            <div className="lg:col-span-2 grid grid-cols-3 lg:grid-cols-1 gap-3">
              {[
                {
                  src: '/images/editorial/hero-campaign.webp',
                  alt: 'Campaign 04 Studio Still',
                  to: '/collections?c=new-season',
                },
                {
                  src: '/images/editorial/collection-graphic.webp',
                  alt: 'Heavyweight Jersey Lookbook',
                  to: '/shop?category=oversized-tees',
                },
                {
                  src: '/images/editorial/collection-bottoms.webp',
                  alt: 'Wide-Leg Cargo Utility Lookbook',
                  to: '/shop?category=cargos',
                },
              ].map((frame) => (
                <Link
                  key={frame.src}
                  to={frame.to}
                  className="group relative aspect-[3/4] lg:aspect-[4/3] overflow-hidden border border-white/12 bg-[#090D16]"
                >
                  <img
                    src={frame.src}
                    alt={frame.alt}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-80 transition-all duration-300 group-hover:scale-105 group-hover:opacity-100"
                  />
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-14 border-t border-white/10 pt-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="text-sm font-bold tracking-[0.16em] text-white uppercase">
                DROP DISPATCH LIST
              </h3>
              <p className="mt-1 text-xs text-[#8896AC]">
                Early password access and restock alerts before public release.
              </p>
            </div>

            <form
              onSubmit={handleNewsletter}
              className="flex w-full md:w-auto md:min-w-[380px] items-stretch"
            >
              <label htmlFor="home-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="home-newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email for drop access"
                className="flex-1 min-w-0 border border-white/20 bg-[#080C15] px-4 py-3 text-xs text-white placeholder:text-[#66768D] focus:border-white focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 border border-l-0 border-white/20 bg-white px-5 py-3 text-[11px] font-bold tracking-[0.16em] text-[#05070B] uppercase hover:bg-[#DCE8F8] transition-colors press-feedback"
              >
                Join
              </button>
            </form>
          </div>
          {subscribeMsg && (
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[#DCE8F8]">
              <Check className="h-3.5 w-3.5 text-[#FF2C2C]" />
              {subscribeMsg}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
