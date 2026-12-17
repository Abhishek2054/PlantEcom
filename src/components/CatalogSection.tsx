import { Check, Plus, Search, UserCheck, LogOut } from 'lucide-react';
import { useState } from 'react';
import {
  formatMoney,
  type Product,
  type ProductCategory,
} from '../shared/catalog';
import { ProductArtwork } from './ProductArtwork';
import type { User } from '../lib/firebase';

const CATEGORIES: Array<ProductCategory | 'All'> = [
  'All',
  'Lighting',
  'Tabletop',
  'Hardware',
  'Furniture',
  'Textiles',
];

export type SortOption = 'featured' | 'price-asc' | 'price-desc';

interface CatalogSectionProps {
  products: Product[];
  selectedCategory: ProductCategory | 'All';
  onSelectCategory: (cat: ProductCategory | 'All') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (s: SortOption) => void;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  user: User | null;
  authLoading: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function CatalogSection({
  products,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onInspectProduct,
  onQuickAdd,
  user,
  authLoading,
  onSignIn,
  onSignOut,
}: CatalogSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const filtered = products
    .filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.materials.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceCents - b.priceCents;
      if (sortBy === 'price-desc') return b.priceCents - a.priceCents;
      return 0;
    });

  const handleQuickAdd = (product: Product) => {
    onQuickAdd(product);
    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
    }, 1400);
  };

  return (
    <section id="catalog" className="max-w-[1200px] mx-auto px-6 py-14 lg:py-18">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#6B6B65] mb-1.5">
            Object Index · {filtered.length} Available
          </p>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#141413]">
            Studio Catalog
          </h2>
        </div>

        {/* Account sync utility cleanly positioned in catalog toolbar */}
        <div className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3 text-xs text-[#52524C] bg-white border border-[#E4E4E0] rounded-lg px-3.5 py-2">
              <UserCheck className="w-4 h-4 text-[#143A2F] shrink-0" />
              <span className="truncate max-w-[180px] font-medium text-[#141413]">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-[#6B6B65] hover:text-[#141413] transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="px-3.5 py-2 text-xs font-medium text-[#141413] bg-white border border-[#E4E4E0] rounded-lg hover:bg-[#EFECE4] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {authLoading ? 'Connecting...' : 'Sign in with Google to Sync Bag'}
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs, Search, and Sort Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-[#E4E4E0]">
        <div
          role="tablist"
          aria-label="Product Categories"
          className="flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg overflow-x-auto"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(category)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#141413] shadow-xs'
                    : 'text-[#575751] hover:text-[#141413]'
                }`}
              >
                {category === 'All' ? 'All Objects' : category}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B6B65] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search objects, SKU, materials..."
              aria-label="Search catalog"
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E4E0] rounded-lg text-[#141413] placeholder:text-[#8C8C84] focus:outline-none focus:border-[#143A2F]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            aria-label="Sort products"
            className="px-3 py-2 text-sm bg-white border border-[#E4E4E0] rounded-lg text-[#141413] focus:outline-none focus:border-[#143A2F] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-white border border-[#E4E4E0] rounded-xl mt-8">
          <p className="font-display text-2xl font-semibold text-[#141413] mb-2">
            No matching objects found
          </p>
          <p className="text-sm text-[#6B6B65] mb-6">
            Try clearing your search query or viewing all studio categories.
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectCategory('All');
              onSearchChange('');
            }}
            className="px-5 py-2.5 bg-[#141413] text-white text-xs font-medium rounded-lg hover:bg-[#143A2F] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => {
            const isAdded = recentlyAddedId === product.id;
            return (
              <article
                key={product.id}
                className="group bg-white border border-[#E4E4E0] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onInspectProduct(product)}
                    className="block w-full aspect-[4/3] bg-[#EFECE4] overflow-hidden cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-[#143A2F]"
                  >
                    <ProductArtwork
                      product={product}
                      className="transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </button>

                  <div className="p-5 pb-4">
                    <p className="text-xs font-medium text-[#6B6B65] mb-1.5">
                      {product.category}
                      <span aria-hidden="true"> · </span>
                      {product.editionTag || 'In Stock'}
                    </p>

                    <div className="flex items-baseline justify-between gap-3 mb-2">
                      <h3 className="text-base font-semibold text-[#141413] leading-snug">
                        <button
                          type="button"
                          onClick={() => onInspectProduct(product)}
                          className="text-left hover:underline underline-offset-4 cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <span className="font-mono tabular-nums text-[15px] font-medium text-[#141413] shrink-0">
                        {formatMoney(product.priceCents)}
                      </span>
                    </div>

                    <p className="text-sm text-[#575751] leading-relaxed line-clamp-2">
                      {product.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#F0EFEA] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onInspectProduct(product)}
                    className="text-xs font-medium text-[#52524C] hover:text-[#141413] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Specifications
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickAdd(product)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isAdded
                        ? 'bg-[#143A2F] text-white'
                        : 'bg-[#141413] text-white hover:bg-[#143A2F]'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Added to Bag</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add to Bag</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
