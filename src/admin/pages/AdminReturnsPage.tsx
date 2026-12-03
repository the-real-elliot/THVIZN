import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';
import type { ReturnStatus } from '../../db/types';

export const AdminReturnsPage: React.FC = () => {
  const { db, updateReturnStatus, processDemoRefund } = useStore();
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleRefundReturn = (returnId: string, orderId: string, amount: number) => {
    const pay = db.payments.find((p) => p.orderId === orderId);
    if (!pay) {
      setFeedback(`No Razorpay payment record found for ${orderId}.`);
      return;
    }
    const res = processDemoRefund(pay.id, amount, `Return refund (${returnId})`, returnId);
    setFeedback(res.ok ? `Processed Demo Refund for ${returnId}.` : res.error ?? 'Error');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          After-Sales Operations
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Returns &amp; Refunds</h1>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-[#FF2C2C]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Return Requests */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3.5">
          <h2 className="text-sm font-bold text-neutral-950">
            Return Requests ({db.returns.length})
          </h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
            <tr>
              <th className="py-3 px-4">Return ID</th>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Customer &amp; Item</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4">Refund Est.</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {db.returns.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-neutral-500">
                  No return requests yet.
                </td>
              </tr>
            ) : (
              db.returns.map((ret) => {
                const linkedPay = db.payments.find((p) => p.orderId === ret.orderId);
                const alreadyRefunded =
                  linkedPay && linkedPay.refundedAmount >= linkedPay.amount;

                return (
                  <tr key={ret.id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 px-4 font-mono font-bold">{ret.id}</td>
                    <td className="py-3 px-4 font-mono">
                      <Link to={`/admin/orders/${ret.orderId}`} className="underline">
                        {ret.orderId}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-neutral-950">{ret.customerName}</p>
                      <p className="text-[11px] text-neutral-500">{ret.itemsSummary}</p>
                    </td>
                    <td className="py-3 px-4 max-w-xs text-neutral-700">{ret.reason}</td>
                    <td className="py-3 px-4 font-bold tabular-nums">
                      {formatINR(ret.refundAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={ret.status}
                        onChange={(e) => {
                          updateReturnStatus(ret.id, e.target.value as ReturnStatus);
                          setFeedback(`Return ${ret.id} updated to ${e.target.value}.`);
                        }}
                        className="rounded border border-neutral-300 bg-white px-2 py-1 text-[11px] font-semibold"
                      >
                        {[
                          'Requested',
                          'Approved',
                          'Rejected',
                          'Pickup Scheduled',
                          'Returned',
                          'Completed',
                        ].map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {ret.status !== 'Completed' && ret.status !== 'Rejected' && !alreadyRefunded ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleRefundReturn(ret.id, ret.orderId, ret.refundAmount)
                          }
                          className="inline-flex items-center gap-1 rounded bg-[#0E0E0E] px-3 py-1.5 text-[10.5px] font-bold uppercase text-white hover:bg-neutral-800"
                        >
                          <RotateCcw className="h-3 w-3" /> Demo Refund
                        </button>
                      ) : (
                        <span className="text-[11px] text-neutral-400">
                          {alreadyRefunded ? 'Refunded' : ret.status}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Refund History */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <div className="border-b border-neutral-200 px-5 py-3.5">
          <h2 className="text-sm font-bold text-neutral-950">
            Refund History ({db.refunds.length})
          </h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
            <tr>
              <th className="py-3 px-4">Reference ID</th>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4">Reason</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {db.refunds.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-neutral-500">
                  No refunds processed yet.
                </td>
              </tr>
            ) : (
              db.refunds.map((ref) => (
                <tr key={ref.id}>
                  <td className="py-3 px-4 font-mono text-[11px]">{ref.referenceId}</td>
                  <td className="py-3 px-4 font-mono font-bold">{ref.orderId}</td>
                  <td className="py-3 px-4 font-bold tabular-nums text-[#FF2C2C]">
                    -{formatINR(ref.amount)}
                  </td>
                  <td className="py-3 px-4">{ref.mode}</td>
                  <td className="py-3 px-4 text-neutral-600">{ref.reason}</td>
                  <td className="py-3 px-4">
                    <span className="rounded bg-black px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {ref.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-neutral-500 tabular-nums">
                    {new Date(ref.createdAt).toLocaleDateString('en-IN')}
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
