import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X, Grid3X3, LayoutGrid } from 'lucide-react';
import type { ProductCategory, SizeOption, SortOption } from '../types/store';
import { ProductCard } from '../components/ProductCard';
import { CATEGORY_LABELS, formatINR } from '../utils/format';
import { useStore } from '../context/StoreContext';

const ALL_SIZES: SizeOption[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'];

const COLOR_GROUPS = [
  { label: 'Black / Obsidian', keys: ['black', 'obsidian', 'void'] },
  { label: 'Bone / Off-White', keys: ['bone', 'white', 'ecru'] },
  { label: 'Grey / Slate', keys: ['grey', 'charcoal', 'ash', 'slate'] },
  { label: 'Olive / Stone', keys: ['olive', 'stone'] },
  { label: 'Crimson / Indigo', keys: ['crimson', 'indigo'] },
];

export const ShopPage: React.FC = () => {
  const { db, publishedProducts } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('category') as ProductCategory | null;
  const initialQuery = searchParams.get('q') ?? '';
  const initialSort = (searchParams.get('sort') as SortOption) ?? 'newest';

  const [selectedCategories, setSelectedCategories] = useState<ProductCategory[]>(
    initialCat && initialCat in CATEGORY_LABELS ? [initialCat] : []
  );
  const [selectedSizes, setSelectedSizes] = useState<SizeOption[]>([]);
  const [selectedColorGroup, setSelectedColorGroup] = useState<string | null>(null);
  const [availability, setAvailability] = useState<'all' | 'in-stock' | 'out-of-stock'>('all');
  const [maxPrice, setMaxPrice] = useState<number>(8000);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [gridCols, setGridCols] = useState<3 | 4>(4);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const activeCategories = db.categories.filter((c) => c.active);

  React.useEffect(() => {
    const urlCat = searchParams.get('category') as ProductCategory | null;
    const urlQ = searchParams.get('q') ?? '';
    const urlSort = searchParams.get('sort') as SortOption | null;

    if (urlCat && urlCat in CATEGORY_LABELS) {
      setSelectedCategories([urlCat]);
    } else if (!searchParams.has('category')) {
      setSelectedCategories([]);
    }
    if (urlQ) setSearchQuery(urlQ);
    if (urlSort) setSortBy(urlSort);
  }, [searchParams]);

  const toggleCategory = (cat: ProductCategory) => {
    setSelectedCategories((prev) => {
      const next = prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat];
      if (next.length === 1) {
        setSearchParams({ category: next[0] });
      } else {
        setSearchParams({});
      }
      return next;
    });
  };

  const toggleSize = (size: SizeOption) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedSizes([]);
    setSelectedColorGroup(null);
    setAvailability('all');
    setMaxPrice(8000);
    setSearchQuery('');
    setSortBy('newest');
    setSearchParams({});
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = publishedProducts.filter((p) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(p.category)) {
        return false;
      }
      if (p.price > maxPrice) return false;
      if (selectedSizes.length > 0 && !selectedSizes.some((s) => p.sizes.includes(s))) {
        return false;
      }
      if (availability === 'in-stock' && !p.inStock) return false;
      if (availability === 'out-of-stock' && p.inStock) return false;
      if (selectedColorGroup) {
        const group = COLOR_GROUPS.find((g) => g.label === selectedColorGroup);
        if (group) {
          const matchesColor = p.colors.some((c) =>
            group.keys.some((k) => c.name.toLowerCase().includes(k))
          );
          if (!matchesColor) return false;
        }
      }
      if (q) {
        const hay = `${p.name} ${p.description} ${CATEGORY_LABELS[p.category] ?? p.category} ${p.colors
          .map((c) => c.name)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'popularity') return b.popularityScore - a.popularityScore;
      return b.releasedAt.localeCompare(a.releasedAt);
    });
  }, [
    publishedProducts,
    selectedCategories,
    maxPrice,
    selectedSizes,
    availability,
    selectedColorGroup,
    searchQuery,
    sortBy,
  ]);

  const activeFilterCount =
    selectedCategories.length +
    selectedSizes.length +
    (selectedColorGroup ? 1 : 0) +
    (availability !== 'all' ? 1 : 0) +
    (maxPrice < 8000 ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const FilterControls = (
    <div className="space-y-6 text-sm text-[#DCE4F0]">
      <div>
        <h3 className="mb-3 text-[10.5px] font-bold tracking-[0.16em] text-white uppercase">
          Category
        </h3>
        <div className="space-y-2">
          {activeCategories.map((cat) => {
            const active = selectedCategories.includes(cat.slug);
            return (
              <label key={cat.id} className="flex min-h-[34px] cursor-pointer items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => toggleCategory(cat.slug)}
                  className="h-4 w-4 accent-[#FF2C2C] rounded-none"
                />
                <span className={active ? 'font-semibold text-white' : 'text-[#8E9EB3]'}>
                  {cat.name}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/10 pt-5">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-[10.5px] font-bold tracking-[0.16em] text-white uppercase">
            Max Price
          </h3>
          <span className="font-mono text-xs font-semibold text-white tabular-nums">
            {formatINR(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          min={1200}
          max={8000}
          step={200}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Filter by maximum price"
          className="w-full accent-[#FF2C2C]"
        />
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {[2000, 3500, 8000].map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => setMaxPrice(cap)}
              className={`min-h-[34px] border px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                maxPrice === cap
                  ? 'border-white bg-white text-[#05070B]'
                  : 'border-white/15 bg-white/[0.03] text-[#B7C4D8] hover:border-white/40'
              }`}
            >
              {cap === 8000 ? 'All' : `<= ${formatINR(cap)}`}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10 pt-5">
        <h3 className="mb-3 text-[10.5px] font-bold tracking-[0.16em] text-white uppercase">
          Size
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {ALL_SIZES.map((size) => {
            const active = selectedSizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className={`min-h-[38px] border py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-white bg-white text-[#05070B]'
                    : 'border-white/15 bg-white/[0.03] text-[#DCE4F0] hover:border-white/45'
                }`}
              >
                {size === 'ONE SIZE' ? 'OS' : size}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/10 pt-5">
        <h3 className="mb-3 text-[10.5px] font-bold tracking-[0.16em] text-white uppercase">
          Colour Palette
        </h3>
        <div className="space-y-1.5">
          {COLOR_GROUPS.map((group) => {
            const active = selectedColorGroup === group.label;
            return (
              <button
                key={group.label}
                type="button"
                onClick={() => setSelectedColorGroup(active ? null : group.label)}
                className={`flex min-h-[38px] w-full items-center justify-between border px-3 py-1.5 text-xs transition-colors ${
                  active
                    ? 'border-white bg-white/10 font-semibold text-white'
                    : 'border-white/12 bg-white/[0.02] text-[#9EB0C9] hover:border-white/35 hover:text-white'
                }`}
              >
                <span>{group.label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-[#FF2C2C]" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-white/10 pt-5">
        <h3 className="mb-3 text-[10.5px] font-bold tracking-[0.16em] text-white uppercase">
          Availability
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', 'All'],
              ['in-stock', 'In Stock'],
              ['out-of-stock', 'Sold Out'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setAvailability(val)}
              className={`min-h-[36px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                availability === val
                  ? 'border-white bg-white text-[#05070B]'
                  : 'border-white/15 bg-white/[0.03] text-[#B7C4D8] hover:border-white/40'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full border border-white/25 py-3 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-white hover:text-[#05070B] transition-colors"
        >
          Clear All Filters ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-[#05070B] text-[#F4F7FA] min-h-screen">
      {/* Dark Catalogue Header */}
      <div className="border-b border-white/10 bg-[#060910]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 sm:py-10">
          <p className="text-[10.5px] font-semibold tracking-[0.18em] text-[#7D8CA3] uppercase">
            THVIZN CATALOGUE
          </p>
          <h1 className="mt-1.5 font-extended text-2xl sm:text-4xl font-bold text-white uppercase">
            {selectedCategories.length === 1
              ? CATEGORY_LABELS[selectedCategories[0]] ?? selectedCategories[0]
              : 'ALL SILHOUETTES'}
          </h1>

          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setSelectedCategories([]);
                setSearchParams({});
              }}
              className={`shrink-0 min-h-[38px] border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                selectedCategories.length === 0
                  ? 'border-white bg-white text-[#05070B]'
                  : 'border-white/15 bg-white/[0.03] text-[#C8D3E3] hover:border-white/45'
              }`}
            >
              All ({publishedProducts.length})
            </button>
            {activeCategories.map((cat) => {
              const active = selectedCategories.includes(cat.slug);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.slug)}
                  className={`shrink-0 min-h-[38px] border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                    active
                      ? 'border-white bg-white text-[#05070B]'
                      : 'border-white/15 bg-white/[0.03] text-[#C8D3E3] hover:border-white/45'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3 flex-1 min-w-[220px]">
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="lg:hidden inline-flex min-h-[42px] items-center gap-2 border border-white/25 bg-white/[0.04] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-0.5 rounded-full bg-[#FF2C2C] px-1.5 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="relative flex-1 max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8CA3]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalogue..."
                aria-label="Search products in shop"
                className="min-h-[42px] w-full border border-white/15 bg-[#080C15] py-2 pr-3 pl-8 text-xs text-white placeholder:text-[#6B7990] focus:border-white focus:outline-none"
              />
            </div>

            <span className="hidden sm:inline text-xs font-medium text-[#8E9EB3] tabular-nums">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'piece' : 'pieces'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center border border-white/15">
              <button
                type="button"
                onClick={() => setGridCols(3)}
                aria-label="3 column grid"
                className={`p-2.5 ${gridCols === 3 ? 'bg-white text-[#05070B]' : 'text-[#8E9EB3] hover:text-white'}`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setGridCols(4)}
                aria-label="4 column grid"
                className={`p-2.5 ${gridCols === 4 ? 'bg-white text-[#05070B]' : 'text-[#8E9EB3] hover:text-white'}`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="min-h-[42px] border border-white/15 bg-[#080C15] px-3 py-2 text-xs font-semibold text-white focus:border-white focus:outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex gap-8 items-start">
          <aside className="hidden lg:block w-60 shrink-0 sticky top-24">{FilterControls}</aside>

          <div className="flex-1 min-w-0">
            {filteredProducts.length === 0 ? (
              <div className="border border-white/12 bg-[#080C15] px-6 py-16 text-center">
                <p className="text-base font-semibold text-white">
                  No garments match your active filters.
                </p>
                <p className="mt-1 text-xs text-[#8E9EB3]">
                  Clear one or more size, price, or category selections.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 border border-white/25 bg-white px-6 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#05070B] hover:bg-[#DCE8F8]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5 ${
                  gridCols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
                }`}
              >
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end sm:items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Products"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setIsMobileFilterOpen(false)}
          />
          <div className="relative z-10 flex max-h-[88dvh] w-full flex-col border-t border-white/15 bg-[#070B13] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-xs font-bold tracking-[0.16em] uppercase">
                Filter Products ({filteredProducts.length})
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                aria-label="Close filters"
                className="flex h-10 w-10 items-center justify-center text-[#9FB0C8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{FilterControls}</div>
            <div className="border-t border-white/10 bg-[#05070B] p-4 flex gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[46px] flex-1 border border-white/25 py-3 text-xs font-bold uppercase tracking-wider text-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="min-h-[46px] flex-1 bg-white py-3 text-xs font-bold uppercase tracking-wider text-[#05070B]"
              >
                Show {filteredProducts.length} Items
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
