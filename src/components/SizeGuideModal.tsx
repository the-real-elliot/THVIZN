import React from 'react';
import { X } from 'lucide-react';

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  categoryType?: 'tops' | 'bottoms';
}

export const SizeGuideModal: React.FC<SizeGuideModalProps> = ({
  isOpen,
  onClose,
  categoryType = 'tops',
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="THVIZN Size Guide"
    >
      <div className="fixed inset-0 bg-black/75 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl border border-white/15 bg-[#070B13] p-6 sm:p-8 text-white shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.16em] text-[#FF4242] uppercase">
              Garment Measurements
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-white">
              {categoryType === 'bottoms'
                ? 'Bottoms & Cargos Size Chart'
                : 'Boxy & Oversized Tops Size Chart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#9FB0C8] hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[#94A2B7]">
          All measurements are flat garment specs in inches (±0.5 in tolerance). THVIZN tops feature
          dropped shoulders and generous chest volume. Pick your usual size for the boxy silhouette,
          or size down for a standard fit.
        </p>

        <div className="mt-5 overflow-x-auto">
          {categoryType === 'bottoms' ? (
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-white/25 text-white uppercase tracking-wider">
                  <th className="py-2.5 pr-4 font-semibold">Size</th>
                  <th className="py-2.5 px-4 font-semibold">Waist</th>
                  <th className="py-2.5 px-4 font-semibold">Outseam</th>
                  <th className="py-2.5 px-4 font-semibold">Thigh</th>
                  <th className="py-2.5 pl-4 font-semibold">Leg Opening</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-[#B7C4D8]">
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XS (28)</td><td className="py-2.5 px-4">28–29"</td><td className="py-2.5 px-4">41.0"</td><td className="py-2.5 px-4">13.0"</td><td className="py-2.5 pl-4">9.5"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">S (30)</td><td className="py-2.5 px-4">30–31"</td><td className="py-2.5 px-4">41.5"</td><td className="py-2.5 px-4">13.5"</td><td className="py-2.5 pl-4">9.8"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">M (32)</td><td className="py-2.5 px-4">32–33"</td><td className="py-2.5 px-4">42.0"</td><td className="py-2.5 px-4">14.0"</td><td className="py-2.5 pl-4">10.0"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">L (34)</td><td className="py-2.5 px-4">34–35"</td><td className="py-2.5 px-4">42.5"</td><td className="py-2.5 px-4">14.5"</td><td className="py-2.5 pl-4">10.4"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XL (36)</td><td className="py-2.5 px-4">36–37"</td><td className="py-2.5 px-4">43.0"</td><td className="py-2.5 px-4">15.0"</td><td className="py-2.5 pl-4">10.8"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XXL (38)</td><td className="py-2.5 px-4">38–39"</td><td className="py-2.5 px-4">43.5"</td><td className="py-2.5 px-4">15.5"</td><td className="py-2.5 pl-4">11.0"</td></tr>
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-white/25 text-white uppercase tracking-wider">
                  <th className="py-2.5 pr-4 font-semibold">Size</th>
                  <th className="py-2.5 px-4 font-semibold">Chest</th>
                  <th className="py-2.5 px-4 font-semibold">Length</th>
                  <th className="py-2.5 px-4 font-semibold">Shoulder</th>
                  <th className="py-2.5 pl-4 font-semibold">Sleeve</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 text-[#B7C4D8]">
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XS</td><td className="py-2.5 px-4">44.0"</td><td className="py-2.5 px-4">26.5"</td><td className="py-2.5 px-4">21.5"</td><td className="py-2.5 pl-4">8.8"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">S</td><td className="py-2.5 px-4">46.0"</td><td className="py-2.5 px-4">27.5"</td><td className="py-2.5 px-4">22.3"</td><td className="py-2.5 pl-4">9.2"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">M</td><td className="py-2.5 px-4">48.0"</td><td className="py-2.5 px-4">28.5"</td><td className="py-2.5 px-4">23.0"</td><td className="py-2.5 pl-4">9.5"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">L</td><td className="py-2.5 px-4">50.0"</td><td className="py-2.5 px-4">29.5"</td><td className="py-2.5 px-4">23.8"</td><td className="py-2.5 pl-4">9.8"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XL</td><td className="py-2.5 px-4">52.5"</td><td className="py-2.5 px-4">30.5"</td><td className="py-2.5 px-4">24.6"</td><td className="py-2.5 pl-4">10.2"</td></tr>
                <tr><td className="py-2.5 pr-4 font-semibold text-white">XXL</td><td className="py-2.5 px-4">55.0"</td><td className="py-2.5 px-4">31.5"</td><td className="py-2.5 px-4">25.5"</td><td className="py-2.5 pl-4">10.5"</td></tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
