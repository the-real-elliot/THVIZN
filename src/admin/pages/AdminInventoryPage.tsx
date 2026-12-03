import React, { useMemo, useState } from 'react';
import { Search, Plus, Minus, History, Boxes } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { CATEGORY_LABELS } from '../../utils/format';

export const AdminInventoryPage: React.FC = () => {
  const { db, adjustVariantStock, updateVariantMeta } = useStore();
  const [tab, setTab] = useState<'stock' | 'ledger'>('stock');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [alertFilter, setAlertFilter] = useState<'all' | 'low' | 'out'>('all');
  const [msg, setMsg] = useState<string | null>(null);

  const enrichedVariants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.variants
      .map((v) => {
        const prod = db.products.find((p) => p.id === v.productId);
        return { variant: v, product: prod };
      })
      .filter(({ variant, product }) => {
        if (!product) return false;
        if (categoryFilter !== 'all' && product.category !== categoryFilter) return false;
        if (alertFilter === 'low' && !(variant.stock > 0 && variant.stock <= variant.lowStockThreshold))
          return false;
        if (alertFilter === 'out' && variant.stock !== 0) return false;
        if (q) {
          const hay = `${product.name} ${variant.sku} ${variant.colorName} ${variant.size}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [db.variants, db.products, search, categoryFilter, alertFilter]);

  const lowCount = db.variants.filter(
    (v) => v.stock > 0 && v.stock <= v.lowStockThreshold
  ).length;
  const outCount = db.variants.filter((v) => v.stock === 0).length;

  const handleAdjust = (variantId: string, delta: number) => {
    const res = adjustVariantStock(variantId, delta, 'manual_adjustment', undefined, 'admin');
    if (!res.ok && res.error) {
      setMsg(res.error);
    } else {
      setMsg(`Updated variant stock (${delta > 0 ? `+${delta}` : delta}).`);
    }
    window.setTimeout(() => setMsg(null), 2400);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Per-Variant Stock Control
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Inventory</h1>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('stock')}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold ${
              tab === 'stock' ? 'border-black bg-black text-white' : 'border-neutral-300 bg-white'
            }`}
          >
            <Boxes className="h-3.5 w-3.5" />
            Variant Stock ({db.variants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ledger')}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold ${
              tab === 'ledger' ? 'border-black bg-black text-white' : 'border-neutral-300 bg-white'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Adjustment History ({db.inventoryTransactions.length})
          </button>
        </div>
      </div>

      {/* Alert Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setAlertFilter('all')}
          className={`rounded-lg border p-4 text-left transition-colors ${
            alertFilter === 'all' ? 'border-black bg-white' : 'border-neutral-200 bg-white'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase text-neutral-500">Total SKUs</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">{db.variants.length}</p>
        </button>
        <button
          type="button"
          onClick={() => setAlertFilter(alertFilter === 'low' ? 'all' : 'low')}
          className={`rounded-lg border p-4 text-left transition-colors ${
            alertFilter === 'low' ? 'border-[#FF2C2C] bg-red-50/40' : 'border-neutral-200 bg-white'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase text-neutral-500">Low Stock Alerts</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#FF2C2C]">{lowCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setAlertFilter(alertFilter === 'out' ? 'all' : 'out')}
          className={`rounded-lg border p-4 text-left transition-colors ${
            alertFilter === 'out' ? 'border-[#FF2C2C] bg-red-50/40' : 'border-neutral-200 bg-white'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase text-neutral-500">Out of Stock SKUs</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#FF2C2C]">{outCount}</p>
        </button>
      </div>

      {msg && (
        <div className="rounded border border-neutral-900 bg-white px-4 py-2 text-xs font-semibold">
          {msg}
        </div>
      )}

      {tab === 'stock' ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by SKU or product name..."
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
          </div>

          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase tracking-wider text-neutral-600">
                <tr>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Variant</th>
                  <th className="py-3 px-4">Available</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Adjust Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {enrichedVariants.map(({ variant, product }) => {
                  const statusLabel =
                    variant.stock === 0
                      ? 'Out of Stock'
                      : variant.stock <= variant.lowStockThreshold
                      ? 'Low Stock'
                      : 'In Stock';

                  return (
                    <tr key={variant.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={product!.colors[0]?.images[0]}
                            alt={product!.name}
                            className="h-10 w-8 object-cover bg-[#EFEFEF]"
                          />
                          <div>
                            <p className="font-semibold text-neutral-950">{product!.name}</p>
                            <p className="text-[10.5px] text-neutral-500">
                              {CATEGORY_LABELS[product!.category] ?? product!.category}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">{variant.sku}</td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 rounded-full border border-neutral-300"
                            style={{ backgroundColor: variant.colorHex }}
                          />
                          {variant.colorName} / <strong>{variant.size}</strong>
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-bold tabular-nums">{variant.stock}</td>
                      <td className="py-2.5 px-4">
                        <input
                          type="number"
                          min={0}
                          value={variant.lowStockThreshold}
                          onChange={(e) =>
                            updateVariantMeta(variant.id, {
                              lowStockThreshold: Number(e.target.value),
                            })
                          }
                          aria-label={`Low stock threshold for ${variant.sku}`}
                          className="w-16 rounded border border-neutral-300 px-2 py-1 text-xs tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            statusLabel === 'Out of Stock'
                              ? 'bg-[#FF2C2C] text-white'
                              : statusLabel === 'Low Stock'
                              ? 'bg-red-50 text-[#FF2C2C] border border-red-200'
                              : 'bg-neutral-100 text-neutral-900'
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjust(variant.id, -1)}
                            disabled={variant.stock <= 0}
                            aria-label="Decrease stock by 1"
                            className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 hover:border-black disabled:opacity-40"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(variant.id, 1)}
                            aria-label="Increase stock by 1"
                            className="flex h-7 w-7 items-center justify-center rounded border border-neutral-300 hover:border-black"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjust(variant.id, 5)}
                            className="rounded border border-neutral-900 px-2 py-1 text-[10.5px] font-bold hover:bg-black hover:text-white"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Product &amp; Variant</th>
                <th className="py-3 px-4">SKU</th>
                <th className="py-3 px-4">Change</th>
                <th className="py-3 px-4">Stock Level</th>
                <th className="py-3 px-4">Reason</th>
                <th className="py-3 px-4">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {db.inventoryTransactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-neutral-500">
                    No inventory adjustments recorded yet.
                  </td>
                </tr>
              ) : (
                db.inventoryTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 px-4 text-neutral-500 tabular-nums">
                      {new Date(tx.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-neutral-900">{tx.productName}</p>
                      <p className="text-[11px] text-neutral-500">{tx.variantLabel}</p>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px]">{tx.sku}</td>
                    <td
                      className={`py-2.5 px-4 font-bold tabular-nums ${
                        tx.delta < 0 ? 'text-[#FF2C2C]' : 'text-neutral-950'
                      }`}
                    >
                      {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums">
                      {tx.previousStock} → <strong>{tx.newStock}</strong>
                    </td>
                    <td className="py-2.5 px-4 text-neutral-600">
                      {tx.reason.replace(/_/g, ' ')} {tx.referenceId ? `(${tx.referenceId})` : ''}
                    </td>
                    <td className="py-2.5 px-4 text-neutral-700">{tx.actor}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
