import React, { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  CreditCard,
  RotateCcw,
  Package,
  PlusSquare,
  FolderTree,
  Layers,
  Boxes,
  TicketPercent,
  LayoutTemplate,
  Mail,
  Users,
  MessageSquare,
  Store,
  Truck,
  ShieldCheck,
  UserCog,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Logo } from '../../components/Logo';
import {
  getAdminSession,
  logoutAdminDemo,
  type AdminSession,
} from '../../services/authService';
import { AdminLogin } from './AdminLogin';
import { useStore } from '../../context/StoreContext';

interface NavGroup {
  section: string;
  items: { to: string; label: string; icon: React.ComponentType<{ className?: string }>; end?: boolean }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    section: 'OVERVIEW',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    section: 'SALES',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/returns', label: 'Returns & Refunds', icon: RotateCcw },
    ],
  },
  {
    section: 'CATALOGUE',
    items: [
      { to: '/admin/products', label: 'All Products', icon: Package, end: true },
      { to: '/admin/products/new', label: 'Add Product', icon: PlusSquare },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/collections', label: 'Collections', icon: Layers },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    section: 'MARKETING',
    items: [
      { to: '/admin/coupons', label: 'Coupons & Vouchers', icon: TicketPercent },
      { to: '/admin/cms', label: 'Banners & Homepage', icon: LayoutTemplate },
      { to: '/admin/newsletter', label: 'Newsletter', icon: Mail },
    ],
  },
  {
    section: 'CUSTOMERS',
    items: [{ to: '/admin/customers', label: 'All Customers', icon: Users }],
  },
  {
    section: 'CUSTOMER SERVICE',
    items: [{ to: '/admin/tickets', label: 'Support Tickets', icon: MessageSquare }],
  },
  {
    section: 'SETTINGS',
    items: [
      { to: '/admin/settings/store', label: 'Store Settings', icon: Store },
      { to: '/admin/settings/shipping', label: 'Shipping Settings', icon: Truck },
      { to: '/admin/settings/payments', label: 'Payment Settings', icon: ShieldCheck },
      { to: '/admin/settings/profile', label: 'Admin Profile', icon: UserCog },
    ],
  },
];

