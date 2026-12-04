import React, { useState } from 'react';
import {
  Printer,
  CheckCircle2,
  MapPin,
  Phone,
  Clock,
  Truck,
  ShieldCheck,
  Package,
  FileImage,
  Receipt,
} from 'lucide-react';
import { AppLanguage, OrderRecord } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import { getCarrierInfoByNameOrId } from '../data/laoShipping';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { SYSTEM_FEE_PER_ITEM } from '../data/pricing';
import { PageNavBar } from './PageNavBar';
import { useCurrency } from '../context/CurrencyContext';

export const RECEIPT_STORE_LOGO_URL = '/assets/clean/logo_minishop_clean.svg';
export const RECEIPT_PAID_STAMP_URL = '/assets/aistudio/image_9378a63e.png';

interface StoreReceiptModalProps {
  order: OrderRecord | null;
  language: AppLanguage;
  onClose: () => void;
  onGoHome?: () => void;
  onViewTracking?: (orderId: string) => void;
}

export const StoreReceiptModal: React.FC<StoreReceiptModalProps> = ({
  order,
  language,
  onClose,
  onGoHome,
  onViewTracking,
}) => {
  const { formatPrice } = useCurrency();
  const [billTab, setBillTab] = useState<'store' | 'shipping'>('store');

  if (!order) return null;

  const t = TRANSLATIONS[language];
  const carrierInfo = getCarrierInfoByNameOrId(
    order.carrierId,
    order.shippingBranch
  );
  const bankInfo = CUSTOMER_BANK_OPTIONS.find(
    (b) => b.id === order.paymentMethod
  );
  const computedSystemFee =
    typeof order.systemFee === 'number'
      ? order.systemFee
      : order.items.reduce((sum, i) => sum + i.quantity, 0) *
        SYSTEM_FEE_PER_ITEM;

  const fullAddress = [
    order.province,
    order.district,
    order.branchName || order.addressDetail,
  ]
    .filter(Boolean)
    .join(' · ');

  const displayBillNumber = order.orderId.startsWith('#')
    ? order.orderId
    : `#${order.orderId}`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0C4A6E]/45 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label={t.storeReceiptTitle}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-sky-200 max-h-[calc(100dvh-1.75rem)] sm:max-h-[92dvh] flex flex-col overflow-hidden my-auto"
      >
        {/* Top Action Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-sky-100 bg-[#F6FBFE] flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
          <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs sm:text-sm min-w-0">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.storeReceiptTitle}</span>
          </div>
          <PageNavBar
            compact
            language={language}
            onBack={onClose}
            onGoHome={() => {
              onClose();
              onGoHome?.();
            }}
          />
        </div>

        {/* Category 3.5: Dual Bill Switcher (บิลจากทางร้าน | บิลจากขนส่ง) */}
        <div className="px-4 sm:px-5 pt-3 pb-2 bg-white border-b border-sky-100 print:hidden">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-sky-50 border border-sky-100">
            <button
              type="button"
              onClick={() => setBillTab('store')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                billTab === 'store'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-sky-900 hover:bg-white'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>ບິນຈາກທາງຮ້ານ</span>
            </button>
            <button
              type="button"
              onClick={() => setBillTab('shipping')}
              className={`py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                billTab === 'shipping'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'text-sky-900 hover:bg-white'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>ບິນຈາກຂົນສົ່ງ</span>
              {(order.shippingBillImageUrl ||
                order.packingProofImageUrl ||
                order.deliveryProofImageUrl) && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Bill Viewer */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 bg-white">
          {billTab === 'shipping' ? (
            <div className="border-2 border-sky-200 rounded-2xl p-5 bg-[#FAFDFF] space-y-4 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-sky-100 text-sky-900 text-xs font-bold">
                <Truck className="w-4 h-4 text-sky-600" />
                <span>ບິນຈາກຂົນສົ່ງ & ຫຼັກຖານຈັດສົ່ງ · {displayBillNumber}</span>
              </div>

              {order.shippingBillImageUrl ||
              order.packingProofImageUrl ||
              order.deliveryProofImageUrl ? (
                <div className="space-y-4">
                  {order.packingProofImageUrl && (
                    <div className="space-y-1.5 text-left">
                      <p className="text-xs font-bold text-indigo-900 flex items-center justify-between">
                        <span>
                          {language === 'th'
                            ? 'หลักฐานก่อนการจัดส่ง / แพ็คสินค้า'
                            : language === 'en'
                            ? 'Pre-Shipping / Packing Evidence'
                            : language === 'zh'
                            ? '发货前打包凭证'
                            : 'ຫຼັກຖານກ່ອນການຈັດສົ່ງ / ແພັກສິນຄ້າ'}
                        </span>
                        {order.packingProofAt && (
                          <span className="text-[11px] font-mono-tabular text-slate-500">
                            {order.packingProofAt}
                          </span>
                        )}
                      </p>
                      <div className="rounded-2xl overflow-hidden border border-indigo-200 bg-white p-2 shadow-xs">
                        <img
                          src={order.packingProofImageUrl}
                          alt={`Packing Proof ${displayBillNumber}`}
                          className="w-full max-h-[360px] object-contain rounded-xl"
                        />
                      </div>
                    </div>
                  )}

                  {order.shippingBillImageUrl && (
                    <div className="space-y-1.5 text-left">
                      <p className="text-xs font-bold text-sky-900 flex items-center justify-between">
                        <span>
                          {language === 'th'
                            ? 'รูปภาพหลักฐาน / บิลจากขนส่ง'
                            : language === 'en'
                            ? 'Shipping Bill / Pre-Delivery Evidence'
                            : language === 'zh'
                            ? '物流单据 / 发货凭证'
                            : 'ຮູບພາບຫຼັກຖານ / ບິນຈາກຂົນສົ່ງ'}
                        </span>
                        {order.shippingBillUploadedAt && (
                          <span className="text-[11px] font-mono-tabular text-slate-500">
                            {order.shippingBillUploadedAt}
                          </span>
                        )}
                      </p>
                      <div className="rounded-2xl overflow-hidden border border-sky-200 bg-white p-2 shadow-xs text-center">
                        {order.shippingBillImageUrl.startsWith('data:application/pdf') ? (
                          <div className="py-8 px-4 space-y-3">
                            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 mx-auto flex items-center justify-center font-bold text-sm">
                              PDF
                            </div>
                            <p className="text-sm font-bold text-slate-800">
                              ໄຟລ໌ບິນຂົນສົ່ງ (PDF) · {displayBillNumber}
                            </p>
                            <a
                              href={order.shippingBillImageUrl}
                              download={`shipping-bill-${order.orderId}.pdf`}
                              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold"
                            >
                              ເປີດ / ດາວໂຫຼດບິນຂົນສົ່ງ (PDF)
                            </a>
                          </div>
                        ) : (
                          <img
                            src={order.shippingBillImageUrl}
                            alt={`Shipping Bill ${displayBillNumber}`}
                            className="w-full max-h-[420px] object-contain rounded-xl"
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {order.deliveryProofImageUrl && (
                    <div className="space-y-1.5 text-left">
                      <p className="text-xs font-bold text-emerald-900 flex items-center justify-between">
                        <span>
                          {language === 'th'
                            ? 'หลักฐานการจัดส่งถึงมือลูกค้า'
                            : language === 'en'
                            ? 'Delivery Confirmation Evidence'
                            : language === 'zh'
                            ? '送达签收凭证'
                            : 'ຫຼັກຖານການຈັດສົ່ງເຖິງມືລູກຄ້າ'}
                        </span>
                        {order.deliveryProofAt && (
                          <span className="text-[11px] font-mono-tabular text-slate-500">
                            {order.deliveryProofAt}
                          </span>
                        )}
                      </p>
                      <div className="rounded-2xl overflow-hidden border border-emerald-200 bg-white p-2 shadow-xs">
                        <img
                          src={order.deliveryProofImageUrl}
                          alt={`Delivery Proof ${displayBillNumber}`}
                          className="w-full max-h-[360px] object-contain rounded-xl"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 px-4 space-y-2.5">
                  <div className="w-14 h-14 rounded-2xl bg-sky-50 border border-sky-200 text-sky-400 mx-auto flex items-center justify-center">
                    <FileImage className="w-7 h-7" />
                  </div>
                  <p className="text-sm font-bold text-slate-800">
                    ຍັງບໍ່ມີຮູບພາບບິນຈາກຂົນສົ່ງ
                  </p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                    ເມື່ອຮ້ານຄ້າແພັກສິນຄ້າ ແລະ ສົ່ງມອບໃຫ້ຂົນສົ່ງແລ້ວ ແອັດມິນຈະອັບໂຫຼດຮູບພາບບິນຈາກຂົນສົ່ງໃຫ້ສະແດງຢູ່ບ່ອນນີ້ພ້ອມແຈ້ງເຕືອນທັນທີ
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="border-2 border-sky-200 rounded-2xl p-4 sm:p-6 space-y-5 bg-white relative overflow-hidden">
              {/* Store Logo + Official Header */}
              <div className="flex flex-col items-center text-center pb-4 border-b-2 border-dashed border-sky-200 space-y-2">
                <div className="ms-logo-box ms-logo-box-sky w-20 h-20 rounded-2xl overflow-hidden p-1.5 flex items-center justify-center">
                  <img
                    src={RECEIPT_STORE_LOGO_URL}
                    alt="Mini Shop Logo"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain ms-transparent-logo"
                  />
                </div>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-sky-950 tracking-tight">
                    MINI SHOP
                  </h2>
                  <p className="text-xs font-semibold text-sky-700">
                    {t.storeReceiptTitle}
                  </p>
                </div>

                <div className="inline-flex flex-col items-center gap-1 px-4 py-2 rounded-xl bg-sky-50 border border-sky-200">
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    {t.billNumberLabel}
                  </span>
                  <span className="font-mono-tabular text-base sm:text-lg font-extrabold text-sky-900 tracking-wide">
                    {displayBillNumber}
                  </span>
                  {order.receiptVerifyCode && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-emerald-700">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      <span>VERIFIED · {order.receiptVerifyCode}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Metadata */}
              <div className="space-y-2.5 text-xs bg-[#F8FCFF] rounded-xl p-3.5 border border-sky-100">
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                    <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{t.paidAtLabel}:</span>
                  </span>
                  <span className="font-mono-tabular font-semibold text-slate-900 text-right">
                    {order.paidAt || order.orderDate}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-100/80">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                    <Truck className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{t.shippingCarrierLabel}:</span>
                  </span>
                  <div className="inline-flex items-center gap-1.5 font-bold text-red-800 text-right">
                    {carrierInfo && (
                      <img
                        src={carrierInfo.logoUrl}
                        alt={carrierInfo.labels[language]}
                        className="w-6 h-6 rounded bg-white p-0.5 border border-red-200 object-contain shrink-0"
                      />
                    )}
                    <span>
                      {carrierInfo
                        ? carrierInfo.labels[language]
                        : order.shippingBranch}
                    </span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-3 pt-2 border-t border-sky-100/80">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                    <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                    <span>{t.addressLabel}:</span>
                  </span>
                  <span className="font-semibold text-slate-900 text-right break-words">
                    {fullAddress || order.shippingBranch}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3 pt-2 border-t border-sky-100/80">
                  <span className="inline-flex items-center gap-1.5 text-slate-500 shrink-0">
                    <Phone className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{t.customerPhoneLabel}:</span>
                  </span>
                  <span className="font-semibold text-slate-900 text-right">
                    {order.customerName} ·{' '}
                    <span className="font-mono-tabular">{order.customerPhone}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-100/80">
                  <span className="text-slate-500 shrink-0">
                    {t.choosePaymentChannel.split('(')[0].trim()}:
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <BankLogo bankId={order.paymentMethod} className="w-5 h-5" />
                    <span>{bankInfo?.shortName || order.paymentMethodLabel}</span>
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Package className="w-3.5 h-3.5 text-sky-600" />
                  <span>{t.orderDetailsTitle}</span>
                </div>

                <div className="divide-y divide-sky-100 border border-sky-100 rounded-xl overflow-hidden">
                  {order.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="p-2.5 sm:p-3 bg-white flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-bold text-slate-900 leading-snug break-words">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {item.variant} · {t.qtyLabel}: {item.quantity} ×{' '}
                          {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-bold text-slate-900 whitespace-nowrap shrink-0">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Complete Totals Breakdown */}
              <div className="space-y-1.5 pt-3 border-t-2 border-dashed border-sky-200 text-xs sm:text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{t.subtotalLabel}</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    {formatPrice(order.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t.systemFeeLabel}</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    {formatPrice(computedSystemFee)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t.shippingFeeLabel}</span>
                  <span className="font-mono-tabular font-medium text-slate-900">
                    {formatPrice(order.shippingFee)}
                  </span>
                </div>
                {order.storeCreditUsed && order.storeCreditUsed > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>ຫັກຍອດສະສົມ (Store Credit)</span>
                    <span className="font-mono-tabular">
                      -{formatPrice(order.storeCreditUsed)}
                    </span>
                  </div>
                )}
                {order.voucherDiscountAmount && order.voucherDiscountAmount > 0 && (
                  <div className="flex justify-between text-rose-600 font-semibold">
                    <span>ບັດສ່ວນຫຼຸດ ({order.voucherCodeUsed})</span>
                    <span className="font-mono-tabular">
                      -{formatPrice(order.voucherDiscountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center text-base font-extrabold text-sky-950 pt-2.5 border-t border-sky-200">
                  <span>{t.grandTotalLabel}</span>
                  <span className="font-mono-tabular text-lg text-sky-700">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </div>

              {/* Official Paid Stamp or Out-of-Stock Refunded / Cancelled */}
              {order.outOfStockRefunded ? (
                <div className="pt-3 border-t border-emerald-200 flex flex-col items-center justify-center text-center space-y-1.5">
                  <div className="px-4 py-2 rounded-xl border-2 border-emerald-500 text-emerald-700 font-display font-extrabold text-sm">
                    ສິນຄ້າໝົດ — ຄືນເງິນເຂົ້າຍອດສະສົມແລ້ວ ({formatPrice(order.outOfStockRefundAmount || order.total)})
                  </div>
                </div>
              ) : order.fulfillmentStage === 'cancelled' ||
                order.paymentStatus === 'ຍົກເລີກແລ້ວ' ? (
                <div className="pt-3 border-t border-rose-200 flex flex-col items-center justify-center text-center space-y-1.5">
                  <div className="px-5 py-2 rounded-xl border-2 border-rose-500 text-rose-700 font-display font-extrabold text-base tracking-wide">
                    ຍົກເລີກຄຳສັ່ງຊື້ແລ້ວ (CANCELLED)
                  </div>
                  {order.cancelledAt && (
                    <p className="text-[11px] font-mono-tabular text-rose-600">
                      {order.cancelledAt}
                    </p>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-sky-100 flex flex-col items-center justify-center text-center space-y-1.5">
                  <img
                    src={RECEIPT_PAID_STAMP_URL}
                    alt="Mini Shop Paid Stamp and Signature"
                    referrerPolicy="no-referrer"
                    className="w-60 sm:w-64 h-auto object-contain mix-blend-multiply select-none"
                  />
                  <p className="text-[10px] text-slate-400">
                    {t.receiptVerifiedNote}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-sky-100 bg-[#F8FCFF] flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-sky-800 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>{t.printReceiptBtn}</span>
          </button>

          {onViewTracking && (
            <button
              type="button"
              onClick={() => onViewTracking(order.orderId)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors whitespace-nowrap"
            >
              <Truck className="w-4 h-4 shrink-0" />
              <span>{t.goToTrackingBtn}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
