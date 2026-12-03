import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Truck, CreditCard, MapPin, Clock, AlertCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';
import { DEMO_COURIERS, ORDER_TRANSITIONS } from '../../services/productionArchitecture';
import type { OrderStatus, ShipmentStatus } from '../../db/types';

const SHIPMENT_STATUS_OPTIONS: ShipmentStatus[] = [
  'Shipment Created',
  'Pickup Scheduled',
  'Picked Up',
  'In Transit',
  'Reached Destination Hub',
  'Out for Delivery',
  'Delivered',
  'Delivery Attempted',
  'Delivery Failed',
  'RTO',
  'Cancelled',
];

export const AdminOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    db,
    updateOrderStatus,
    createDemoShipment,
    updateDemoShipmentStatus,
    simulatePaymentStatus,
  } = useStore();

  const order = db.orders.find((o) => o.id === id);
  const payment = db.payments.find((p) => p.orderId === id);
  const shipment = db.shipments.find((s) => s.orderId === id);

  const [selectedCourier, setSelectedCourier] = useState(DEMO_COURIERS[0]);
  const [nextShipStatus, setNextShipStatus] = useState<ShipmentStatus>(
    shipment?.status ?? 'Pickup Scheduled'
  );
  const [shipLocation, setShipLocation] = useState('Mumbai Linehaul Hub');
  const [shipDesc, setShipDesc] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!order) {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-10 text-center">
        <p className="text-base font-bold">Order not found</p>
        <Link to="/admin/orders" className="mt-3 inline-block text-xs underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  const validNextStatuses = (ORDER_TRANSITIONS[order.status] ?? []) as OrderStatus[];

  const handleStatusTransition = (next: OrderStatus) => {
    const res = updateOrderStatus(order.id, next, statusNote || undefined);
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error || 'Transition rejected.' });
      return;
    }
    setStatusNote('');
    setFeedback({ ok: true, msg: `Order updated to ${next}.` });
  };

  const handleCreateShipment = () => {
    const res = createDemoShipment(order.id, selectedCourier);
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error });
    } else {
      setNextShipStatus('Pickup Scheduled');
      setFeedback({
        ok: true,
        msg: `Demo Shiprocket shipment created with AWB ${res.shipment.awbNumber}.`,
      });
    }
  };

  const handleUpdateShipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipment) return;
    updateDemoShipmentStatus(
      shipment.id,
      nextShipStatus,
      shipLocation,
      shipDesc || `Shipment marked ${nextShipStatus}`
    );
    setShipDesc('');
    setFeedback({ ok: true, msg: `Shipment event recorded: ${nextShipStatus}.` });
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/orders"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 bg-white hover:border-black"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold font-mono text-neutral-950">{order.id}</h1>
              <span className="rounded bg-black px-2.5 py-0.5 text-[10.5px] font-bold uppercase text-white">
                {order.status}
              </span>
            </div>
            <p className="text-xs text-neutral-500">
              Placed {new Date(order.createdAt).toLocaleString('en-IN')} · {order.customerName}
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-md border px-4 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? 'border-neutral-900 bg-white text-neutral-950'
              : 'border-red-200 bg-red-50 text-[#FF2C2C]'
          }`}
        >
          {!feedback.ok && <AlertCircle className="h-4 w-4" />}
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Order Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Valid Status Transition Controls */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3">
            <h2 className="text-sm font-bold text-neutral-950">Update Order Status</h2>
            {validNextStatuses.length === 0 ? (
              <p className="text-xs text-neutral-500">
                Order is in terminal state (<strong>{order.status}</strong>). No further transitions
                allowed.
              </p>
            ) : (
              <div className="space-y-3">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional timeline note (e.g. QC passed & packed)"
                  className="w-full rounded border border-neutral-300 px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  {validNextStatuses.map((next) => (
                    <button
                      key={next}
                      type="button"
                      onClick={() => handleStatusTransition(next)}
                      className={`rounded px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        next === 'Cancelled' || next === 'Returned' || next === 'Refunded'
                          ? 'border border-[#FF2C2C] text-[#FF2C2C] hover:bg-[#FF2C2C] hover:text-white'
                          : 'bg-[#0E0E0E] text-white hover:bg-neutral-800'
                      }`}
                    >
                      Mark {next}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Purchased Items & Variants */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-bold text-neutral-950">
              Purchased Items ({order.items.length})
            </h2>
            <div className="divide-y divide-neutral-100">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-11 object-cover bg-[#EFEFEF]"
                    />
                    <div>
                      <p className="font-semibold text-neutral-950">{item.name}</p>
                      <p className="text-neutral-500">
                        {item.colorName} · Size {item.size} ·{' '}
                        <span className="font-mono">{item.sku}</span>
                      </p>
                      <p className="text-neutral-500 tabular-nums">
                        {formatINR(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold tabular-nums text-neutral-950">
                    {formatINR(item.lineTotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-neutral-200 pt-4 text-xs">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium">{formatINR(order.subtotal)}</span>
              </div>
              {order.couponCode && (
                <div className="flex justify-between text-[#FF2C2C]">
                  <span>Coupon ({order.couponCode})</span>
                  <span className="tabular-nums font-medium">
                    -{formatINR(order.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Shipping Fee</span>
                <span className="tabular-nums">
                  {order.shippingFee === 0 ? 'Free' : formatINR(order.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-bold text-neutral-950">
                <span>Total Amount</span>
                <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Shiprocket Demo Shipping Module (Workflow F) */}
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-neutral-900" />
                <h2 className="text-sm font-bold text-neutral-950">
                  Shiprocket Shipping (DEMO MODE)
                </h2>
              </div>
              <span className="rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-bold uppercase text-neutral-700">
                Simulated Logistics
              </span>
            </div>

            {!shipment ? (
              <div className="space-y-3 rounded border border-neutral-200 bg-[#FAF9F6] p-4">
                <p className="text-xs text-neutral-600">
                  Assign a demo courier and generate a simulated Shiprocket AWB number. Changes
                  sync live to the customer order tracker.
                </p>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={selectedCourier}
                    onChange={(e) => setSelectedCourier(e.target.value)}
                    className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
                  >
                    {DEMO_COURIERS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateShipment}
                    disabled={order.status === 'Cancelled'}
                    className="rounded bg-[#0E0E0E] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-neutral-800 disabled:opacity-40"
                  >
                    Create Demo Shipment &amp; AWB
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded border border-neutral-200 bg-[#FAF9F6] p-3.5 text-xs">
                  <div>
                    <p className="text-neutral-500">Demo AWB</p>
                    <p className="font-mono font-bold text-neutral-950">{shipment.awbNumber}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Courier</p>
                    <p className="font-semibold text-neutral-950">{shipment.courier}</p>
                  </div>
                  <div>
                    <p className="text-neutral-500">Current Status</p>
                    <p className="font-bold text-[#FF2C2C]">{shipment.status}</p>
                  </div>
                </div>

                {/* Simulate Tracking Update */}
                <form onSubmit={handleUpdateShipment} className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-neutral-500">
                      Next Event Status
                    </label>
                    <select
                      value={nextShipStatus}
                      onChange={(e) => setNextShipStatus(e.target.value as ShipmentStatus)}
                      className="mt-1 w-full rounded border border-neutral-300 bg-white px-2.5 py-2 text-xs"
                    >
                      {SHIPMENT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-neutral-500">
                      Hub Location
                    </label>
                    <input
                      type="text"
                      value={shipLocation}
                      onChange={(e) => setShipLocation(e.target.value)}
                      className="mt-1 w-full rounded border border-neutral-300 px-2.5 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-neutral-500">
                      Event Note
                    </label>
                    <input
                      type="text"
                      value={shipDesc}
                      onChange={(e) => setShipDesc(e.target.value)}
                      placeholder="Out for delivery / Attempted"
                      className="mt-1 w-full rounded border border-neutral-300 px-2.5 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded bg-[#0E0E0E] px-3 py-2 text-xs font-bold uppercase text-white hover:bg-neutral-800"
                  >
                    Push Demo Event
                  </button>
                </form>

                <div className="border-t border-neutral-200 pt-3 space-y-2 text-xs">
                  {shipment.events.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-semibold text-neutral-950">{ev.status}</span>{' '}
                        <span className="text-neutral-500">· {ev.location}</span>
                        <p className="text-[11px] text-neutral-600">{ev.description}</p>
                      </div>
                      <span className="text-[11px] text-neutral-400 tabular-nums shrink-0">
                        {new Date(ev.timestamp).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Customer, Payment & Order Timeline */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-neutral-950">
              <MapPin className="h-4 w-4" />
              Customer &amp; Shipping
            </h2>
            <div>
              <p className="font-semibold text-neutral-950">{order.customerName}</p>
              <p className="text-neutral-600">{order.customerEmail}</p>
              <p className="text-neutral-600">{order.customerPhone}</p>
            </div>
            <div className="border-t border-neutral-100 pt-2 text-neutral-700 leading-relaxed">
              <p>{order.shippingAddress.line1}</p>
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.pincode}
              </p>
              <p>{order.shippingAddress.country}</p>
            </div>
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-neutral-950">
              <CreditCard className="h-4 w-4" />
              Razorpay Payment (DEMO)
            </h2>
            {payment ? (
              <>
                <div className="space-y-1">
                  <p className="font-mono text-[11px] text-neutral-600">{payment.transactionId}</p>
                  <p>
                    Method: <strong>{payment.method}</strong> · Status:{' '}
                    <strong className="text-[#FF2C2C]">{payment.status}</strong>
                  </p>
                  {payment.refundedAmount > 0 && (
                    <p className="text-[#FF2C2C] font-semibold">
                      Refunded: {formatINR(payment.refundedAmount)}
                    </p>
                  )}
                </div>
                {payment.status === 'Pending' && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => simulatePaymentStatus(payment.id, 'Paid')}
                      className="flex-1 rounded bg-black py-1.5 text-[11px] font-bold uppercase text-white"
                    >
                      Simulate Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => simulatePaymentStatus(payment.id, 'Failed')}
                      className="flex-1 rounded border border-[#FF2C2C] py-1.5 text-[11px] font-bold uppercase text-[#FF2C2C]"
                    >
                      Simulate Failed
                    </button>
                  </div>
                )}
              </>
            ) : (
              <p className="text-neutral-500">No payment record linked.</p>
            )}
          </div>

          <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3 text-xs">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-neutral-950">
              <Clock className="h-4 w-4" />
              Order Timeline
            </h2>
            <div className="space-y-3 border-l-2 border-neutral-200 pl-3.5">
              {order.timeline.map((ev) => (
                <div key={ev.id} className="space-y-0.5">
                  <p className="font-semibold text-neutral-950">{ev.status}</p>
                  <p className="text-neutral-600">{ev.note}</p>
                  <p className="text-[10.5px] text-neutral-400">
                    {ev.actor} · {new Date(ev.timestamp).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
