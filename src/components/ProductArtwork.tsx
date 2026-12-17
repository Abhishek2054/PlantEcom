import { useState } from 'react';
import { Compass } from 'lucide-react';
import type { Product } from '../shared/catalog';

interface ProductArtworkProps {
  product: Product;
  className?: string;
}

export function ProductArtwork({ product, className = '' }: ProductArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (product.id === 'vernier-brass-scale' || !product.imageUrl || imgFailed) {
    return (
      <div
        className={`relative w-full h-full bg-[#EFECE4] flex items-center justify-center overflow-hidden ${className}`}
      >
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full"
          role="img"
          aria-label={`${product.name} architectural elevation drawing`}
        >
          <defs>
            <pattern id="draftingGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#DCD6C8"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect width="400" height="300" fill="#F2EFE8" />
          <rect width="400" height="300" fill="url(#draftingGrid)" />

          {/* Dimension guide lines */}
          <line x1="56" y1="88" x2="344" y2="88" stroke="#8C8370" strokeWidth="0.8" />
          <line x1="56" y1="82" x2="56" y2="94" stroke="#8C8370" strokeWidth="0.8" />
          <line x1="344" y1="82" x2="344" y2="94" stroke="#8C8370" strokeWidth="0.8" />
          <text
            x="200"
            y="80"
            textAnchor="middle"
            fill="#6E6656"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            300.0 mm
          </text>

          {/* Main Machined Brass Scale Body */}
          <polygon
            points="56,120 344,120 336,158 64,158"
            fill="#C7A76B"
            stroke="#5C4924"
            strokeWidth="1.2"
          />
          <polygon
            points="64,158 336,158 336,168 64,168"
            fill="#9E7F45"
            stroke="#5C4924"
            strokeWidth="1.2"
          />

          {/* Precision graduation ticks */}
          {Array.from({ length: 29 }).map((_, idx) => {
            const x = 68 + idx * 9.4;
            const isMajor = idx % 5 === 0;
            return (
              <line
                key={idx}
                x1={x}
                y1={120}
                x2={x}
                y2={isMajor ? 137 : 130}
                stroke="#3A2D14"
                strokeWidth={isMajor ? '1.1' : '0.7'}
              />
            );
          })}

          {/* Cross-section bevel detail */}
          <g transform="translate(275, 198)">
            <polygon
              points="0,24 22,0 52,0 74,24"
              fill="#D4B87F"
              stroke="#5C4924"
              strokeWidth="1.1"
            />
            <text
              x="37"
              y="42"
              textAnchor="middle"
              fill="#6E6656"
              fontSize="9"
              fontFamily="JetBrains Mono, monospace"
            >
              SECT. A-A 4.5mm
            </text>
          </g>

          <text
            x="56"
            y="222"
            fill="#575145"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            {product.sku} · C360 BRASS
          </text>
          <text
            x="56"
            y="238"
            fill="#7A7366"
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
          >
            1:20 · 1:50 · 1:100 METRIC
          </text>
        </svg>
        {imgFailed && product.id !== 'vernier-brass-scale' && (
          <div className="absolute inset-0 bg-[#EFECE4]/90 flex flex-col items-center justify-center p-6 text-center">
            <Compass className="w-7 h-7 text-[#6B6B65] mb-2" />
            <span className="text-sm font-medium text-[#141413]">{product.name}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}
