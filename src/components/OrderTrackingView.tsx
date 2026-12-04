import React from 'react';
import {
  CheckCircle2,
  PackageCheck,
  Box,
  Truck,
  Home,
  FileSpreadsheet,
  Mail,
  ExternalLink,
  ReceiptText,
} from 'lucide-react';
import { AppLanguage, OrderRecord } from '../types/shop';
import { ORDER_TRACKING_STEPS } from '../data/products';
import { getCarrierInfoByNameOrId } from '../data/laoShipping';
import { TRANSLATIONS } from '../i18n/translations';
import { useCurrency } from '../context/CurrencyContext';

import { resolveOrderStage } from './CartOrderStatusPanels';
import { XCircle } from 'lucide-react';

interface OrderTrackingViewProps {
  orders: OrderRecord[];
  language?: AppLanguage;
  activeOrderId: string | null;
  onSelectOrder: (orderId: string) => void;
  spreadsheetUrl?: string;
  notifyEmail?: string;
  onOpenReceipt?: (order: OrderRecord) => void;
}

const FOUR_STAGE_STEPS: Array<{
  stage: 'paid' | 'packing' | 'shipping' | 'delivered';
  icon: typeof CheckCircle2;
  labels: Record<AppLanguage, string>;
}> = [
  {
    stage: 'paid',
    icon: CheckCircle2,
    labels: {
      th: 'ชำระเงินสำเร็จ',
      lo: 'ຊຳລະເງິນສຳເລັດ',
      en: 'Payment Confirmed',
      zh: '支付成功',
    },
  },
  {
    stage: 'packing',
    icon: Box,
    labels: {
      th: 'กำลังแพ็กสินค้า',
      lo: 'ກຳລັງແພັກສິນຄ້າ',
      en: 'Packing',
      zh: '正在打包',
    },
  },
  {
    stage: 'shipping',
    icon: Truck,
    labels: {
      th: 'อยู่ระหว่างการจัดส่ง',
      lo: 'ຢູ່ລະຫວ່າງການຈັດສົ່ງ',
      en: 'In Transit / Shipping',
      zh: '配送中',
    },
  },
  {
    stage: 'delivered',
    icon: Home,
    labels: {
      th: 'จัดส่งสำเร็จ',
      lo: 'ຈັດສົ່ງສຳເລັດ',
      en: 'Delivered / Completed',
      zh: '已送达完成',
    },
  },
];

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  orders,
  language = 'lo',
  activeOrderId,
  onSelectOrder,
  spreadsheetUrl,
  notifyEmail,
  onOpenReceipt,
}) => {
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();
  const activeOrder =
    orders.find((o) => o.orderId === activeOrderId) || orders[0] || null;

  const activeStage = activeOrder ? resolveOrderStage(activeOrder) : 'pending_payment';
  const currentStepIndex = (() => {
    switch (activeStage) {
      case 'paid':
        return 0;
      case 'packing':
        return 1;
      case 'shipping':
        return 2;
      case 'delivered':
        return 3;
      default:
        return -1;
    }
  })();

  return (
    <section id="tracking" className="w-full py-10 sm:py-14 border-t border-sky-100 bg-white">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-1.5">
              {t.ordersTrackingKicker}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-sky-950 tracking-tight">
              {t.ordersTrackingTitle}
            </h2>
          </div>

          {orders.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {orders.slice(0, 5).map((o) => (
                <button
                  key={o.orderId}
                  type="button"
                  onClick={() => onSelectOrder(o.orderId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-tabular font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    activeOrder?.orderId === o.orderId
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100'
                  }`}
                >
                  {o.orderId}
                </button>
              ))}
            </div>
          )}
        </div>

        {!activeOrder ? (
          <div className="rounded-2xl bg-[#F6FBFE] border border-sky-100 p-10 text-center text-sm text-slate-500">
            ຍັງບໍ່ມີເລກອໍເດີ້ສຳລັບຕິດຕາມ ຫຼັງຈາກທ່ານສັ່ງຊື້ ແລະ ຊຳລະເງິນສຳເລັດ ເລກອໍເດີ້ ແລະ ສະຖານະຈັດສົ່ງຈະສະແດງທີ່ນີ້ທັນທີ
          </div>
        ) : (
          <div className="rounded-3xl bg-[#F6FBFE] border border-sky-200 p-6 sm:p-8 space-y-8">
            {/* Top Summary Banner */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-sky-200">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-sky-700">ເລກອໍເດີ້ຂອງທ່ານ</p>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono-tabular text-2xl sm:text-3xl font-bold text-sky-950">
                    #{activeOrder.orderId}
                  </span>
                  <span
                    className={`text-xs font-semibold px-3 py-1 rounded-lg border ${
                      activeStage === 'cancelled'
                        ? 'text-rose-800 bg-rose-50 border-rose-200'
                        : activeStage === 'pending_payment'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    {activeOrder.paymentStatus} · {activeOrder.paymentMethodLabel}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  ສັ່ງຊື້ເມື່ອ: {activeOrder.orderDate} · ຂົນສົ່ງ: {activeOrder.shippingBranch}
                </p>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-2">
                <div className="text-left lg:text-right">
                  <p className="text-xs text-slate-500">{t.totalPaidLabel}</p>
                  <p className="font-mono-tabular text-2xl font-bold text-sky-700">
                    {formatPrice(activeOrder.total)}
                  </p>
                </div>
                {onOpenReceipt && activeOrder.paymentStatus === 'ຈ່າຍແລ້ວ' && (
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(activeOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <ReceiptText className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.viewReceiptBtn}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4-Stage Tracking Timeline (or Cancelled Banner) */}
            {activeStage === 'cancelled' ? (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 flex items-start gap-3">
                <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-rose-900">
                    {language === 'th'
                      ? 'คำสั่งซื้อถูกยกเลิก'
                      : language === 'en'
                      ? 'Order Cancelled'
                      : language === 'zh'
                      ? '订单已取消'
                      : 'ຄຳສັ່ງຊື້ຖືກຍົກເລີກ'}
                  </p>
                  {activeOrder.adminStatusNote && (
                    <p className="text-xs text-rose-800">{activeOrder.adminStatusNote}</p>
                  )}
                  {activeOrder.cancelledAt && (
                    <p className="text-[11px] text-rose-600 font-mono-tabular">
                      {activeOrder.cancelledAt}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {FOUR_STAGE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const isCompleted = currentStepIndex >= idx;
                  const isCurrent = currentStepIndex === idx;

                  return (
                    <div
                      key={step.stage}
                      className={`rounded-2xl p-4 border transition-colors ${
                        isCurrent
                          ? 'bg-white border-sky-500 shadow-sm ring-2 ring-sky-200/70'
                          : isCompleted
                          ? 'bg-sky-50/80 border-sky-200'
                          : 'bg-white/60 border-sky-100 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                            isCompleted
                              ? 'bg-sky-600 text-white'
                              : 'bg-sky-100 text-sky-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                          0{idx + 1}
                        </span>
                      </div>
                      <p
                        className={`text-sm font-semibold leading-snug ${
                          isCompleted ? 'text-sky-950' : 'text-slate-500'
                        }`}
                      >
                        {step.labels[language]}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Order Items + Sync Status */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
              <div className="lg:col-span-7 bg-white border border-sky-100 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  {t.orderDetailsTitle}
                </h3>
                <div className="text-xs text-slate-600 space-y-1 pb-3 border-b border-sky-50">
                  <p>
                    <strong className="text-slate-900">{t.recipientLabel}:</strong> {activeOrder.customerName} ({activeOrder.customerPhone})
                  </p>
                  <p>
                    <strong className="text-slate-900">{t.addressLabel}:</strong>{' '}
                    {[
                      activeOrder.province,
                      activeOrder.district,
                      activeOrder.branchName || activeOrder.addressDetail,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <strong className="text-slate-900">{t.branchLabel}:</strong>
                    {(() => {
                      const carrierInfo = getCarrierInfoByNameOrId(
                        activeOrder.carrierId,
                        activeOrder.shippingBranch
                      );
                      return carrierInfo ? (
                        <span className="inline-flex items-center gap-1.5 text-red-800 font-semibold">
                          <img
                            src={carrierInfo.logoUrl}
                            alt={carrierInfo.labels[language]}
                            className="w-5 h-5 rounded bg-white p-0.5 border border-red-100 object-contain"
                          />
                          <span>{carrierInfo.labels[language]}</span>
                        </span>
                      ) : (
                        <span>{activeOrder.shippingBranch}</span>
                      );
                    })()}
                  </div>
                </div>

                <div className="space-y-2">
                  {activeOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs text-slate-700"
                    >
                      <span>
                        {item.name} ({item.variant}) × {item.quantity}
                      </span>
                      <span className="font-mono-tabular font-semibold">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-sky-100 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>{t.subtotalLabel}</span>
                    <span className="font-mono-tabular">
                      {formatPrice(activeOrder.subtotal)}
                    </span>
                  </div>
                  {typeof activeOrder.systemFee === 'number' && (
                    <div className="flex items-center justify-between">
                      <span>{t.systemFeeLabel}</span>
                      <span className="font-mono-tabular">
                        {formatPrice(activeOrder.systemFee)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span>{t.shippingFeeLabel}</span>
                    <span className="font-mono-tabular">
                      {formatPrice(activeOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-sky-50 font-bold text-sky-950 text-sm">
                    <span>{t.grandTotalLabel}</span>
                    <span className="font-mono-tabular text-sky-700">
                      {formatPrice(activeOrder.total)}
                    </span>
                  </div>
                </div>

                {activeOrder.paymentSlipUrl && (
                  <div className="pt-3 border-t border-sky-100 space-y-2">
                    <p className="text-xs font-bold text-slate-900">
                      {t.attachedProofLabel}
                    </p>
                    <div className="p-2 rounded-xl bg-slate-50 border border-sky-100 inline-block">
                      <img
                        src={activeOrder.paymentSlipUrl}
                        alt={t.attachedProofLabel}
                        className="max-h-40 w-auto object-contain rounded-lg"
                      />
                    </div>
                    {activeOrder.paymentSlipNote && (
                      <p className="text-[11px] text-slate-600">
                        {activeOrder.paymentSlipNote}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div
                  className={`p-4 rounded-2xl border text-xs ${
                    activeOrder.syncedToSheet
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-white border-sky-100 text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Google Sheets Sync</span>
                  </div>
                  <p>
                    {activeOrder.syncedToSheet
                      ? 'ບັນທຶກຄຳສັ່ງຊື້ ແລະ ຕັດສະຕັອກສິນຄ້າໃນ Google Sheets ແລ້ວ'
                      : 'ບັນທຶກໃນລະບົບຮ້ານຄ້າ (ເຊື່ອມຕໍ່ Google Sheets ໃນຫຼັງບ້ານເພື່ອຊິ້ງອັດຕະໂນມັດ)'}
                  </p>
                  {activeOrder.syncedToSheet && spreadsheetUrl && (
                    <a
                      href={spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 mt-2 font-semibold text-emerald-700 hover:underline"
                    >
                      <span>ເປີດເບິ່ງໃນ Google Sheets</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div
                  className={`p-4 rounded-2xl border text-xs ${
                    activeOrder.gmailAlertSent
                      ? 'bg-sky-50 border-sky-200 text-sky-900'
                      : 'bg-white border-sky-100 text-slate-600'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold mb-1">
                    <Mail className="w-4 h-4" />
                    <span>Gmail Alert</span>
                  </div>
                  <p>
                    {activeOrder.gmailAlertSent
                      ? `ສົ່ງແຈ້ງເຕືອນອໍເດີ້ເຂົ້າ Gmail (${notifyEmail || 'ຮ້ານຄ້າ'}) ແລ້ວ`
                      : 'ຍັງບໍ່ໄດ້ເຊື່ອມຕໍ່ Gmail ສຳລັບສົ່ງແຈ້ງເຕືອນ'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
