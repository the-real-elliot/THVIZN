import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Users,
  Package,
  MessageSquare,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { CATEGORY_LABELS, formatINR } from '../../utils/format';
import {
  HorizontalBreakdownCard,
  SimpleAreaLineChart,
  SimpleVerticalBarChart,
} from '../components/AdminCharts';
import type { ProductCategory } from '../../types/store';

type DateRangeKey = 'today' | '7d' | '30d' | '90d' | 'year' | 'custom';

export const AdminDashboardPage: React.FC = () => {
  const { db } = useStore();
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [customStart, setCustomStart] = useState(() =>
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [customEnd, setCustomEnd] = useState(() => new Date().toISOString().slice(0, 10));

  const { startMs, endMs } = useMemo(() => {
    const now = new Date();
    const end = now.getTime();
    if (range === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      return { startMs: start, endMs: end };
    }
    if (range === '7d') return { startMs: end - 7 * 86400000, endMs: end };
    if (range === '30d') return { startMs: end - 30 * 86400000, endMs: end };
    if (range === '90d') return { startMs: end - 90 * 86400000, endMs: end };
    if (range === 'year') {
      const start = new Date(now.getFullYear(), 0, 1).getTime();
      return { startMs: start, endMs: end };
    }
    const cs = new Date(customStart).getTime();
    const ce = new Date(customEnd).getTime() + 86399999;
    return {
      startMs: Number.isNaN(cs) ? 0 : cs,
      endMs: Number.isNaN(ce) ? end : ce,
    };
  }, [range, customStart, customEnd]);

  const filteredOrders = useMemo(
    () =>
      db.orders.filter((o) => {
        const t = new Date(o.createdAt).getTime();
        return t >= startMs && t <= endMs;
      }),
    [db.orders, startMs, endMs]
  );

  const filteredPayments = useMemo(
    () =>
      db.payments.filter((p) => {
        const t = new Date(p.createdAt).getTime();
        return t >= startMs && t <= endMs;
      }),
    [db.payments, startMs, endMs]
  );

  // Accurate Revenue Math (Gross, Discounts, Refunds, Net, Pending)
  const revenueMetrics = useMemo(() => {
    const validOrders = filteredOrders.filter((o) => o.status !== 'Cancelled');
    const grossSales = validOrders.reduce((s, o) => s + o.subtotal + o.shippingFee, 0);
    const totalDiscounts = validOrders.reduce((s, o) => s + o.discountAmount, 0);
    const totalRefunds = filteredPayments.reduce((s, p) => s + p.refundedAmount, 0);
    const paidNet = filteredOrders
      .filter((o) => o.paymentStatus === 'Paid' || o.paymentStatus === 'Partially Refunded')
      .reduce((s, o) => s + o.totalAmount, 0);
    const pendingPayments = filteredOrders
      .filter((o) => o.paymentStatus === 'Pending' && o.status !== 'Cancelled')
      .reduce((s, o) => s + o.totalAmount, 0);
    const netRevenue = Math.max(0, grossSales - totalDiscounts - totalRefunds);

    return {
      grossSales,
      totalDiscounts,
      totalRefunds,
      netRevenue,
      paidNet,
      pendingPayments,
    };
  }, [filteredOrders, filteredPayments]);

  const counts = useMemo(() => {
    const pendingOrders = filteredOrders.filter((o) => o.status === 'Pending').length;
    const deliveredOrders = filteredOrders.filter((o) => o.status === 'Delivered').length;
    const cancelledOrders = filteredOrders.filter((o) => o.status === 'Cancelled').length;
    const refundedOrders = filteredOrders.filter((o) => o.status === 'Refunded').length;
    const activeProducts = db.products.filter((p) => p.status === 'published').length;
    const openTickets = db.supportTickets.filter(
      (t) => t.status === 'Open' || t.status === 'In Progress'
    ).length;

    return {
      totalOrders: filteredOrders.length,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      refundedOrders,
      totalCustomers: db.customers.length,
      activeProducts,
      openTickets,
    };
  }, [filteredOrders, db.products, db.customers.length, db.supportTickets]);

  // Chart 1 & 2: Time series grouped by day
  const timeSeries = useMemo(() => {
    const map = new Map<string, { revenue: number; orders: number }>();
    const sorted = [...filteredOrders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    sorted.forEach((o) => {
      const day = new Date(o.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      const prev = map.get(day) ?? { revenue: 0, orders: 0 };
      const revAdd = o.status !== 'Cancelled' && o.status !== 'Refunded' ? o.totalAmount : 0;
      map.set(day, { revenue: prev.revenue + revAdd, orders: prev.orders + 1 });
    });
    const revSeries = Array.from(map.entries()).map(([label, v]) => ({ label, value: v.revenue }));
    const ordSeries = Array.from(map.entries()).map(([label, v]) => ({ label, value: v.orders }));
    return { revSeries, ordSeries };
  }, [filteredOrders]);

  // Chart 3: Best-selling products
  const bestSellingProducts = useMemo(() => {
    const map = new Map<string, { name: string; units: number; rev: number }>();
    filteredOrders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        o.items.forEach((it) => {
          const prev = map.get(it.productId) ?? { name: it.name, units: 0, rev: 0 };
          map.set(it.productId, {
            name: it.name,
            units: prev.units + it.quantity,
            rev: prev.rev + it.lineTotal,
          });
        });
      });
    return Array.from(map.values())
      .sort((a, b) => b.rev - a.rev)
      .slice(0, 5);
  }, [filteredOrders]);

  // Chart 4: Sales by Category
  const salesByCategory = useMemo(() => {
    const map = new Map<string, number>();
    filteredOrders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        o.items.forEach((it) => {
          const prod = db.products.find((p) => p.id === it.productId);
          const cat = prod?.category ?? ('t-shirts' as ProductCategory);
          const label = CATEGORY_LABELS[cat] ?? cat;
          map.set(label, (map.get(label) ?? 0) + it.lineTotal);
        });
      });
    return Array.from(map.entries())
      .map(([label, val]) => ({ label, value: val, display: formatINR(val) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredOrders, db.products]);

  // Chart 5: Order Status Distribution
  const orderStatusDist = useMemo(() => {
    const map = new Map<string, number>();
    filteredOrders.forEach((o) => {
      map.set(o.status, (map.get(o.status) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([label, count]) => ({
      label,
      value: count,
      display: `${count} order${count === 1 ? '' : 's'}`,
      accent:
        label === 'Cancelled' || label === 'Refunded'
          ? '#FF2C2C'
          : label === 'Delivered'
          ? '#111111'
          : '#525252',
    }));
  }, [filteredOrders]);

  // Chart 6: Payment Status Distribution
  const paymentStatusDist = useMemo(() => {
    const map = new Map<string, number>();
    filteredPayments.forEach((p) => {
      map.set(p.status, (map.get(p.status) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([label, count]) => ({
      label,
      value: count,
      display: `${count} tx`,
      accent: label === 'Failed' || label === 'Refunded' ? '#FF2C2C' : '#111111',
    }));
  }, [filteredPayments]);

  const lowStockVariants = useMemo(
    () => db.variants.filter((v) => v.stock <= v.lowStockThreshold).slice(0, 6),
    [db.variants]
  );

  const recentCancellations = useMemo(
    () =>
      db.orders
        .filter((o) => o.status === 'Cancelled' || o.status === 'Refunded')
        .slice(0, 4),
    [db.orders]
  );

  const kpiCards = [
    {
      label: 'Net Revenue',
      value: formatINR(revenueMetrics.netRevenue),
      sub: `Gross ${formatINR(revenueMetrics.grossSales)} · Disc -${formatINR(
        revenueMetrics.totalDiscounts
      )} · Ref -${formatINR(revenueMetrics.totalRefunds)}`,
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: String(counts.totalOrders),
      sub: `Pending pay: ${formatINR(revenueMetrics.pendingPayments)}`,
      icon: ShoppingBag,
    },
    { label: 'Pending Orders', value: String(counts.pendingOrders), icon: Clock },
    { label: 'Delivered Orders', value: String(counts.deliveredOrders), icon: CheckCircle2 },
    { label: 'Cancelled Orders', value: String(counts.cancelledOrders), icon: XCircle },
    { label: 'Refunded Orders', value: String(counts.refundedOrders), icon: RotateCcw },
    { label: 'Total Customers', value: String(counts.totalCustomers), icon: Users },
    { label: 'Active Products', value: String(counts.activeProducts), icon: Package },
    { label: 'Open Support Tickets', value: String(counts.openTickets), icon: MessageSquare },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Date Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Live Store Analytics
          </p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold text-neutral-950">Dashboard</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['today', 'Today'],
              ['7d', 'Last 7 Days'],
              ['30d', 'Last 30 Days'],
              ['90d', 'Last 90 Days'],
              ['year', 'This Year'],
              ['custom', 'Custom Range'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                range === key
                  ? 'border-black bg-black text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
              }`}
            >
              {label}
            </button>
          ))}

          {range === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs"
              />
              <span>–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="rounded border border-neutral-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Empty Database Banner if user cleared transactional data */}
      {db.orders.length === 0 && (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center">
          <p className="text-base font-bold text-neutral-950">
            No Orders in Store Database Yet
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Revenue and order metrics show zero until customers place orders on the storefront, or
            you can restore sample demo records in Payment Settings.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              to="/shop"
              className="rounded-md bg-black px-4 py-2 text-xs font-semibold text-white"
            >
              Open Storefront
            </Link>
            <Link
              to="/admin/settings/payments"
              className="rounded-md border border-neutral-300 px-4 py-2 text-xs font-semibold text-neutral-800"
            >
              Database Controls
            </Link>
          </div>
        </div>
      )}

      {/* 9 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-lg border border-neutral-200 bg-white p-4 sm:p-5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  {kpi.label}
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums text-neutral-950">
                  {kpi.value}
                </p>
                {kpi.sub && (
                  <p className="mt-1 text-[11px] text-neutral-500 tabular-nums">{kpi.sub}</p>
                )}
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#FAF9F6] border border-neutral-200 text-neutral-800">
                <Icon className="h-4 w-4" />
              </span>
            </div>
          );
        })}
      </div>

      {/* Revenue Breakdown Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-lg border border-neutral-200 bg-white p-4 text-xs">
        <div>
          <p className="text-neutral-500">Gross Sales</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums">{formatINR(revenueMetrics.grossSales)}</p>
        </div>
        <div>
          <p className="text-neutral-500">Discounts Given</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-[#FF2C2C]">
            -{formatINR(revenueMetrics.totalDiscounts)}
          </p>
        </div>
        <div>
          <p className="text-neutral-500">Refunds Issued</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums text-[#FF2C2C]">
            -{formatINR(revenueMetrics.totalRefunds)}
          </p>
        </div>
        <div>
          <p className="text-neutral-500">Net Revenue</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums">{formatINR(revenueMetrics.netRevenue)}</p>
        </div>
        <div>
          <p className="text-neutral-500">Pending Payments</p>
          <p className="mt-0.5 text-sm font-bold tabular-nums">
            {formatINR(revenueMetrics.pendingPayments)}
          </p>
        </div>
      </div>

      {/* 6 Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SimpleAreaLineChart
          title="Revenue Over Time"
          subtitle="Net daily revenue excluding cancelled & refunded orders"
          data={timeSeries.revSeries}
        />
        <SimpleVerticalBarChart
          title="Orders Over Time"
          subtitle="Daily storefront order volume"
          data={timeSeries.ordSeries}
        />
        <HorizontalBreakdownCard
          title="Best-Selling Products"
          subtitle="Ranked by total INR line revenue"
          rows={bestSellingProducts.map((p) => ({
            label: p.name,
            value: p.rev,
            display: `${formatINR(p.rev)} (${p.units})`,
          }))}
          emptyMessage="No product sales recorded in this period."
        />
        <HorizontalBreakdownCard
          title="Sales by Category"
          subtitle="Gross product revenue across garment categories"
          rows={salesByCategory}
          emptyMessage="No category sales in this period."
        />
        <HorizontalBreakdownCard
          title="Order Status Distribution"
          subtitle="Current lifecycle split"
          rows={orderStatusDist}
          emptyMessage="No orders in selected range."
        />
        <HorizontalBreakdownCard
          title="Payment Status Distribution"
          subtitle="Razorpay Demo settlement breakdown"
          rows={paymentStatusDist}
          emptyMessage="No payment records in selected range."
        />
      </div>

      {/* 6 Operational Activity Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Orders */}
        <div className="rounded-lg border border-neutral-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-950">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold hover:underline inline-flex items-center gap-1">
              All Orders <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {db.orders.length === 0 ? (
            <p className="text-xs text-neutral-500 py-6 text-center">No recent orders.</p>
          ) : (
            <div className="divide-y divide-neutral-100 text-xs">
              {db.orders.slice(0, 5).map((o) => (
                <Link
                  key={o.id}
                  to={`/admin/orders/${o.id}`}
                  className="flex items-center justify-between py-2.5 hover:bg-neutral-50 px-1"
                >
                  <div>
                    <p className="font-semibold text-neutral-950">
                      {o.id} · {o.customerName}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {o.items.length} item(s) · {o.paymentStatus}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold tabular-nums">{formatINR(o.totalAmount)}</p>
                    <p className="text-[11px] text-neutral-500">{o.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-lg border border-neutral-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-950 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-[#FF2C2C]" />
              Low-Stock Alerts
            </h3>
            <Link to="/admin/inventory" className="text-xs font-semibold hover:underline inline-flex items-center gap-1">
              Manage Stock <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {lowStockVariants.length === 0 ? (
            <p className="text-xs text-neutral-500 py-6 text-center">All variants stocked cleanly.</p>
          ) : (
            <div className="divide-y divide-neutral-100 text-xs">
              {lowStockVariants.map((v) => {
                const prod = db.products.find((p) => p.id === v.productId);
                return (
                  <div key={v.id} className="flex items-center justify-between py-2.5">
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-neutral-900 truncate">
                        {prod?.name ?? v.productId}
                      </p>
                      <p className="text-[11px] text-neutral-500 font-mono">
                        {v.sku} · {v.colorName} / {v.size}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        v.stock === 0
                          ? 'bg-[#FF2C2C] text-white'
                          : 'bg-neutral-100 text-[#FF2C2C] border border-red-200'
                      }`}
                    >
                      {v.stock === 0 ? 'OUT (0)' : `${v.stock} left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Customers */}
        <div className="rounded-lg border border-neutral-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-950">Recent Customers</h3>
            <Link to="/admin/customers" className="text-xs font-semibold hover:underline inline-flex items-center gap-1">
              All Customers <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {db.customers.length === 0 ? (
            <p className="text-xs text-neutral-500 py-6 text-center">No customer records yet.</p>
          ) : (
            <div className="divide-y divide-neutral-100 text-xs">
              {db.customers.slice(0, 5).map((c) => {
                const custOrders = db.orders.filter((o) => o.customerId === c.id);
                const spend = custOrders
                  .filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded')
                  .reduce((s, o) => s + o.totalAmount, 0);
                return (
                  <div key={c.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-neutral-950">{c.name}</p>
                      <p className="text-[11px] text-neutral-500">{c.email}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className="font-semibold">{formatINR(spend)}</p>
                      <p className="text-[11px] text-neutral-500">{custOrders.length} orders</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Support Tickets & Cancellations */}
        <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-5">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-neutral-950">Recent Support Tickets</h3>
              <Link to="/admin/tickets" className="text-xs font-semibold hover:underline inline-flex items-center gap-1">
                Inbox <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {db.supportTickets.length === 0 ? (
              <p className="text-xs text-neutral-500 py-3">No open tickets.</p>
            ) : (
              <div className="divide-y divide-neutral-100 text-xs">
                {db.supportTickets.slice(0, 3).map((t) => (
                  <Link
                    key={t.id}
                    to="/admin/tickets"
                    className="flex items-center justify-between py-2 hover:bg-neutral-50"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold truncate text-neutral-900">
                        {t.id}: {t.subject}
                      </p>
                      <p className="text-[11px] text-neutral-500">{t.customerName}</p>
                    </div>
                    <span className="shrink-0 rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold">
                      {t.status}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-neutral-200 pt-4">
            <h3 className="mb-2 text-sm font-bold text-neutral-950">Recent Cancellations &amp; Refunds</h3>
            {recentCancellations.length === 0 ? (
              <p className="text-xs text-neutral-500">None in current database.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {recentCancellations.map((o) => (
                  <div key={o.id} className="flex items-center justify-between">
                    <span>
                      <strong>{o.id}</strong> · {o.customerName}
                    </span>
                    <span className="text-[#FF2C2C] font-semibold tabular-nums">
                      {o.status} ({formatINR(o.totalAmount)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
