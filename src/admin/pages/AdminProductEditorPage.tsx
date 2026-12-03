import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Upload, Star, Save } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { CollectionSlug, ProductCategory, SizeOption } from '../../types/store';
import type { AdminProductStatus } from '../../db/types';

const ALL_SIZES: SizeOption[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'ONE SIZE'];

export const AdminProductEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { db, saveProduct } = useStore();
  const navigate = useNavigate();

  const existing = isEdit ? db.products.find((p) => p.id === id) : undefined;

  const [name, setName] = useState(existing?.name ?? '');
  const [slug, setSlug] = useState(existing?.slug ?? '');
  const [skuPrefix, setSkuPrefix] = useState(
    existing?.skuPrefix ?? `THV-P${db.products.length + 1}`
  );
  const [shortTag, setShortTag] = useState(existing?.shortTag ?? '280 GSM Heavy Jersey');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState<number>(existing?.price ?? 1999);
  const [originalPrice, setOriginalPrice] = useState<string>(
    existing?.originalPrice ? String(existing.originalPrice) : ''
  );
  const [category, setCategory] = useState<ProductCategory>(
    existing?.category ?? 'oversized-tees'
  );
  const [selectedCollections, setSelectedCollections] = useState<CollectionSlug[]>(
    existing?.collections ?? ['new-season']
  );
  const [tagsInput, setTagsInput] = useState((existing?.tags ?? ['drop 04']).join(', '));
  const [sizes, setSizes] = useState<SizeOption[]>(existing?.sizes ?? ['S', 'M', 'L', 'XL']);
  const [status, setStatus] = useState<AdminProductStatus>(existing?.status ?? 'published');
  const [isNewArrival, setIsNewArrival] = useState(existing?.isNewArrival ?? true);
  const [isBestseller, setIsBestseller] = useState(existing?.isBestseller ?? false);
  const [isFeatured, setIsFeatured] = useState(existing?.isFeatured ?? false);

  const [fabric, setFabric] = useState(existing?.specs.fabric ?? '100% Combed Cotton');
  const [gsm, setGsm] = useState(existing?.specs.gsm ?? '280 GSM');
  const [fit, setFit] = useState(existing?.specs.fit ?? 'Boxy Oversized Fit');
  const [finish, setFinish] = useState(existing?.specs.finish ?? 'Enzyme Bio-Wash');
  const [origin, setOrigin] = useState(existing?.specs.origin ?? 'Made in India');

  const [colors, setColors] = useState<
    { name: string; hex: string; images: string[] }[]
  >(
    existing?.colors ?? [
      {
        name: 'Washed Black',
        hex: '#222224',
        images: ['/images/products/p01-front.webp', '/images/products/p01-back.webp'],
      },
    ]
  );

  // Per-variant SKU & Stock matrix state keyed by `${colorName}__${size}`
  const [variantState, setVariantState] = useState<
    Record<string, { sku: string; stock: number; lowStockThreshold: number }>
  >(() => {
    const initial: Record<string, { sku: string; stock: number; lowStockThreshold: number }> = {};
    if (existing) {
      db.variants
        .filter((v) => v.productId === existing.id)
        .forEach((v) => {
          initial[`${v.colorName}__${v.size}`] = {
            sku: v.sku,
            stock: v.stock,
            lowStockThreshold: v.lowStockThreshold,
          };
        });
    }
    return initial;
  });

  const [newUrlMap, setNewUrlMap] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit && name && !existing) {
      setSlug(
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
      );
    }
  }, [name, isEdit, existing]);

  const toggleSize = (sz: SizeOption) => {
    setSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const toggleCollection = (col: CollectionSlug) => {
    setSelectedCollections((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const handleFileUpload = (cIdx: number, files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setColors((prev) =>
            prev.map((c, idx) =>
              idx === cIdx ? { ...c, images: [...c.images, reader.result as string] } : c
            )
          );
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const setAsThumbnail = (cIdx: number, imgIdx: number) => {
    setColors((prev) =>
      prev.map((c, idx) => {
        if (idx !== cIdx) return c;
        const chosen = c.images[imgIdx];
        const rest = c.images.filter((_, i) => i !== imgIdx);
        return { ...c, images: [chosen, ...rest] };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (sizes.length === 0) {
      setError('Select at least one size.');
      return;
    }
    if (colors.length === 0 || colors.some((c) => !c.name.trim() || c.images.length === 0)) {
      setError('Each colour variant must have a name and at least one image.');
      return;
    }

    const productId = existing?.id ?? `p_${Date.now().toString().slice(-6)}`;
    const cleanOrig = originalPrice.trim() ? Number(originalPrice) : undefined;

    saveProduct(
      {
        id: productId,
        slug: slug.trim() || productId,
        skuPrefix: skuPrefix.trim().toUpperCase(),
        name: name.trim(),
        shortTag: shortTag.trim() || undefined,
        description: description.trim(),
        price: Number(price),
        originalPrice: cleanOrig && cleanOrig > Number(price) ? cleanOrig : undefined,
        category,
        collections: selectedCollections,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        sizes,
        colors,
        status,
        isNewArrival,
        isBestseller,
        isFeatured,
        popularityScore: existing?.popularityScore ?? 88,
        releasedAt: existing?.releasedAt ?? new Date().toISOString().slice(0, 10),
        specs: { fabric, gsm, fit, finish, origin },
      },
      variantState,
      isEdit
    );

    navigate('/admin/products');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/products"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white hover:border-black"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
              {isEdit ? 'Edit Product' : 'New Product'}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-neutral-950">
              {isEdit ? existing?.name ?? 'Product Editor' : 'Create Product & Variants'}
            </h1>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-md bg-[#0E0E0E] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 w-fit"
        >
          <Save className="h-4 w-4" />
          {isEdit ? 'Save Changes' : 'Publish / Save Product'}
        </button>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-[#FF2C2C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Fields */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-neutral-950">Core Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Heavyweight Boxy Tee"
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono focus:border-black focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  SKU Prefix
                </label>
                <input
                  type="text"
                  required
                  value={skuPrefix}
                  onChange={(e) => setSkuPrefix(e.target.value)}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  Short Tag / GSM Highlight
                </label>
                <input
                  type="text"
                  value={shortTag}
                  onChange={(e) => setShortTag(e.target.value)}
                  placeholder="280 GSM Heavy Jersey"
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs focus:border-black focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                Product Description
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Fabric weight, fit silhouette, wash finish..."
                className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs focus:border-black focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  Selling / Sale Price (INR ₹)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums focus:border-black focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                  Regular / Compare Price (Optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="Leave blank if no discount"
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums focus:border-black focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Colours & Multi-Image Upload */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-950">Colours &amp; Product Images</h2>
              <button
                type="button"
                onClick={() =>
                  setColors((prev) => [
                    ...prev,
                    {
                      name: `Colour ${prev.length + 1}`,
                      hex: '#2C2D30',
                      images: ['/images/products/p01-front.webp'],
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded border border-neutral-900 px-2.5 py-1 text-[11px] font-semibold uppercase hover:bg-black hover:text-white"
              >
                <Plus className="h-3 w-3" /> Add Colour
              </button>
            </div>

            {colors.map((c, cIdx) => (
              <div key={cIdx} className="rounded border border-neutral-200 bg-[#FAF9F6] p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3 justify-between">
                  <div className="flex items-center gap-2.5 flex-1">
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, idx) =>
                            idx === cIdx ? { ...item, hex: e.target.value } : item
                          )
                        )
                      }
                      className="h-8 w-8 rounded border border-neutral-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) =>
                        setColors((prev) =>
                          prev.map((item, idx) =>
                            idx === cIdx ? { ...item, name: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Colour name (e.g. Washed Black)"
                      className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium"
                    />
                  </div>
                  {colors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setColors((prev) => prev.filter((_, idx) => idx !== cIdx))}
                      className="text-xs text-[#FF2C2C] hover:underline"
                    >
                      Remove Colour
                    </button>
                  )}
                </div>

                {/* Image Grid + Thumbnail selector */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {c.images.map((img, imgIdx) => (
                    <div key={imgIdx} className="group relative aspect-[3/4] bg-[#EFEFEF] border border-neutral-200 overflow-hidden">
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      {imgIdx === 0 && (
                        <span className="absolute top-1 left-1 bg-black px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                          Thumb
                        </span>
                      )}
                      <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                        {imgIdx > 0 && (
                          <button
                            type="button"
                            onClick={() => setAsThumbnail(cIdx, imgIdx)}
                            title="Set as thumbnail"
                            className="rounded bg-white/95 p-1 text-neutral-900 shadow-xs hover:bg-black hover:text-white"
                          >
                            <Star className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setColors((prev) =>
                              prev.map((item, idx) =>
                                idx === cIdx
                                  ? { ...item, images: item.images.filter((_, i) => i !== imgIdx) }
                                  : item
                              )
                            )
                          }
                          title="Delete image"
                          className="ml-auto rounded bg-white/95 p-1 text-[#FF2C2C] shadow-xs hover:bg-[#FF2C2C] hover:text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Upload Local Files OR Add URL */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-900 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase hover:bg-black hover:text-white">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photos
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleFileUpload(cIdx, e.target.files)}
                    />
                  </label>

                  <div className="flex flex-1 min-w-[200px] gap-1.5">
                    <input
                      type="text"
                      value={newUrlMap[cIdx] ?? ''}
                      onChange={(e) =>
                        setNewUrlMap((prev) => ({ ...prev, [cIdx]: e.target.value }))
                      }
                      placeholder="/images/products/p01-front.webp or https://..."
                      className="flex-1 rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = (newUrlMap[cIdx] ?? '').trim();
                        if (!url) return;
                        setColors((prev) =>
                          prev.map((item, idx) =>
                            idx === cIdx ? { ...item, images: [...item.images, url] } : item
                          )
                        );
                        setNewUrlMap((prev) => ({ ...prev, [cIdx]: '' }));
                      }}
                      className="rounded border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold hover:border-black"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Per-Variant SKU & Stock Matrix */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-neutral-950">
              Sizes &amp; Per-Variant Inventory Matrix
            </h2>
            <div className="flex flex-wrap gap-2">
              {ALL_SIZES.map((sz) => {
                const active = sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className={`rounded border px-3 py-1.5 text-xs font-bold ${
                      active
                        ? 'border-black bg-black text-white'
                        : 'border-neutral-300 text-neutral-700 hover:border-black'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>

            <div className="overflow-x-auto border border-neutral-200 rounded">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF9F6] border-b border-neutral-200 text-[10.5px] font-bold uppercase text-neutral-600">
                  <tr>
                    <th className="py-2.5 px-3">Variant</th>
                    <th className="py-2.5 px-3">SKU</th>
                    <th className="py-2.5 px-3">Stock Qty</th>
                    <th className="py-2.5 px-3">Low Alert</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {colors.flatMap((c) =>
                    sizes.map((sz) => {
                      const key = `${c.name}__${sz}`;
                      const colorCode =
                        c.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'CLR';
                      const sizeCode = sz === 'ONE SIZE' ? 'OS' : sz;
                      const current = variantState[key] ?? {
                        sku: `${skuPrefix}-${colorCode}-${sizeCode}`,
                        stock: 15,
                        lowStockThreshold: 5,
                      };
                      return (
                        <tr key={key}>
                          <td className="py-2 px-3 font-medium">
                            {c.name} / {sz}
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={current.sku}
                              onChange={(e) =>
                                setVariantState((prev) => ({
                                  ...prev,
                                  [key]: { ...current, sku: e.target.value },
                                }))
                              }
                              className="w-40 rounded border border-neutral-300 px-2 py-1 text-xs font-mono"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              value={current.stock}
                              onChange={(e) =>
                                setVariantState((prev) => ({
                                  ...prev,
                                  [key]: { ...current, stock: Math.max(0, Number(e.target.value)) },
                                }))
                              }
                              className="w-20 rounded border border-neutral-300 px-2 py-1 text-xs tabular-nums"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min={0}
                              value={current.lowStockThreshold}
                              onChange={(e) =>
                                setVariantState((prev) => ({
                                  ...prev,
                                  [key]: {
                                    ...current,
                                    lowStockThreshold: Math.max(0, Number(e.target.value)),
                                  },
                                }))
                              }
                              className="w-20 rounded border border-neutral-300 px-2 py-1 text-xs tabular-nums"
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Sidebar Meta */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-bold text-neutral-950">Publishing &amp; Organisation</h2>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AdminProductStatus)}
                className="mt-1 w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold"
              >
                <option value="published">Published (Live on Storefront)</option>
                <option value="draft">Draft (Hidden from Storefront)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="mt-1 w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
              >
                {db.categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-neutral-700 mb-1.5">
                Collections
              </label>
              <div className="space-y-1.5">
                {db.collections.map((col) => (
                  <label key={col.id} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={selectedCollections.includes(col.slug)}
                      onChange={() => toggleCollection(col.slug)}
                      className="accent-black"
                    />
                    <span>{col.title}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-neutral-700">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="border-t border-neutral-200 pt-3 space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="accent-black"
                />
                Mark as New Arrival
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="accent-black"
                />
                Mark as Bestseller
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-black"
                />
                Featured on Homepage
              </label>
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-neutral-950">Garment Specs</h2>
            {(
              [
                ['Fabric', fabric, setFabric],
                ['GSM Weight', gsm, setGsm],
                ['Fit Block', fit, setFit],
                ['Finish', finish, setFinish],
                ['Origin', origin, setOrigin],
              ] as const
            ).map(([label, val, setter]) => (
              <div key={label}>
                <label className="block text-[10.5px] font-semibold uppercase text-neutral-500">
                  {label}
                </label>
                <input
                  type="text"
                  value={val}
                  onChange={(e) => setter(e.target.value)}
                  className="mt-1 w-full rounded border border-neutral-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
};
