import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { AppLanguage, PaymentMethod } from '../types/shop';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { useCurrency } from '../context/CurrencyContext';

export interface PaymentAcceptSummary {
  amount: number;
  subtotal: number;
  systemFee: number;
  shippingFee: number;
  discountAmount?: number;
  itemCount: number;
  paymentMethod: PaymentMethod;
  shippingSummary?: string;
}

interface PaymentAcceptModalProps {
  open: boolean;
  language: AppLanguage;
  summary: PaymentAcceptSummary | null;
  isProcessing?: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

const COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    amountLabel: string;
    confirmQuestionPrefix: string;
    confirmQuestionSuffix: string;
    noCancelTitle: string;
    noCancelDesc: string;
    subtotalLabel: string;
    systemFeeLabel: string;
    shippingFeeLabel: string;
    bankLabel: string;
    declineBtn: string;
    acceptBtn: string;
    processingLabel: string;
    itemsUnit: string;
  }
> = {
  lo: {
    title: 'ຢືນຢັນການຍອມຮັບຊຳລະເງິນ',
    subtitle: 'ກະລຸນາກວດສອບຍອດເງິນ ແລະ ເງື່ອນໄຂກ່ອນສະແດງ QR Code',
    amountLabel: 'ຍອດເງິນທີ່ຕ້ອງຊຳລະທັງໝົດ',
    confirmQuestionPrefix: 'ທ່ານຢືນຢັນທີ່ຈະຊຳລະເງິນຈຳນວນ',
    confirmQuestionSuffix: 'ນີ້ແທ້ບໍ່?',
    noCancelTitle: 'ຄຳເຕືອນສຳຄັນກ່ອນຊຳລະເງິນ',
    noCancelDesc:
      'ຫາກທ່ານດຳເນີນການຊຳລະເງິນສຳເລັດແລ້ວ ທ່ານຈະບໍ່ສາມາດຮ້ອງຂໍຄືນເງິນ ຫຼື ຍົກເລີກຄຳສັ່ງຊື້ໄດ້ໃນທຸກກໍລະນີ',
    subtotalLabel: 'ລາຄາສິນຄ້າ',
    systemFeeLabel: 'ຄ່າລະບົບ',
    shippingFeeLabel: 'ຄ່າຈັດສົ່ງຕາມຂະໜາດ',
    bankLabel: 'ຊ່ອງທາງທະນາຄານ',
    declineBtn: 'ບໍ່ຍອມຮັບ',
    acceptBtn: 'ຍອມຮັບ',
    processingLabel: 'ກຳລັງສ້າງ QR...',
    itemsUnit: 'ຊິ້ນ',
  },
  th: {
    title: 'ยืนยันการยอมรับชำระเงิน',
    subtitle: 'กรุณาตรวจสอบยอดชำระและเงื่อนไขก่อนแสดง QR Code',
    amountLabel: 'จำนวนเงินที่ต้องชำระทั้งหมด',
    confirmQuestionPrefix: 'คุณยืนยันที่จะชำระเงินจำนวน',
    confirmQuestionSuffix: 'นี้หรือไม่?',
    noCancelTitle: 'ข้อตกลงสำคัญก่อนชำระเงิน',
    noCancelDesc:
      'หากคุณดำเนินการชำระเงินเรียบร้อยแล้ว จะไม่สามารถร้องขอคืนเงินหรือยกเลิกคำสั่งซื้อได้ทุกกรณี',
    subtotalLabel: 'ราคาสินค้า',
    systemFeeLabel: 'ค่าระบบ',
    shippingFeeLabel: 'ค่าจัดส่งตามขนาด',
    bankLabel: 'ช่องทางธนาคาร',
    declineBtn: 'ไม่ยอมรับ',
    acceptBtn: 'ยอมรับ',
    processingLabel: 'กำลังสร้าง QR...',
    itemsUnit: 'ชิ้น',
  },
  en: {
    title: 'Confirm Payment Agreement',
    subtitle: 'Please review the exact total and policy before viewing the QR Code',
    amountLabel: 'Total Payable Amount',
    confirmQuestionPrefix: 'Do you confirm that you want to pay',
    confirmQuestionSuffix: 'now?',
    noCancelTitle: 'Important Non-Cancellation Notice',
    noCancelDesc:
      'Once payment has been completed, orders cannot be cancelled or refunded under any circumstances.',
    subtotalLabel: 'Items subtotal',
    systemFeeLabel: 'System fee',
    shippingFeeLabel: 'Size-based shipping',
    bankLabel: 'Selected bank',
    declineBtn: 'Decline',
    acceptBtn: 'Accept',
    processingLabel: 'Generating QR...',
    itemsUnit: 'items',
  },
  zh: {
    title: '确认付款协议',
    subtitle: '显示付款二维码前请仔细核对金额与条款',
    amountLabel: '应付总金额',
    confirmQuestionPrefix: '您确认要支付总计',
    confirmQuestionSuffix: '吗？',
    noCancelTitle: '重要付款须知',
    noCancelDesc: '付款一旦完成，订单在任何情况下均不可取消或申请退款。',
    subtotalLabel: '商品小计',
    systemFeeLabel: '系统服务费',
    shippingFeeLabel: '按尺寸运费',
    bankLabel: '付款银行',
    declineBtn: '不同意',
    acceptBtn: '同意支付',
    processingLabel: '正在生成二维码...',
    itemsUnit: '件',
  },
};

