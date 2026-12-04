import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  BellRing,
  Calendar,
  Camera,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Landmark,
  Lock,
  Maximize2,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminExpenseCategory,
  AdminExpenseRecord,
  AppLanguage,
  BankAccountSettings,
  CustomerBankId,
  OrderRecord,
  OrderTrackingStatus,
  Product,
} from '../../types/shop';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from '../BankLogos';
import { ADMIN_I18N } from '../../i18n/adminTranslations';
import {
  compressImageFileToDataUrl,
  sanitizeImageUrl,
} from '../../utils/safeImage';
import { verifyAdminPassword } from '../../services/adminAuthService';
import { resolveOrderStage } from '../CartOrderStatusPanels';
import { ImageLightboxModal } from '../ImageLightboxModal';
import { LiveCameraCaptureModal } from '../LiveCameraCaptureModal';
import {
  AdminCancelModalMode,
  AdminCancelOrderModal,
} from './AdminCancelOrderModal';
import {
  AdminOrderStageOptions,
  isOrderStageOptionSelectable,
} from '../../utils/orderStageRules';
import {
  computeOrderCost,
  FinanceReportCategory,
  FinanceReportFullscreenModal,
  FinanceReportPreset,
  getPresetDateRange,
  GoogleSheetsExportPayload,
} from './FinanceReportFullscreenModal';
import { MonthlyFinanceStackedChart } from './MonthlyFinanceStackedChart';

export const DEFAULT_ADMIN_QR_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-11-28_at_08.01.45_043ab09f.jpeg';

interface AdminPaymentsTabProps {
  language: AppLanguage;
  bankSettings: BankAccountSettings;
  onSaveBankSettings: (settings: BankAccountSettings) => void;
  orders: OrderRecord[];
  adminExpenses: AdminExpenseRecord[];
  onAddAdminExpense: (expense: AdminExpenseRecord) => void;
  onUpdateAdminExpense?: (expense: AdminExpenseRecord) => void;
  onDeleteAdminExpense: (expenseId: string) => void;
  onConfirmBankPaymentReceived: (orderId: string) => void;
  onRejectBankPayment: (orderId: string) => void;
  onUpdateOrderTrackingStatus: (orderId: string, status: OrderTrackingStatus) => void;
  onAdminUpdateOrderStage?: (
    orderId: string,
    stage: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled',
    note?: string,
    proofImageUrl?: string,
    options?: AdminOrderStageOptions
  ) => void;
  onOpenReceipt: (order: OrderRecord) => void;
  products?: Product[];
  onExportFinanceReportToGoogleSheets?: (
    payload: GoogleSheetsExportPayload
  ) => Promise<{ spreadsheetUrl: string }>;
  isShopOwnerView?: boolean;
  scopedStoreId?: string;
  scopedStoreName?: string;
}

type BankEditStep = 'view' | 'pick-bank' | 'enter-details';
type LedgerFilter = 'all' | 'income' | 'expense';

const LEGACY_SAMPLE_NAMES = new Set(['MINI SHOP LIFESTYLE', 'MINI SHOP']);
const LEGACY_SAMPLE_NUMBERS = new Set(['010120001234567001']);

function isRealBankConfigured(settings: BankAccountSettings): boolean {
  const cleanName = (settings.accountName || '').trim();
  const cleanNum = (settings.accountNumber || '').replace(/[^0-9]/g, '');
  if (!cleanName || cleanNum.length < 6) return false;
  if (
    LEGACY_SAMPLE_NAMES.has(cleanName.toUpperCase()) ||
    LEGACY_SAMPLE_NUMBERS.has(cleanNum)
  ) {
    return false;
  }
  return true;
}

