import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Copy, Edit, Trash2, Eye, EyeOff } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { CATEGORY_LABELS, formatINR } from '../../utils/format';

export const AdminProductsPage: React.FC = () => {
  const { db, toggleProductPublish, duplicateProduct, deleteProduct } = useStore();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [toast, setToast] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.skuPrefix} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.products, query, categoryFilter, statusFilter]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Catalogue
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
            All Products ({db.products.length})
          </h1>
        </div>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-md bg-[#0E0E0E] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 w-fit"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {toast && (
        <div className="rounded-md border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-950">
          {toast}
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product name, SKU prefix, or tag..."
            className="w-full rounded border border-neutral-300 py-2 pr-3 pl-8 text-xs focus:border-black focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Categories</option>
          {db.categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase tracking-wider text-neutral-600">
            <tr>
              <th className="py-3 px-4">Product</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Price</th>
              <th className="py-3 px-4">Variants / Stock</th>
              <th className="py-3 px-4">Flags</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-neutral-500">
                  No products match the current filters.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const pVariants = db.variants.filter((v) => v.productId === p.id);
                const totalStock = pVariants.reduce((sum, v) => sum + v.stock, 0);
                return (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.colors[0]?.images[0] || '/images/products/p01-front.webp'}
                          alt={p.name}
                          className="h-12 w-10 shrink-0 object-cover bg-[#EFEFEF]"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/products/${p.id}/edit`}
                            className="font-semibold text-neutral-950 hover:underline block truncate max-w-[230px]"
                          >
                            {p.name}
                          </Link>
                          <span className="font-mono text-[10.5px] text-neutral-500">
                            {p.skuPrefix}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-neutral-700">
                      {CATEGORY_LABELS[p.category] ?? p.category}
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      <span className="font-semibold text-neutral-950">{formatINR(p.price)}</span>
                      {p.originalPrice && (
                        <span className="ml-1.5 text-[11px] text-neutral-400 line-through">
                          {formatINR(p.originalPrice)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      <span
                        className={`font-semibold ${
                          totalStock === 0 ? 'text-[#FF2C2C]' : 'text-neutral-900'
                        }`}
                      >
                        {totalStock} units
                      </span>
                      <span className="block text-[10.5px] text-neutral-500">
                        {pVariants.length} variants
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {p.isNewArrival && (
                          <span className="rounded bg-black px-1.5 py-0.5 text-[9.5px] font-bold text-white uppercase">
                            New
                          </span>
                        )}
                        {p.isBestseller && (
                          <span className="rounded border border-neutral-300 px-1.5 py-0.5 text-[9.5px] font-bold uppercase">
                            Best
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          toggleProductPublish(p.id);
                          notify(
                            `${p.name} ${p.status === 'published' ? 'unpublished (draft)' : 'published to storefront'}.`
                          );
                        }}
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                          p.status === 'published'
                            ? 'bg-neutral-900 text-white'
                            : 'bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        {p.status === 'published' ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {p.status}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/products/${p.id}/edit`}
                          aria-label={`Edit ${p.name}`}
                          className="rounded border border-neutral-200 p-1.5 hover:border-black"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          aria-label={`Duplicate ${p.name}`}
                          onClick={() => {
                            const copy = duplicateProduct(p.id);
                            if (copy) notify(`Duplicated "${copy.name}" as Draft.`);
                          }}
                          className="rounded border border-neutral-200 p-1.5 hover:border-black"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => {
                            deleteProduct(p.id);
                            notify(`Deleted ${p.name}.`);
                          }}
                          className="rounded border border-neutral-200 p-1.5 text-neutral-500 hover:border-[#FF2C2C] hover:text-[#FF2C2C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
