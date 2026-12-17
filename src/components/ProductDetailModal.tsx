import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatMoney, type Product } from '../shared/catalog';
import { ProductArtwork } from './ProductArtwork';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToBag: (product: Product, variant: string, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToBag,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0] || 'Standard');
      setQuantity(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#F8F8F6] border border-[#E4E4E0] rounded-2xl shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center rounded-lg bg-white/90 border border-[#E4E4E0] text-[#141413] hover:bg-[#ECECE7] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Media & Specs */}
          <div className="lg:col-span-6 p-6 bg-white border-b lg:border-b-0 lg:border-r border-[#E4E4E0]">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E4E4E0] bg-[#EFECE4] mb-6">
              <ProductArtwork product={product} />
            </div>

            <dl className="divide-y divide-[#F0EFEA] text-xs">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B6B65]">SKU</dt>
                <dd className="font-mono text-[#141413]">{product.sku}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B6B65]">Dimensions</dt>
                <dd className="text-[#141413] text-right">{product.dimensions}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B6B65]">Materials</dt>
                <dd className="text-[#141413] text-right">{product.materials}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#6B6B65]">Availability</dt>
                <dd className="font-mono tabular-nums text-[#143A2F] font-medium">
                  {product.stock} units in studio vault
                </dd>
              </div>
            </dl>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[#6B6B65] mb-2">
                {product.category} · {product.editionTag || 'Studio Edition'}
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#141413] leading-tight mb-2">
                {product.name}
              </h2>
              <p className="font-mono tabular-nums text-xl font-medium text-[#141413] mb-5">
                {formatMoney(product.priceCents)}
              </p>

              <p className="text-sm leading-relaxed text-[#52524C] mb-6">
                {product.description}
              </p>

              {/* Variant Selector */}
              <div className="mb-6">
                <p className="text-xs font-medium text-[#141413] mb-2.5">
                  Finish / Specification: <span className="text-[#575751]">{selectedVariant}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const active = selectedVariant === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141413] text-white border-[#141413]'
                            : 'bg-white text-[#141413] border-[#E4E4E0] hover:border-[#141413]'
                        }`}
                      >
                        {variant}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-[#E4E4E0] flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center justify-between border border-[#E4E4E0] bg-white rounded-lg px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-8 flex items-center justify-center rounded-md text-[#141413] hover:bg-[#EFECE4] transition-colors cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center font-mono tabular-nums text-sm font-medium text-[#141413]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="w-8 h-8 flex items-center justify-center rounded-md text-[#141413] hover:bg-[#EFECE4] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToBag(product, selectedVariant, quantity);
                  onClose();
                }}
                className="flex-1 px-6 py-3 bg-[#141413] text-white text-sm font-medium rounded-lg hover:bg-[#143A2F] transition-colors whitespace-nowrap cursor-pointer"
              >
                Add to Bag · {formatMoney(product.priceCents * quantity)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
