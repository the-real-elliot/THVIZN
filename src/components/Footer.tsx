import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { useUI } from '../context/UIContext';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { openPolicy } = useUI();
  const { db } = useStore();
  const activeCategories = db.categories.filter((c) => c.active);

  return (
    <footer className="bg-[#04060A] text-[#9EB0C9] border-t border-white/10">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Official Brand Logo + Summary */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center">
              <Link to="/" aria-label="THVIZN Home" className="inline-block">
                <Logo className="h-14 sm:h-16" />
              </Link>
            </div>
            <p className="max-w-xs text-xs sm:text-sm leading-relaxed text-[#7F8EA3]">
              Heavyweight streetwear cut from 280–440 GSM cotton jersey, brushed fleece, and
              ripstop outerwear.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-[11px] font-semibold tracking-[0.16em] uppercase text-[#B7C4D8]">
              <a
                href={db.settings.socialInstagram}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                INSTAGRAM
              </a>
              <span className="text-white/20">·</span>
              <a
                href={db.settings.socialTwitter}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                TWITTER
              </a>
              <span className="text-white/20">·</span>
              <a
                href={db.settings.socialYouTube}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white transition-colors"
              >
                YOUTUBE
              </a>
            </div>
          </div>

          {/* Shop Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-[11px] font-bold tracking-[0.16em] text-white uppercase">
              Shop
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8E9EB3]">
              <li>
                <Link to="/shop" className="hover:text-white transition-colors">
                  Shop All
                </Link>
              </li>
              <li>
                <Link to="/collections?c=new-season" className="hover:text-white transition-colors">
                  New Arrivals
                </Link>
              </li>
              {activeCategories.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/shop?category=${cat.slug}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Brand & Capsules */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-[11px] font-bold tracking-[0.16em] text-white uppercase">
              Drops &amp; Studio
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8E9EB3]">
              <li>
                <Link to="/collections" className="hover:text-white transition-colors">
                  All Collections
                </Link>
              </li>
              {db.collections
                .filter((c) => c.active)
                .slice(0, 3)
                .map((col) => (
                  <li key={col.id}>
                    <Link
                      to={`/collections?c=${col.slug}`}
                      className="hover:text-white transition-colors"
                    >
                      {col.title}
                    </Link>
                  </li>
                ))}
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About THVIZN
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-white transition-colors">
                  Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Support & Store Policies */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-[11px] font-bold tracking-[0.16em] text-white uppercase">
              Support
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#8E9EB3]">
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy('shipping')}
                  className="hover:text-white transition-colors text-left"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy('returns')}
                  className="hover:text-white transition-colors text-left"
                >
                  Returns &amp; Exchanges
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy('terms')}
                  className="hover:text-white transition-colors text-left"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openPolicy('privacy')}
                  className="hover:text-white transition-colors text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li className="pt-2 text-xs text-[#6B7990]">
                {db.settings.storeEmail}
                <br />
                {db.settings.storeAddress}
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-white/10 pt-6 text-[11px] tracking-[0.12em] uppercase text-[#6B7990]">
          <p>THVIZN © {new Date().getFullYear()} · ALL RIGHTS RESERVED.</p>
          <div className="flex items-center gap-4">
            <span>Razorpay · UPI · COD</span>
            <Link to="/admin" className="text-[#8E9EB3] hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
