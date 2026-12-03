import React, { useCallback, useEffect, useRef, useState } from 'react';

interface IntroLoaderProps {
  onComplete: () => void;
}

/**
 * Pure brand intro loader playing the supplied THVIZN video on seamless #000000 black
 * with zero extra overlays, fading cleanly out into the storefront upon completion.
 */
export const IntroLoader: React.FC<IntroLoaderProps> = ({ onComplete }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const [isExiting, setIsExiting] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsExiting(true);
    window.setTimeout(() => {
      onComplete();
    }, 520);
  }, [onComplete]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = true;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If autoplay is blocked by browser policy, transition smoothly after brief beat
          window.setTimeout(finishIntro, 900);
        });
      }
    }

    // Failsafe guarantee so the storefront is never locked behind the intro
    const maxTimer = window.setTimeout(finishIntro, 7200);

    return () => {
      window.clearTimeout(maxTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [finishIntro]);

  return (
    <div
      data-testid="intro-loader"
      className={`fixed inset-0 z-[120] flex items-center justify-center bg-black transition-opacity duration-500 ease-out ${
        isExiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      aria-label="THVIZN Intro"
    >
      <video
        ref={videoRef}
        src="/videos/thvizn-intro.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishIntro}
        onError={finishIntro}
        className="h-full w-full max-h-[86vh] max-w-[1160px] object-contain select-none"
      />

      <button
        type="button"
        onClick={finishIntro}
        aria-label="Skip intro"
        className="fixed bottom-6 right-6 sm:bottom-8 sm:right-10 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 px-3 py-2 text-[11px] font-semibold tracking-[0.26em] text-white/45 uppercase transition-colors hover:text-white focus:outline-none focus-visible:text-white"
      >
        Skip <span aria-hidden="true">→</span>
      </button>
    </div>
  );
};

export default IntroLoader;