export const AdminPaymentsTab: React.FC<AdminPaymentsTabProps> = ({
  language,
  bankSettings,
  onSaveBankSettings,
  orders,
  adminExpenses,
  onAddAdminExpense,
  onUpdateAdminExpense,
  onDeleteAdminExpense,
  onConfirmBankPaymentReceived,
  onRejectBankPayment,
  onUpdateOrderTrackingStatus,
  onAdminUpdateOrderStage,
  onOpenReceipt,
  products = [],
  onExportFinanceReportToGoogleSheets,
  isShopOwnerView = false,
  scopedStoreId,
  scopedStoreName,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const [stageDrafts, setStageDrafts] = useState<
    Record<string, 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled'>
  >({});
  const [confirmedStageId, setConfirmedStageId] = useState<string | null>(null);
  const [slipLightboxUrl, setSlipLightboxUrl] = useState<string | null>(null);
  const [pendingProofCapture, setPendingProofCapture] = useState<{
    orderId: string;
    stage: 'packing' | 'delivered';
  } | null>(null);
  const [cancelModalState, setCancelModalState] = useState<{
    order: OrderRecord;
    mode: AdminCancelModalMode;
  } | null>(null);

  // Financial Report Fullscreen Modal & Filter Launcher state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportPreset, setReportPreset] = useState<FinanceReportPreset | null>('all');
  const [reportCategory, setReportCategory] = useState<FinanceReportCategory>('all');

  const bankIsBound = isRealBankConfigured(bankSettings);

  // Single primary Admin receiving account editor state
  const [editStep, setEditStep] = useState<BankEditStep>('view');
  const [selectedBankId, setSelectedBankId] = useState<CustomerBankId>(
    bankSettings.bankId || 'bcel_one'
  );
  const [accountName, setAccountName] = useState(
    bankIsBound ? bankSettings.accountName : ''
  );
  const [accountNumber, setAccountNumber] = useState(
    bankIsBound ? bankSettings.accountNumber : ''
  );
  const [qrCodeImageUrl, setQrCodeImageUrl] = useState(
    sanitizeImageUrl(bankSettings.qrCodeImageUrl, DEFAULT_ADMIN_QR_IMAGE)
  );
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [formError, setFormError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  // Income / Expense Ledger state
  const [ledgerFilter, setLedgerFilter] = useState<LedgerFilter>('all');
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseCategory, setExpenseCategory] =
    useState<AdminExpenseCategory>('supplier');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');
  const [expenseError, setExpenseError] = useState('');
  const [expenseSavedMsg, setExpenseSavedMsg] = useState('');

  // Inline Edit Expense state
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [editExpTitle, setEditExpTitle] = useState('');
  const [editExpCategory, setEditExpCategory] =
    useState<AdminExpenseCategory>('supplier');
  const [editExpAmount, setEditExpAmount] = useState('');
  const [editExpNote, setEditExpNote] = useState('');

  const activeBankOption =
    CUSTOMER_BANK_OPTIONS.find((b) => b.id === bankSettings.bankId) ||
    CUSTOMER_BANK_OPTIONS[0];
  const editingBankOption =
    CUSTOMER_BANK_OPTIONS.find((b) => b.id === selectedBankId) ||
    CUSTOMER_BANK_OPTIONS[0];

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'ລໍຖ້າຊຳລະ'),
    [orders]
  );
  const awaitingApprovalOrders = useMemo(
    () => pendingOrders.filter((o) => o.paymentApprovalState !== 'rejected'),
    [pendingOrders]
  );
  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'ຈ່າຍແລ້ວ'),
    [orders]
  );

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // Automatic Real-Time Financial Summary (Income from Approved Orders vs Cost & Expenses)
  const financialTotals = useMemo(() => {
    let totalIncome = 0;
    let totalProductSales = 0;
    let totalProductCost = 0;
    let totalSystemFee = 0;
    let totalShippingFee = 0;

    paidOrders.forEach((order) => {
      totalIncome += Number(order.total || 0);
      totalProductSales += Number(order.subtotal || 0);
      totalProductCost += computeOrderCost(order, productById);
      totalSystemFee += Number(order.systemFee || 0);
      totalShippingFee += Number(order.shippingFee || 0);
    });

    const totalExpenses = adminExpenses.reduce(
      (sum, item) => sum + Number(item.amount || 0),
      0
    );
    const netBalance = totalIncome - totalExpenses;
    const netProfit =
      totalIncome - totalProductCost - totalExpenses - totalShippingFee;

    return {
      totalIncome,
      totalProductSales,
      totalProductCost,
      totalSystemFee,
      totalShippingFee,
      totalExpenses,
      netBalance,
      netProfit,
    };
  }, [paidOrders, adminExpenses, productById]);

  const categoryLabels: Record<AdminExpenseCategory, string> = {
    shipping: t.expenseCatShipping,
    supplier: t.expenseCatSupplier,
    packaging: t.expenseCatPackaging,
    marketing: t.expenseCatMarketing,
    other: t.expenseCatOther,
  };

  type LedgerRow =
    | {
        kind: 'income';
        id: string;
        timestamp: number;
        dateLabel: string;
        amount: number;
        order: OrderRecord;
      }
    | {
        kind: 'expense';
        id: string;
        timestamp: number;
        dateLabel: string;
        amount: number;
        expense: AdminExpenseRecord;
      };

  const ledgerRows = useMemo<LedgerRow[]>(() => {
    const incomeRows: LedgerRow[] = paidOrders.map((order) => ({
      kind: 'income',
      id: `inc-${order.orderId}`,
      timestamp: order.orderTimestamp || 0,
      dateLabel: order.paidAt || order.orderDate,
      amount: Number(order.total || 0),
      order,
    }));

    const expenseRows: LedgerRow[] = adminExpenses.map((expense) => ({
      kind: 'expense',
      id: `exp-${expense.id}`,
      timestamp: expense.timestamp || 0,
      dateLabel: expense.createdAt,
      amount: Number(expense.amount || 0),
      expense,
    }));

    const combined =
      ledgerFilter === 'income'
        ? incomeRows
        : ledgerFilter === 'expense'
        ? expenseRows
        : [...incomeRows, ...expenseRows];

    return combined.sort((a, b) => b.timestamp - a.timestamp);
  }, [paidOrders, adminExpenses, ledgerFilter]);

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setExpenseError('');
    setExpenseSavedMsg('');

    const cleanTitle = expenseTitle.trim();
    const numericAmount = Number(expenseAmount.replace(/[^0-9.]/g, ''));
    if (!cleanTitle || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setExpenseError(t.expenseValidationError);
      return;
    }

    const locale =
      language === 'th'
        ? 'th-TH'
        : language === 'en'
        ? 'en-US'
        : language === 'zh'
        ? 'zh-CN'
        : 'lo-LA';

    const newExpense: AdminExpenseRecord = {
      id: `EXP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      title: cleanTitle,
      category: expenseCategory,
      amount: Math.round(numericAmount),
      note: expenseNote.trim() || undefined,
      createdAt: new Date().toLocaleString(locale),
      timestamp: Date.now(),
      storeId: scopedStoreId || undefined,
      storeName: scopedStoreName || undefined,
    };

    onAddAdminExpense(newExpense);
    setExpenseTitle('');
    setExpenseAmount('');
    setExpenseNote('');
    setExpenseSavedMsg(t.expenseAddedSuccess);
    window.setTimeout(() => setExpenseSavedMsg(''), 3000);
  };

  const startEditExpense = (expense: AdminExpenseRecord) => {
    setEditingExpenseId(expense.id);
    setEditExpTitle(expense.title);
    setEditExpCategory(expense.category);
    setEditExpAmount(String(expense.amount));
    setEditExpNote(expense.note || '');
  };

  const handleSaveEditExpense = (original: AdminExpenseRecord) => {
    if (!onUpdateAdminExpense) return;
    const cleanTitle = editExpTitle.trim();
    const numericAmount = Number(editExpAmount.replace(/[^0-9.]/g, ''));
    if (!cleanTitle || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      return;
    }
    onUpdateAdminExpense({
      ...original,
      title: cleanTitle,
      category: editExpCategory,
      amount: Math.round(numericAmount),
      note: editExpNote.trim() || undefined,
      storeId: original.storeId || scopedStoreId || undefined,
      storeName: original.storeName || scopedStoreName || undefined,
    });
    setEditingExpenseId(null);
  };

  const openBankEditor = () => {
    setSelectedBankId(bankSettings.bankId || 'bcel_one');
    setAccountName(bankIsBound ? bankSettings.accountName : '');
    setAccountNumber(bankIsBound ? bankSettings.accountNumber : '');
    setQrCodeImageUrl(
      sanitizeImageUrl(bankSettings.qrCodeImageUrl, DEFAULT_ADMIN_QR_IMAGE)
    );
    setAdminPassword('');
    setPasswordVerified(false);
    setFormError('');
    setSaveMessage('');
    setEditStep('pick-bank');
  };

  const handleChooseBank = (bankId: CustomerBankId) => {
    setSelectedBankId(bankId);
    setFormError('');
    setPasswordVerified(false);
    setAdminPassword('');
    setEditStep('enter-details');
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 900, 0.9);
      setQrCodeImageUrl(dataUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.qrUploadError);
    } finally {
      e.target.value = '';
    }
  };

  const handleVerifyAdminPassword = async (): Promise<boolean> => {
    const cleanPass = adminPassword.trim();
    if (!cleanPass) {
      setFormError(t.adminPasswordPlaceholder);
      return false;
    }
    setIsVerifyingPassword(true);
    setFormError('');
    try {
      await verifyAdminPassword(cleanPass);
      setPasswordVerified(true);
      return true;
    } catch (err) {
      setPasswordVerified(false);
      setFormError(err instanceof Error ? err.message : t.adminPasswordPlaceholder);
      return false;
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  const handleSubmitBankAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSaveMessage('');

    const cleanName = accountName.trim();
    const cleanNumber = accountNumber.replace(/[^0-9]/g, '');

    if (!cleanName || /\d/.test(cleanName)) {
      setFormError(t.accountNameNoDigitsError);
      return;
    }
    if (cleanNumber.length < 6) {
      setFormError(t.accountNumberMinLengthError);
      return;
    }
    if (!qrCodeImageUrl) {
      setFormError(t.qrRequiredError);
      return;
    }

    // Always re-verify Admin password on the server before saving
    let isVerified = passwordVerified;
    if (!isVerified) {
      isVerified = await handleVerifyAdminPassword();
    }
    if (!isVerified) return;

    const locale =
      language === 'th'
        ? 'th-TH'
        : language === 'en'
        ? 'en-US'
        : language === 'zh'
        ? 'zh-CN'
        : 'lo-LA';

    onSaveBankSettings({
      bankId: editingBankOption.id,
      bankName: editingBankOption.shortName,
      accountName: cleanName,
      accountNumber: cleanNumber,
      qrCodeImageUrl: sanitizeImageUrl(qrCodeImageUrl, DEFAULT_ADMIN_QR_IMAGE),
      isConfigured: true,
      updatedAt: new Date().toLocaleString(locale),
    });

    setAdminPassword('');
    setPasswordVerified(false);
    setEditStep('view');
    setSaveMessage(t.bankSavedSuccess);
    window.setTimeout(() => setSaveMessage(''), 3500);
  };

  return (
    <div className="space-y-6">
      {/* =====================================================================
          SECTION 1: INSTANT LIVE QR PAYMENT APPROVAL QUEUE (TOP OF TAB)
          ===================================================================== */}
      <div
        className={`rounded-2xl p-5 sm:p-6 border-2 transition-colors space-y-4 ${
          awaitingApprovalOrders.length > 0
            ? 'bg-gradient-to-br from-amber-50 via-white to-amber-50/70 border-amber-400 shadow-sm'
            : 'bg-white border-sky-200'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/70">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                awaitingApprovalOrders.length > 0
                  ? 'bg-amber-500 text-white animate-pulse shadow-xs'
                  : 'bg-sky-50 text-sky-600 border border-sky-200'
              }`}
            >
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-950 flex flex-wrap items-center gap-2">
                <span>{t.pendingPaymentsTitle}</span>
                {awaitingApprovalOrders.length > 0 && (
                  <span className="font-mono-tabular text-xs font-bold px-2.5 py-0.5 rounded-lg bg-rose-600 text-white animate-pulse">
                    {awaitingApprovalOrders.length}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {t.pendingPaymentsSubtitle}
              </p>
            </div>
          </div>

          <span className="font-mono-tabular text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 self-start sm:self-center shrink-0">
            {pendingOrders.length} {t.billsUnit}
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="py-6 text-center rounded-xl bg-sky-50/50 border border-dashed border-sky-200">
            <p className="text-sm font-semibold text-slate-600">
              {t.noPendingPayments}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.map((order) => {
              const isRejected = order.paymentApprovalState === 'rejected';
              return (
                <div
                  key={order.orderId}
                  className={`p-4 rounded-2xl border-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isRejected
                      ? 'bg-rose-50/70 border-rose-300'
                      : 'bg-white border-amber-300 shadow-xs'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-sm font-extrabold text-sky-950">
                        #{order.orderId}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        · {order.customerName}
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-600">
                        ({order.customerPhone})
                      </span>

                      {isRejected ? (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-rose-600 text-white">
                          {t.rejectedNotReceivedBadge}
                        </span>
                      ) : order.paymentSlipUrl ? (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300">
                          {t.slipAttachedBadge} · {t.waitingAdminApprovalBadge}
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-amber-500 text-white">
                          {t.waitingAdminApprovalBadge}
                        </span>
                      )}

                      {order.gmailAlertSent && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {t.gmailAlertSentBadge}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      {order.itemsSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>{order.paymentAccountUsed}</span>
                      <span>
                        {t.amountLabel}:{' '}
                        <strong className="font-mono-tabular text-base text-sky-800">
                          ₭{order.total.toLocaleString('en-US')}
                        </strong>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        ({t.incomeProductSalesLabel}: ₭
                        {order.subtotal.toLocaleString('en-US')} ·{' '}
                        {t.incomeSystemFeeLabel}: ₭
                        {(order.systemFee || 0).toLocaleString('en-US')} ·{' '}
                        {t.incomeShippingFeeLabel}: ₭
                        {order.shippingFee.toLocaleString('en-US')})
                      </span>
                    </div>

                    {order.paymentSlipUrl && (
                      <div className="pt-1 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSlipLightboxUrl(order.paymentSlipUrl || null)}
                          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 hover:bg-sky-100 transition-colors cursor-pointer"
                        >
                          <img
                            src={order.paymentSlipUrl}
                            alt="Transfer slip"
                            className="w-10 h-10 object-cover rounded-lg border border-sky-200 bg-white"
                          />
                          <span className="text-[11px] font-bold text-sky-900">
                            {t.slipAttachedBadge}
                            {order.paymentSlipNote
                              ? ` · ${order.paymentSlipNote}`
                              : ''}
                          </span>
                        </button>
                      </div>
                    )}

                    {isRejected && order.paymentRejectedAt && (
                      <p className="text-[11px] text-rose-700 font-medium">
                        {t.rejectedAtPrefix} {order.paymentRejectedAt}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onConfirmBankPaymentReceived(order.orderId)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors whitespace-nowrap shadow-xs"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{t.approvePaymentBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRejectBankPayment(order.orderId)}
                      className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-colors whitespace-nowrap border-2 ${
                        isRejected
                          ? 'text-rose-800 bg-rose-100 border-rose-300'
                          : 'text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-300'
                      }`}
                    >
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>{t.rejectPaymentBtn}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          SECTION 2: AUTOMATIC INCOME & EXPENSE SUMMARY + ADD EXPENSE + LEDGER
          ===================================================================== */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="pb-4 border-b border-sky-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-extrabold text-sky-950 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sky-600 shrink-0" />
              <span>
                {t.financeSummaryTitle}
                {isShopOwnerView && scopedStoreName ? ` · ${scopedStoreName}` : ''}
              </span>
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {isShopOwnerView
                ? 'ສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍສະເພາະຮ້ານຄ້າຂອງທ່ານເທົ່ານັ້ນ (ຄຳນວນອັດຕະໂນມັດຈາກຄຳສັ່ງຊື້ທີ່ຊຳລະແລ້ວ)'
                : t.financeSummarySubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isShopOwnerView && scopedStoreName && (
              <span className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-800">
                ຮ້ານ: {scopedStoreName}
              </span>
            )}
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-gradient-to-r from-[#0284C7] to-[#2563EB] hover:opacity-95 rounded-xl shadow-xs transition-all whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 shrink-0" />
              <span>ເປີດລາຍງານສະຫຼຸບເຕັມຈໍ</span>
            </button>
          </div>
        </div>

        {/* Report Filter & Full-Screen Launcher Bar */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F0F9FF] via-white to-[#EEF2FF] border border-sky-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-sky-950 flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-sky-600 shrink-0" />
              <span>ລະບົບລາຍງານລາຍຮັບ-ລາຍຈ່າຍ & ສົ່ງອອກ (ຮູບພາບ / Excel / Google Sheets)</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: '1m', label: '1 ເດືອນ' },
                  { id: '3m', label: '3 ເດືອນ' },
                  { id: '6m', label: '6 ເດືອນ' },
                  { id: '1y', label: '1 ປີ' },
                  { id: 'all', label: 'ທັງໝົດ' },
                ] as Array<{ id: FinanceReportPreset; label: string }>
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    const range = getPresetDateRange(preset.id);
                    setReportPreset(preset.id);
                    setReportStartDate(range.startDate);
                    setReportEndDate(range.endDate);
                  }}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                    reportPreset === preset.id
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-sky-900 border-sky-200 hover:bg-sky-50'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-sky-600" />
                <span>ວັນທີເລີ່ມຕົ້ນ</span>
              </label>
              <input
                type="date"
                value={reportStartDate}
                onChange={(e) => {
                  setReportStartDate(e.target.value);
                  setReportPreset(null);
                }}
                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-rose-500" />
                <span>ວັນທີສິ້ນສຸດ</span>
              </label>
              <input
                type="date"
                value={reportEndDate}
                onChange={(e) => {
                  setReportEndDate(e.target.value);
                  setReportPreset(null);
                }}
                className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="lg:col-span-3 space-y-1">
              <label className="text-[11px] font-bold text-slate-600 block">
                ເລືອກໝວດໝູ່ລາຍງານ
              </label>
              <select
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(e.target.value as FinanceReportCategory)
                }
                className="w-full px-3 py-1.5 text-xs font-bold bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              >
                <option value="all">ຍອດທັງໝົດ</option>
                <option value="shipping">ຍອດຄ່າຈັດສົ່ງ</option>
                <option value="income">ຍອດລາຍຮັບ</option>
                <option value="expense">ຍອດລາຍຈ່າຍ</option>
                <option value="profit">ກຳໄລສຸດທິ</option>
              </select>
            </div>

            <div className="lg:col-span-3">
              <button
                type="button"
                onClick={() => setReportModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                <span>ເບິ່ງຕາຕະລາງ & ສົ່ງອອກ</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Financial KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
            <div className="flex items-center justify-between text-emerald-800">
              <span className="text-xs font-bold">{t.totalIncomeLabel}</span>
              <TrendingUp className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-2xl font-extrabold text-emerald-950">
              +₭{financialTotals.totalIncome.toLocaleString('en-US')}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-1.5">
            <div className="flex items-center justify-between text-rose-800">
              <span className="text-xs font-bold">{t.totalExpenseLabel}</span>
              <TrendingDown className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-2xl font-extrabold text-rose-950">
              -₭{financialTotals.totalExpenses.toLocaleString('en-US')}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200 space-y-1.5">
            <div className="flex items-center justify-between text-indigo-900">
              <span className="text-xs font-bold">ກຳໄລສຸດທິ (ຫັກຕົ້ນທຶນແລ້ວ)</span>
              <Wallet className="w-4 h-4 shrink-0" />
            </div>
            <p
              className={`font-mono-tabular text-2xl font-extrabold ${
                financialTotals.netProfit >= 0 ? 'text-indigo-950' : 'text-rose-700'
              }`}
            >
              {financialTotals.netProfit >= 0 ? '+' : '-'}₭
              {Math.abs(financialTotals.netProfit).toLocaleString('en-US')}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-slate-700">
              <span className="text-xs font-bold">{t.approvedBillsCountLabel}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <p className="font-mono-tabular text-2xl font-extrabold text-slate-900">
              {paidOrders.length}{' '}
              <span className="text-sm font-semibold text-slate-500">
                {t.billsUnit}
              </span>
            </p>
          </div>
        </div>

        {/* Automatic Income & Cost Breakdown Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-3.5 rounded-2xl bg-[#F6FBFE] border border-sky-100 text-xs">
          <div className="flex items-center justify-between sm:block sm:space-y-0.5">
            <span className="text-slate-600 font-medium">
              {t.incomeProductSalesLabel}
            </span>
            <p className="font-mono-tabular text-sm font-bold text-slate-900">
              ₭{financialTotals.totalProductSales.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block sm:space-y-0.5 lg:border-l lg:border-sky-200 lg:pl-3">
            <span className="text-amber-700 font-semibold">
              ຕົ້ນທຶນສິນຄ້າລວມ
            </span>
            <p className="font-mono-tabular text-sm font-bold text-amber-800">
              ₭{financialTotals.totalProductCost.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block sm:space-y-0.5 lg:border-l lg:border-sky-200 lg:pl-3">
            <span className="text-slate-600 font-medium">
              {t.incomeSystemFeeLabel}
            </span>
            <p className="font-mono-tabular text-sm font-bold text-sky-800">
              ₭{financialTotals.totalSystemFee.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block sm:space-y-0.5 lg:border-l lg:border-sky-200 lg:pl-3">
            <span className="text-slate-600 font-medium">
              {t.incomeShippingFeeLabel}
            </span>
            <p className="font-mono-tabular text-sm font-bold text-slate-900">
              ₭{financialTotals.totalShippingFee.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex items-center justify-between sm:block sm:space-y-0.5 lg:border-l lg:border-sky-200 lg:pl-3">
            <span className="text-indigo-700 font-semibold">
              ຍອດຄົງເຫຼືອສຸດທິ
            </span>
            <p className="font-mono-tabular text-sm font-bold text-indigo-900">
              {financialTotals.netBalance >= 0 ? '+' : '-'}₭
              {Math.abs(financialTotals.netBalance).toLocaleString('en-US')}
            </p>
          </div>
        </div>

        {/* 12-Month 3-Color Stacked Bar Chart (Admin, Store, and Game Top-Up) + Monthly Export to Google Sheets */}
        <MonthlyFinanceStackedChart
          orders={orders}
          adminExpenses={adminExpenses}
          products={products}
          storeName={scopedStoreName}
          isShopOwnerView={isShopOwnerView}
          onExportToGoogleSheets={onExportFinanceReportToGoogleSheets}
        />

        {/* Record Admin Expense Form */}
        <form
          onSubmit={handleAddExpenseSubmit}
          className="p-4 rounded-2xl bg-rose-50/40 border border-rose-200/80 space-y-3"
        >
          <p className="text-xs font-extrabold text-rose-950 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{t.addExpenseTitle}</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={expenseTitle}
              onChange={(e) => setExpenseTitle(e.target.value)}
              placeholder={t.expenseTitlePlaceholder}
              className="sm:col-span-5 px-3 py-2 text-xs sm:text-sm bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-500"
            />
            <select
              value={expenseCategory}
              onChange={(e) =>
                setExpenseCategory(e.target.value as AdminExpenseCategory)
              }
              aria-label={t.expenseCategoryLabel}
              className="sm:col-span-3 px-3 py-2 text-xs sm:text-sm bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-500"
            >
              <option value="supplier">{t.expenseCatSupplier}</option>
              <option value="shipping">{t.expenseCatShipping}</option>
              <option value="packaging">{t.expenseCatPackaging}</option>
              <option value="marketing">{t.expenseCatMarketing}</option>
              <option value="other">{t.expenseCatOther}</option>
            </select>
            <input
              type="number"
              min={1}
              step={1000}
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              placeholder={t.expenseAmountPlaceholder}
              className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm font-mono-tabular bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-500"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{t.addExpenseBtn}</span>
            </button>
          </div>

          <input
            type="text"
            value={expenseNote}
            onChange={(e) => setExpenseNote(e.target.value)}
            placeholder={t.expenseNotePlaceholder}
            className="w-full px-3 py-2 text-xs bg-white border border-rose-200/80 rounded-xl focus:outline-none focus:border-rose-400"
          />

          {expenseError && (
            <p className="text-xs font-semibold text-rose-700">{expenseError}</p>
          )}
          {expenseSavedMsg && (
            <p className="text-xs font-semibold text-emerald-700">
              {expenseSavedMsg}
            </p>
          )}
        </form>

        {/* Unified Income & Expense Ledger Table */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h4 className="font-display text-sm sm:text-base font-bold text-slate-900">
              {t.ledgerTitle} ({ledgerRows.length})
            </h4>

            <div className="inline-flex items-center gap-1 p-1 bg-sky-50 border border-sky-200 rounded-xl self-start sm:self-auto">
              {(
                [
                  { id: 'all', label: t.ledgerFilterAll },
                  { id: 'income', label: t.ledgerFilterIncome },
                  { id: 'expense', label: t.ledgerFilterExpense },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLedgerFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                    ledgerFilter === tab.id
                      ? 'bg-white text-sky-950 shadow-xs border border-sky-200'
                      : 'text-slate-600 hover:text-sky-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {ledgerRows.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center rounded-xl bg-slate-50 border border-slate-200">
              {t.ledgerEmpty}
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {ledgerRows.map((row) =>
                row.kind === 'income' ? (
                  <div
                    key={row.id}
                    className="p-3.5 rounded-xl bg-emerald-50/40 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <ArrowDownLeft className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-600 text-white">
                            {t.ledgerIncomeTag}
                          </span>
                          <span className="font-mono-tabular text-xs font-extrabold text-sky-950">
                            #{row.order.orderId}
                          </span>
                          <span className="text-xs font-bold text-slate-900">
                            · {row.order.customerName}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-1">
                          {row.order.itemsSummary}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {row.dateLabel} · {t.incomeProductSalesLabel} ₭
                          {row.order.subtotal.toLocaleString('en-US')} +{' '}
                          {t.incomeSystemFeeLabel} ₭
                          {(row.order.systemFee || 0).toLocaleString('en-US')} +{' '}
                          {t.incomeShippingFeeLabel} ₭
                          {row.order.shippingFee.toLocaleString('en-US')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                      <span className="font-mono-tabular text-base font-extrabold text-emerald-700 whitespace-nowrap">
                        +₭{row.amount.toLocaleString('en-US')}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(row.order)}
                        className="p-1.5 text-sky-700 bg-white hover:bg-sky-50 border border-sky-200 rounded-lg transition-colors"
                        title={t.viewReceiptBtn}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    key={row.id}
                    className="p-3.5 rounded-xl bg-rose-50/40 border border-rose-200/80 space-y-2.5"
                  >
                    {editingExpenseId === row.expense.id ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            type="text"
                            value={editExpTitle}
                            onChange={(e) => setEditExpTitle(e.target.value)}
                            className="sm:col-span-5 px-2.5 py-1.5 text-xs bg-white border border-rose-300 rounded-lg"
                          />
                          <select
                            value={editExpCategory}
                            onChange={(e) =>
                              setEditExpCategory(e.target.value as AdminExpenseCategory)
                            }
                            className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white border border-rose-300 rounded-lg"
                          >
                            <option value="supplier">{t.expenseCatSupplier}</option>
                            <option value="shipping">{t.expenseCatShipping}</option>
                            <option value="packaging">{t.expenseCatPackaging}</option>
                            <option value="marketing">{t.expenseCatMarketing}</option>
                            <option value="other">{t.expenseCatOther}</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={editExpAmount}
                            onChange={(e) => setEditExpAmount(e.target.value)}
                            className="sm:col-span-4 px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-rose-300 rounded-lg"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={editExpNote}
                            onChange={(e) => setEditExpNote(e.target.value)}
                            placeholder={t.expenseNotePlaceholder}
                            className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-rose-200 rounded-lg"
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              data-save-guard="true"
                              disabled={
                                !editExpTitle.trim() ||
                                !(Number(editExpAmount.replace(/[^0-9.]/g, '')) > 0) ||
                                (editExpTitle.trim() === row.expense.title.trim() &&
                                  editExpCategory === row.expense.category &&
                                  Math.round(Number(editExpAmount.replace(/[^0-9.]/g, ''))) ===
                                    row.expense.amount &&
                                  editExpNote.trim() === (row.expense.note || '').trim())
                              }
                              onClick={() => handleSaveEditExpense(row.expense)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer transition-colors"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>ບັນທຶກ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingExpenseId(null)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>ຍົກເລີກ</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                            <ArrowUpRight className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-600 text-white">
                                {t.ledgerExpenseTag}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white text-rose-800 border border-rose-200">
                                {categoryLabels[row.expense.category] ||
                                  t.expenseCatOther}
                              </span>
                              {row.expense.storeName && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200">
                                  {row.expense.storeName}
                                </span>
                              )}
                              <span className="text-xs font-bold text-slate-900">
                                {row.expense.title}
                              </span>
                            </div>
                            {row.expense.note && (
                              <p className="text-xs text-slate-600">
                                {row.expense.note}
                              </p>
                            )}
                            <p className="text-[11px] text-slate-500">
                              {row.dateLabel}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                          <span className="font-mono-tabular text-base font-extrabold text-rose-700 whitespace-nowrap">
                            -₭{row.amount.toLocaleString('en-US')}
                          </span>
                          {onUpdateAdminExpense && (
                            <button
                              type="button"
                              onClick={() => startEditExpense(row.expense)}
                              title="ແກ້ໄຂລາຍຈ່າຍ"
                              className="p-1.5 text-sky-700 bg-white hover:bg-sky-50 border border-sky-200 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteAdminExpense(row.expense.id)}
                            aria-label={t.deleteExpenseAria}
                            title={t.deleteExpenseAria}
                            className="p-1.5 text-rose-600 bg-white hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          SECTION 3: SINGLE PRIMARY ADMIN RECEIVING BANK (1/1) + PAID DELIVERY LIST
          ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Single Primary Admin Receiving Bank Account (1/1) + QR Upload (Admin ONLY) */}
        {!isShopOwnerView && (
        <div className="lg:col-span-5 bg-white border border-sky-200 rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-sky-100">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Landmark className="w-5 h-5 text-sky-600 shrink-0" />
                <span>{t.bankConnectTitle}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {t.bankConnectSubtitle}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg whitespace-nowrap shrink-0 border ${
                bankIsBound
                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                  : 'bg-amber-50 text-amber-900 border-amber-300'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>
                {bankIsBound ? t.singleAccountLimitBadge : t.bankNotBoundBadge}
              </span>
            </span>
          </div>

          {saveMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{saveMessage}</span>
            </div>
          )}

          {editStep === 'view' ? (
            <div className="space-y-4">
              {!bankIsBound ? (
                <div className="p-4 rounded-2xl border-2 border-amber-300 bg-amber-50/80 space-y-2">
                  <p className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{t.bankNotBoundBadge}</span>
                  </p>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    {t.bankNotBoundWarning}
                  </p>
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-sky-200 bg-gradient-to-b from-[#F4FAFF] to-white space-y-4">
                  <div className="flex items-center gap-3">
                    <BankLogo bankId={activeBankOption.id} className="w-12 h-12" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {bankSettings.bankName || activeBankOption.shortName}
                      </p>
                      <p className="text-xs text-slate-600 truncate">
                        {activeBankOption.fullName[language]}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-sky-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">
                        {t.accountNameLabel.split('(')[0].trim()}
                      </span>
                      <span className="font-bold text-slate-900 text-right break-words">
                        {bankSettings.accountName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">
                        {t.accountNumberLabel.split('(')[0].trim()}
                      </span>
                      <span className="font-mono-tabular font-bold text-sky-900">
                        {bankSettings.accountNumber}
                      </span>
                    </div>
                  </div>

                  {/* Active Receiving QR Code Preview */}
                  <div className="space-y-2 text-center">
                    <p className="text-[11px] font-semibold text-sky-900 flex items-center justify-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-sky-600" />
                      <span>{t.activeQrPreviewLabel}</span>
                    </p>
                    <div className="mx-auto w-44 h-44 bg-white p-2.5 rounded-2xl border border-sky-200 shadow-xs flex items-center justify-center">
                      <img
                        src={sanitizeImageUrl(
                          bankSettings.qrCodeImageUrl,
                          DEFAULT_ADMIN_QR_IMAGE
                        )}
                        alt="Admin Receiving QR Code"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{t.singleAccountLimitNotice}</span>
              </div>

              <button
                type="button"
                onClick={openBankEditor}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
              >
                <CreditCard className="w-4 h-4 shrink-0" />
                <span>{t.editReceivingAccountBtn}</span>
              </button>
            </div>
          ) : editStep === 'pick-bank' ? (
            /* Step 1: Choose Bank to Link (Same 4 Lao Banks as Customer Profile) */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-sky-950">
                  {t.selectBankStepTitle}
                </p>
                <button
                  type="button"
                  onClick={() => setEditStep('view')}
                  className="text-xs font-semibold text-slate-600 hover:text-sky-700"
                >
                  {t.backBtn}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {CUSTOMER_BANK_OPTIONS.map((bank) => {
                  const isCurrent = bank.id === bankSettings.bankId && bankIsBound;
                  return (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => handleChooseBank(bank.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left transition-colors flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'border-sky-500 bg-sky-50/70'
                          : 'border-sky-200 bg-white hover:border-sky-400 hover:bg-sky-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BankLogo bankId={bank.id} className="w-11 h-11" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">
                            {bank.shortName}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {bank.fullName[language]}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-sky-700 shrink-0">
                        →
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Step 2-4: Account Name, Account Number, QR Upload + Admin Password Verification */
            <form onSubmit={handleSubmitBankAccount} className="space-y-4">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-sky-50 border border-sky-200">
                <div className="flex items-center gap-2.5 min-w-0">
                  <BankLogo bankId={editingBankOption.id} className="w-10 h-10" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {editingBankOption.shortName}
                    </p>
                    <p className="text-[11px] text-slate-600 truncate">
                      {editingBankOption.fullName[language]}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditStep('pick-bank')}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-900 shrink-0"
                >
                  {t.backBtn}
                </button>
              </div>

              {/* Account Holder Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  {t.accountNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/\d/.test(val)) {
                      setFormError(t.accountNameNoDigitsError);
                      return;
                    }
                    setFormError('');
                    setAccountName(val);
                  }}
                  placeholder={t.accountNamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Account Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1">
                  {t.accountNumberLabel}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={accountNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/[^0-9]/.test(val)) {
                      setFormError(t.accountNumberDigitsOnlyError);
                      return;
                    }
                    setFormError('');
                    setAccountNumber(val);
                  }}
                  placeholder={t.accountNumberPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              {/* Step 3: Upload Receiving QR Code */}
              <div className="p-3.5 rounded-xl bg-[#F6FBFE] border border-sky-200 space-y-3">
                <div>
                  <p className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-sky-600" />
                    <span>{t.qrStepTitle}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t.qrStepSubtitle}
                  </p>
                </div>

                <input
                  ref={qrInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQrFileChange}
                  className="hidden"
                />

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-28 h-28 rounded-xl bg-white border border-sky-200 p-1.5 flex items-center justify-center shrink-0">
                    <img
                      src={sanitizeImageUrl(qrCodeImageUrl, DEFAULT_ADMIN_QR_IMAGE)}
                      alt="Uploaded QR Preview"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <button
                      type="button"
                      onClick={() => qrInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-800 bg-white hover:bg-sky-50 border border-sky-300 rounded-xl transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.uploadQrBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQrCodeImageUrl(DEFAULT_ADMIN_QR_IMAGE)}
                      className="w-full px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-sky-800 bg-slate-50 hover:bg-sky-50 border border-slate-200 rounded-lg transition-colors"
                    >
                      {t.useDefaultQrBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* Step 4: Mandatory Admin Password Re-Verification */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                <div>
                  <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{t.adminPasswordStepTitle}</span>
                  </p>
                  <p className="text-[11px] text-amber-900/90 mt-0.5">
                    {t.adminPasswordStepSubtitle}
                  </p>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => {
                        setAdminPassword(e.target.value);
                        setPasswordVerified(false);
                        setFormError('');
                      }}
                      placeholder={t.adminPasswordPlaceholder}
                      className="w-full pl-3.5 pr-9 py-2 text-xs sm:text-sm bg-white border border-amber-300 rounded-xl focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                      aria-label={
                        showAdminPassword
                          ? t.hidePasswordTitle
                          : t.showPasswordTitle
                      }
                    >
                      {showAdminPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={isVerifyingPassword || !adminPassword.trim()}
                    onClick={() => {
                      void handleVerifyAdminPassword();
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-amber-950 bg-amber-200 hover:bg-amber-300 disabled:opacity-50 rounded-xl whitespace-nowrap transition-colors"
                  >
                    {isVerifyingPassword
                      ? t.verifyingPasswordBtn
                      : t.verifyAdminPasswordBtn}
                  </button>
                </div>

                {passwordVerified && (
                  <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.adminPasswordVerifiedOk}</span>
                  </p>
                )}
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditStep('view')}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  data-save-guard="true"
                  disabled={
                    isVerifyingPassword ||
                    (bankIsBound &&
                      selectedBankId === (bankSettings.bankId || 'bcel_one') &&
                      accountName.trim() === (bankSettings.accountName || '').trim() &&
                      accountNumber.replace(/[^0-9]/g, '') ===
                        (bankSettings.accountNumber || '').replace(/[^0-9]/g, '') &&
                      sanitizeImageUrl(qrCodeImageUrl, DEFAULT_ADMIN_QR_IMAGE) ===
                        sanitizeImageUrl(
                          bankSettings.qrCodeImageUrl,
                          DEFAULT_ADMIN_QR_IMAGE
                        ))
                  }
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{t.confirmSaveAccountBtn}</span>
                </button>
              </div>
            </form>
          )}
        </div>
        )}

        {/* Right: Paid Orders & Delivery Status Updater */}
        <div
          className={`${
            isShopOwnerView ? 'lg:col-span-12' : 'lg:col-span-7'
          } bg-white border border-sky-200 rounded-2xl p-6 space-y-4`}
        >
          <h3 className="font-display text-lg font-bold text-slate-900">
            {t.paidOrdersTitle} ({paidOrders.length})
          </h3>

          {paidOrders.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              {t.noPaidOrders}
            </p>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {paidOrders.map((order) => {
                const resolvedStage = resolveOrderStage(order);
                const currentStage: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled' =
                  resolvedStage === 'pending_payment' ? 'paid' : resolvedStage;
                const draftStage = stageDrafts[order.orderId] ?? currentStage;
                const isJustConfirmed = confirmedStageId === order.orderId;

                const stageLabels =
                  language === 'th'
                    ? {
                        paid: '1. ชำระเงินสำเร็จ',
                        packing: '2. กำลังแพ็กสินค้า',
                        shipping: '3. อยู่ระหว่างการจัดส่ง',
                        delivered: '4. จัดส่งสำเร็จ',
                        cancelled: 'ยกเลิกคำสั่งซื้อ',
                        confirmBtn: 'ยืนยัน',
                        saved: 'อัปเดตแล้ว',
                      }
                    : language === 'en'
                    ? {
                        paid: '1. Payment Confirmed',
                        packing: '2. Packing',
                        shipping: '3. In Transit',
                        delivered: '4. Delivered',
                        cancelled: 'Cancelled',
                        confirmBtn: 'Confirm',
                        saved: 'Updated',
                      }
                    : language === 'zh'
                    ? {
                        paid: '1. 支付成功',
                        packing: '2. 正在打包',
                        shipping: '3. 配送中',
                        delivered: '4. 已送达',
                        cancelled: '已取消',
                        confirmBtn: '确认',
                        saved: '已更新',
                      }
                    : {
                        paid: '1. ຊຳລະເງິນສຳເລັດ',
                        packing: '2. ກຳລັງແພັກສິນຄ້າ',
                        shipping: '3. ຢູ່ລະຫວ່າງການຈັດສົ່ງ',
                        delivered: '4. ຈັດສົ່ງສຳເລັດ',
                        cancelled: 'ຍົກເລີກຄຳສັ່ງຊື້',
                        confirmBtn: 'ຢືນຢັນ',
                        saved: 'ອັບເດດແລ້ວ',
                      };

                return (
                <div
                  key={order.orderId}
                  className="p-3.5 rounded-xl bg-[#F6FBFE] border border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 text-xs min-w-0">
                    <p className="font-semibold text-slate-900">
                      <span className="font-mono-tabular text-sky-800">
                        #{order.orderId}
                      </span>{' '}
                      · {order.customerName} ({order.customerPhone})
                    </p>
                    <p className="text-slate-600 line-clamp-1">
                      {order.itemsSummary}
                    </p>
                    <p className="text-slate-500">
                      {order.shippingBranch} ·{' '}
                      <strong className="font-mono-tabular text-slate-900">
                        ₭{order.total.toLocaleString('en-US')}
                      </strong>
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {order.packingProofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setSlipLightboxUrl(order.packingProofImageUrl || null)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-[10px] font-bold text-indigo-800 cursor-zoom-in"
                        >
                          <Camera className="w-3 h-3" />
                          <span>ຮູບແພັກສິນຄ້າ</span>
                        </button>
                      )}
                      {order.deliveryProofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setSlipLightboxUrl(order.deliveryProofImageUrl || null)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800 cursor-zoom-in"
                        >
                          <Camera className="w-3 h-3" />
                          <span>ຮູບຈັດສົ່ງສຳເລັດ</span>
                        </button>
                      )}
                      {currentStage === 'delivered' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>
                            {language === 'th'
                              ? 'ล็อกหลักฐานการจัดส่งแล้ว'
                              : 'ລັອກຫຼັກຖານຈັດສົ່ງແລ້ວ'}
                          </span>
                        </span>
                      ) : (
                        currentStage !== 'cancelled' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingProofCapture({
                                  orderId: order.orderId,
                                  stage: 'packing',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-[10px] font-bold text-indigo-700 transition-colors cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span>
                                {order.packingProofImageUrl
                                  ? 'ປ່ຽນຮູບແພັກ'
                                  : 'ອັບໂຫຼດຮູບແພັກສິນຄ້າ'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingProofCapture({
                                  orderId: order.orderId,
                                  stage: 'delivered',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700 transition-colors cursor-pointer"
                            >
                              <Camera className="w-3 h-3" />
                              <span>
                                {language === 'th'
                                  ? 'ถ่ายรูปจัดส่งสำเร็จ (กล้องสด)'
                                  : 'ຖ່າຍຮູບຈັດສົ່ງສຳເລັດ (ກ້ອງສົດ)'}
                              </span>
                            </button>
                          </>
                        )
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`${t.updateOrderAriaPrefix} ${order.orderId}`}
                      value={draftStage}
                      onChange={(e) =>
                        setStageDrafts((prev) => ({
                          ...prev,
                          [order.orderId]: e.target.value as
                            | 'paid'
                            | 'packing'
                            | 'shipping'
                            | 'delivered'
                            | 'cancelled',
                        }))
                      }
                      className="px-3 py-2 text-xs font-semibold bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                    >
                      <option
                        value="paid"
                        disabled={
                          !isOrderStageOptionSelectable(
                            currentStage,
                            'paid',
                            isShopOwnerView
                          )
                        }
                      >
                        {stageLabels.paid}
                      </option>
                      <option
                        value="packing"
                        disabled={
                          !isOrderStageOptionSelectable(
                            currentStage,
                            'packing',
                            isShopOwnerView
                          )
                        }
                      >
                        {stageLabels.packing}
                      </option>
                      <option
                        value="shipping"
                        disabled={
                          !isOrderStageOptionSelectable(
                            currentStage,
                            'shipping',
                            isShopOwnerView
                          )
                        }
                      >
                        {stageLabels.shipping}
                      </option>
                      <option
                        value="delivered"
                        disabled={
                          !isOrderStageOptionSelectable(
                            currentStage,
                            'delivered',
                            isShopOwnerView
                          )
                        }
                      >
                        {stageLabels.delivered}
                      </option>
                      {(!isShopOwnerView || currentStage === 'cancelled') && (
                        <option
                          value="cancelled"
                          disabled={
                            !isOrderStageOptionSelectable(
                              currentStage,
                              'cancelled',
                              isShopOwnerView
                            )
                          }
                        >
                          {stageLabels.cancelled}
                        </option>
                      )}
                    </select>
                    <button
                      type="button"
                      data-save-guard="true"
                      disabled={
                        draftStage === currentStage ||
                        !isOrderStageOptionSelectable(
                          currentStage,
                          draftStage,
                          isShopOwnerView
                        )
                      }
                      onClick={() => {
                        if (draftStage === 'cancelled' && !isShopOwnerView) {
                          setCancelModalState({ order, mode: 'cancel' });
                          return;
                        }
                        if (
                          currentStage === 'cancelled' &&
                          draftStage === 'delivered' &&
                          !isShopOwnerView
                        ) {
                          setCancelModalState({
                            order,
                            mode: 'restore_delivered',
                          });
                          return;
                        }
                        if (draftStage === 'packing' || draftStage === 'delivered') {
                          setPendingProofCapture({
                            orderId: order.orderId,
                            stage: draftStage,
                          });
                          return;
                        }
                        if (onAdminUpdateOrderStage) {
                          onAdminUpdateOrderStage(
                            order.orderId,
                            draftStage,
                            undefined,
                            undefined,
                            { isAdminActor: !isShopOwnerView }
                          );
                        } else {
                          const fallbackMap: Record<
                            'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled',
                            OrderTrackingStatus
                          > = {
                            paid: 'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ',
                            packing: 'ກຳລັງກຽມອໍເດີ້',
                            shipping: 'ກຳລັງຢູ່ໃນການຈັດສົ່ງ',
                            delivered: 'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ',
                            cancelled: order.trackingStatus,
                          };
                          onUpdateOrderTrackingStatus(
                            order.orderId,
                            fallbackMap[draftStage]
                          );
                        }
                        setStageDrafts((prev) => {
                          const next = { ...prev };
                          delete next[order.orderId];
                          return next;
                        });
                        setConfirmedStageId(order.orderId);
                        window.setTimeout(() => {
                          setConfirmedStageId((curr) =>
                            curr === order.orderId ? null : curr
                          );
                        }, 2500);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isJustConfirmed ? stageLabels.saved : stageLabels.confirmBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(order)}
                      className="p-2 text-sky-700 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl transition-colors cursor-pointer"
                      title={t.viewReceiptBtn}
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Payment Slip Zoom Lightbox */}
      <ImageLightboxModal
        isOpen={Boolean(slipLightboxUrl)}
        images={slipLightboxUrl ? [{ url: slipLightboxUrl, caption: 'Transfer Slip' }] : []}
        onClose={() => setSlipLightboxUrl(null)}
      />

      {/* Fullscreen Financial Report Modal (Image / Excel / Google Sheets Export) */}
      <FinanceReportFullscreenModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        orders={orders}
        adminExpenses={adminExpenses}
        products={products}
        storeTitle={isShopOwnerView && scopedStoreName ? scopedStoreName : undefined}
        initialStartDate={reportStartDate}
        initialEndDate={reportEndDate}
        initialCategory={reportCategory}
        onExportToGoogleSheets={onExportFinanceReportToGoogleSheets}
      />

      {/* Packing Proof (Camera + File) & Delivery Proof (STRICTLY Live Camera ONLY — 1 Photo, Locked After Confirm) */}
      <LiveCameraCaptureModal
        isOpen={Boolean(pendingProofCapture)}
        title={
          pendingProofCapture?.stage === 'packing'
            ? 'ອັບໂຫຼດ / ຖ່າຍຮູບຫຼັກຖານການແພັກສິນຄ້າ (ຮ້ານຄ້າ)'
            : 'ຖ່າຍຮູບຫຼັກຖານຈັດສົ່ງສຳເລັດ (ກ້ອງສົດເທົ່ານັ້ນ · 1 ຮູບ)'
        }
        instructionText={
          pendingProofCapture?.stage === 'packing'
            ? 'ສາມາດຖ່າຍຮູບສົດ ຫຼື ອັບໂຫຼດຮູບພາບຕອນແພັກສິນຄ້າເພື່ອເກັບເປັນຫຼັກຖານໃນລະບົບ'
            : 'ບັງຄັບເປີດກ້ອງຖ່າຍຮູບສົດ 1 ຮູບເທົ່ານັ້ນ (ຫ້າມເລືອກໄຟລ໌ຈາກເຄື່ອງ · ເມື່ອຢືນຢັນຈັດສົ່ງສຳເລັດແລ້ວຈະລັອກຖາວອນ)'
        }
        initialFacingMode="environment"
        allowCameraSwitch={true}
        allowFileUpload={pendingProofCapture?.stage === 'packing'}
        guideType="proof"
        onClose={() => setPendingProofCapture(null)}
        onCapture={(capturedDataUrl) => {
          if (!pendingProofCapture) return;
          const { orderId, stage } = pendingProofCapture;
          setPendingProofCapture(null);
          if (onAdminUpdateOrderStage) {
            onAdminUpdateOrderStage(
              orderId,
              stage,
              undefined,
              capturedDataUrl,
              { isAdminActor: !isShopOwnerView }
            );
          } else {
            onUpdateOrderTrackingStatus(
              orderId,
              stage === 'packing' ? 'ກຳລັງກຽມອໍເດີ້' : 'ອໍເດີ້ເຖິງປາຍທາງແລ້ວ'
            );
          }
          setStageDrafts((prev) => {
            const next = { ...prev };
            delete next[orderId];
            return next;
          });
          setConfirmedStageId(orderId);
          window.setTimeout(() => {
            setConfirmedStageId((curr) => (curr === orderId ? null : curr));
          }, 2500);
        }}
      />

      {/* Admin-Only Retroactive Cancel + Store Credit Refund / Restore Delivered Clawback Modal */}
      <AdminCancelOrderModal
        isOpen={Boolean(cancelModalState)}
        mode={cancelModalState?.mode || 'cancel'}
        order={cancelModalState?.order || null}
        language={language}
        onClose={() => setCancelModalState(null)}
        onConfirmCancel={({ orderId, refundToStoreCredit, reason }) => {
          if (onAdminUpdateOrderStage) {
            onAdminUpdateOrderStage(orderId, 'cancelled', reason, undefined, {
              refundToStoreCredit,
              cancelReason: reason,
              isAdminActor: true,
            });
          }
          setStageDrafts((prev) => {
            const next = { ...prev };
            delete next[orderId];
            return next;
          });
          setConfirmedStageId(orderId);
          window.setTimeout(() => {
            setConfirmedStageId((curr) => (curr === orderId ? null : curr));
          }, 2500);
        }}
        onConfirmRestoreDelivered={(targetOrder) => {
          if (targetOrder.deliveryProofImageUrl) {
            if (onAdminUpdateOrderStage) {
              onAdminUpdateOrderStage(
                targetOrder.orderId,
                'delivered',
                undefined,
                undefined,
                { isAdminActor: true }
              );
            }
            setStageDrafts((prev) => {
              const next = { ...prev };
              delete next[targetOrder.orderId];
              return next;
            });
            setConfirmedStageId(targetOrder.orderId);
            window.setTimeout(() => {
              setConfirmedStageId((curr) =>
                curr === targetOrder.orderId ? null : curr
              );
            }, 2500);
          } else {
            setPendingProofCapture({
              orderId: targetOrder.orderId,
              stage: 'delivered',
            });
          }
        }}
      />
    </div>
  );
};