export const AdminLayout: React.FC = () => {
  const [session, setSession] = useState<AdminSession | null>(() => getAdminSession());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const { db } = useStore();
  const navigate = useNavigate();

  const lowStockCount = useMemo(
    () => db.variants.filter((v) => v.stock <= v.lowStockThreshold).length,
    [db.variants]
  );
  const openTicketsCount = useMemo(
    () => db.supportTickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length,
    [db.supportTickets]
  );
  const pendingOrdersCount = useMemo(
    () => db.orders.filter((o) => o.status === 'Pending').length,
    [db.orders]
  );

  const searchHits = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const orderHits = db.orders
      .filter((o) => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q))
      .slice(0, 3)
      .map((o) => ({ label: `Order ${o.id} — ${o.customerName}`, to: `/admin/orders/${o.id}` }));
    const prodHits = db.products
      .filter((p) => p.name.toLowerCase().includes(q) || p.skuPrefix.toLowerCase().includes(q))
      .slice(0, 3)
      .map((p) => ({ label: `Product: ${p.name}`, to: `/admin/products/${p.id}/edit` }));
    return [...orderHits, ...prodHits];
  }, [globalSearch, db.orders, db.products]);

  if (!session) {
    return <AdminLogin onSuccess={(s) => setSession(s)} />;
  }

  const handleLogout = () => {
    logoutAdminDemo();
    setSession(null);
    navigate('/admin');
  };

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="space-y-5 py-4 px-3">
      {NAV_GROUPS.map((group) => (
        <div key={group.section}>
          {!sidebarCollapsed && (
            <p className="mb-1.5 px-2.5 text-[10px] font-bold tracking-[0.14em] text-neutral-400 uppercase">
              {group.section}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={item.label}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-[#0E0E0E] text-white'
                          : 'text-neutral-700 hover:bg-neutral-100 hover:text-black'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-neutral-950 flex">
      {/* Desktop Fixed/Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-neutral-200 bg-white transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-3.5">
          {!sidebarCollapsed && (
            <Link to="/admin" className="flex items-center gap-2">
              <Logo className="h-8" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100 hover:text-black mx-auto lg:mx-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNavContent()}</div>

        <div className="border-t border-neutral-200 p-3 space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>View Storefront</span>}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#FF2C2C] hover:bg-red-50"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded bg-neutral-100 px-2 py-0.5 text-[10px] font-bold tracking-wider text-neutral-800 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF2C2C]" />
              Demo Mode
            </span>

            {/* Global Search */}
            <div className="relative max-w-sm flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search orders, products, SKUs..."
                aria-label="Search admin"
                className="w-full rounded-md border border-neutral-200 bg-[#FAF9F6] py-1.5 pr-3 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:bg-white focus:outline-none"
              />
              {searchHits.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 rounded-md border border-neutral-200 bg-white shadow-lg py-1 z-40">
                  {searchHits.map((hit) => (
                    <Link
                      key={hit.to}
                      to={hit.to}
                      onClick={() => setGlobalSearch('')}
                      className="block px-3 py-2 text-xs text-neutral-800 hover:bg-neutral-100"
                    >
                      {hit.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-md border border-neutral-200 hover:bg-neutral-50"
              >
                <Bell className="h-4 w-4 text-neutral-700" />
                {lowStockCount + openTicketsCount + pendingOrdersCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF2C2C]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-md border border-neutral-200 bg-white shadow-xl p-3 z-40 text-xs space-y-2">
                  <p className="font-bold uppercase tracking-wider text-neutral-900 text-[11px]">
                    Store Alerts
                  </p>
                  <Link
                    to="/admin/orders"
                    onClick={() => setNotifOpen(false)}
                    className="block rounded p-2 hover:bg-neutral-50 border border-neutral-100"
                  >
                    <strong className="text-black">{pendingOrdersCount}</strong> pending orders need
                    confirmation
                  </Link>
                  <Link
                    to="/admin/inventory"
                    onClick={() => setNotifOpen(false)}
                    className="block rounded p-2 hover:bg-neutral-50 border border-neutral-100"
                  >
                    <strong className="text-[#FF2C2C]">{lowStockCount}</strong> variants at or below
                    low-stock threshold
                  </Link>
                  <Link
                    to="/admin/tickets"
                    onClick={() => setNotifOpen(false)}
                    className="block rounded p-2 hover:bg-neutral-50 border border-neutral-100"
                  >
                    <strong className="text-black">{openTicketsCount}</strong> active client support
                    tickets
                  </Link>
                </div>
              )}
            </div>

            {/* Admin Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-md border border-neutral-200 px-2.5 py-1.5 text-xs hover:bg-neutral-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0E0E0E] text-[10px] font-bold text-white uppercase">
                  {db.adminProfile.username.slice(0, 2)}
                </span>
                <span className="hidden sm:inline font-medium text-neutral-900">
                  {db.adminProfile.displayName}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-md border border-neutral-200 bg-white shadow-xl py-1.5 z-40 text-xs">
                  <div className="border-b border-neutral-100 px-3 py-2">
                    <p className="font-semibold text-neutral-950">{db.adminProfile.displayName}</p>
                    <p className="text-[11px] text-neutral-500">{db.adminProfile.email}</p>
                  </div>
                  <Link
                    to="/admin/settings/profile"
                    onClick={() => setProfileOpen(false)}
                    className="block px-3 py-2 hover:bg-neutral-50"
                  >
                    Admin Profile
                  </Link>
                  <Link
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="block px-3 py-2 hover:bg-neutral-50"
                  >
                    View Live Storefront
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-[#FF2C2C] hover:bg-red-50 font-medium"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main View Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 flex h-full w-72 flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5">
              <Logo className="h-8" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1 text-neutral-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavContent(() => setMobileMenuOpen(false))}
            </div>
            <div className="border-t border-neutral-200 p-3 flex items-center justify-between">
              <Link to="/" className="text-xs font-medium text-neutral-700 hover:underline">
                Storefront
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs font-semibold text-[#FF2C2C]"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
