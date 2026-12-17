import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE_URL } from '../shared/catalog';

interface HeroSectionProps {
  onBrowseCatalog: () => void;
  onInspectFlagship: () => void;
}

export function HeroSection({ onBrowseCatalog, onInspectFlagship }: HeroSectionProps) {
  return (
    <section id="top" className="border-b border-[#E4E4E0] bg-[#F8F8F6]">
      <div className="max-w-[1200px] mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-12">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#6B6B65] mb-4">
                Studio Collection · Kyoto &amp; Copenhagen
              </p>
              <h1
                className="font-display text-[clamp(2.35rem,3.8vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-[#141413] mb-5"
                style={{ textWrap: 'balance' }}
              >
                Architectural Objects Built for Daily Ritual
              </h1>
              <p className="text-[15px] leading-relaxed text-[#52524C] max-w-md mb-8">
                Small-batch anodized task lighting, reduction-fired Mashiko stoneware,
                and CNC-milled C360 brass tools designed to develop quiet patina across decades of studio use.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#143A2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143A2F]"
              >
                <span>Browse Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onInspectFlagship}
                className="text-sm font-medium text-[#141413] underline underline-offset-4 decoration-[#B5B5AE] hover:decoration-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Inspect Monolith Lamp
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full min-h-[260px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#E4E4E0] bg-[#ECEAE2]">
              <img
                src={HERO_IMAGE_URL}
                alt="Brushed anodized aluminum desk lamp and matte black stoneware carafe on a travertine plinth"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column studio guarantee strip below hero split */}
        <div className="mt-12 pt-8 border-t border-[#E4E4E0] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-sm font-semibold text-[#141413]">Complimentary Express</p>
            <p className="text-xs text-[#6B6B65] mt-1">Free courier shipping over $250</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#141413]">Verified Checkout</p>
            <p className="text-xs text-[#6B6B65] mt-1">Card, Express Pay &amp; COD supported</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#141413]">30-Day Studio Trial</p>
            <p className="text-xs text-[#6B6B65] mt-1">Prepaid return collection included</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-[#141413]">Small-Batch Craft</p>
            <p className="text-xs text-[#6B6B65] mt-1">Numbered production runs</p>
          </div>
        </div>
      </div>
    </section>
  );
}
