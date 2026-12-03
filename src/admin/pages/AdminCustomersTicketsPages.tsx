import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Send, MessageSquare, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatINR } from '../../utils/format';
import type { CustomerRecord, TicketPriority, TicketStatus } from '../../db/types';

export const AdminCustomersPage: React.FC = () => {
  const { db, updateCustomerStatus, updateCustomerNotes } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.customers
      .map((c) => {
        const orders = db.orders.filter((o) => o.customerId === c.id);
        const totalSpend = orders
          .filter((o) => o.status !== 'Cancelled' && o.status !== 'Refunded')
          .reduce((sum, o) => sum + o.totalAmount, 0);
        const lastOrder = orders[0];
        return { customer: c, orders, totalSpend, lastOrder };
      })
      .filter(({ customer }) => {
        if (statusFilter !== 'all' && customer.status !== statusFilter) return false;
        if (q) {
          const hay = `${customer.name} ${customer.email} ${customer.phone}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [db.customers, db.orders, search, statusFilter]);

  const activeCustomer = enriched.find((e) => e.customer.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          CRM Directory
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
          All Customers ({db.customers.length})
        </h1>
      </div>

      <div className="flex flex-wrap gap-3 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full rounded border border-neutral-300 py-2 pr-3 pl-8 text-xs focus:border-black focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded border border-neutral-300 bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="VIP">VIP</option>
          <option value="Blocked">Blocked</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-neutral-200 bg-[#FAF9F6] text-[10.5px] font-bold uppercase text-neutral-600">
            <tr>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Registered</th>
              <th className="py-3 px-4">Orders</th>
              <th className="py-3 px-4">Total Spend</th>
              <th className="py-3 px-4">Last Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Profile</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {enriched.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-neutral-500">
                  No customers found.
                </td>
              </tr>
            ) : (
              enriched.map(({ customer, orders, totalSpend, lastOrder }) => (
                <tr key={customer.id} className="hover:bg-[#FAF9F6]">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-neutral-950">{customer.name}</p>
                    <p className="text-[11px] text-neutral-500">{customer.email}</p>
                  </td>
                  <td className="py-3 px-4 tabular-nums text-neutral-700">{customer.phone}</td>
                  <td className="py-3 px-4 tabular-nums text-neutral-500">
                    {new Date(customer.registeredAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3 px-4 font-semibold tabular-nums">{orders.length}</td>
                  <td className="py-3 px-4 font-bold tabular-nums">{formatINR(totalSpend)}</td>
                  <td className="py-3 px-4 font-mono text-[11px]">
                    {lastOrder ? lastOrder.id : '—'}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        customer.status === 'VIP'
                          ? 'bg-black text-white'
                          : customer.status === 'Blocked'
                          ? 'bg-[#FF2C2C] text-white'
                          : 'bg-neutral-100 text-neutral-800'
                      }`}
                    >
                      {customer.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedId(customer.id)}
                      className="rounded border border-neutral-300 px-2.5 py-1 text-[11px] font-semibold hover:border-black hover:bg-black hover:text-white"
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Customer Profile Drawer */}
      {activeCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSelectedId(null)} />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl overflow-y-auto p-6 space-y-5 text-xs">
            <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black text-white font-bold">
                  <User className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">{activeCustomer.customer.name}</h2>
                  <p className="text-neutral-500">{activeCustomer.customer.email}</p>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedId(null)} className="p-1">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-semibold uppercase text-neutral-600">Account Status</span>
              <select
                value={activeCustomer.customer.status}
                onChange={(e) =>
                  updateCustomerStatus(
                    activeCustomer.customer.id,
                    e.target.value as CustomerRecord['status']
                  )
                }
                className="rounded border border-neutral-300 px-2.5 py-1 font-semibold"
              >
                <option value="Active">Active</option>
                <option value="VIP">VIP</option>
                <option value="Blocked">Blocked</option>
              </select>
            </div>

            <div>
              <h3 className="font-bold uppercase text-neutral-700 mb-2">Saved Addresses</h3>
              {activeCustomer.customer.addresses.map((addr, idx) => (
                <div key={idx} className="rounded border border-neutral-200 bg-[#FAF9F6] p-3 mb-2">
                  <p>{addr.line1}</p>
                  <p>
                    {addr.city}, {addr.state} {addr.pincode} ({addr.country})
                  </p>
                </div>
              ))}
            </div>

            <div>
              <h3 className="font-bold uppercase text-neutral-700 mb-2">
                Order &amp; Payment History ({activeCustomer.orders.length})
              </h3>
              <div className="divide-y divide-neutral-100 border border-neutral-200 rounded">
                {activeCustomer.orders.map((o) => (
                  <Link
                    key={o.id}
                    to={`/admin/orders/${o.id}`}
                    onClick={() => setSelectedId(null)}
                    className="flex items-center justify-between p-3 hover:bg-neutral-50"
                  >
                    <div>
                      <p className="font-mono font-bold">{o.id}</p>
                      <p className="text-neutral-500">
                        {o.status} · Pay: {o.paymentStatus}
                      </p>
                    </div>
                    <span className="font-bold tabular-nums">{formatINR(o.totalAmount)}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold uppercase text-neutral-700 mb-2">
                Support Conversations
              </h3>
              {db.supportTickets
                .filter(
                  (t) =>
                    t.customerId === activeCustomer.customer.id ||
                    t.customerEmail.toLowerCase() === activeCustomer.customer.email.toLowerCase()
                )
                .map((t) => (
                  <div key={t.id} className="rounded border border-neutral-200 p-2.5 mb-2">
                    <p className="font-semibold">
                      {t.id}: {t.subject}
                    </p>
                    <p className="text-neutral-500">
                      {t.category} · {t.status}
                    </p>
                  </div>
                ))}
            </div>

            <div>
              <label className="block font-bold uppercase text-neutral-700 mb-1">
                Internal Staff Notes
              </label>
              <textarea
                rows={3}
                value={activeCustomer.customer.notes ?? ''}
                onChange={(e) => updateCustomerNotes(activeCustomer.customer.id, e.target.value)}
                placeholder="Sizing preferences, VIP instructions..."
                className="w-full rounded border border-neutral-300 p-2.5 text-xs"
              />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export const AdminTicketsPage: React.FC = () => {
  const { db, replySupportTicket, updateSupportTicketMeta } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string>(db.supportTickets[0]?.id ?? '');
  const [replyBody, setReplyBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.supportTickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.id} ${t.subject} ${t.customerName} ${t.customerEmail} ${
          t.orderId ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.supportTickets, search, statusFilter]);

  const activeTicket =
    db.supportTickets.find((t) => t.id === selectedId) ?? filtered[0] ?? null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyBody.trim()) return;
    replySupportTicket(
      activeTicket.id,
      replyBody,
      isInternalNote ? 'internal_note' : 'admin',
      db.adminProfile.displayName
    );
    setReplyBody('');
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10.5px] font-bold tracking-[0.16em] text-[#FF2C2C] uppercase">
          Client Support Desk
        </p>
        <h1 className="mt-0.5 text-2xl font-bold text-neutral-950">
          Support Tickets ({db.supportTickets.length})
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Ticket List Column */}
        <div className="lg:col-span-5 rounded-lg border border-neutral-200 bg-white overflow-hidden">
          <div className="border-b border-neutral-200 p-3 space-y-2.5 bg-[#FAF9F6]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tickets..."
                className="w-full rounded border border-neutral-300 bg-white py-1.5 pr-2.5 pl-8 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded border border-neutral-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Statuses</option>
              {['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-neutral-100 max-h-[560px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="p-8 text-center text-xs text-neutral-500">No matching tickets.</p>
            ) : (
              filtered.map((t) => {
                const isActive = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full p-3.5 text-left transition-colors ${
                      isActive ? 'bg-[#FAF9F6] border-l-2 border-l-[#FF2C2C]' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-bold text-neutral-900">{t.id}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                          t.priority === 'Urgent' || t.priority === 'High'
                            ? 'bg-red-50 text-[#FF2C2C]'
                            : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {t.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-neutral-950 line-clamp-1">
                      {t.subject}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-neutral-500">
                      <span>{t.customerName}</span>
                      <span>{t.status}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation Thread Column */}
        <div className="lg:col-span-7 rounded-lg border border-neutral-200 bg-white flex flex-col min-h-[560px]">
          {!activeTicket ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center text-xs text-neutral-500">
              <MessageSquare className="h-8 w-8 text-neutral-300 mb-2" />
              Select a support ticket to inspect conversation history.
            </div>
          ) : (
            <>
              <div className="border-b border-neutral-200 p-4 sm:p-5 space-y-3 bg-[#FAF9F6]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10.5px] font-mono font-bold text-[#FF2C2C]">
                      {activeTicket.id} · {activeTicket.category}
                    </p>
                    <h2 className="mt-0.5 text-base font-bold text-neutral-950">
                      {activeTicket.subject}
                    </h2>
                    <p className="text-xs text-neutral-600">
                      {activeTicket.customerName} ({activeTicket.customerEmail})
                      {activeTicket.orderId && (
                        <>
                          {' '}
                          · Order{' '}
                          <Link
                            to={`/admin/orders/${activeTicket.orderId}`}
                            className="font-mono font-bold underline"
                          >
                            {activeTicket.orderId}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <select
                      value={activeTicket.priority}
                      onChange={(e) =>
                        updateSupportTicketMeta(activeTicket.id, {
                          priority: e.target.value as TicketPriority,
                        })
                      }
                      className="rounded border border-neutral-300 bg-white px-2.5 py-1.5 font-semibold"
                    >
                      {['Low', 'Normal', 'High', 'Urgent'].map((pr) => (
                        <option key={pr} value={pr}>
                          Priority: {pr}
                        </option>
                      ))}
                    </select>
                    <select
                      value={activeTicket.status}
                      onChange={(e) =>
                        updateSupportTicketMeta(activeTicket.id, {
                          status: e.target.value as TicketStatus,
                        })
                      }
                      className="rounded border border-neutral-300 bg-white px-2.5 py-1.5 font-semibold"
                    >
                      {['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed'].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-5 space-y-3.5 max-h-[340px]">
                {activeTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-3.5 text-xs ${
                      m.senderType === 'internal_note'
                        ? 'border border-amber-300 bg-amber-50 text-neutral-900'
                        : m.senderType === 'admin'
                        ? 'bg-[#0E0E0E] text-white ml-6'
                        : 'border border-neutral-200 bg-[#FAF9F6] text-neutral-900 mr-6'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[10.5px] opacity-75">
                      <span className="font-bold uppercase tracking-wider">{m.senderName}</span>
                      <span className="tabular-nums">
                        {new Date(m.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="leading-relaxed whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>

              {/* Reply Box */}
              <form onSubmit={handleSend} className="border-t border-neutral-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 font-medium text-neutral-700">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="accent-black"
                    />
                    Internal Staff Note (hidden from customer)
                  </label>
                  {activeTicket.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSupportTicketMeta(activeTicket.id, { status: 'Resolved' })
                      }
                      className="text-xs font-semibold underline hover:text-black"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    required
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={
                      isInternalNote ? 'Write internal staff note...' : 'Reply to customer...'
                    }
                    className="flex-1 rounded border border-neutral-300 px-3 py-2 text-xs focus:border-black focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded bg-[#0E0E0E] px-4 py-2 text-xs font-bold uppercase text-white hover:bg-neutral-800 shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
