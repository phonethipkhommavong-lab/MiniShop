import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldAlert,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { AppLanguage, OrderRecord } from '../../types/shop';
import { verifyAdminPassword } from '../../services/adminAuthService';
import { SYSTEM_FEE_PER_ITEM } from '../../data/pricing';

export type AdminCancelModalMode = 'cancel' | 'restore_delivered';

interface AdminCancelOrderModalProps {
  isOpen: boolean;
  mode: AdminCancelModalMode;
  order: OrderRecord | null;
  language: AppLanguage;
  onConfirmCancel: (payload: {
    orderId: string;
    refundToStoreCredit: boolean;
    reason: string;
  }) => void;
  onConfirmRestoreDelivered: (order: OrderRecord) => void;
  onClose: () => void;
}

export const AdminCancelOrderModal: React.FC<AdminCancelOrderModalProps> = ({
  isOpen,
  mode,
  order,
  language,
  onConfirmCancel,
  onConfirmRestoreDelivered,
  onClose,
}) => {
  const [refundToStoreCredit, setRefundToStoreCredit] = useState<boolean>(true);
  const [reason, setReason] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRefundToStoreCredit(true);
      setReason('');
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setSubmitting(false);
    }
  }, [isOpen, order?.orderId, mode]);

  if (!isOpen || !order) return null;

  const isTh = language === 'th';
  const isEn = language === 'en';
  const productSubtotal = Math.max(0, Math.round(order.subtotal || 0));
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const systemFee =
    typeof order.systemFee === 'number'
      ? order.systemFee
      : totalUnits * SYSTEM_FEE_PER_ITEM;
  const nonRefundableFees = Math.max(0, systemFee + (order.shippingFee || 0));

  const previouslyRefundedCredit = order.cancelRefundedToCredit
    ? Math.max(0, Math.round(order.cancelRefundAmount || productSubtotal))
    : order.outOfStockRefunded
    ? Math.max(0, Math.round(order.outOfStockRefundAmount || productSubtotal))
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'cancel' && !reason.trim()) {
      setErrorMsg(
        isTh
          ? 'กรุณากรอกเหตุผล / คอมเมนต์การยกเลิกออเดอร์'
          : isEn
          ? 'Please enter the cancellation reason/comment.'
          : 'ກະລຸນາປ້ອນເຫດຜົນ / ຄອມເມັ້ນການຍົກເລີກອໍເດີ້'
      );
      return;
    }
    if (!password.trim()) {
      setErrorMsg(
        isTh
          ? 'กรุณากรอกรหัสผ่านแอดมินเพื่อยืนยันตัวตน'
          : isEn
          ? 'Please enter your Admin password to verify identity.'
          : 'ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນຕົວຕົນ'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await verifyAdminPassword(password.trim());
      if (mode === 'cancel') {
        onConfirmCancel({
          orderId: order.orderId,
          refundToStoreCredit,
          reason: reason.trim(),
        });
      } else {
        onConfirmRestoreDelivered(order);
      }
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : isTh
          ? 'รหัสผ่านแอดมินไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
          : isEn
          ? 'Incorrect Admin password. Please try again.'
          : 'ລະຫັດຜ່ານແອັດມິນບໍ່ຖືກຕ້ອງ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[115] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden my-auto border-2 ${
          mode === 'cancel' ? 'border-rose-200' : 'border-emerald-200'
        }`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 text-white flex items-center justify-between gap-3 ${
            mode === 'cancel'
              ? 'bg-gradient-to-r from-rose-600 to-red-600'
              : 'bg-gradient-to-r from-emerald-600 to-teal-600'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              {mode === 'cancel' ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <RotateCcw className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-extrabold truncate">
                {mode === 'cancel'
                  ? isTh
                    ? `ยืนยันยกเลิกออเดอร์ #${order.orderId} (สิทธิ์แอดมิน)`
                    : isEn
                    ? `Admin Cancel Order #${order.orderId}`
                    : `ຢືນຢັນຍົກເລີກອໍເດີ້ #${order.orderId} (ສິດແອັດມິນ)`
                  : isTh
                  ? `เปลี่ยนสถานะกลับเป็น "จัดส่งสำเร็จ" #${order.orderId}`
                  : isEn
                  ? `Restore Order to Delivered #${order.orderId}`
                  : `ປ່ຽນສະຖານະກັບເປັນ "ຈັດສົ່ງສຳເລັດ" #${order.orderId}`}
              </h3>
              <p className="text-[11px] text-white/90 truncate">
                {order.customerName} ({order.customerPhone})
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {mode === 'cancel' ? (
            <>
              {/* Financial Summary */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">
                    {isTh
                      ? 'ค่าสินค้า (ยอดที่คืนเข้ายอดสะสมได้):'
                      : isEn
                      ? 'Product Subtotal (Refundable Credit):'
                      : 'ຄ່າສິນຄ້າ (ຍອດທີ່ຄືນເຂົ້າຍອດສະສົມ):'}
                  </span>
                  <span className="font-mono-tabular text-sm font-extrabold text-emerald-700">
                    ₭{productSubtotal.toLocaleString('en-US')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {isTh
                      ? 'ค่าบริการระบบ + ค่าจัดส่ง (ไม่รวมในการคืนเงิน):'
                      : isEn
                      ? 'System Fee + Shipping (Non-refundable):'
                      : 'ຄ່າບໍລິການລະບົບ + ຄ່າຈັດສົ່ງ (ບໍ່ລວມໃນການຄືນເງິນ):'}
                  </span>
                  <span className="font-mono-tabular font-semibold">
                    ₭{nonRefundableFees.toLocaleString('en-US')}
                  </span>
                </div>
              </div>

              {/* Choice: Refund to Store Credit OR No Refund */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800">
                  {isTh
                    ? 'เลือกการจัดการยอดเงิน *'
                    : isEn
                    ? 'Select Refund Action *'
                    : 'ເລືອກການຈັດການຍອດເງິນ *'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRefundToStoreCredit(true)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                      refundToStoreCredit
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-200'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold text-xs text-emerald-900">
                      <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        {isTh
                          ? 'คืนเงินเข้ายอดสะสมของลูกค้า'
                          : isEn
                          ? 'Refund to Store Credit'
                          : 'ຄືນເງິນເຂົ້າຍອດສະສົມລູກຄ້າ'}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800/90 leading-snug">
                      {isTh
                        ? `โอนเฉพาะค่าสินค้า ₭${productSubtotal.toLocaleString('en-US')} เข้าโปรไฟล์ลูกค้าทันที`
                        : isEn
                        ? `Credits ₭${productSubtotal.toLocaleString('en-US')} (products only) immediately`
                        : `ໂອນສະເພາະຄ່າສິນຄ້າ ₭${productSubtotal.toLocaleString('en-US')} ເຂົ້າໂປຣໄຟລ໌ລູກຄ້າທັນທີ`}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRefundToStoreCredit(false)}
                    className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                      !refundToStoreCredit
                        ? 'border-rose-500 bg-rose-50 ring-1 ring-rose-200'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold text-xs text-rose-900">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        {isTh
                          ? 'ไม่คืนเงิน'
                          : isEn
                          ? 'No Refund'
                          : 'ບໍ່ຄືນເງິນ'}
                      </span>
                    </div>
                    <p className="text-[11px] text-rose-800/90 leading-snug">
                      {isTh
                        ? 'ยกเลิกออเดอร์โดยไม่โอนเงินคืนเข้ายอดสะสมของลูกค้า'
                        : isEn
                        ? 'Cancel order without crediting customer balance'
                        : 'ຍົກເລີກອໍເດີ້ໂດຍບໍ່ໂອນເງິນຄືນເຂົ້າຍອດສະສົມລູກຄ້າ'}
                    </p>
                  </button>
                </div>
              </div>

              {/* Reason / Comment */}
              <div className="space-y-1.5">
                <label className="block text-xs font-extrabold text-slate-800">
                  {isTh
                    ? 'เหตุผล / คอมเมนต์การยกเลิก (จะส่งแจ้งเตือนลูกค้า) *'
                    : isEn
                    ? 'Cancellation Reason / Comment (Sent to Customer) *'
                    : 'ເຫດຜົນ / ຄອມເມັ້ນການຍົກເລີກ (ຈະສົ່ງແຈ້ງເຕືອນຫາລູກຄ້າ) *'}
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={
                    isTh
                      ? 'ระบุเหตุผลในการยกเลิกออเดอร์ เช่น สินค้าชำรุด, ลูกค้าขอยกเลิก...'
                      : isEn
                      ? 'Enter cancellation reason...'
                      : 'ລະບຸເຫດຜົນໃນການຍົກເລີກອໍເດີ້ ເຊັ່ນ: ສິນຄ້າຊຳລຸດ, ລູກຄ້າຂໍຍົກເລີກ...'
                  }
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-rose-200 bg-white focus:outline-none focus:border-rose-500 resize-none"
                />
              </div>
            </>
          ) : (
            /* Restore Cancelled -> Delivered Explanation + Automatic Clawback Notice */
            <div className="space-y-3">
              {previouslyRefundedCredit > 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2">
                  <p className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      {isTh
                        ? 'ระบบจะหักยอดค่าสินค้ากลับคืนจากยอดสะสมของลูกค้าอัตโนมัติ'
                        : isEn
                        ? 'Automatic Store Credit Clawback'
                        : 'ລະບົບຈະຫັກຍອດຄ່າສິນຄ້າກັບຄືນຈາກຍອດສະສົມລູກຄ້າອັດຕະໂນມັດ'}
                    </span>
                  </p>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {isTh
                      ? `ออเดอร์นี้เคยคืนเงินค่าสินค้าจำนวน ₭${previouslyRefundedCredit.toLocaleString('en-US')} เข้ายอดสะสมของลูกค้าแล้ว เมื่อยืนยันเปลี่ยนกลับเป็น "จัดส่งสำเร็จ" ระบบจะหักยอดดังกล่าวคืนจากยอดสะสมของลูกค้าและโอนกลับเข้ายอดของร้านค้า/แอดมินทันที โดยลูกค้าไม่ต้องโอนจ่ายใหม่`
                      : isEn
                      ? `This order previously refunded ₭${previouslyRefundedCredit.toLocaleString('en-US')} to the customer's Store Credit. Restoring to Delivered will automatically deduct this amount back from the customer's Store Credit and return it to store/admin revenue.`
                      : `ອໍເດີ້ນີ້ເຄີຍຄືນເງິນຄ່າສິນຄ້າຈຳນວນ ₭${previouslyRefundedCredit.toLocaleString('en-US')} ເຂົ້າຍອດສະສົມລູກຄ້າແລ້ວ ເມື່ອຢືນຢັນປ່ຽນກັບເປັນ "ຈັດສົ່ງສຳເລັດ" ລະບົບຈະຫັກຍອດດັ່ງກ່າວຄືນຈາກຍອດສະສົມລູກຄ້າ ແລະ ໂອນກັບເຂົ້າຍອດຮ້ານຄ້າ/ແອັດມິນທັນທີ ໂດຍລູກຄ້າບໍ່ຕ້ອງໂອນຈ່າຍໃໝ່`}
                  </p>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed">
                  {isTh
                    ? 'ยืนยันเปลี่ยนสถานะออเดอร์จาก "ยกเลิก" กลับเป็น "จัดส่งสำเร็จ" (ออเดอร์นี้ไม่ได้มีการโอนเงินคืนเข้ายอดสะสมไว้ก่อนหน้า)'
                    : isEn
                    ? 'Confirm restoring this order from Cancelled back to Delivered (no Store Credit refund was previously issued for this order).'
                    : 'ຢືນຢັນປ່ຽນສະຖານະອໍເດີ້ຈາກ "ຍົກເລີກ" ກັບເປັນ "ຈັດສົ່ງສຳເລັດ" (ອໍເດີ້ນີ້ບໍ່ໄດ້ມີການຄືນເງິນເຂົ້າຍອດສະສົມກ່ອນໜ້ານີ້)'}
                </div>
              )}
            </div>
          )}

          {/* Mandatory Admin Password Confirmation */}
          <div className="space-y-1.5 pt-1 border-t border-slate-100">
            <label className="block text-xs font-extrabold text-slate-800">
              {isTh
                ? 'รหัสผ่านแอดมินเพื่อยืนยันตัวตน *'
                : isEn
                ? 'Admin Password Verification *'
                : 'ລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນຕົວຕົນ *'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={
                  isTh ? 'กรอกรหัสผ่านแอดมิน...' : 'ປ້ອນລະຫັດຜ່ານແອັດມິນ...'
                }
                className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-sky-200 bg-white focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {isTh ? 'ยกเลิก' : isEn ? 'Cancel' : 'ຍົກເລີກ'}
            </button>
            <button
              type="submit"
              data-save-guard="true"
              disabled={
                submitting ||
                !password.trim() ||
                (mode === 'cancel' && !reason.trim())
              }
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-sm cursor-pointer transition-colors ${
                mode === 'cancel'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? isTh
                    ? 'กำลังตรวจสอบ...'
                    : 'ກຳລັງກວດສອບ...'
                  : mode === 'cancel'
                  ? isTh
                    ? 'ยืนยันยกเลิกออเดอร์'
                    : isEn
                    ? 'Confirm Cancellation'
                    : 'ຢືນຢັນຍົກເລີກອໍເດີ້'
                  : isTh
                  ? 'ยืนยันเปลี่ยนกลับเป็นจัดส่งสำเร็จ'
                  : isEn
                  ? 'Confirm Restore Delivered'
                  : 'ຢືນຢັນປ່ຽນກັບເປັນຈັດສົ່ງສຳເລັດ'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
