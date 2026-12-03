import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Truck, ShieldCheck, RefreshCw, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { DEMO_COURIERS } from '../../services/productionArchitecture';
import type { ShipmentStatus } from '../../db/types';

export const AdminStoreSettingsPage: React.FC = () => {
  const { db, updateSettings } = useStore();
  const [form, setForm] = useState(db.settings);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2600);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Configuration
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Store Settings</h1>
        </div>
        <button
          type="submit"
          className="rounded-md bg-[#0E0E0E] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 w-fit"
        >
          Save Store Settings
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-[#FF2C2C]" />
          Store settings saved and synced to storefront policies.
        </div>
      )}

      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Brand &amp; Contact Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Store Name</label>
            <input
              type="text"
              value={form.storeName}
              onChange={(e) => setForm({ ...form, storeName: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Support Email</label>
            <input
              type="email"
              value={form.storeEmail}
              onChange={(e) => setForm({ ...form, storeEmail: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Contact Phone</label>
            <input
              type="text"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
        </div>

        <div>
          <label className="block font-semibold uppercase text-neutral-600">Studio Address</label>
          <input
            type="text"
            value={form.storeAddress}
            onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Instagram URL</label>
            <input
              type="text"
              value={form.socialInstagram}
              onChange={(e) => setForm({ ...form, socialInstagram: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">YouTube URL</label>
            <input
              type="text"
              value={form.socialYouTube}
              onChange={(e) => setForm({ ...form, socialYouTube: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">X / Twitter URL</label>
            <input
              type="text"
              value={form.socialTwitter}
              onChange={(e) => setForm({ ...form, socialTwitter: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Storefront Legal &amp; Policy Copy</h2>
        {(
          [
            ['Shipping Policy', 'shippingPolicy'],
            ['Return & Refund Policy', 'returnPolicy'],
            ['Privacy Policy', 'privacyPolicy'],
            ['Terms & Conditions', 'termsPolicy'],
          ] as const
        ).map(([label, key]) => (
          <div key={key}>
            <label className="block font-semibold uppercase text-neutral-600">{label}</label>
            <textarea
              rows={2}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
        ))}
      </div>
    </form>
  );
};

export const AdminShippingSettingsPage: React.FC = () => {
  const { db, updateSettings, createDemoShipment, updateDemoShipmentStatus } = useStore();
  const [threshold, setThreshold] = useState(db.settings.freeShippingThreshold);
  const [fee, setFee] = useState(db.settings.standardShippingFee);
  const [pickup, setPickup] = useState(db.settings.shiprocketPickupLocation);
  const [mode, setMode] = useState<'DEMO' | 'PRODUCTION'>(db.settings.shiprocketMode);
  const [orderIdInput, setOrderIdInput] = useState('');
  const [courierInput, setCourierInput] = useState(DEMO_COURIERS[0]);
  const [msg, setMsg] = useState<string | null>(null);

  const saveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...db.settings,
      freeShippingThreshold: Number(threshold),
      standardShippingFee: Number(fee),
      shiprocketPickupLocation: pickup,
      shiprocketMode: mode,
    });
    setMsg('Shipping rates and Shiprocket configuration saved.');
  };

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createDemoShipment(orderIdInput.trim(), courierInput);
    setMsg(res.ok ? `Created Demo AWB ${res.shipment.awbNumber}` : res.error);
    if (res.ok) setOrderIdInput('');
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Shiprocket Logistics
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
            Shipping &amp; Shiprocket Demo Console
          </h1>
        </div>
        <span className="rounded bg-black px-2.5 py-1 text-[10px] font-bold uppercase text-white">
          {db.settings.shiprocketMode} Mode
        </span>
      </div>

      {msg && (
        <div className="rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          {msg}
        </div>
      )}

      <form
        onSubmit={saveConfig}
        className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs"
      >
        <h2 className="text-sm font-bold text-neutral-950">Shipping Rates &amp; Integration Mode</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block font-semibold uppercase text-neutral-600">
              Free Shipping Above (₹)
            </label>
            <input
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">
              Standard Shipping Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={fee}
              onChange={(e) => setFee(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 tabular-nums"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Pickup Hub</label>
            <input
              type="text"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'DEMO' | 'PRODUCTION')}
              className="mt-1 w-full rounded border border-neutral-300 bg-white px-3 py-2"
            >
              <option value="DEMO">DEMO (Simulated AWB)</option>
              <option value="PRODUCTION">PRODUCTION (Server API Ready)</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="rounded bg-[#0E0E0E] px-5 py-2 text-xs font-bold uppercase text-white"
        >
          Save Shipping Settings
        </button>
      </form>

      {/* Active Shiprocket Demo Shipments Table */}
      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-bold text-neutral-950">
            <Truck className="h-4 w-4" />
            Active Shiprocket Demo Shipments ({db.shipments.length})
          </h2>
          <form onSubmit={handleQuickCreate} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              placeholder="Order ID (e.g. THV-1044)"
              className="rounded border border-neutral-300 px-2.5 py-1.5 text-xs"
            />
            <select
              value={courierInput}
              onChange={(e) => setCourierInput(e.target.value)}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {DEMO_COURIERS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="rounded bg-black px-3 py-1.5 text-xs font-bold uppercase text-white"
            >
              Create Demo AWB
            </button>
          </form>
        </div>

        <div className="overflow-x-auto border border-neutral-200 rounded">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
              <tr>
                <th className="py-2.5 px-3">Demo AWB</th>
                <th className="py-2.5 px-3">Order</th>
                <th className="py-2.5 px-3">Courier</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Quick Simulate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {db.shipments.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-3 font-mono font-bold">{s.awbNumber}</td>
                  <td className="py-2.5 px-3 font-mono">
                    <Link to={`/admin/orders/${s.orderId}`} className="underline">
                      {s.orderId}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3">{s.courier}</td>
                  <td className="py-2.5 px-3 font-semibold text-[#FF2C2C]">{s.status}</td>
                  <td className="py-2.5 px-3 text-right space-x-1.5">
                    {(['Out for Delivery', 'Delivered', 'Delivery Attempted', 'RTO'] as ShipmentStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            updateDemoShipmentStatus(s.id, st, 'Destination Hub', `${st} (Demo)`);
                            setMsg(`Updated ${s.awbNumber} to ${st}.`);
                          }}
                          className="rounded border border-neutral-300 px-2 py-1 text-[10.5px] font-medium hover:border-black"
                        >
                          {st}
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminPaymentSettingsPage: React.FC = () => {
  const { db, updateSettings, clearTransactionalData, resetDemoDatabase } = useStore();
  const [mode, setMode] = useState<'DEMO' | 'PRODUCTION'>(db.settings.razorpayMode);
  const [publicKey, setPublicKey] = useState(db.settings.razorpayKeyIdPublic);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...db.settings,
      razorpayMode: mode,
      razorpayKeyIdPublic: publicKey,
    });
    setMsg('Payment gateway mode updated. Secret keys remain server-side only.');
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Gateway &amp; Database Tools
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Payment Settings</h1>
      </div>

      {msg && (
        <div className="rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          <h2 className="text-sm font-bold text-neutral-950">Razorpay Configuration</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold uppercase text-neutral-600">Gateway Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'DEMO' | 'PRODUCTION')}
              className="mt-1 w-full rounded border border-neutral-300 bg-white px-3 py-2"
            >
              <option value="DEMO">DEMO MODE (No Real Money Charged)</option>
              <option value="PRODUCTION">PRODUCTION (Requires Server Secret Env Vars)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">
              Public Key ID (Safe for Client)
            </label>
            <input
              type="text"
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 font-mono"
            />
          </div>
        </div>

        <div className="rounded border border-neutral-200 bg-[#FAF9F6] p-3.5 text-[11px] text-neutral-600 space-y-1">
          <p className="font-bold text-neutral-900">Production Security Checklist:</p>
          <p>• Keep RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET strictly on server environment.</p>
          <p>• Create Razorpay order_id on server from database prices before opening checkout.</p>
          <p>• Verify HMAC-SHA256 signature and webhook events idempotently before marking orders Paid.</p>
        </div>

        <button
          type="submit"
          className="rounded bg-[#0E0E0E] px-5 py-2 text-xs font-bold uppercase text-white"
        >
          Save Payment Settings
        </button>
      </form>

      {/* Database Seed / Empty State Testing */}
      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Demo Store Database Controls</h2>
        <p className="text-neutral-600">
          Test dashboard empty states by clearing demo orders/tickets, or restore the full seed dataset.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              clearTransactionalData();
              setMsg('Cleared transactional records (orders, payments, tickets) to test empty state.');
            }}
            className="inline-flex items-center gap-1.5 rounded border border-[#FF2C2C] px-4 py-2 text-xs font-bold uppercase text-[#FF2C2C] hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Demo Orders (Test Empty State)
          </button>
          <button
            type="button"
            onClick={() => {
              resetDemoDatabase();
              setMsg('Restored full THVIZN demo database seed.');
            }}
            className="inline-flex items-center gap-1.5 rounded bg-black px-4 py-2 text-xs font-bold uppercase text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Full Demo Database
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdminProfilePage: React.FC = () => {
  const { db, updateAdminProfile } = useStore();
  const [displayName, setDisplayName] = useState(db.adminProfile.displayName);
  const [email, setEmail] = useState(db.adminProfile.email);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminProfile({
      ...db.adminProfile,
      displayName: displayName.trim(),
      email: email.trim(),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form onSubmit={handleSave} className="max-w-xl space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Administrator
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Admin Profile</h1>
      </div>

      {saved && (
        <div className="rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          Admin profile updated.
        </div>
      )}

      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <div>
          <label className="block font-semibold uppercase text-neutral-600">
            Username (Demo Auth)
          </label>
          <input
            type="text"
            disabled
            value={db.adminProfile.username}
            className="mt-1 w-full rounded border border-neutral-200 bg-neutral-100 px-3 py-2 font-mono text-neutral-500"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase text-neutral-600">Display Name</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold uppercase text-neutral-600">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="rounded bg-[#0E0E0E] px-5 py-2.5 text-xs font-bold uppercase text-white"
        >
          Save Profile
        </button>
      </div>
    </form>
  );
};
