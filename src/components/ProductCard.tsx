import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Plus, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product, SizeOption } from '../types/store';
import { formatINR, getDiscountPercent } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useStore } from '../context/StoreContext';

interface ProductCardProps {
  product: Product;
  priorityImage?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, priorityImage = false }) => {
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  const [mobileImageIndex, setMobileImageIndex] = useState(0);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [justAddedSize, setJustAddedSize] = useState<SizeOption | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { getVariantStock } = useStore();

  const activeColor = product.colors[selectedColorIndex] ?? product.colors[0];
  const images = activeColor?.images ?? [];
  const primaryImage = images[mobileImageIndex] ?? images[0];
  const secondaryImage = images[1] ?? null;
  const discountPct = getDiscountPercent(product.price, product.originalPrice);
  const wishlisted = isWishlisted(product.id);

  const handleQuickAddSize = (e: React.MouseEvent, size: SizeOption) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    const stock = getVariantStock(product.id, activeColor.name, size);
    if (stock <= 0) return;

    const ok = addItem(product, activeColor.name, size, 1);
    if (ok) {
      setJustAddedSize(size);
      window.setTimeout(() => {
        setJustAddedSize(null);
        setIsQuickAddOpen(false);
      }, 900);
    }
  };

  const handleToggleMobileAngle = (e: React.MouseEvent, direction: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    if (images.length < 2) return;
    setMobileImageIndex((prev) => (prev + direction + images.length) % images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null || images.length < 2) return;
    const diff = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(diff) > 32) {
      setMobileImageIndex((prev) =>
        diff < 0 ? (prev + 1) % images.length : (prev - 1 + images.length) % images.length
      );
    }
    setTouchStartX(null);
  };

  return (
    <article className="group flex flex-col border border-white/12 bg-[#070B13] hover-lift">
      {/* Dark Studio Spotlight Frame */}
      <div
        data-cursor="VIEW"
        className="relative aspect-[3/4] w-full overflow-hidden studio-spotlight select-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          to={`/product/${product.slug}`}
          className="block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          aria-label={`View ${product.name}`}
        >
          <img
            src={primaryImage}
            alt={`${product.name} — ${activeColor?.name ?? ''}`}
            loading={priorityImage ? 'eager' : 'lazy'}
            decoding="async"
            className={`h-full w-full object-cover object-center brightness-[0.93] contrast-[1.06] transition-all duration-500 ease-out will-change-transform ${
              secondaryImage
                ? 'md:group-hover:scale-[1.04] md:group-hover:opacity-0'
                : 'md:group-hover:scale-[1.04]'
            }`}
          />

          {secondaryImage && (
            <img
              src={secondaryImage}
              alt={`${product.name} — Alternate view`}
              loading="lazy"
              decoding="async"
              className="hidden md:block absolute inset-0 h-full w-full object-cover object-center brightness-[0.93] contrast-[1.06] opacity-0 scale-100 transition-all duration-500 ease-out group-hover:opacity-100 group-hover:scale-[1.03] will-change-transform"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(5,7,11,0.72)_100%)]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B13] via-transparent to-[#070B13]/35" />
        </Link>

        {/* Top-Right Status Badge matching reference "NEW" styling + Top-Left Wishlist */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={
            wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="absolute top-2.5 left-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#05070B]/75 text-white backdrop-blur-sm transition-transform duration-150 hover:border-white/40 press-feedback"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${
              wishlisted ? 'fill-[#FF2C2C] text-[#FF2C2C]' : 'text-[#DCE4F0]'
            }`}
          />
        </button>

        <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 flex flex-wrap gap-1.5">
          {!product.inStock ? (
            <span className="border border-white/15 bg-[#121620]/90 px-2.5 py-0.5 text-[9.5px] font-bold tracking-[0.14em] text-[#96A3B8] uppercase">
              Sold Out
            </span>
          ) : discountPct ? (
            <span className="bg-[#FF2C2C] px-2.5 py-0.5 text-[9.5px] font-bold tracking-[0.14em] text-white uppercase tabular-nums">
              Save {discountPct}%
            </span>
          ) : product.isNewArrival ? (
            <span className="border border-white/25 bg-[#0A0F1A]/90 px-2.5 py-0.5 text-[9.5px] font-bold tracking-[0.16em] text-white uppercase">
              NEW
            </span>
          ) : product.isBestseller ? (
            <span className="border border-white/15 bg-white/10 px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.14em] text-[#DCE4F0] uppercase">
              CORE
            </span>
          ) : null}
        </div>

        {/* Mobile Angle Switcher */}
        {images.length > 1 && (
          <div className="md:hidden absolute bottom-2.5 left-2.5 z-10 flex items-center gap-0.5 rounded-full border border-white/15 bg-[#05070B]/85 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
            <button
              type="button"
              onClick={(e) => handleToggleMobileAngle(e, -1)}
              aria-label="Previous product angle"
              className="flex h-7 w-6 items-center justify-center"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="tabular-nums px-1 text-[#B7C4D8]">
              {mobileImageIndex + 1}/{images.length}
            </span>
            <button
              type="button"
              onClick={(e) => handleToggleMobileAngle(e, 1)}
              aria-label="Next product angle"
              className="flex h-7 w-6 items-center justify-center"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Quick Size Matrix Overlay */}
        <AnimatePresence>
          {product.inStock && isQuickAddOpen && (
            <motion.div
              key="quick-sizes"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="absolute inset-x-2.5 bottom-2.5 z-20 border border-white/20 bg-[#080D16]/95 p-3 shadow-2xl backdrop-blur-md"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-semibold tracking-[0.12em] text-[#9EB0C9] uppercase">
                  Size · {activeColor?.name}
                </span>
                <button
                  type="button"
                  onClick={() => setIsQuickAddOpen(false)}
                  className="text-[10px] font-semibold text-[#7E8CA1] hover:text-white uppercase"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {product.sizes.map((size) => {
                  const stock = getVariantStock(product.id, activeColor.name, size);
                  const isAdded = justAddedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={stock <= 0}
                      onClick={(e) => handleQuickAddSize(e, size)}
                      className={`flex h-9 sm:h-8 items-center justify-center border text-[11px] font-semibold transition-colors press-feedback ${
                        isAdded
                          ? 'border-white bg-white text-[#05070B]'
                          : stock <= 0
                          ? 'border-white/5 bg-white/[0.02] text-[#455164] line-through cursor-not-allowed'
                          : 'border-white/15 bg-white/[0.04] text-white hover:border-white hover:bg-white hover:text-[#05070B]'
                      }`}
                    >
                      {isAdded ? <Check className="h-3.5 w-3.5" /> : size === 'ONE SIZE' ? 'OS' : size}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Reference-Matched Card Footer with Name, Price, Swatches & Circular "+" Quick Add */}
      <div className="flex flex-1 items-end justify-between gap-2.5 border-t border-white/10 p-3.5 sm:p-4">
        <div className="min-w-0 flex-1">
          <Link
            to={`/product/${product.slug}`}
            className="block text-[12px] sm:text-[13px] font-bold tracking-[0.06em] text-white uppercase hover:text-[#DCE8F8] truncate"
          >
            {product.name}
          </Link>

          <div className="mt-1 flex items-center gap-2 text-[12.5px] sm:text-[13.5px] tabular-nums">
            <span className="font-semibold text-[#E8EEF6]">{formatINR(product.price)}</span>
            {product.originalPrice && (
              <span className="text-[11px] text-[#6B7990] line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          {product.colors.length > 0 && (
            <div className="mt-2.5 flex items-center gap-2">
              {product.colors.map((color, idx) => {
                const isSelected = idx === selectedColorIndex;
                return (
                  <button
                    key={color.name}
                    type="button"
                    title={color.name}
                    aria-label={`Select colour ${color.name}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedColorIndex(idx);
                      setMobileImageIndex(0);
                    }}
                    className={`h-3.5 w-3.5 rounded-full border transition-transform ${
                      isSelected
                        ? 'ring-1 ring-white ring-offset-2 ring-offset-[#070B13] border-white scale-110'
                        : 'border-white/30 hover:scale-110'
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {product.inStock && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (product.sizes.length === 1) {
                handleQuickAddSize(e, product.sizes[0]);
              } else {
                setIsQuickAddOpen((prev) => !prev);
              }
            }}
            aria-label={`Quick add ${product.name}`}
            aria-expanded={isQuickAddOpen}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/22 bg-white/[0.03] text-white hover:border-white hover:bg-white hover:text-[#05070B] transition-colors press-feedback"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
};