export const PaymentAcceptModal: React.FC<PaymentAcceptModalProps> = ({
  open,
  language,
  summary,
  isProcessing = false,
  onAccept,
  onDecline,
}) => {
  const { formatPrice } = useCurrency();
  if (!open || !summary) return null;

  const c = COPY[language];
  const bankOption = CUSTOMER_BANK_OPTIONS.find(
    (b) => b.id === summary.paymentMethod
  );
  const formattedTotal = formatPrice(summary.amount);

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-accept-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-sky-200 overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto"
      >
        {/* Top Header */}
        <div className="px-5 pt-5 pb-4 bg-gradient-to-b from-[#EFF7FF] to-white border-b border-sky-100 text-center space-y-2 shrink-0">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white mx-auto flex items-center justify-center shadow-sm">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3
              id="payment-accept-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              {c.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{c.subtitle}</p>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {/* Highlighted Exact Amount Box */}
          <div className="p-4 rounded-2xl bg-[#F4FAFF] border-2 border-blue-200 text-center space-y-1.5">
            <p className="text-xs font-semibold text-slate-600">
              {c.amountLabel} ({summary.itemCount} {c.itemsUnit})
            </p>
            <p className="font-mono-tabular text-3xl font-extrabold text-blue-700 tracking-tight">
              {formattedTotal}
            </p>
            <div className="pt-2 mt-2 border-t border-blue-100 space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>{c.subtotalLabel}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {formatPrice(summary.subtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{c.systemFeeLabel}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {formatPrice(summary.systemFee)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{c.shippingFeeLabel}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {formatPrice(summary.shippingFee)}
                </span>
              </div>
              {bankOption && (
                <div className="flex items-center justify-between pt-1.5 border-t border-blue-100/80">
                  <span>{c.bankLabel}</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                    <BankLogo bankId={summary.paymentMethod} className="w-4 h-4" />
                    <span>{bankOption.shortName}</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Direct Confirmation Question */}
          <p className="text-sm font-bold text-slate-900 text-center leading-relaxed">
            {c.confirmQuestionPrefix}{' '}
            <span className="font-mono-tabular text-blue-700 underline decoration-blue-300 underline-offset-2">
              {formattedTotal}
            </span>{' '}
            {c.confirmQuestionSuffix}
          </p>

          {/* Strict Non-Cancellation Warning Box */}
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-bold text-rose-900">{c.noCancelTitle}</p>
              <p className="text-rose-800 mt-0.5">{c.noCancelDesc}</p>
            </div>
          </div>
        </div>

        {/* Two Choices: Decline (RED) vs Accept (BLUE) */}
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onDecline}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{c.declineBtn}</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onAccept}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{isProcessing ? c.processingLabel : c.acceptBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
