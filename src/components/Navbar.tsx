import { ShoppingBag, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { ProductCategory } from '../shared/catalog';

interface NavbarProps {
  bagCount: number;
  onOpenBag: () => void;
  onSelectCategory: (category: ProductCategory | 'All') => void;
  onNavigateSection: (sectionId: string) => void;
}

export function Navbar({
  bagCount,
  onOpenBag,
  onSelectCategory,
  onNavigateSection,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string, category?: ProductCategory | 'All') => {
    if (category) {
      onSelectCategory(category);
    }
    onNavigateSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#E4E4E0]">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#143A2F]"
        >
          Kuroda Atelier
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52524C]"
        >
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'All')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'Lighting')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lighting
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'Hardware')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Hardware
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('craft')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Craft
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('orders')}
            className="hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Orders
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden p-2 text-[#141413] hover:bg-[#ECECE7] rounded-lg transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#143A2F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143A2F]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E4E4E0] bg-[#F8F8F6] px-6 py-4 flex flex-col gap-3 text-sm font-medium text-[#141413]">
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'All')}
            className="text-left py-1.5"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'Lighting')}
            className="text-left py-1.5"
          >
            Lighting
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('catalog', 'Hardware')}
            className="text-left py-1.5"
          >
            Hardware
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('craft')}
            className="text-left py-1.5"
          >
            Craft
          </button>
          <button
            type="button"
            onClick={() => handleLinkClick('orders')}
            className="text-left py-1.5"
          >
            Orders
          </button>
        </div>
      )}
    </header>
  );
}
