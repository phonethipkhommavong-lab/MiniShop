import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerProfile,
  DiscountVoucher,
  OrderRecord,
  VoucherClaimRecord,
  VoucherUsageRecord,
} from '../../types/shop';
import { useCurrency } from '../../context/CurrencyContext';
import { LOGO_VOUCHER_URL } from '../../data/brandLogos';

interface AdminVouchersTabProps {
  language: AppLanguage;
  vouchers: DiscountVoucher[];
  customers?: CustomerProfile[];
  orders?: OrderRecord[];
  onSaveVoucher: (voucher: DiscountVoucher) => void;
  onDeleteVoucher: (voucherId: string) => void;
}

function generateUniqueVoucherCode(existing: DiscountVoucher[]): string {
  const existingSet = new Set(existing.map((v) => v.code.toLowerCase()));
  for (let i = 0; i < 100; i += 1) {
    const digits = String(Math.floor(1000000 + Math.random() * 9000000));
    const candidate = `#minishop${digits}`;
    if (!existingSet.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `#minishop${String(Date.now()).slice(-7)}`;
}

export const AdminVouchersTab: React.FC<AdminVouchersTabProps> = ({
  vouchers,
  customers = [],
  orders = [],
  onSaveVoucher,
  onDeleteVoucher,
}) => {
  const { formatPrice } = useCurrency();
  const todayStr = new Date().toISOString().slice(0, 10);
  const nextMonthStr = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [codeDraft, setCodeDraft] = useState(() =>
    generateUniqueVoucherCode(vouchers)
  );
  const [maxUses, setMaxUses] = useState('50');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(nextMonthStr);
  const [discountAmount, setDiscountAmount] = useState('25000');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<DiscountVoucher | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [detailVoucherId, setDetailVoucherId] = useState<string | null>(null);

  const customerById = useMemo(() => {
    const map = new Map<string, CustomerProfile>();
    customers.forEach((c) => map.set(c.customerId, c));
    return map;
  }, [customers]);

  // Combine tracked claim/use records with live customer & order records for complete visibility
  const voucherDetailsMap = useMemo(() => {
    const result = new Map<
      string,
      {
        claimedList: VoucherClaimRecord[];
        usedList: VoucherUsageRecord[];
        statusLabel: 'ສ້າງແລ້ວ' | 'ຖືກເພີ່ມແລ້ວ' | 'ຖືກໃຊ້ງານແລ້ວ';
        isUsedLocked: boolean;
      }
    >();

    vouchers.forEach((v) => {
      const codeLower = v.code.trim().toLowerCase();
      const claimMap = new Map<string, VoucherClaimRecord>();
      (v.claimedBy || []).forEach((rec) => {
        claimMap.set(rec.customerId, rec);
      });
      customers.forEach((c) => {
        const hasSaved = (c.savedVoucherCodes || []).some(
          (code) => code.trim().toLowerCase() === codeLower
        );
        if (hasSaved && !claimMap.has(c.customerId)) {
          claimMap.set(c.customerId, {
            customerId: c.customerId,
            customerName: c.fullName,
            customerPhone: c.phone,
            customerAvatarUrl: c.avatarUrl,
            claimedAt: '-',
            claimedTimestamp: 0,
          });
        }
      });

      const useMap = new Map<string, VoucherUsageRecord>();
      (v.usedBy || []).forEach((rec) => {
        useMap.set(`${rec.customerId}::${rec.orderId}`, rec);
      });
      orders.forEach((o) => {
        if (
          o.voucherCodeUsed &&
          o.voucherCodeUsed.trim().toLowerCase() === codeLower &&
          o.fulfillmentStage !== 'cancelled'
        ) {
          const key = `${o.customerId}::${o.orderId}`;
          if (!useMap.has(key)) {
            const cust = customerById.get(o.customerId);
            useMap.set(key, {
              customerId: o.customerId,
              customerName: cust?.fullName || o.customerName,
              customerPhone: cust?.phone || o.customerPhone,
              customerAvatarUrl: cust?.avatarUrl,
              orderId: o.orderId,
              discountApplied: o.voucherDiscountAmount || v.discountAmount,
              usedAt: o.paidAt || o.orderDate,
              usedTimestamp: o.orderTimestamp || 0,
            });
          }
        }
      });

      const claimedList = Array.from(claimMap.values());
      const usedList = Array.from(useMap.values());
      const isUsedLocked = v.usedCount > 0 || usedList.length > 0;
      const statusLabel: 'ສ້າງແລ້ວ' | 'ຖືກເພີ່ມແລ້ວ' | 'ຖືກໃຊ້ງານແລ້ວ' =
        isUsedLocked
          ? 'ຖືກໃຊ້ງານແລ້ວ'
          : claimedList.length > 0
          ? 'ຖືກເພີ່ມແລ້ວ'
          : 'ສ້າງແລ້ວ';

      result.set(v.id, { claimedList, usedList, statusLabel, isUsedLocked });
    });

    return result;
  }, [vouchers, customers, orders, customerById]);

  const financialSummary = useMemo(() => {
    let totalCreatedValue = 0;
    let totalUsedValue = 0;
    let totalUsedCount = 0;
    let totalMaxUses = 0;

    vouchers.forEach((v) => {
      const detail = voucherDetailsMap.get(v.id);
      const effectiveUsed = Math.max(v.usedCount, detail?.usedList.length || 0);
      totalCreatedValue += v.discountAmount * Math.max(1, v.maxUses);
      totalUsedValue += v.discountAmount * effectiveUsed;
      totalUsedCount += effectiveUsed;
      totalMaxUses += Math.max(1, v.maxUses);
    });

    const totalRemainingValue = Math.max(0, totalCreatedValue - totalUsedValue);
    return {
      totalCreatedValue,
      totalUsedValue,
      totalRemainingValue,
      totalUsedCount,
      totalMaxUses,
    };
  }, [vouchers, voucherDetailsMap]);

  const detailVoucher = detailVoucherId
    ? vouchers.find((v) => v.id === detailVoucherId) || null
    : null;
  const detailMeta = detailVoucher
    ? voucherDetailsMap.get(detailVoucher.id) || null
    : null;

  const openCreateForm = () => {
    setCodeDraft(generateUniqueVoucherCode(vouchers));
    setMaxUses('50');
    setStartDate(todayStr);
    setEndDate(nextMonthStr);
    setDiscountAmount('25000');
    setShowCreateForm(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMax = Math.max(1, Math.round(Number(maxUses) || 1));
    const cleanDiscount = Math.max(1000, Math.round(Number(discountAmount) || 0));
    const finalCode = codeDraft.trim() || generateUniqueVoucherCode(vouchers);

    const created: DiscountVoucher = {
      id: `vch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: finalCode,
      maxUses: cleanMax,
      usedCount: 0,
      startDate: startDate || todayStr,
      endDate: endDate || nextMonthStr,
      discountAmount: cleanDiscount,
      status: 'active',
      createdAt: new Date().toLocaleString('lo-LA'),
      claimedBy: [],
      usedBy: [],
    };
    onSaveVoucher(created);
    setShowCreateForm(false);
    setFeedbackMsg(`ສ້າງ ແລະ ເປີດໃຊ້ງານບັດສ່ວນຫຼຸດ ${created.code} ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const startEditing = (v: DiscountVoucher) => {
    setEditingId(v.id);
    setEditDraft({ ...v });
  };

  const saveEdit = () => {
    if (!editDraft) return;
    onSaveVoucher({
      ...editDraft,
      maxUses: Math.max(
        editDraft.usedCount,
        Math.round(Number(editDraft.maxUses) || 1)
      ),
      discountAmount: Math.max(
        1000,
        Math.round(Number(editDraft.discountAmount) || 0)
      ),
      updatedAt: new Date().toLocaleString('lo-LA'),
    });
    setEditingId(null);
    setEditDraft(null);
    setFeedbackMsg(`ອັບເດດບັດສ່ວນຫຼຸດ ${editDraft.code} ຮຽບຮ້ອຍແລ້ວ`);
    window.setTimeout(() => setFeedbackMsg(null), 3000);
  };

  const handleCopyCode = (v: DiscountVoucher) => {
    navigator.clipboard?.writeText(v.code).catch(() => {});
    setCopiedId(v.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white border border-rose-200 p-1 flex items-center justify-center shadow-sm shrink-0 overflow-hidden">
            <img
              src={LOGO_VOUCHER_URL}
              alt="ບັດສ່ວນຫຼຸດ"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              ຈັດການ ແລະ ຕິດຕາມບັດສ່ວນຫຼຸດ
            </h3>
            <p className="text-xs text-slate-500">
              ເບິ່ງສະຖານະບັດສ່ວນຫຼຸດທັງໝົດ (ສ້າງແລ້ວ · ລູກຄ້າເກັບແລ້ວ · ໃຊ້ງານແລ້ວ) — ບັດທີ່ຖືກໃຊ້ແລ້ວຈະລັອກບໍ່ໃຫ້ລຶບ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#2563EB] hover:from-[#0369A1] hover:to-[#1D4ED8] text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>ສ້າງບັດສ່ວນຫຼຸດ</span>
        </button>
      </div>

      {/* Top Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-sky-200 rounded-2xl p-4 shadow-xs space-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-sky-600" />
            <span>ມູນຄ່າບັດທີ່ສ້າງທັງໝົດ ({vouchers.length} ລະຫັດ)</span>
          </p>
          <p className="font-mono-tabular text-xl font-extrabold text-sky-900">
            {formatPrice(financialSummary.totalCreatedValue)}
          </p>
          <p className="text-[11px] text-slate-500 font-mono-tabular">
            ສິດທັງໝົດ {financialSummary.totalMaxUses} ຄັ້ງ
          </p>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-xs space-y-1">
          <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>ມູນຄ່າທີ່ຖືກໃຊ້ງານໄປແລ້ວ</span>
          </p>
          <p className="font-mono-tabular text-xl font-extrabold text-emerald-700">
            {formatPrice(financialSummary.totalUsedValue)}
          </p>
          <p className="text-[11px] text-emerald-700 font-mono-tabular">
            ໃຊ້ໄປແລ້ວ {financialSummary.totalUsedCount} ຄັ້ງ
          </p>
        </div>

        <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-xs space-y-1">
          <p className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>ມູນຄ່າຄົງເຫຼືອ</span>
          </p>
          <p className="font-mono-tabular text-xl font-extrabold text-amber-700">
            {formatPrice(financialSummary.totalRemainingValue)}
          </p>
          <p className="text-[11px] text-amber-700 font-mono-tabular">
            ຄົງເຫຼືອ {Math.max(0, financialSummary.totalMaxUses - financialSummary.totalUsedCount)} ສິດ
          </p>
        </div>
      </div>

      {feedbackMsg && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Create Voucher Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-white border-2 border-sky-300 rounded-2xl p-5 sm:p-6 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between">
            <h4 className="font-display text-base font-bold text-sky-950">
              ສ້າງບັດສ່ວນຫຼຸດໃໝ່
            </h4>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                ລະຫັດບັດສ່ວນຫຼຸດ (ສຸ່ມອັດຕະໂນມັດ ຫຼື ພິມລະຫັດເອງ)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={codeDraft}
                  onChange={(e) => setCodeDraft(e.target.value)}
                  placeholder="#minishop1234567"
                  className="flex-1 px-3 py-2 text-sm font-mono-tabular font-bold text-sky-900 bg-sky-50 border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setCodeDraft(generateUniqueVoucherCode(vouchers))}
                  title="ສຸ່ມລະຫັດໃໝ່"
                  className="p-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                ຈຳນວນເງິນສ່ວນຫຼຸດ (ກີບ) *
              </label>
              <input
                type="number"
                min="1000"
                step="1000"
                required
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                ຈຳນວນສິດທີ່ໃຊ້ໄດ້ (ຄັ້ງ) *
              </label>
              <input
                type="number"
                min="1"
                required
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                <span>ວັນທີເລີ່ມໃຊ້ງານ *</span>
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-rose-500" />
                <span>ວັນໝົດອາຍຸ *</span>
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              ຍົກເລີກ
            </button>
            <button
              type="submit"
              data-save-guard="true"
              disabled={!codeDraft.trim() || !(Number(discountAmount) > 0)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>ຢືນຢັນສ້າງ ແລະ ເປີດໃຊ້ງານ</span>
            </button>
          </div>
        </form>
      )}

      {/* Vouchers List */}
      {vouchers.length === 0 ? (
        <div className="bg-white border border-sky-100 rounded-2xl p-10 text-center space-y-2.5">
          <div className="w-16 h-16 rounded-2xl bg-rose-50/60 border border-rose-100 p-2 mx-auto flex items-center justify-center">
            <img
              src={LOGO_VOUCHER_URL}
              alt="ບັດສ່ວນຫຼຸດ"
              className="w-full h-full object-contain"
            />
          </div>
          <p className="text-sm font-bold text-slate-700">
            ຍັງບໍ່ມີບັດສ່ວນຫຼຸດໃນລະບົບ
          </p>
          <p className="text-xs text-slate-500">
            ກົດປຸ່ມ "ສ້າງບັດສ່ວນຫຼຸດ" ດ້ານເທິງເພື່ອສຸ່ມລະຫັດ #minishopXXXXXXX ໃບທຳອິດ
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {vouchers.map((v) => {
            const isEditing = editingId === v.id && editDraft;
            const meta = voucherDetailsMap.get(v.id);
            const statusLabel = meta?.statusLabel || 'ສ້າງແລ້ວ';
            const isUsedLocked = Boolean(meta?.isUsedLocked);
            const claimedCount = meta?.claimedList.length || 0;
            const effectiveUsed = Math.max(v.usedCount, meta?.usedList.length || 0);

            const statusBadgeCls =
              statusLabel === 'ຖືກໃຊ້ງານແລ້ວ'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : statusLabel === 'ຖືກເພີ່ມແລ້ວ'
                ? 'bg-amber-50 text-amber-800 border-amber-300'
                : 'bg-sky-50 text-sky-800 border-sky-200';

            return (
              <div
                key={v.id}
                onClick={() => {
                  if (!isEditing) setDetailVoucherId(v.id);
                }}
                className={`bg-white border rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs transition-all ${
                  isEditing
                    ? 'border-sky-400'
                    : 'border-sky-200 hover:border-sky-400 hover:shadow-md cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white border border-rose-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={LOGO_VOUCHER_URL}
                        alt="ບັດສ່ວນຫຼຸດ"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-tabular text-sm sm:text-base font-extrabold text-sky-900 tracking-tight truncate">
                          {v.code}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCode(v);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-[10px] font-bold border border-sky-200 cursor-pointer"
                        >
                          {copiedId === v.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === v.id ? 'ຄັດລອກແລ້ວ' : 'ຄັດລອກ'}</span>
                        </button>
                      </div>
                      <p className="text-sm font-bold text-emerald-700 font-mono-tabular">
                        ສ່ວນຫຼຸດ {formatPrice(v.discountAmount)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border shrink-0 ${statusBadgeCls}`}
                  >
                    {statusLabel}
                  </span>
                </div>

                {isEditing ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="p-3.5 rounded-xl bg-[#F6FBFE] border border-sky-200 space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          ສ່ວນຫຼຸດ (ກີບ)
                        </label>
                        <input
                          type="number"
                          min="1000"
                          value={editDraft.discountAmount}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              discountAmount: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          ຈຳນວນສິດສູງສຸດ
                        </label>
                        <input
                          type="number"
                          min={editDraft.usedCount}
                          value={editDraft.maxUses}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              maxUses: Number(e.target.value) || 1,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          ວັນເລີ່ມ
                        </label>
                        <input
                          type="date"
                          value={editDraft.startDate}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              startDate: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600">
                          ວັນໝົດອາຍຸ
                        </label>
                        <input
                          type="date"
                          value={editDraft.endDate}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              endDate: e.target.value,
                            })
                          }
                          className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={editDraft.status}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            status: e.target.value as 'active' | 'inactive',
                          })
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-sky-200 rounded-lg"
                      >
                        <option value="active">ສະຖານະ: ເປີດໃຊ້ງານ</option>
                        <option value="inactive">ສະຖານະ: ປິດໃຊ້ງານ</option>
                      </select>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditDraft(null);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer"
                        >
                          ຍົກເລີກ
                        </button>
                        <button
                          type="button"
                          data-save-guard="true"
                          disabled={
                            !editDraft || JSON.stringify(editDraft) === JSON.stringify(v)
                          }
                          onClick={saveEdit}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>ບັນທຶກ</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>ໃຊ້ໄປແລ້ວ / ສິດທັງໝົດ:</span>
                      <span className="font-mono-tabular font-bold text-slate-900">
                        {effectiveUsed} / {v.maxUses} ຄັ້ງ
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>ລູກຄ້າເພີ່ມເຂົ້າກະເປົາແລ້ວ:</span>
                      <span className="font-mono-tabular font-bold text-amber-800">
                        {claimedCount} ຄົນ
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>ໄລຍະເວລາໃຊ້ງານ:</span>
                      <span className="font-mono-tabular text-slate-800">
                        {v.startDate} – {v.endDate}
                      </span>
                    </div>
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 flex-wrap"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailVoucherId(v.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>ລາຍລະອຽດ</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditing(v)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-bold cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>ແກ້ໄຂ</span>
                        </button>
                        {isUsedLocked ? (
                          <span
                            title="ບັດທີ່ຖືກໃຊ້ງານແລ້ວ ບໍ່ສາມາດລຶບໄດ້"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 font-bold cursor-not-allowed"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>ລັອກ</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDeleteVoucher(v.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ລຶບ</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Voucher Full Tracking Detail Modal */}
      {detailVoucher && detailMeta && (
        <div
          className="fixed inset-0 z-[80] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDetailVoucherId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0C4A6E] to-[#0284C7] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-sky-200 font-semibold">
                  ລາຍລະອຽດການຕິດຕາມບັດສ່ວນຫຼຸດ
                </p>
                <h4 className="font-mono-tabular text-lg font-extrabold truncate">
                  {detailVoucher.code} · ສ່ວນຫຼຸດ {formatPrice(detailVoucher.discountAmount)}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setDetailVoucherId(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-100">
                  <p className="text-[11px] text-slate-500">ສະຖານະ</p>
                  <p className="font-bold text-sky-900 mt-0.5">
                    {detailMeta.statusLabel}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] text-slate-500">ເວລາສ້າງບັດ</p>
                  <p className="font-mono-tabular font-bold text-slate-800 mt-0.5">
                    {detailVoucher.createdAt || '-'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <p className="text-[11px] text-amber-800">ເພີ່ມເຂົ້າບັນຊີແລ້ວ</p>
                  <p className="font-mono-tabular font-extrabold text-amber-900 mt-0.5">
                    {detailMeta.claimedList.length} ຄົນ
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[11px] text-emerald-800">ຖືກໃຊ້ງານແລ້ວ</p>
                  <p className="font-mono-tabular font-extrabold text-emerald-900 mt-0.5">
                    {Math.max(detailVoucher.usedCount, detailMeta.usedList.length)} /{' '}
                    {detailVoucher.maxUses} ຄັ້ງ
                  </p>
                </div>
              </div>

              {/* Used History Section */}
              <div className="space-y-2">
                <h5 className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>ປະຫວັດລູກຄ້າທີ່ໃຊ້ບັດສ່ວນຫຼຸດແລ້ວ ({detailMeta.usedList.length})</span>
                </h5>
                {detailMeta.usedList.length === 0 ? (
                  <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                    ຍັງບໍ່ມີລູກຄ້າໃຊ້ບັດສ່ວນຫຼຸດໃບນີ້ໃນຄຳສັ່ງຊື້
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detailMeta.usedList.map((u, idx) => (
                      <div
                        key={`use-${u.customerId}-${u.orderId}-${idx}`}
                        className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
                            {u.customerAvatarUrl ? (
                              <img
                                src={u.customerAvatarUrl}
                                alt={u.customerName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-4 h-4 text-emerald-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {u.customerName}{' '}
                              <span className="font-mono-tabular text-sky-800">
                                ({u.customerId})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-600 font-mono-tabular">
                              ເບີໂທ: {u.customerPhone} · ເວລາໃຊ້ງານ: {u.usedAt}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-white border border-emerald-300 font-mono-tabular font-extrabold text-emerald-800">
                            ເລກອໍເດີ້: #{u.orderId}
                          </span>
                          <p className="text-[11px] font-mono-tabular text-emerald-700 mt-0.5">
                            ຫຼຸດ {formatPrice(u.discountApplied ?? detailVoucher.discountAmount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Claimed History Section */}
              <div className="space-y-2">
                <h5 className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>ລາຍຊື່ລູກຄ້າທີ່ເພີ່ມບັດເຂົ້າບັນຊີແລ້ວ ({detailMeta.claimedList.length})</span>
                </h5>
                {detailMeta.claimedList.length === 0 ? (
                  <p className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                    ຍັງບໍ່ມີລູກຄ້າເພີ່ມບັດສ່ວນຫຼຸດໃບນີ້
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detailMeta.claimedList.map((c, idx) => (
                      <div
                        key={`claim-${c.customerId}-${idx}`}
                        className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 flex flex-wrap items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-white border border-amber-200 overflow-hidden flex items-center justify-center shrink-0">
                            {c.customerAvatarUrl ? (
                              <img
                                src={c.customerAvatarUrl}
                                alt={c.customerName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-4 h-4 text-amber-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              {c.customerName}{' '}
                              <span className="font-mono-tabular text-sky-800">
                                ({c.customerId})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-600 font-mono-tabular">
                              ເບີໂທ: {c.customerPhone}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-amber-900 bg-white px-2.5 py-1 rounded-lg border border-amber-200">
                          ເພີ່ມເມື່ອ: {c.claimedAt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
