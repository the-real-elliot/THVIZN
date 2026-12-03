import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Logo } from '../components/Logo';
import { FabricShaderCanvas } from '../components/webgl/FabricShaderCanvas';
import { SplitLineReveal } from '../components/motion/RevealMotion';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-[#05070B] text-[#F4F7FA]">
      {/* Dark Brand Identity Banner */}
      <section className="relative bg-[#05080F] text-white overflow-hidden border-b border-white/10">
        <FabricShaderCanvas />
        <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-12 items-center gap-8 px-4 sm:px-6 lg:px-10 py-14 lg:py-24">
          <div className="lg:col-span-7">
            <span className="inline-block border border-white/20 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-[#FF4242] uppercase">
              Brand Manifesto
            </span>
            <h1 className="mt-4 font-extended text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.08] uppercase">
              <SplitLineReveal text="PROPORTION, WEIGHT, AND CLARITY." />
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#A4B3C8]">
              THVIZN is an independent Indian streetwear label focused on physical substance —
              280 GSM combed jersey, structured 440 GSM French terry, and wide-leg utility cuts
              built for daily city rotation.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col items-start lg:items-end justify-center gap-4 border-t lg:border-t-0 lg:border-l border-white/10 pt-8 lg:pt-0 lg:pl-10">
            <Logo className="h-16 sm:h-20" />
            <span className="text-xs tracking-[0.14em] text-[#7D8CA3] uppercase">
              Lower Parel Studio · Mumbai
            </span>
          </div>
        </div>
      </section>

      {/* Dark Studio Split */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 aspect-[4/3] overflow-hidden border border-white/12 bg-[#090D16]">
            <img
              src="/images/editorial/brand-intro.webp"
              alt="THVIZN Garment Studio"
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          <div className="lg:col-span-6 lg:pl-8 space-y-6">
            <div>
              <h2 className="font-extended text-xl sm:text-2xl font-bold text-white uppercase">
                BUILT FROM TEXTILE UP
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#94A2B7]">
                Every THVIZN block starts with yarn weight and seam tension: dense 1.2-inch rib
                collars that stay flat, enzyme bio-washed panels, and wide boxy patterns graded
                across sizes XS through XXL.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div className="border border-white/10 bg-[#080C15] p-4">
                <p className="font-mono text-lg font-bold text-white tabular-nums">280 GSM</p>
                <p className="mt-0.5 text-xs text-[#7D8CA3]">Oversized Jersey Standard</p>
              </div>
              <div className="border border-white/10 bg-[#080C15] p-4">
                <p className="font-mono text-lg font-bold text-white tabular-nums">440 GSM</p>
                <p className="mt-0.5 text-xs text-[#7D8CA3]">Double-Lined French Terry</p>
              </div>
              <div className="border border-white/10 bg-[#080C15] p-4">
                <p className="font-mono text-lg font-bold text-white tabular-nums">04</p>
                <p className="mt-0.5 text-xs text-[#7D8CA3]">Seasonal Capsule Drops</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#060910] py-12 lg:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-extended text-lg sm:text-2xl font-bold text-white uppercase">
              EXPLORE DROP 04 SILHOUETTES
            </h2>
            <p className="mt-1.5 text-sm text-[#8E9EB3]">
              All garments available for pan-India express dispatch.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/shop"
              className="inline-flex min-h-[46px] items-center gap-2 bg-white px-6 py-3 text-xs font-bold tracking-[0.16em] text-[#05070B] uppercase hover:bg-[#DCE8F8] press-feedback"
            >
              Shop Catalogue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/collections"
              className="inline-flex min-h-[46px] items-center border border-white/25 px-6 py-3 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:border-white transition-colors"
            >
              View Drops
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
