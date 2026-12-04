import { SylvaHero as ThreeUISylvaHero } from '@designcodeio/threeui/components/SylvaHero';
import { SylvaLivingWorldScene } from '@designcodeio/threeui/components/SylvaLivingWorldScene';
import { LiquidMetalButton } from '@designcodeio/threeui/components/LiquidMetalButton';
import { ArrowDown } from 'lucide-react';

const FONT_STACKS = {
  newsreader: '"Newsreader", Georgia, "Times New Roman", serif',
  lexend: '"Lexend", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  'instrument-serif': '"Instrument Serif", Georgia, serif',
  geist: '"Geist", system-ui, -apple-system, sans-serif',
};

export { ThreeUISylvaHero };

export default function SylvaHero({
  variant = 'living-green',
  headingFont = 'newsreader',
  bodyFont = 'lexend',
  headingWeight = '300',
  bodyWeight = '300',
  primaryColor = '#ffffff',
  headingSize = 63,
  bodySize = 16.5,
  headingLetterSpacing = -0.006,
  isRegister = false,
  onToggleAuthMode,
  onStartPracticing,
  onExploreJourney,
  children,
}) {
  const headingFamily = FONT_STACKS[headingFont] || FONT_STACKS.newsreader;
  const bodyFamily = FONT_STACKS[bodyFont] || FONT_STACKS.lexend;

  return (
    <section
      data-variant={variant}
      className="relative min-h-[92vh] w-full overflow-hidden bg-[#4A4D44] text-[#FFFFFF] flex flex-col justify-between"
      style={{
        fontFamily: bodyFamily,
        fontWeight: bodyWeight,
        color: primaryColor,
      }}
    >
      {/* Verified ThreeUI Sylva Living World WebGL Scene (moss root, ferns, pale flowers, pollen, butterfly) */}
      <div className="absolute inset-0 z-0">
        <SylvaLivingWorldScene
          variant={variant}
          className="h-full w-full"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        />
      </div>

      {/* Floor-of-light radial atmosphere + subtle editorial legibility scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(72% 44% at 50% 115%, rgba(238, 243, 231, 0.36) 0%, rgba(238, 243, 231, 0.14) 44%, rgba(238, 243, 231, 0) 82%), linear-gradient(90deg, rgba(23, 35, 25, 0.56) 0%, rgba(23, 35, 25, 0.24) 52%, rgba(23, 35, 25, 0.18) 100%)',
        }}
      />

      {/* Subtle architectural column hairlines inspired by Sylva */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] mx-auto max-w-[1200px] hidden lg:block"
      >
        <div className="absolute top-0 bottom-0 left-[32%] w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />
        <div className="absolute top-0 bottom-0 left-[66%] w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />
      </div>

      {/* Floating Nature-Glass Top Dock */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-5 py-6 sm:px-8">
        <div className="flex items-center gap-3">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF1E7] text-[#173D2B]"
            aria-hidden="true"
          >
            <svg viewBox="0 0 22 24" className="h-4 w-4 fill-current">
              <path d="M11 1.3c-2.1 0-3.95 1.2-4.75 2.95C3.95 4.55 2.3 6.25 2.3 8.35c0 2.3 1.9 4.2 4.3 4.2h8.8c2.4 0 4.3-1.9 4.3-4.2 0-2.1-1.65-3.8-4-4.1C14.95 2.5 13.1 1.3 11 1.3Z" />
              <path d="M9.6 12.55h2.8v4.2c1.35.3 2.45 1.15 3.15 2.4-1.35.4-2.4.15-3.15-.4v4.15H9.6v-4.15c-.75.55-1.8.8-3.15.4.7-1.25 1.8-2.1 3.15-2.4v-4.2Z" />
            </svg>
          </span>
          <div>
            <span className="text-base font-normal tracking-[-0.01em] text-[#FFFFFF]">
              HireReady
            </span>
            <span className="ml-2.5 hidden sm:inline-block text-[10px] uppercase tracking-[0.2em] text-[#FFFFFF]/65">
              Living Green Edition
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-1 rounded-2xl border border-white/15 bg-[#1F251C]/75 p-1.5">
          <button
            type="button"
            onClick={onExploreJourney}
            className="rounded-xl px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF]/80 hover:bg-white/10 hover:text-[#FFFFFF] transition-colors cursor-pointer"
          >
            Placement Journey
          </button>
          <button
            type="button"
            onClick={onStartPracticing}
            className="rounded-xl px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF]/80 hover:bg-white/10 hover:text-[#FFFFFF] transition-colors cursor-pointer"
          >
            Access Portal
          </button>
        </nav>

        <button
          type="button"
          onClick={onToggleAuthMode}
          className="btn-liquid-glass px-5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#FFFFFF] cursor-pointer"
        >
          {isRegister ? 'Sign In' : 'Create Account'}
        </button>
      </header>

      {/* Main Hero Editorial Composition */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-7 animate-page-enter">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#173D2B]/45 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#F8F8F2]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B9CBAA]" aria-hidden="true" />
              <span>Campus Placement Simulation</span>
            </div>

            <h1
              className="text-[#FFFFFF]"
              style={{
                fontFamily: headingFamily,
                fontWeight: headingWeight,
                fontSize: `clamp(38px, 4.4vw, ${headingSize}px)`,
                lineHeight: 1.03,
                letterSpacing: `${headingLetterSpacing}em`,
              }}
            >
              Your future begins with preparation.
            </h1>

            <p
              className="max-w-xl text-[#FFFFFF]/80 leading-relaxed"
              style={{
                fontFamily: bodyFamily,
                fontWeight: bodyWeight,
                fontSize: `clamp(15px, 1.2vw, ${bodySize}px)`,
              }}
            >
              Experience realistic placement drives. Practice your skills. Build
              confidence. Prepare for the opportunity ahead.
            </p>

            {/* Original ThreeUI Liquid-Metal Primary CTA + Glass Secondary CTA */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div
                className="relative inline-flex items-center justify-center rounded-full overflow-hidden border border-white/25 shadow-[0_14px_34px_-12px_rgba(10,18,12,0.7)]"
                style={{ width: '234px', height: '52px' }}
              >
                <LiquidMetalButton
                  variant="pill"
                  text="Start Practicing"
                  embedded
                  onClick={onStartPracticing}
                />
              </div>

              <button
                type="button"
                onClick={onExploreJourney}
                className="btn-liquid-glass inline-flex h-[52px] items-center gap-2.5 px-6 text-sm font-normal text-[#FFFFFF] cursor-pointer"
              >
                <span>Explore Placement Journey</span>
                <ArrowDown className="h-4 w-4 text-[#B9CBAA]" />
              </button>
            </div>

            {/* Subtle Stats Strip */}
            <div className="grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-6">
              <div>
                <p className="font-mono-num text-lg font-medium text-[#FFFFFF]">03</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#FFFFFF]/65">
                  Drive Stages
                </p>
              </div>
              <div>
                <p className="font-mono-num text-lg font-medium text-[#FFFFFF]">Live</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#FFFFFF]/65">
                  Voice &amp; Rubric
                </p>
              </div>
              <div>
                <p className="font-mono-num text-lg font-medium text-[#FFFFFF]">PDF</p>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[#FFFFFF]/65">
                  Readiness Report
                </p>
              </div>
            </div>
          </div>

          {/* Right Slot for Clean Translucent Portal or Contextual Preview */}
          {children && <div className="lg:col-span-5">{children}</div>}
        </div>
      </div>

      {/* Bottom Watermark & Scroll Cue */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1200px] items-center justify-between border-t border-white/12 px-5 py-4 sm:px-8">
        <span className="text-[11px] uppercase tracking-[0.2em] text-[#FFFFFF]/60">
          HireReady • Aptitude • Technical • HR
        </span>

        <button
          type="button"
          onClick={onExploreJourney}
          className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#FFFFFF]/70 hover:text-[#FFFFFF] transition-colors cursor-pointer"
        >
          <span>Discover</span>
          <span className="relative h-5 w-px overflow-hidden bg-white/25">
            <span className="animate-trickle absolute inset-x-0 top-0 h-2.5 bg-white/85" />
          </span>
        </button>
      </div>
    </section>
  );
}
