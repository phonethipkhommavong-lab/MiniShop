import React, { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Loader2,
  Search,
  ShoppingCart,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';
import { CreditCardCheckIcon } from './ChatAndPayIcons';
import { AppLanguage, Product, ProductSize, ProductVariant } from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
  getLocalizedProductName,
} from '../i18n/translations';
import { RedDiscountBadge } from './RedDiscountBadge';
import { BackReturnButton } from './BackReturnButton';
import { useCurrency } from '../context/CurrencyContext';

interface ScanMatchResult {
  productId: string;
  similarityScore: number;
  reasonLao: string;
}

interface ScanApiResponse {
  detectedItem: string;
  keywords: string[];
  matches: ScanMatchResult[];
  error?: string;
}

interface ProductImageScanModalProps {
  open: boolean;
  products: Product[];
  language: AppLanguage;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize
  ) => void;
  onBuyNow: (
    product: Product,
    variant: ProductVariant,
    selectedSize?: ProductSize
  ) => void;
}

async function fileToResizedBase64(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ຮູບພາບໄດ້'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('ຮູບແບບຮູບພາບບໍ່ຖືກຕ້ອງ'));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const rawBase64 = dataUrl.split(',')[1] || '';
          resolve({
            base64: rawBase64,
            mimeType: file.type || 'image/jpeg',
            previewUrl: dataUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({
          base64: outUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
          previewUrl: outUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const ProductImageScanModal: React.FC<ProductImageScanModalProps> = ({
  open,
  products,
  language,
  onClose,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
}) => {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanApiResponse | null>(null);
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();

  if (!open) return null;

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    setScanResult(null);
    setIsScanning(true);

    try {
      const { base64, mimeType, previewUrl: url } = await fileToResizedBase64(file);
      setPreviewUrl(url);

      const response = await fetch('/api/gemini', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          action: 'scan-product',
          imageBase64: base64,
          mimeType,
          products: products.map((p) => ({
            id: p.id,
            name: p.name,
            nameEn: p.nameEn,
            categoryLabel: p.categoryLabel,
            description: p.description,
            specs: p.specs,
            price: p.price,
          })),
        }),
      });

      const data = (await response.json()) as ScanApiResponse;
      if (!response.ok || data.error) {
        throw new Error(data.error || 'ບໍ່ສາມາດສະແກນຮູບສິນຄ້າໄດ້');
      }

      setScanResult(data);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'ເກີດຂໍ້ຜິດພາດໃນການສະແກນຮູບສິນຄ້າ'
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleClose = () => {
    setPreviewUrl(null);
    setScanResult(null);
    setScanError(null);
    setIsScanning(false);
    onClose();
  };

  const matchedProducts = (scanResult?.matches || [])
    .map((m) => {
      const product = products.find((p) => p.id === m.productId);
      return product ? { ...m, product } : null;
    })
    .filter(
      (item): item is ScanMatchResult & { product: Product } => item !== null
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/45 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="ສະແກນຮູບຄົ້ນຫາສິນຄ້າທີ່ໃກ້ຄຽງ"
    >
      <div className="w-full max-w-2xl bg-white border border-sky-100 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-[#EAF6FD] to-white border-b border-sky-100 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-sky-950">
                {t.scanModalTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {t.scanModalSubtitle}
              </p>
            </div>
          </div>

          <BackReturnButton compact onClick={handleClose} label={t.backBtn} />
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-5">
          {/* Hidden File Inputs */}
          <input
            ref={uploadInputRef}
            type="file"
            accept="image/*"
            onChange={handleFilePicked}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFilePicked}
            className="hidden"
          />

          {/* Action Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-2xl transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>{t.takePhotoBtn}</span>
            </button>

            <button
              type="button"
              disabled={isScanning}
              onClick={() => uploadInputRef.current?.click()}
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-60 rounded-2xl transition-colors"
            >
              <Upload className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{t.chooseGalleryBtn}</span>
            </button>
          </div>

          {/* Preview + Status */}
          {!previewUrl && !isScanning && (
            <div className="p-8 rounded-2xl border border-dashed border-sky-200 bg-[#F8FCFF] text-center space-y-2">
              <ImageIcon className="w-10 h-10 text-sky-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                ຍັງບໍ່ໄດ້ເລືອກຮູບສິນຄ້າ
              </p>
              <p className="text-xs text-slate-500">
                ເລືອກຮູບ ກະຕຸກນ້ຳ, ຫູຟັງ, ກະເປົາ, ໂຄມໄຟ ຫຼື ເຄື່ອງໃຊ້ອື່ນໆ ເພື່ອຄົ້ນຫາສິນຄ້າທີ່ໃກ້ຄຽງໃນ Mini Shop
              </p>
            </div>
          )}

          {previewUrl && (
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-[#F6FBFE] border border-sky-100">
              <img
                src={previewUrl}
                alt="ຮູບສິນຄ້າທີ່ສະແກນ"
                className="w-28 h-28 rounded-xl object-cover border border-sky-200 shrink-0 bg-white"
              />
              <div className="flex-1 min-w-0 space-y-1.5 text-center sm:text-left">
                {isScanning ? (
                  <div className="flex items-center justify-center sm:justify-start gap-2 text-sm font-semibold text-sky-800">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
                    <span>ກຳລັງວິເຄາະຮູບ ແລະ ຊອກຫາສິນຄ້າທີ່ໃກ້ຄຽງ...</span>
                  </div>
                ) : scanResult ? (
                  <>
                    <p className="text-xs font-medium text-sky-700">
                      ຜົນການສະແກນຮູບພາບ
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {scanResult.detectedItem}
                    </p>
                    {scanResult.keywords.length > 0 && (
                      <p className="text-xs text-slate-500">
                        ຄຳສຳຄັນ: {scanResult.keywords.join(' · ')}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">ກຽມພ້ອມສະແກນຮູບພາບ</p>
                )}
              </div>
            </div>
          )}

          {scanError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{scanError}</span>
            </div>
          )}

          {/* Matched Products */}
          {scanResult && !isScanning && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-sky-600" />
                  <span>ສິນຄ້າທີ່ໃກ້ຄຽງໃນຮ້ານ ({matchedProducts.length})</span>
                </h3>
              </div>

              {matchedProducts.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#F8FCFF] border border-sky-100 text-center text-xs sm:text-sm text-slate-500">
                  {t.noScanMatch}
                </div>
              ) : (
                <div className="space-y-3">
                  {matchedProducts.map(({ product, similarityScore, reasonLao }) => {
                    const isOutOfStock = product.stock <= 0;
                    const localizedName = getLocalizedProductName(product, language);
                    return (
                      <div
                        key={product.id}
                        className="p-3.5 rounded-2xl bg-white border border-sky-100 hover:border-sky-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              handleClose();
                              onSelectProduct(product);
                            }}
                            className="w-20 h-20 rounded-xl bg-[#EEF2F6] overflow-hidden shrink-0 border border-sky-100"
                          >
                            <img
                              src={product.image}
                              alt={localizedName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>

                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-mono-tabular font-bold text-[#0891B2]">
                                {t.similarityLabel} {similarityScore}%
                              </span>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="text-slate-500 truncate">
                                {getLocalizedCategoryLabel(
                                  product.category,
                                  language,
                                  product.categoryLabel
                                )}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                handleClose();
                                onSelectProduct(product);
                              }}
                              className="text-left block"
                            >
                              <h4 className="text-sm font-bold text-slate-900 hover:text-sky-700 line-clamp-1">
                                {localizedName}
                              </h4>
                            </button>

                            <p className="text-xs text-slate-600 line-clamp-2">
                              {reasonLao}
                            </p>

                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-mono-tabular text-sm font-bold text-sky-800">
                                {formatPrice(product.price)}
                              </p>
                              <RedDiscountBadge discountPercent={product.discountPercent} />
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => {
                              onAddToCart(
                                product,
                                product.variants[0],
                                product.sizes?.[1] || product.sizes?.[0]
                              );
                            }}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 disabled:opacity-50 rounded-xl whitespace-nowrap"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.addToCartBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => {
                              handleClose();
                              onBuyNow(
                                product,
                                product.variants[0],
                                product.sizes?.[1] || product.sizes?.[0]
                              );
                            }}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-xl whitespace-nowrap"
                          >
                            <CreditCardCheckIcon className="w-4 h-4 shrink-0" />
                            <span>{t.buyNowBtn}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
