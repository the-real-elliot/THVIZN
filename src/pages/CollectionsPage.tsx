import React, { useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { CollectionSlug } from '../types/store';
import { ProductCard } from '../components/ProductCard';
import { FabricShaderCanvas } from '../components/webgl/FabricShaderCanvas';
import { useStore } from '../context/StoreContext';

export const CollectionsPage: React.FC = () => {
  const { db, publishedProducts } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeParam = searchParams.get('c') as CollectionSlug | null;

  const activeCollections = db.collections.filter((c) => c.active);
  const activeCollection =
    activeCollections.find((c) => c.slug === activeParam) ?? activeCollections[0];

  const collectionProducts = useMemo(() => {
    if (!activeCollection) return publishedProducts;
    return publishedProducts.filter((p) => p.collections.includes(activeCollection.slug));
  }, [activeCollection, publishedProducts]);

  const selectCollection = (slug: CollectionSlug) => {
    setSearchParams({ c: slug });
  };

  if (!activeCollection) return null;

  return (
    <div className="bg-[#05070B] text-[#F4F7FA] min-h-screen">
      {/* Dark Atmospheric Capsule Header */}
      <section className="relative w-full bg-[#05080F] overflow-hidden border-b border-white/10">
        <FabricShaderCanvas />
        <div className="relative z-10 h-[340px] sm:h-[440px] w-full">
          <motion.img
            key={activeCollection.slug}
            src={activeCollection.image}
            alt={activeCollection.title}
            initial={{ opacity: 0.45, scale: 1.03 }}
            animate={{ opacity: 0.72, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.23, 1, 0.32, 1] }}
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#05070B] via-[#05070B]/55 to-[#05070B]/30" />
          <div className="absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-end px-4 sm:px-6 lg:px-10 pb-10 text-white">
            <span className="inline-block w-fit border border-white/20 bg-[#05070B]/70 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-[#FF4242] uppercase">
              {activeCollection.eyebrow}
            </span>
            <h1 className="mt-2.5 font-extended text-2xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight">
              {activeCollection.title}
            </h1>
            <p className="mt-2.5 max-w-xl text-xs sm:text-sm text-[#B7C4D8] leading-relaxed">
              {activeCollection.description}
            </p>
          </div>
        </div>
      </section>

      {/* Dark Capsule Switcher Pills */}
      <div className="border-b border-white/10 bg-[#060910]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-4 sm:px-6 lg:px-10 py-4 no-scrollbar">
          {activeCollections.map((col) => {
            const active = col.slug === activeCollection.slug;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => selectCollection(col.slug)}
                className={`shrink-0 min-h-[40px] border px-4 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-colors press-feedback ${
                  active
                    ? 'border-white bg-white text-[#05070B]'
                    : 'border-white/15 bg-white/[0.03] text-[#C8D3E3] hover:border-white/45 hover:text-white'
                }`}
              >
                {col.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Collection Grid */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
        <div className="mb-6 flex items-center justify-between gap-4">
          <p className="text-xs font-medium text-[#8E9EB3] tabular-nums">
            Showing {collectionProducts.length} pieces in{' '}
            <strong className="text-white">{activeCollection.title}</strong>
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#DCE4F0] hover:text-[#FF2C2C] transition-colors"
          >
            Full Catalogue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {collectionProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
