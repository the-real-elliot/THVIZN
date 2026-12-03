import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
  ShoppingCart,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import type { SizeOption } from '../types/store';
import { CATEGORY_LABELS, formatINR, getDiscountPercent } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { ProductCard } from '../components/ProductCard';

const Product3DViewer = lazy(() => import('../components/webgl/Product3DViewer'));

export const ProductDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { publishedProducts, getVariantStock, db } = useStore();
  const product = publishedProducts.find((p) => p.slug === slug);
  const navigate = useNavigate();

  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const [colorIndex, setColorIndex] = useState(0);
  const [imageIndex, setImageIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo');
  const [selectedSize, setSelectedSize] = useState<SizeOption | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [isZooming, setIsZooming] = useState(false);
  const [activeInfoTab, setActiveInfoTab] = useState<'details' | 'shipping' | 'returns'>('details');
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setColorIndex(0);
    setImageIndex(0);
    setViewMode('photo');
    setSelectedSize(product && product.sizes.length === 1 ? product.sizes[0] : null);
    setSizeError(false);
    setQuantity(1);
    setAddedFeedback(false);
  }, [slug, product?.id]);

  if (!product) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-24 text-center text-white">
        <h1 className="font-extended text-2xl font-bold uppercase">Garment Not Found</h1>
        <p className="mt-2 text-sm text-[#8E9EB3]">
          This silhouette is currently unavailable in the active drop.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-block border border-white/25 bg-white px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-[#05070B]"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  const activeColor = product.colors[colorIndex] ?? product.colors[0];
  const images = activeColor?.images ?? [];
  const activeImage = images[imageIndex] ?? images[0];
  const discountPct = getDiscountPercent(product.price, product.originalPrice);
  const wishlisted = isWishlisted(product.id);
  const isBottoms = product.category === 'bottoms' || product.category === 'cargos';

  const selectedVariantStock = selectedSize
    ? getVariantStock(product.id, activeColor.name, selectedSize)
    : null;

  const relatedProducts = publishedProducts
    .filter((p) => p.id !== product.id && (p.category === product.category || p.isBestseller))
    .slice(0, 4);

  const handleAddToCart = (buyNow = false) => {
    if (!product.inStock) return;
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    setSizeError(false);
    const ok = addItem(product, activeColor.name, selectedSize, quantity);
    if (!ok) return;
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2000);
    if (buyNow) {
      navigate('/cart?checkout=open');
    }
  };

  const handleMouseMoveZoom = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  return (
    <div className="bg-[#05070B] text-[#F4F7FA]">
      {/* Breadcrumb & < BACK Row matching Reference Panel 3 */}
      <div className="border-b border-white/10 bg-[#060910]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[11px] text-[#7D8CA3] overflow-x-auto no-scrollbar whitespace-nowrap"
          >
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <Link to={`/shop?category=${product.category}`} className="hover:text-white transition-colors">
              {CATEGORY_LABELS[product.category] ?? product.category}
            </Link>
            <ChevronRight className="h-3 w-3 shrink-0" />
            <span className="truncate text-[#DCE4F0] font-medium">{product.name}</span>
          </nav>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="ml-4 inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold tracking-[0.16em] text-[#9FB0C8] uppercase hover:text-white transition-colors"
          >
            &lt; BACK
          </button>
        </div>
      </div>

      {/* PANEL 3: DARK STUDIO SPLIT LAYOUT */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
          {/* Left Stage: Vertical Thumbnail Rail + Main Studio Garment / 3D Viewer */}
          <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-3.5">
            {/* Thumbnails + Interactive 3D Button */}
            <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-visible no-scrollbar md:w-20 shrink-0">
              {images.map((src, idx) => {
                const active = viewMode === 'photo' && idx === imageIndex;
                return (
                  <button
                    key={src + idx}
                    type="button"
                    onClick={() => {
                      setViewMode('photo');
                      setImageIndex(idx);
                    }}
                    aria-label={`View studio angle ${idx + 1}`}
                    className={`aspect-[3/4] w-16 md:w-full shrink-0 overflow-hidden bg-[#090D16] border transition-colors ${
                      active ? 'border-white' : 'border-white/15 hover:border-white/45'
                    }`}
                  >
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}

              {/* Genuine Interactive 3D Model Toggle Tile */}
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === '3d' ? 'photo' : '3d'))}
                aria-pressed={viewMode === '3d'}
                aria-label="Inspect interactive 3D garment model"
                className={`flex aspect-[3/4] w-16 md:w-full shrink-0 flex-col items-center justify-center gap-1.5 border text-[10px] font-bold tracking-[0.14em] uppercase transition-colors ${
                  viewMode === '3d'
                    ? 'border-[#FF2C2C] bg-[#FF2C2C]/15 text-white'
                    : 'border-white/15 bg-[#0A0F1A] text-[#9FB0C8] hover:border-white/45 hover:text-white'
                }`}
              >
                <Box className="h-4 w-4" />
                <span>3D VIEW</span>
              </button>
            </div>

            {/* Main Dark Studio Stage */}
            <div className="flex-1">
              <div className="relative aspect-[3/4] sm:aspect-[4/4.6] w-full overflow-hidden border border-white/12 studio-spotlight">
                {viewMode === '3d' ? (
                  <Suspense
                    fallback={
                      <div className="flex h-full w-full items-center justify-center bg-[#070B12] text-xs uppercase tracking-[0.16em] text-[#8E9EB3]">
                        Initializing 3D Garment...
                      </div>
                    }
                  >
                    <Product3DViewer
                      category={product.category}
                      colorHex={activeColor?.hex || '#161b24'}
                      productName={product.name}
                      fallbackImage={activeImage}
                    />
                  </Suspense>
                ) : (
                  <div
                    data-cursor="ZOOM"
                    className="group relative h-full w-full cursor-zoom-in"
                    onMouseEnter={() => setIsZooming(true)}
                    onMouseLeave={() => setIsZooming(false)}
                    onMouseMove={handleMouseMoveZoom}
                    onClick={() => setIsLightboxOpen(true)}
                  >
                    <motion.img
                      key={activeImage}
                      src={activeImage}
                      alt={`${product.name} — ${activeColor?.name}`}
                      initial={{ opacity: 0.45 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.28 }}
                      className="h-full w-full object-cover object-center brightness-[0.94] contrast-[1.05] transition-transform duration-200 ease-out"
                      style={
                        isZooming
                          ? {
                              transform: 'scale(1.55)',
                              transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                            }
                          : undefined
                      }
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_54%,rgba(5,7,11,0.72)_100%)]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B13]/80 via-transparent to-[#070B13]/25" />
                    <span className="pointer-events-none absolute top-3.5 left-3.5 border border-white/20 bg-[#05070B]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#DCE4F0]">
                      {imageIndex === 0 ? 'Front Studio' : 'Detail Angle'}
                    </span>
                    <span className="pointer-events-none absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 border border-white/20 bg-[#05070B]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                      <ZoomIn className="h-3 w-3" />
                      Expand
                    </span>
                  </div>
                )}

                {/* Bottom-Left Reference Slide Switcher (01 / N <- ->) + Quick 3D Pill */}
                <div className="absolute bottom-3.5 left-3.5 z-10 flex items-center gap-2">
                  {viewMode === 'photo' && images.length > 1 && (
                    <div className="flex items-center gap-2 border border-white/18 bg-[#05070B]/85 px-2.5 py-1 text-[10.5px] font-mono text-white backdrop-blur-sm">
                      <span className="tabular-nums">
                        {String(imageIndex + 1).padStart(2, '0')} /{' '}
                        {String(images.length).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setImageIndex((prev) => (prev - 1 + images.length) % images.length)
                        }
                        aria-label="Previous image"
                        className="p-0.5 text-[#9FB0C8] hover:text-white"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageIndex((prev) => (prev + 1) % images.length)}
                        aria-label="Next image"
                        className="p-0.5 text-[#9FB0C8] hover:text-white"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setViewMode((m) => (m === '3d' ? 'photo' : '3d'))}
                    className="inline-flex min-h-[30px] items-center gap-1.5 border border-white/20 bg-[#05070B]/85 px-2.5 py-1 text-[10px] font-bold tracking-[0.14em] text-white uppercase backdrop-blur-sm hover:border-white"
                  >
                    <Box className="h-3 w-3 text-[#FF2C2C]" />
                    {viewMode === '3d' ? 'View Studio Photos' : 'Inspect 3D'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Purchase & Technical Spec Column matching Reference Panel 3 */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10.5px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
                    {CATEGORY_LABELS[product.category] ?? product.category}
                  </span>
                  {product.shortTag && (
                    <>
                      <span className="text-white/20">·</span>
                      <span className="text-[10.5px] font-semibold tracking-[0.14em] text-[#9EB0C9] uppercase">
                        {product.shortTag}
                      </span>
                    </>
                  )}
                  {discountPct && (
                    <span className="bg-[#FF2C2C] px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase tabular-nums">
                      Save {discountPct}%
                    </span>
                  )}
                </div>

                <h1 className="mt-2 font-extended text-xl sm:text-2xl lg:text-3xl leading-tight text-white uppercase">
                  {product.name}
                </h1>

                <div className="mt-3 flex items-baseline gap-3 tabular-nums">
                  <span className="text-xl sm:text-2xl font-bold text-white">
                    {formatINR(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="text-sm text-[#6B7990] line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                  )}
                  <span className="text-[11px] text-[#7D8CA3]">Incl. of all taxes</span>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#9AA8BE]">{product.description}</p>

              {/* Size Selector */}
              <div className="border-t border-white/10 pt-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DCE4F0]">
                    Select Size
                    {selectedSize && (
                      <span className="ml-2 font-mono text-[#8AA4C8]">[{selectedSize}]</span>
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold underline underline-offset-4 text-[#9EB0C9] hover:text-white"
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    Size Guide
                  </button>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {product.sizes.map((size) => {
                    const stock = getVariantStock(product.id, activeColor.name, size);
                    const selected = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!product.inStock || stock <= 0}
                        onClick={() => {
                          setSelectedSize(size);
                          setSizeError(false);
                          setQuantity((q) => Math.min(q, Math.max(1, stock)));
                        }}
                        aria-pressed={selected}
                        className={`h-11 border text-xs font-bold tracking-wider transition-colors press-feedback ${
                          selected
                            ? 'border-white bg-white text-[#05070B]'
                            : 'border-white/18 bg-white/[0.02] text-[#DCE4F0] hover:border-white/55'
                        } disabled:opacity-35 disabled:line-through disabled:cursor-not-allowed`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                {sizeError && (
                  <p className="mt-2 text-xs font-semibold text-[#FF4242]" role="alert">
                    Select a size before adding to bag.
                  </p>
                )}

                {selectedVariantStock !== null && selectedVariantStock > 0 && selectedVariantStock <= 5 && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#FF4242]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#FF2C2C]" />
                    Only {selectedVariantStock} left in stock for size {selectedSize}.
                  </p>
                )}
              </div>

              {/* Colour Swatches */}
              <div className="border-t border-white/10 pt-4">
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DCE4F0]">
                    Colour: <span className="font-normal text-[#8E9EB3]">{activeColor?.name}</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.colors.map((color, idx) => {
                    const selected = idx === colorIndex;
                    return (
                      <button
                        key={color.name}
                        type="button"
                        onClick={() => {
                          setColorIndex(idx);
                          setImageIndex(0);
                        }}
                        aria-label={`Select colour ${color.name}`}
                        aria-pressed={selected}
                        className={`flex min-h-[38px] items-center gap-2 border px-3 py-1.5 text-xs font-medium transition-colors press-feedback ${
                          selected
                            ? 'border-white bg-white/[0.08] text-white'
                            : 'border-white/15 bg-transparent text-[#9FB0C8] hover:border-white/40'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/30"
                          style={{ backgroundColor: color.hex }}
                        />
                        {color.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Controls matching Reference Panel 3 */}
              <div className="space-y-2.5 pt-2">
                <div className="flex gap-2.5">
                  <div className="flex h-12 items-center border border-white/20 bg-[#080C15]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-full w-10 items-center justify-center text-[#B8C6DA] hover:bg-white/10 hover:text-white"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm font-semibold tabular-nums text-white">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(selectedVariantStock ?? 10, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-full w-10 items-center justify-center text-[#B8C6DA] hover:bg-white/10 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!product.inStock}
                    onClick={() => handleAddToCart(false)}
                    className="flex-1 h-12 border border-white/35 bg-transparent px-6 text-xs font-bold tracking-[0.18em] text-white uppercase hover:bg-white hover:text-[#05070B] transition-colors disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2.5 press-feedback"
                  >
                    {!product.inStock ? (
                      'SOLD OUT'
                    ) : addedFeedback ? (
                      <>
                        <Check className="h-4 w-4 text-[#FF2C2C]" />
                        ADDED TO BAG
                      </>
                    ) : (
                      <>
                        ADD TO CART <ShoppingCart className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                    aria-pressed={wishlisted}
                    className="flex h-12 w-12 shrink-0 items-center justify-center border border-white/20 bg-[#080C15] hover:border-white transition-colors press-feedback"
                  >
                    <Heart
                      className={`h-4.5 w-4.5 ${
                        wishlisted ? 'fill-[#FF2C2C] text-[#FF2C2C]' : 'text-[#DCE4F0]'
                      }`}
                    />
                  </button>
                </div>

                {product.inStock && (
                  <button
                    type="button"
                    onClick={() => handleAddToCart(true)}
                    className="w-full h-11 bg-white text-xs font-bold tracking-[0.18em] text-[#05070B] uppercase hover:bg-[#DCE8F8] transition-colors inline-flex items-center justify-center gap-2 press-feedback"
                  >
                    BUY NOW <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs text-[#9AA8BE]">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 shrink-0 text-white" />
                  <span>Free shipping above {formatINR(db.settings.freeShippingThreshold)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 shrink-0 text-white" />
                  <span>7-day size exchanges</span>
                </div>
              </div>

              {/* Reference DETAILS | SHIPPING | RETURNS Horizontal Tab Panel */}
              <div className="border-t border-white/10 pt-4">
                <div className="flex items-center gap-6 border-b border-white/10">
                  {[
                    { id: 'details', label: 'DETAILS' },
                    { id: 'shipping', label: 'SHIPPING' },
                    { id: 'returns', label: 'EXCHANGES' },
                  ].map((tab) => {
                    const active = activeInfoTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveInfoTab(tab.id as 'details' | 'shipping' | 'returns')}
                        className={`pb-2.5 text-[11px] font-bold tracking-[0.16em] uppercase border-b-2 -mb-px transition-colors ${
                          active
                            ? 'border-white text-white'
                            : 'border-transparent text-[#707F95] hover:text-[#C8D3E3]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 text-xs leading-relaxed text-[#9AA8BE]">
                  {activeInfoTab === 'details' && (
                    <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4">
                      <div>
                        <dt className="text-[#6B7990]">Fabric</dt>
                        <dd className="font-medium text-white">{product.specs.fabric}</dd>
                      </div>
                      <div>
                        <dt className="text-[#6B7990]">Weight</dt>
                        <dd className="font-medium text-white tabular-nums">{product.specs.gsm}</dd>
                      </div>
                      <div>
                        <dt className="text-[#6B7990]">Fit Profile</dt>
                        <dd className="font-medium text-white">{product.specs.fit}</dd>
                      </div>
                      <div>
                        <dt className="text-[#6B7990]">Finish &amp; Origin</dt>
                        <dd className="font-medium text-white">
                          {product.specs.finish} · {product.specs.origin}
                        </dd>
                      </div>
                    </dl>
                  )}

                  {activeInfoTab === 'shipping' && (
                    <p>
                      Dispatched within 24–48 business hours via Shiprocket Express. Complimentary
                      delivery across India above {formatINR(db.settings.freeShippingThreshold)};
                      flat {formatINR(db.settings.standardShippingFee)} below threshold.
                    </p>
                  )}

                  {activeInfoTab === 'returns' && (
                    <p>
                      7-day size exchange or store credit from delivery date for unwashed pieces
                      with intact woven swing tags.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Silhouettes */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-white/10 pt-12">
            <div className="mb-7 flex items-center justify-between">
              <h2 className="font-extended text-lg sm:text-xl text-white uppercase">
                PAIR IT WITH
              </h2>
              <Link
                to="/shop"
                className="text-xs font-bold tracking-[0.14em] text-[#9FB0C8] uppercase hover:text-white"
              >
                View All -&gt;
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        categoryType={isBottoms ? 'bottoms' : 'tops'}
      />

      {/* Fullscreen Studio Image Lightbox */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded product image"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Close zoomed preview"
            className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/75 text-white hover:border-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={activeImage}
            alt={product.name}
            className="max-h-[90vh] max-w-full object-contain border border-white/10"
          />
        </div>
      )}
    </div>
  );
};
