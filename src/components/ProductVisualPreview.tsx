import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { AppLanguage, ColorKey, ProductSize, ProductVariant } from '../types/shop';
import { TRANSLATIONS, getLocalizedColorLabel } from '../i18n/translations';

interface ProductVisualPreviewProps {
  image: string;
  alt: string;
  variant: ProductVariant;
  selectedSize?: ProductSize;
  isBuyOneGetOne?: boolean;
  language: AppLanguage;
  className?: string;
}

function resolveColorFilter(variant: ProductVariant): string {
  const key: ColorKey | undefined =
    variant.colorKey ||
    (variant.id === 'matte-black'
      ? 'black'
      : variant.id === 'crimson-red'
      ? 'red'
      : variant.id === 'pearl-white'
      ? 'white'
      : variant.id === 'mint-green'
      ? 'mint'
      : variant.id === 'sky-blue'
      ? 'sky'
      : undefined);

  switch (key) {
    case 'black':
      return 'url(#ms-recolor-black)';
    case 'red':
      return 'url(#ms-recolor-red)';
    case 'white':
      return 'url(#ms-recolor-white)';
    case 'mint':
      return 'url(#ms-recolor-mint)';
    default:
      return variant.imageFilter || 'none';
  }
}

function resolveSizeBoxClass(scaleFactor: number): string {
  if (scaleFactor <= 0.9) return 'w-[50%] h-[50%]';
  if (scaleFactor >= 1.08) return 'w-[94%] h-[94%]';
  return 'w-[72%] h-[72%]';
}

export const ProductVisualPreview: React.FC<ProductVisualPreviewProps> = ({
  image,
  alt,
  variant,
  selectedSize,
  isBuyOneGetOne = false,
  language,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const t = TRANSLATIONS[language];

  const activeSrc = (
    (typeof variant.image === 'string' && variant.image.trim()) ||
    (typeof image === 'string' && image.trim()) ||
    ''
  );
  const scaleFactor = selectedSize?.scaleFactor ?? 1;
  const sizeBoxClass = resolveSizeBoxClass(scaleFactor);
  const svgColorFilter = resolveColorFilter(variant);
  const localizedColor = getLocalizedColorLabel(variant, language);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-white border border-sky-100 flex items-center justify-center ${className}`}
    >
      {/* Subtle studio ruler & size reference frame */}
      <div
        aria-hidden="true"
        className="absolute inset-3 rounded-xl border border-dashed border-sky-200/70 pointer-events-none"
      />

      {!imgError && activeSrc ? (
        <div className="w-full h-full flex items-center justify-center p-4 pb-12">
          {/* Explicit size container so S / M / L visibly changes product dimensions */}
          <div
            className={`relative flex items-center justify-center transition-all duration-300 ease-out ${sizeBoxClass}`}
          >
            {isBuyOneGetOne ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={activeSrc}
                  alt={`${alt} - ${localizedColor} (1)`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-[56%] h-[92%] object-contain -translate-x-[15%] -rotate-3 transition-all duration-300 drop-shadow-sm"
                  style={{ filter: svgColorFilter }}
                />
                <img
                  src={activeSrc}
                  alt={`${alt} - ${localizedColor} (2)`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-[56%] h-[92%] object-contain translate-x-[15%] translate-y-[4%] rotate-3 transition-all duration-300 drop-shadow-md"
                  style={{ filter: svgColorFilter }}
                />
              </div>
            ) : (
              <img
                src={activeSrc}
                alt={`${alt} - ${localizedColor}`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-contain transition-all duration-300 drop-shadow-sm"
                style={{ filter: svgColorFilter }}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-400">
          <Package className="w-10 h-10 mb-2" />
          <span className="text-xs font-medium">{alt}</span>
        </div>
      )}

      {/* Active Color & Size Visual Indicator */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs border border-slate-200 shadow-xs text-[11px] font-semibold text-slate-800">
          <span
            className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
            style={{ backgroundColor: variant.colorHex }}
          />
          <span>{localizedColor}</span>
        </div>

        {selectedSize && (
          <div className="px-2.5 py-1 rounded-lg bg-sky-950/90 backdrop-blur-xs text-white text-[11px] font-mono-tabular font-semibold shadow-xs">
            {t.sizeVisualLabel}: {selectedSize.label}
          </div>
        )}
      </div>
    </div>
  );
};
