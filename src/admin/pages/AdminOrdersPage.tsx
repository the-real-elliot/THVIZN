import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';

export const AdminOrdersPage: React.FC = () => {
  const { db } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = db.orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      if (q) {
        const hay = `${o.id} ${o.customerName} ${o.customerEmail} ${o.couponCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === 'highest') return b.totalAmount - a.totalAmount;
      if (sortBy === 'lowest') return a.totalAmount - b.totalAmount;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [db.orders, search, statusFilter, paymentFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Sales &amp; Fulfilment
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
          Orders ({db.orders.length})
        </h1>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="relative flex-1 min-w-[210px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, customer name, email..."
            className="w-full rounded border border-neutral-300 py-2 pr-3 pl-8 text-xs focus:border-black focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Order Statuses</option>
          {[
            'Pending',
            'Confirmed',
            'Processing',
            'Packed',
            'Shipped',
            'Delivered',
            'Cancelled',
            'Returned',
            'Refunded',
          ].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Payments</option>
          {['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'highest' | 'lowest')}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
          <option value="highest">Total: High to Low</option>
          <option value="lowest">Total: Low to High</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase tracking-wider text-neutral-600">
            <tr>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Items</th>
              <th className="py-3 px-4">Total</th>
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Shipping</th>
              <th className="py-3 px-4">Order Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-neutral-500">
                  No orders found matching these filters.
                </td>
              </tr>
            ) : (
              filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4 font-mono font-bold text-neutral-950">
                    <Link to={`/admin/orders/${o.id}`} className="hover:underline">
                      {o.id}
                    </Link>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-neutral-900">{o.customerName}</p>
                    <p className="text-[11px] text-neutral-500">{o.customerEmail}</p>
                  </td>
                  <td className="py-3 px-4 tabular-nums text-neutral-600">
                    {new Date(o.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {o.items.reduce((sum, i) => sum + i.quantity, 0)} item(s)
                  </td>
                  <td className="py-3 px-4 font-bold tabular-nums">{formatINR(o.totalAmount)}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        o.paymentStatus === 'Paid'
                          ? 'bg-neutral-900 text-white'
                          : o.paymentStatus === 'Failed' || o.paymentStatus === 'Refunded'
                          ? 'bg-red-50 text-[#FF2C2C] border border-red-200'
                          : 'bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      {o.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-neutral-700">{o.shippingStatus}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        o.status === 'Delivered'
                          ? 'bg-black text-white'
                          : o.status === 'Cancelled' || o.status === 'Refunded'
                          ? 'bg-[#FF2C2C] text-white'
                          : 'bg-neutral-100 text-neutral-900 border border-neutral-300'
                      }`}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Link
                      to={`/admin/orders/${o.id}`}
                      className="inline-flex items-center gap-1 rounded border border-neutral-300 px-2.5 py-1 text-[11px] font-semibold hover:border-black hover:bg-black hover:text-white transition-colors"
                    >
                      <Eye className="h-3 w-3" /> Manage
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
