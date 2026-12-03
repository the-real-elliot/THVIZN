import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, RotateCcw, CheckCircle2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';
import type { PaymentRecord } from '../../db/types';

export const AdminPaymentsPage: React.FC = () => {
  const { db, simulatePaymentStatus, processDemoRefund } = useStore();
  const [statusFilter, setStatusFilter] = useState('all');
  const [refundModalPay, setRefundModalPay] = useState<PaymentRecord | null>(null);
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [refundReason, setRefundReason] = useState('Customer requested demo refund');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const filtered = db.payments.filter((p) =>
    statusFilter === 'all' ? true : p.status === statusFilter
  );

  const openRefund = (p: PaymentRecord) => {
    setRefundModalPay(p);
    setRefundAmount(p.amount - p.refundedAmount);
    setRefundReason('Customer requested demo refund');
  };

  const handleConfirmRefund = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundModalPay) return;
    const res = processDemoRefund(refundModalPay.id, Number(refundAmount), refundReason);
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error || 'Refund failed.' });
      return;
    }
    setFeedback({
      ok: true,
      msg: `Demo refund of ${formatINR(Number(refundAmount))} processed for ${refundModalPay.orderId}.`,
    });
    setRefundModalPay(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
              Razorpay Integration
            </p>
            <span className="rounded bg-black px-2 py-0.5 text-[9.5px] font-bold uppercase text-white">
              Demo Mode Active
            </span>
          </div>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Payments &amp; Settlements</h1>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium w-fit"
        >
          <option value="all">All Payment Statuses</option>
          {['Paid', 'Pending', 'Failed', 'Refunded', 'Partially Refunded'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Security & Production Notice */}
      <div className="rounded-lg border border-neutral-200 bg-white p-4 text-xs text-neutral-700 flex items-start gap-3">
        <ShieldAlert className="h-4.5 w-4.5 text-[#FF2C2C] shrink-0 mt-0.5" />
        <div>
          <strong className="text-neutral-950">DEMO MODE — No Real Money Charged:</strong> Simulated
          Razorpay transactions are separated from production keys. Production must create orders
          server-side, verify HMAC-SHA256 signatures, validate webhooks idempotently, and never expose
          Razorpay secret keys in frontend code.
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? 'border-neutral-900 bg-white text-neutral-950'
              : 'border-red-200 bg-red-50 text-[#FF2C2C]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase tracking-wider text-neutral-600">
            <tr>
              <th className="py-3 px-4">Transaction ID</th>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Refund Status</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">Demo Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-neutral-500">
                  No payment records match filter.
                </td>
              </tr>
            ) : (
              filtered.map((p) => {
                const refundable =
                  (p.status === 'Paid' || p.status === 'Partially Refunded') &&
                  p.refundedAmount < p.amount;
                return (
                  <tr key={p.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {p.transactionId}
                      <span className="ml-1.5 rounded bg-neutral-100 px-1.5 py-0.5 text-[9px] font-bold">
                        {p.mode}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold">
                      <Link to={`/admin/orders/${p.orderId}`} className="hover:underline">
                        {p.orderId}
                      </Link>
                    </td>
                    <td className="py-3 px-4 font-medium">{p.customerName}</td>
                    <td className="py-3 px-4 font-bold tabular-nums">{formatINR(p.amount)}</td>
                    <td className="py-3 px-4">{p.method}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'Paid'
                            ? 'bg-black text-white'
                            : p.status === 'Failed' || p.status === 'Refunded'
                            ? 'bg-[#FF2C2C] text-white'
                            : 'bg-neutral-100 text-neutral-800'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      {p.refundStatus === 'None'
                        ? '—'
                        : `${p.refundStatus} (${formatINR(p.refundedAmount)})`}
                    </td>
                    <td className="py-3 px-4 text-neutral-500 tabular-nums">
                      {new Date(p.createdAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.status !== 'Paid' && p.status !== 'Refunded' && (
                          <button
                            type="button"
                            onClick={() => simulatePaymentStatus(p.id, 'Paid')}
                            className="rounded border border-neutral-900 px-2 py-1 text-[10.5px] font-semibold hover:bg-black hover:text-white"
                          >
                            Sim Paid
                          </button>
                        )}
                        {p.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => simulatePaymentStatus(p.id, 'Failed')}
                            className="rounded border border-[#FF2C2C] px-2 py-1 text-[10.5px] font-semibold text-[#FF2C2C] hover:bg-[#FF2C2C] hover:text-white"
                          >
                            Sim Fail
                          </button>
                        )}
                        {refundable && (
                          <button
                            type="button"
                            onClick={() => openRefund(p)}
                            className="inline-flex items-center gap-1 rounded border border-neutral-900 px-2.5 py-1 text-[10.5px] font-semibold hover:bg-black hover:text-white"
                          >
                            <RotateCcw className="h-3 w-3" /> Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Refund / Partial Refund Modal */}
      {refundModalPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setRefundModalPay(null)} />
          <div className="relative z-10 w-full max-w-md rounded-lg bg-white p-6 shadow-2xl border border-neutral-200 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase text-[#FF2C2C]">Razorpay Demo Refund</p>
                <h2 className="text-base font-bold">
                  Order {refundModalPay.orderId} · Max{' '}
                  {formatINR(refundModalPay.amount - refundModalPay.refundedAmount)}
                </h2>
              </div>
              <button type="button" onClick={() => setRefundModalPay(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRefund} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold uppercase text-neutral-700">
                  Refund Amount (INR ₹) — Supports Partial or Full
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={refundModalPay.amount - refundModalPay.refundedAmount}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-neutral-700">Reason</label>
                <input
                  type="text"
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded bg-[#0E0E0E] py-2.5 text-xs font-bold uppercase text-white hover:bg-neutral-800"
              >
                Process Demo Refund ({formatINR(refundAmount)})
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
