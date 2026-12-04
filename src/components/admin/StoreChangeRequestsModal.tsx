import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Phone,
  PowerOff,
  Store,
  X,
  XCircle,
} from 'lucide-react';
import {
  StoreChangeFieldKey,
  StoreChangeRequestItem,
  StoreChangeRequestRecord,
} from '../../types/shop';

interface StorePendingClockButtonProps {
  requests: StoreChangeRequestRecord[];
  onClick: () => void;
  label?: string;
}

export const StorePendingClockButton: React.FC<StorePendingClockButtonProps> = ({
  requests,
  onClick,
  label = 'สถานะคำขอแก้ไข',
}) => {
  const pendingItemsCount = useMemo(
    () =>
      requests.reduce(
        (sum, req) =>
          sum + req.items.filter((it) => it.status === 'pending').length,
        0
      ),
    [requests]
  );

  const totalItemsCount = useMemo(
    () => requests.reduce((sum, req) => sum + req.items.length, 0),
    [requests]
  );

  const hasPending = pendingItemsCount > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      title={
        hasPending
          ? `มี ${pendingItemsCount} รายการรอแอดมินอนุมัติ`
          : 'ดูประวัติคำขอเปลี่ยนแปลงข้อมูลร้านค้า'
      }
      className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer shrink-0 ${
        hasPending
          ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900 shadow-xs'
          : 'bg-white hover:bg-sky-50 border-sky-200 text-sky-800'
      }`}
    >
      <span className="relative flex items-center justify-center">
        <Clock
          className={`w-4 h-4 ${
            hasPending ? 'text-amber-600 animate-pulse' : 'text-sky-600'
          }`}
        />
        {hasPending && (
          <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-amber-50" />
        )}
      </span>
      <span className="hidden sm:inline">
        {hasPending ? `รออนุมัติ (${pendingItemsCount})` : label}
      </span>
      {!hasPending && totalItemsCount > 0 && (
        <span className="px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-mono-tabular">
          {totalItemsCount}
        </span>
      )}
    </button>
  );
};

function renderFieldIcon(field: StoreChangeFieldKey) {
  switch (field) {
    case 'name':
      return <Store className="w-4 h-4 text-sky-600 shrink-0" />;
    case 'phone':
      return <Phone className="w-4 h-4 text-emerald-600 shrink-0" />;
    case 'logoUrl':
    case 'bannerUrl':
      return <ImageIcon className="w-4 h-4 text-indigo-600 shrink-0" />;
    case 'close_store':
      return <PowerOff className="w-4 h-4 text-rose-600 shrink-0" />;
  }
}

interface StoreChangeRequestsModalProps {
  open: boolean;
  storeName: string;
  requests: StoreChangeRequestRecord[];
  onClose: () => void;
}

export const StoreChangeRequestsModal: React.FC<
  StoreChangeRequestsModalProps
> = ({ open, storeName, requests, onClose }) => {
  if (!open) return null;

  const flatRows: Array<{
    req: StoreChangeRequestRecord;
    item: StoreChangeRequestItem;
  }> = [];
  requests.forEach((req) => {
    req.items.forEach((item) => {
      flatRows.push({ req, item });
    });
  });

  const pendingCount = flatRows.filter((r) => r.item.status === 'pending').length;
  const approvedCount = flatRows.filter((r) => r.item.status === 'approved').length;
  const rejectedCount = flatRows.filter((r) => r.item.status === 'rejected').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="รายการคำขอเปลี่ยนแปลงข้อมูลร้านค้า"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[88dvh] flex flex-col my-auto"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#0A2540] via-[#0369A1] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold truncate">
                รายการคำขอแก้ไขข้อมูลร้านค้า ({storeName})
              </h3>
              <p className="text-[11px] text-sky-100">
                ติดตามสถานะการอนุมัติจากแอดมินแบบ Real-time · ລາຍການຄຳຂໍປ່ຽນແປງຂໍ້ມູນຮ້ານ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary Strip */}
        <div className="px-5 py-3 bg-sky-50/80 border-b border-sky-100 flex flex-wrap items-center gap-2 text-xs font-bold shrink-0">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900">
            <Clock className="w-3.5 h-3.5" />
            <span>รอตรวจสอบ: {pendingCount}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>อนุมัติแล้ว: {approvedCount}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900">
            <XCircle className="w-3.5 h-3.5" />
            <span>ถูกปฏิเสธ: {rejectedCount}</span>
          </span>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 min-h-0">
          {flatRows.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-500">
              <Clock className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-700">
                ยังไม่มีคำขอเปลี่ยนแปลงข้อมูลร้านค้า
              </p>
              <p className="text-xs text-slate-500">
                เมื่อคุณแก้ไข ชื่อร้าน, เบอร์โทร, โลโก้, แบนเนอร์ หรือขอยกเลิกการเปิดร้าน รายการจะแสดงที่นี่
              </p>
            </div>
          ) : (
            flatRows.map(({ req, item }) => {
              const isImage = item.field === 'logoUrl' || item.field === 'bannerUrl';
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 transition-colors ${
                    item.status === 'pending'
                      ? 'bg-amber-50/40 border-amber-200'
                      : item.status === 'approved'
                      ? 'bg-emerald-50/35 border-emerald-200'
                      : 'bg-rose-50/40 border-rose-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {renderFieldIcon(item.field)}
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-500 font-mono-tabular">
                        {item.reviewedAt || req.createdAt}
                      </span>
                      {item.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-extrabold">
                          <Clock className="w-3 h-3" />
                          <span>รอตรวจสอบ</span>
                        </span>
                      ) : item.status === 'approved' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>อนุมัติแล้ว</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-extrabold">
                          <XCircle className="w-3 h-3" />
                          <span>ถูกปฏิเสธ</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Before -> After Preview */}
                  {isImage ? (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-500">รูปเดิม</p>
                        <div
                          className={`${
                            item.field === 'bannerUrl'
                              ? 'w-32 h-10 rounded-lg bg-slate-900'
                              : 'w-14 h-14 rounded-xl ms-logo-box ms-logo-box-store p-1'
                          } overflow-hidden flex items-center justify-center border border-slate-200`}
                        >
                          {item.oldValue ? (
                            <img
                              src={item.oldValue}
                              alt="เดิม"
                              className={
                                item.field === 'bannerUrl'
                                  ? 'w-full h-full object-cover'
                                  : 'w-full h-full object-contain ms-transparent-logo'
                              }
                            />
                          ) : (
                            <span className="text-[10px] text-slate-400">ไม่มี</span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-sky-500 shrink-0 mt-4" />
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-sky-700">รูปใหม่ที่ขอเปลี่ยน</p>
                        <div
                          className={`${
                            item.field === 'bannerUrl'
                              ? 'w-32 h-10 rounded-lg bg-slate-900'
                              : 'w-14 h-14 rounded-xl ms-logo-box ms-logo-box-store p-1'
                          } overflow-hidden flex items-center justify-center border-2 border-sky-300`}
                        >
                          {item.newValue ? (
                            <img
                              src={item.newValue}
                              alt="ใหม่"
                              className={
                                item.field === 'bannerUrl'
                                  ? 'w-full h-full object-cover'
                                  : 'w-full h-full object-contain ms-transparent-logo'
                              }
                            />
                          ) : (
                            <span className="text-[10px] text-slate-400">-</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 text-xs bg-white/85 rounded-xl px-3 py-2 border border-slate-200/80">
                      <span className="text-slate-500 line-through">
                        {item.oldValue || 'ยังไม่ระบุ'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span
                        className={`font-extrabold ${
                          item.field === 'close_store'
                            ? 'text-rose-700'
                            : 'text-slate-900'
                        }`}
                      >
                        {item.newValue || '-'}
                      </span>
                    </div>
                  )}

                  {item.status === 'rejected' && item.adminComment && (
                    <div className="px-3 py-2 rounded-xl bg-rose-100/80 border border-rose-200 text-xs text-rose-900 font-semibold">
                      <strong>เหตุผลจากแอดมิน:</strong> {item.adminComment}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};

interface StoreClosureRequestModalProps {
  open: boolean;
  storeName: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}

export const StoreClosureRequestModal: React.FC<
  StoreClosureRequestModalProps
> = ({ open, storeName, busy = false, onClose, onConfirm }) => {
  const [reason, setReason] = useState('');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ขอยกเลิกการเปิดร้าน"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border-2 border-rose-200 rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-rose-600 to-red-600 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-200 shrink-0" />
            <h3 className="text-sm sm:text-base font-extrabold">
              ขอยกเลิกการเปิดร้าน (ปิดร้านถาวร)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1 leading-relaxed">
            <p className="font-extrabold">ร้านค้า: {storeName}</p>
            <p>
              คำขอยกเลิกการเปิดร้านจะถูกส่งไปยังแอดมินเพื่อตรวจสอบ เมื่อแอดมินกดอนุมัติ ระบบจะ
              <strong> ลบบัญชีร้านค้านี้ออกโดยอัตโนมัติ </strong>
              พร้อมส่งแจ้งเตือนยืนยันไปยังคุณทันที
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              เหตุผลที่ขอปิดร้าน (ไม่บังคับ)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="เช่น หยุดขายชั่วคราว / เปลี่ยนธุรกิจ..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-rose-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onConfirm(reason.trim());
                setReason('');
                onClose();
              }}
              className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-extrabold cursor-pointer"
            >
              {busy ? 'กำลังส่งคำขอ...' : 'ส่งคำขอปิดร้านให้แอดมิน'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
