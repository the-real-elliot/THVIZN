import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Flame, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/format';

export interface BuyerLeaderboardEntry {
  key: string;
  name: string;
  city: string;
  totalPieces: number;
  orderCount: number;
  totalSpend: number;
  latestProduct: string;
  latestTimestamp: number;
}

interface LiveBuyerLeaderboardProps {
  className?: string;
  variant?: 'hero-desktop' | 'hero-mobile';
}

function formatRelativeTime(ts: number, nowTs: number): string {
  const diffSec = Math.max(0, Math.floor((nowTs - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function formatBuyerHandle(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Collector';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]?.toUpperCase() ?? ''}.`;
}

export const LiveBuyerLeaderboard: React.FC<LiveBuyerLeaderboardProps> = ({
  className = '',
  variant = 'hero-desktop',
}) => {
  const { db } = useStore();
  const [expanded, setExpanded] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [highlightedKey, setHighlightedKey] = useState<string | null>(null);
  const prevOrderCountRef = useRef<number>(db.orders.length);

  // Periodic tick updates relative purchase timestamps cleanly outside render
  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const leaderboard = useMemo<BuyerLeaderboardEntry[]>(() => {
    const byBuyer = new Map<string, BuyerLeaderboardEntry>();

    for (const order of db.orders) {
      if (
        order.status === 'Cancelled' ||
        order.status === 'Returned' ||
        order.status === 'Refunded'
      ) {
        continue;
      }

      const emailKey = (order.customerEmail || order.customerId || order.customerName)
        .trim()
        .toLowerCase();
      const pieces = order.items.reduce((sum, item) => sum + item.quantity, 0);
      const parsedTs = new Date(order.createdAt).getTime();
      const ts = Number.isFinite(parsedTs) ? parsedTs : nowTs;
      const topItemName = order.items[0]?.name ?? 'THVIZN Piece';

      const existing = byBuyer.get(emailKey);
      if (!existing) {
        byBuyer.set(emailKey, {
          key: emailKey,
          name: order.customerName || 'THVIZN Buyer',
          city: order.shippingAddress?.city || 'India',
          totalPieces: pieces,
          orderCount: 1,
          totalSpend: order.totalAmount,
          latestProduct: topItemName,
          latestTimestamp: ts,
        });
      } else {
        existing.totalPieces += pieces;
        existing.orderCount += 1;
        existing.totalSpend += order.totalAmount;
        if (ts >= existing.latestTimestamp) {
          existing.latestTimestamp = ts;
          existing.latestProduct = topItemName;
          existing.name = order.customerName || existing.name;
          existing.city = order.shippingAddress?.city || existing.city;
        }
      }
    }

    return Array.from(byBuyer.values()).sort((a, b) => {
      if (b.totalPieces !== a.totalPieces) return b.totalPieces - a.totalPieces;
      if (b.totalSpend !== a.totalSpend) return b.totalSpend - a.totalSpend;
      return b.latestTimestamp - a.latestTimestamp;
    });
  }, [db.orders, nowTs]);

  useEffect(() => {
    if (db.orders.length > prevOrderCountRef.current) {
      const latestOrder = db.orders[0];
      if (latestOrder) {
        const key = (
          latestOrder.customerEmail ||
          latestOrder.customerId ||
          latestOrder.customerName
        )
          .trim()
          .toLowerCase();
        const raf = window.requestAnimationFrame(() => {
          setHighlightedKey(key);
          setNowTs(Date.now());
        });
        const timer = window.setTimeout(() => setHighlightedKey(null), 4000);
        prevOrderCountRef.current = db.orders.length;
        return () => {
          window.cancelAnimationFrame(raf);
          window.clearTimeout(timer);
        };
      }
    }
    prevOrderCountRef.current = db.orders.length;
  }, [db.orders]);

  const totalPiecesClaimed = useMemo(
    () => leaderboard.reduce((sum, entry) => sum + entry.totalPieces, 0),
    [leaderboard]
  );

  const visibleEntries = expanded ? leaderboard.slice(0, 7) : leaderboard.slice(0, 5);
  const leader = leaderboard[0];

  if (variant === 'hero-mobile') {
    return (
      <div
        className={`w-full border border-white/15 bg-[#070B13]/90 text-white backdrop-blur-md ${className}`}
        data-testid="live-leaderboard-mobile"
      >
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left press-feedback"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1.5 border border-[#FF2C2C]/40 bg-[#FF2C2C]/15 px-1.5 py-0.5 text-[9.5px] font-bold tracking-[0.14em] text-[#FF5E5E] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF2C2C] animate-pulse" />
              LIVE
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold tracking-[0.06em] text-white uppercase">
                Top Buyer: {leader ? formatBuyerHandle(leader.name) : '—'}
              </p>
              <p className="truncate text-[10px] text-[#96A3B6] tabular-nums">
                {leader ? `${leader.totalPieces} pcs · ${formatINR(leader.totalSpend)}` : '0 orders'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold tracking-wider text-[#B6C3D6] uppercase">
            <span>Rankings</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180 text-white' : ''
              }`}
            />
          </div>
        </button>

        {expanded && (
          <div className="border-t border-white/10 px-3.5 pb-3 pt-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] tracking-[0.12em] text-[#8392A7] uppercase tabular-nums">
              <span>Most Pieces Claimed</span>
              <span>{totalPiecesClaimed} Total Pcs</span>
            </div>
            <ul className="space-y-1.5">
              {leaderboard.slice(0, 6).map((entry, idx) => (
                <li
                  key={entry.key}
                  className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-xs ${
                    highlightedKey === entry.key
                      ? 'border-[#FF2C2C]/60 bg-[#FF2C2C]/10'
                      : 'border-white/8 bg-white/[0.02]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`font-mono text-[10px] font-bold tabular-nums w-5 ${
                        idx === 0 ? 'text-[#FF2C2C]' : 'text-[#8392A7]'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-semibold text-white">
                        {formatBuyerHandle(entry.name)}
                      </p>
                      <p className="truncate text-[10px] text-[#7E8CA1]">
                        {entry.city} · {entry.latestProduct}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-[11px] font-bold text-white">
                      {entry.totalPieces} {entry.totalPieces === 1 ? 'PC' : 'PCS'}
                    </p>
                    <p className="text-[10px] text-[#94A2B7]">{formatINR(entry.totalSpend)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link
              to="/shop"
              className="mt-1 flex min-h-[40px] items-center justify-center gap-1.5 border border-white/15 bg-white/[0.04] text-[10.5px] font-semibold tracking-[0.14em] text-white uppercase hover:border-white/35"
            >
              Claim Drop Pieces <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <aside
      aria-label="Live Top Buyers Leaderboard"
      data-testid="live-leaderboard-desktop"
      className={`w-[276px] xl:w-[296px] border border-white/15 bg-[#070B13]/82 p-3.5 text-white backdrop-blur-md shadow-[0_24px_48px_rgba(0,0,0,0.55)] ${className}`}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#FF2C2C] opacity-75 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF2C2C]" />
          </span>
          <span className="text-[10px] font-bold tracking-[0.16em] text-white uppercase">
            Live Drop Leaders
          </span>
        </div>
        <span className="font-mono text-[10px] text-[#8E9DB2] tabular-nums">
          {totalPiecesClaimed} PCS
        </span>
      </div>

      <div className="mt-2 flex items-center justify-between text-[9.5px] tracking-[0.12em] text-[#78879D] uppercase">
        <span>Buyer</span>
        <span>Bought</span>
      </div>

      <ul className="mt-1.5 space-y-1.5">
        {visibleEntries.map((entry, index) => {
          const isTop = index === 0;
          const isHot = highlightedKey === entry.key;

          return (
            <li
              key={entry.key}
              className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 transition-colors duration-200 ${
                isHot
                  ? 'border-[#FF2C2C]/70 bg-[#FF2C2C]/14'
                  : isTop
                  ? 'border-white/18 bg-white/[0.05]'
                  : 'border-white/8 bg-white/[0.02] hover:border-white/18'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center font-mono text-[10px] font-bold tabular-nums ${
                    isTop
                      ? 'bg-[#FF2C2C] text-white'
                      : 'border border-white/15 bg-black/40 text-[#9FB0C8]'
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-[11px] font-semibold text-white">
                      {formatBuyerHandle(entry.name)}
                    </p>
                    {isTop && <Flame className="h-3 w-3 shrink-0 text-[#FF2C2C]" aria-hidden="true" />}
                  </div>
                  <p className="truncate text-[9.5px] text-[#7F8EA3]">
                    {entry.city} · {formatRelativeTime(entry.latestTimestamp, nowTs)}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right tabular-nums">
                <p className="text-[11px] font-bold text-[#F4F7FA]">
                  {entry.totalPieces} {entry.totalPieces === 1 ? 'pc' : 'pcs'}
                </p>
                <p className="font-mono text-[9.5px] text-[#95A4BA]">{formatINR(entry.totalSpend)}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2">
        {leaderboard.length > 5 ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-[10px] font-semibold tracking-[0.12em] text-[#9FB0C8] uppercase hover:text-white transition-colors"
          >
            {expanded ? 'Show Top 5' : `View All (${leaderboard.length})`}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[10px] text-[#8190A6]">
            <Package className="h-3 w-3" /> Real-time
          </span>
        )}
        <Link
          to="/shop"
          className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-[0.12em] text-white uppercase hover:text-[#FF2C2C] transition-colors"
        >
          Shop Drop <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </aside>
  );
};
