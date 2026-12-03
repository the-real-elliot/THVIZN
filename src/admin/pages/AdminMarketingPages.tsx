import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Download, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';
import type { CouponDiscountType, CouponRecord, HomepageCMSContent } from '../../db/types';
import type { ProductCategory } from '../../types/store';

export const AdminCouponsPage: React.FC = () => {
  const { db, saveCoupon, deleteCoupon, toggleCouponActive } = useStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<CouponDiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState<number>(15);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(999);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>('1000');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [expiryDate, setExpiryDate] = useState('2027-12-31');
  const [totalUsageLimit, setTotalUsageLimit] = useState<number>(200);
  const [perCustomerLimit, setPerCustomerLimit] = useState<number>(1);
  const [applicableCategories, setApplicableCategories] = useState<ProductCategory[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setCode('');
    setDescription('');
    setDiscountType('percentage');
    setDiscountValue(15);
    setMinOrderAmount(999);
    setMaxDiscountAmount('1000');
    setTotalUsageLimit(200);
    setPerCustomerLimit(1);
    setApplicableCategories([]);
  };

  const handleEdit = (c: CouponRecord) => {
    setEditingId(c.id);
    setCode(c.code);
    setDescription(c.description);
    setDiscountType(c.discountType);
    setDiscountValue(c.discountValue);
    setMinOrderAmount(c.minOrderAmount);
    setMaxDiscountAmount(c.maxDiscountAmount ? String(c.maxDiscountAmount) : '');
    setStartDate(c.startDate);
    setExpiryDate(c.expiryDate);
    setTotalUsageLimit(c.totalUsageLimit);
    setPerCustomerLimit(c.perCustomerLimit);
    setApplicableCategories(c.applicableCategories);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const old = editingId ? db.coupons.find((c) => c.id === editingId) : undefined;
    const record: CouponRecord = {
      id: editingId ?? `cpn_${Date.now()}`,
      code: code.trim().toUpperCase(),
      description: description.trim() || 'Promotional storefront discount',
      discountType,
      discountValue: discountType === 'free_shipping' ? 0 : Number(discountValue),
      minOrderAmount: Number(minOrderAmount),
      maxDiscountAmount: maxDiscountAmount.trim() ? Number(maxDiscountAmount) : undefined,
      startDate,
      expiryDate,
      totalUsageLimit: Number(totalUsageLimit),
      perCustomerLimit: Number(perCustomerLimit),
      applicableCategories,
      applicableProductIds: [],
      active: old ? old.active : true,
      usedCount: old ? old.usedCount : 0,
      createdAt: old ? old.createdAt : new Date().toISOString(),
    };
    saveCoupon(record);
    setMsg(`Coupon ${record.code} saved and active on Storefront Checkout.`);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Promotions &amp; Discounts
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Coupons &amp; Vouchers</h1>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-[#FF2C2C]" />
          <span>{msg}</span>
        </div>
      )}

      {/* Coupon Form */}
      <form onSubmit={handleSave} className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-950">
            {editingId ? `Edit Coupon (${code})` : 'Create Coupon'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs underline text-neutral-600">
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Coupon Code
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. WINTER20"
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs font-mono font-bold uppercase"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Discount Type
            </label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as CouponDiscountType)}
              className="mt-1 w-full rounded border border-neutral-300 bg-white px-3 py-2 text-xs"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed INR (₹)</option>
              <option value="free_shipping">Free Shipping</option>
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Value ({discountType === 'percentage' ? '%' : '₹'})
            </label>
            <input
              type="number"
              min={0}
              disabled={discountType === 'free_shipping'}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums disabled:bg-neutral-100"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Min Cart Value (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Max Discount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={maxDiscountAmount}
              onChange={(e) => setMaxDiscountAmount(e.target.value)}
              placeholder="Optional cap"
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Expiry Date
            </label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Total Limit
            </label>
            <input
              type="number"
              min={1}
              value={totalUsageLimit}
              onChange={(e) => setTotalUsageLimit(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Per Customer Limit
            </label>
            <input
              type="number"
              min={1}
              value={perCustomerLimit}
              onChange={(e) => setPerCustomerLimit(Number(e.target.value))}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-end">
          <div className="flex-1 w-full">
            <label className="block text-[10.5px] font-semibold uppercase text-neutral-600">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short customer-facing label"
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded bg-black px-5 py-2.5 text-xs font-bold uppercase text-white hover:bg-neutral-800 shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'Update Coupon' : 'Create Coupon'}
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
            <tr>
              <th className="py-3 px-4">Code</th>
              <th className="py-3 px-4">Offer</th>
              <th className="py-3 px-4">Min Order</th>
              <th className="py-3 px-4">Expiry</th>
              <th className="py-3 px-4">Usage</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {db.coupons.map((c) => (
              <tr key={c.id} className="hover:bg-[#FAF9F6]">
                <td className="py-3 px-4">
                  <span className="font-mono font-bold text-neutral-950">{c.code}</span>
                  <p className="text-[11px] text-neutral-500">{c.description}</p>
                </td>
                <td className="py-3 px-4 font-semibold tabular-nums">
                  {c.discountType === 'percentage'
                    ? `${c.discountValue}% off`
                    : c.discountType === 'fixed'
                    ? `${formatINR(c.discountValue)} off`
                    : 'Free Shipping'}
                  {c.maxDiscountAmount ? ` (max ${formatINR(c.maxDiscountAmount)})` : ''}
                </td>
                <td className="py-3 px-4 tabular-nums">{formatINR(c.minOrderAmount)}</td>
                <td className="py-3 px-4 tabular-nums text-neutral-600">{c.expiryDate}</td>
                <td className="py-3 px-4 tabular-nums">
                  {c.usedCount} / {c.totalUsageLimit}
                </td>
                <td className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleCouponActive(c.id)}
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      c.active ? 'bg-black text-white' : 'bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {c.active ? 'Active' : 'Paused'}
                  </button>
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(c)}
                    className="text-xs font-semibold underline hover:text-black"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.id)}
                    aria-label={`Delete ${c.code}`}
                    className="text-neutral-400 hover:text-[#FF2C2C] inline-block align-middle"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminCMSPage: React.FC = () => {
  const { db, updateCMS } = useStore();
  const [form, setForm] = useState<HomepageCMSContent>(db.cms);
  const [announcementsText, setAnnouncementsText] = useState(
    db.cms.announcementMessages.join('\n')
  );
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCMS({
      ...form,
      announcementMessages: announcementsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2600);
  };

  const handleImageUpload = (field: 'heroImage' | 'featuredImage', files: FileList | null) => {
    if (!files || !files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(files[0]);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Homepage &amp; Content CMS
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">Banners &amp; Homepage</h1>
        </div>
        <button
          type="submit"
          className="rounded-md bg-[#0E0E0E] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 w-fit"
        >
          Save &amp; Publish to Storefront
        </button>
      </div>

      {saved && (
        <div className="flex items-center gap-2 rounded border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold">
          <CheckCircle2 className="h-4 w-4 text-[#FF2C2C]" />
          Homepage content updated live on storefront.
        </div>
      )}

      {/* Announcement & Promo Bar */}
      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Announcement Bar &amp; Promo Banner</h2>
        <div>
          <label className="block font-semibold uppercase text-neutral-700">
            Marquee Announcements (one per line)
          </label>
          <textarea
            rows={4}
            value={announcementsText}
            onChange={(e) => setAnnouncementsText(e.target.value)}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 font-mono text-xs"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center border-t border-neutral-100 pt-3">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={form.promoBannerEnabled}
              onChange={(e) => setForm({ ...form, promoBannerEnabled: e.target.checked })}
              className="accent-black"
            />
            Enable Secondary Promo Strip
          </label>
          <input
            type="text"
            value={form.promoBannerText}
            onChange={(e) => setForm({ ...form, promoBannerText: e.target.value })}
            placeholder="Promo strip copy"
            className="rounded border border-neutral-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={form.promoBannerLink}
            onChange={(e) => setForm({ ...form, promoBannerLink: e.target.value })}
            placeholder="/shop"
            className="rounded border border-neutral-300 px-3 py-2 text-xs"
          />
        </div>
      </div>

      {/* Main Campaign Hero */}
      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Main Hero Campaign</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 space-y-2">
            <img
              src={form.heroImage}
              alt="Hero preview"
              className="aspect-video w-full object-cover rounded border border-neutral-200"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-neutral-900 px-3 py-1.5 text-[11px] font-semibold uppercase">
              <Upload className="h-3.5 w-3.5" />
              Upload Hero Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload('heroImage', e.target.files)}
              />
            </label>
          </div>
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase text-neutral-600">Eyebrow</label>
                <input
                  type="text"
                  value={form.heroEyebrow}
                  onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold uppercase text-neutral-600">Image Path</label>
                <input
                  type="text"
                  value={form.heroImage}
                  onChange={(e) => setForm({ ...form, heroImage: e.target.value })}
                  className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold uppercase text-neutral-600">Hero Heading</label>
              <input
                type="text"
                value={form.heroHeading}
                onChange={(e) => setForm({ ...form, heroHeading: e.target.value })}
                className="mt-1 w-full rounded border border-neutral-300 px-3 py-2 font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold uppercase text-neutral-600">
                Hero Description
              </label>
              <textarea
                rows={2}
                value={form.heroDescription}
                onChange={(e) => setForm({ ...form, heroDescription: e.target.value })}
                className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={form.heroPrimaryCtaText}
                onChange={(e) => setForm({ ...form, heroPrimaryCtaText: e.target.value })}
                placeholder="Primary CTA Text"
                className="rounded border border-neutral-300 px-3 py-2"
              />
              <input
                type="text"
                value={form.heroPrimaryCtaLink}
                onChange={(e) => setForm({ ...form, heroPrimaryCtaLink: e.target.value })}
                placeholder="Primary CTA Link"
                className="rounded border border-neutral-300 px-3 py-2"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Featured Capsule & Homepage Sections */}
      <div className="rounded-lg border border-neutral-200 bg-white p-5 space-y-4 text-xs">
        <h2 className="text-sm font-bold text-neutral-950">Featured Capsule &amp; Section Toggles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold uppercase text-neutral-600">
              Featured Collection Title
            </label>
            <input
              type="text"
              value={form.featuredTitle}
              onChange={(e) => setForm({ ...form, featuredTitle: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block font-semibold uppercase text-neutral-600">
              Featured CTA Text
            </label>
            <input
              type="text"
              value={form.featuredCtaText}
              onChange={(e) => setForm({ ...form, featuredCtaText: e.target.value })}
              className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold uppercase text-neutral-600">
            Featured Description
          </label>
          <textarea
            rows={2}
            value={form.featuredDescription}
            onChange={(e) => setForm({ ...form, featuredDescription: e.target.value })}
            className="mt-1 w-full rounded border border-neutral-300 px-3 py-2"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-neutral-100 pt-3">
          <div className="flex items-center justify-between border border-neutral-200 p-3 rounded">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.showNewArrivals}
                onChange={(e) => setForm({ ...form, showNewArrivals: e.target.checked })}
                className="accent-black"
              />
              Show New Arrivals Section
            </label>
            <input
              type="text"
              value={form.newArrivalsTitle}
              onChange={(e) => setForm({ ...form, newArrivalsTitle: e.target.value })}
              className="w-40 rounded border border-neutral-300 px-2 py-1 text-xs"
            />
          </div>
          <div className="flex items-center justify-between border border-neutral-200 p-3 rounded">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={form.showBestsellers}
                onChange={(e) => setForm({ ...form, showBestsellers: e.target.checked })}
                className="accent-black"
              />
              Show Bestsellers Section
            </label>
            <input
              type="text"
              value={form.bestsellersTitle}
              onChange={(e) => setForm({ ...form, bestsellersTitle: e.target.value })}
              className="w-40 rounded border border-neutral-300 px-2 py-1 text-xs"
            />
          </div>
        </div>
      </div>
    </form>
  );
};

export const AdminNewsletterPage: React.FC = () => {
  const { db, toggleNewsletterSubscriber, deleteNewsletterSubscriber } = useStore();

  const handleExportCSV = () => {
    const rows = ['email,subscribedAt,active'].concat(
      db.newsletterSubscribers.map((n) => `${n.email},${n.subscribedAt},${n.active}`)
    );
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'thvizn-newsletter-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
            Audience
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
            Newsletter ({db.newsletterSubscribers.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 rounded border border-neutral-900 bg-white px-4 py-2 text-xs font-bold uppercase hover:bg-black hover:text-white w-fit"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
            <tr>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Subscribed On</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {db.newsletterSubscribers.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-neutral-500">
                  No newsletter subscribers yet.
                </td>
              </tr>
            ) : (
              db.newsletterSubscribers.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-3 px-4 font-semibold">{sub.email}</td>
                  <td className="py-3 px-4 text-neutral-500 tabular-nums">
                    {new Date(sub.subscribedAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleNewsletterSubscriber(sub.id)}
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        sub.active ? 'bg-black text-white' : 'bg-neutral-200 text-neutral-600'
                      }`}
                    >
                      {sub.active ? 'Subscribed' : 'Paused'}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => deleteNewsletterSubscriber(sub.id)}
                      aria-label={`Delete ${sub.email}`}
                      className="text-neutral-400 hover:text-[#FF2C2C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
