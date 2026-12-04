import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  Sheet,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { AdminExpenseRecord, OrderRecord, Product } from '../../types/shop';
import {
  computeOrderCost,
  GoogleSheetsExportPayload,
} from './FinanceReportFullscreenModal';

interface MonthlyFinanceStackedChartProps {
  orders: OrderRecord[];
  adminExpenses: AdminExpenseRecord[];
  products?: Product[];
  storeName?: string;
  isShopOwnerView?: boolean;
  onExportToGoogleSheets?: (
    payload: GoogleSheetsExportPayload
  ) => Promise<{ spreadsheetUrl: string }>;
}

const LAO_MONTHS_SHORT = [
  'ມ.ກ',
  'ກ.ພ',
  'ມີ.ນ',
  'ມ.ສ',
  'ພ.ພ',
  'ມິ.ຖ',
  'ກ.ລ',
  'ສ.ຫ',
  'ກ.ຍ',
  'ຕ.ລ',
  'ພ.ຈ',
  'ທ.ວ',
];

const LAO_MONTHS_FULL = [
  'ມັງກອນ',
  'ກຸມພາ',
  'ມີນາ',
  'ເມສາ',
  'ພຶດສະພາ',
  'ມິຖຸນາ',
  'ກໍລະກົດ',
  'ສິງຫາ',
  'ກັນຍາ',
  'ຕຸລາ',
  'ພະຈິກ',
  'ທັນວາ',
];

function parseDateMs(ts?: number, fallbackStr?: string): number | null {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  if (fallbackStr) {
    const parsed = Date.parse(fallbackStr);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function formatCompactKip(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}₭${(abs / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${sign}₭${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}₭${Math.round(abs / 1_000)}K`;
  return `${sign}₭${Math.round(abs)}`;
}

function formatFullKip(amount: number): string {
  const rounded = Math.round(amount || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₭${Math.abs(rounded).toLocaleString('en-US')}`;
}

interface MonthFinanceDatum {
  monthIndex: number; // 0..11
  shortLabel: string;
  fullLabel: string;
  sales: number;
  cost: number;
  expenses: number;
  shipping: number;
  netProfit: number;
  profitPositive: number; // Green segment amount
  lossOrExpenseAmount: number; // Red segment amount
  profitPct: number; // e.g. +15 or -10
  expensePct: number; // e.g. -10
  growthPct: number | null; // vs previous month sales
  orders: OrderRecord[];
  expenseItems: AdminExpenseRecord[];
}

export const MonthlyFinanceStackedChart: React.FC<
  MonthlyFinanceStackedChartProps
> = ({
  orders,
  adminExpenses,
  products = [],
  storeName,
  isShopOwnerView = false,
  onExportToGoogleSheets,
}) => {
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(
    now.getMonth()
  );
  const [exportingSheets, setExportingSheets] = useState(false);
  const [exportStatus, setExportStatus] = useState<{
    type: 'success' | 'info';
    message: string;
    url?: string;
  } | null>(null);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'ຈ່າຍແລ້ວ'),
    [orders]
  );

  const monthlyData = useMemo<MonthFinanceDatum[]>(() => {
    const buckets: Array<{
      sales: number;
      cost: number;
      expenses: number;
      shipping: number;
      orders: OrderRecord[];
      expenseItems: AdminExpenseRecord[];
    }> = Array.from({ length: 12 }, () => ({
      sales: 0,
      cost: 0,
      expenses: 0,
      shipping: 0,
      orders: [],
      expenseItems: [],
    }));

    paidOrders.forEach((order) => {
      const ms = parseDateMs(
        order.orderTimestamp,
        order.paidAt || order.orderDate
      );
      if (ms === null) return;
      const d = new Date(ms);
      if (d.getFullYear() !== selectedYear) return;
      const m = d.getMonth();
      buckets[m].sales += Math.round(Number(order.total || 0));
      buckets[m].cost += computeOrderCost(order, productById);
      buckets[m].shipping += Math.round(Number(order.shippingFee || 0));
      buckets[m].orders.push(order);
    });

    adminExpenses.forEach((exp) => {
      const ms = parseDateMs(exp.timestamp, exp.createdAt);
      if (ms === null) return;
      const d = new Date(ms);
      if (d.getFullYear() !== selectedYear) return;
      const m = d.getMonth();
      buckets[m].expenses += Math.round(Number(exp.amount || 0));
      buckets[m].expenseItems.push(exp);
    });

    return buckets.map((b, idx) => {
      const totalOutflow = b.cost + b.expenses + b.shipping;
      const netProfit = b.sales - totalOutflow;
      const profitPositive = Math.max(0, netProfit);
      const lossOrExpenseAmount = b.expenses + Math.max(0, -netProfit);
      const denom = Math.max(b.sales, totalOutflow, 1);
      const profitPct =
        b.sales === 0 && totalOutflow === 0
          ? 0
          : Math.round((netProfit / denom) * 100);
      const expensePct =
        b.sales === 0 && totalOutflow === 0
          ? 0
          : -Math.round((lossOrExpenseAmount / denom) * 100);

      const prevSales = idx > 0 ? buckets[idx - 1].sales : 0;
      const growthPct =
        prevSales > 0 && b.sales > 0
          ? Math.round(((b.sales - prevSales) / prevSales) * 100)
          : null;

      return {
        monthIndex: idx,
        shortLabel: LAO_MONTHS_SHORT[idx],
        fullLabel: LAO_MONTHS_FULL[idx],
        sales: b.sales,
        cost: b.cost,
        expenses: b.expenses,
        shipping: b.shipping,
        netProfit,
        profitPositive,
        lossOrExpenseAmount,
        profitPct,
        expensePct,
        growthPct,
        orders: b.orders,
        expenseItems: b.expenseItems,
      };
    });
  }, [paidOrders, adminExpenses, productById, selectedYear]);

  const maxStackTotal = useMemo(() => {
    let max = 0;
    monthlyData.forEach((m) => {
      const stackVal = m.profitPositive + m.cost + m.lossOrExpenseAmount;
      if (stackVal > max) max = stackVal;
    });
    return max;
  }, [monthlyData]);

  const activeMonth = monthlyData[selectedMonthIdx] || monthlyData[0];

  const handleExportMonthToGoogleSheets = async () => {
    setExportingSheets(true);
    setExportStatus(null);
    const monthNum = String(activeMonth.monthIndex + 1).padStart(2, '0');
    const titlePrefix =
      isShopOwnerView && storeName ? `ຮ້ານ ${storeName}` : 'ລະບົບ Mini Shop';
    const reportTitle = `ສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ ${titlePrefix} - ເດືອນ ${activeMonth.fullLabel} ${selectedYear}`;
    const dateRangeLabel = `${selectedYear}-${monthNum}`;

    const headers = [
      'ວັນທີ / ເວລາ',
      'ປະເພດ',
      'ລະຫັດອ້າງອີງ',
      'ລາຍລະອຽດ',
      'ຍອດຂາຍ/ລາຍຮັບ (ກີບ)',
      'ຕົ້ນທຶນ (ກີບ)',
      'ລາຍຈ່າຍ (ກີບ)',
      'ກຳໄລສຸດທິ (ກີບ)',
    ];

    const orderRows: string[][] = activeMonth.orders.map((order) => {
      const cost = computeOrderCost(order, productById);
      const income = Math.round(Number(order.total || 0));
      const shipping = Math.round(Number(order.shippingFee || 0));
      const profit = income - cost - shipping;
      return [
        order.paidAt || order.orderDate || dateRangeLabel,
        'ລາຍຮັບ (ອໍເດີ້)',
        order.orderId,
        `${order.customerName} (${(order.items || []).length} ລາຍການ)`,
        String(income),
        String(cost),
        String(shipping),
        String(profit),
      ];
    });

    const expenseRows: string[][] = activeMonth.expenseItems.map((exp) => [
      exp.createdAt || dateRangeLabel,
      'ລາຍຈ່າຍ',
      exp.id,
      exp.note ? `${exp.title} — ${exp.note}` : exp.title,
      '0',
      '0',
      String(Math.round(Number(exp.amount || 0))),
      String(-Math.round(Number(exp.amount || 0))),
    ]);

    const rows = [...orderRows, ...expenseRows];
    const summaryRows: string[][] = [
      ['ເດືອນ / ປີ', `${activeMonth.fullLabel} ${selectedYear}`],
      ['ຍອດຂາຍລວມ (ກີບ)', String(activeMonth.sales)],
      ['ຕົ້ນທຶນສິນຄ້າ (ກີບ)', String(activeMonth.cost)],
      ['ລາຍຈ່າຍລວມ (ກີບ)', String(activeMonth.expenses)],
      ['ຄ່າຈັດສົ່ງ (ກີບ)', String(activeMonth.shipping)],
      ['ກຳໄລ / ຂາດທຶນສຸດທິ (ກີບ)', String(activeMonth.netProfit)],
      [
        'ອັດຕາກຳໄລ / ຂາດທຶນ (%)',
        `${activeMonth.profitPct >= 0 ? '+' : ''}${activeMonth.profitPct}%`,
      ],
    ];

    const payload: GoogleSheetsExportPayload = {
      title: reportTitle,
      dateRangeLabel,
      categoryLabel: `ປະຈຳເດືອນ ${activeMonth.fullLabel} ${selectedYear}`,
      headers,
      rows:
        rows.length > 0
          ? rows
          : [[dateRangeLabel, '-', '-', 'ບໍ່ມີລາຍການໃນເດືອນນີ້', '0', '0', '0', '0']],
      summaryRows,
    };

    try {
      if (onExportToGoogleSheets) {
        const result = await onExportToGoogleSheets(payload);
        if (result?.spreadsheetUrl) {
          setExportStatus({
            type: 'success',
            message: `ສົ່ງອອກຂໍ້ມູນເດືອນ ${activeMonth.fullLabel} ${selectedYear} ຂຶ້ນ Google Sheets ສຳເລັດແລ້ວ!`,
            url: result.spreadsheetUrl,
          });
          setExportingSheets(false);
          return;
        }
      }
    } catch {
      // Fall through cleanly to local Google Sheets-ready .xlsx download so export ALWAYS works 1-click
    }

    // Guaranteed 1-click fallback: Download Google Sheets-ready .xlsx workbook + direct sheets.new open link
    try {
      const wb = XLSX.utils.book_new();
      const sheetMatrix: string[][] = [
        [reportTitle],
        [`ປະຈຳເດືອນ: ${activeMonth.fullLabel} ${selectedYear}`],
        [],
        headers,
        ...payload.rows,
        [],
        ['ສະຫຼຸບປະຈຳເດືອນ', 'ຈຳນວນ'],
        ...summaryRows,
      ];
      const ws = XLSX.utils.aoa_to_sheet(sheetMatrix);
      XLSX.utils.book_append_sheet(
        wb,
        ws,
        `${selectedYear}-${monthNum}`
      );
      XLSX.writeFile(
        wb,
        `minishop-finance-${selectedYear}-${monthNum}.xlsx`
      );
      setExportStatus({
        type: 'info',
        message: `ດາວໂຫຼດໄຟລ໌ຕາຕະລາງສຳລັບ Google Sheets ປະຈຳເດືອນ ${activeMonth.fullLabel} ${selectedYear} ແລ້ວ (ສາມາດນຳເຂົ້າ Google Sheets ໄດ້ທັນທີ)`,
        url: 'https://sheets.new',
      });
    } finally {
      setExportingSheets(false);
    }
  };

  return (
    <div
      data-monthly-finance-chart="true"
      className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#F8FCFF] via-white to-[#F0F7FF] border border-sky-200 space-y-5"
    >
      {/* Header with Year Navigation (< ປີກ່ອນໜ້າ | ປີ 2026 | ປີຖັດໄປ >) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-sky-100">
        <div>
          <h4 className="font-display text-sm sm:text-base font-extrabold text-sky-950 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              ກຣາຟສະຫຼຸບລາຍຮັບ-ລາຍຈ່າຍ 12 ເດືອນ (ປີ {selectedYear})
            </span>
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">
            ແຕະທີ່ແທ່ງກຣາຟຂອງແຕ່ລະເດືອນເພື່ອເບິ່ງຍອດຂາຍ, ຕົ້ນທຶນ, ກຳໄລ/ຂາດທຶນ ແລະ ສົ່ງອອກ Google Sheets
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 bg-white border border-sky-200 rounded-xl p-1 shadow-2xs">
          <button
            type="button"
            data-year-prev="true"
            onClick={() => {
              setSelectedYear((y) => y - 1);
              setExportStatus(null);
            }}
            aria-label="ເບິ່ງປີຍ້ອນຫຼັງ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-sky-900 hover:bg-sky-50 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">ປີກ່ອນໜ້າ</span>
          </button>
          <span
            data-selected-year={selectedYear}
            className="px-3 py-1 rounded-lg bg-sky-600 text-white text-xs font-mono-tabular font-extrabold"
          >
            ປີ {selectedYear}
          </span>
          <button
            type="button"
            data-year-next="true"
            onClick={() => {
              setSelectedYear((y) => y + 1);
              setExportStatus(null);
            }}
            aria-label="ເບິ່ງປີຖັດໄປ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-sky-900 hover:bg-sky-50 transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">ປີຖັດໄປ</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Color Stacked Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
          <span className="w-3 h-3 rounded-xs bg-emerald-500 shrink-0" />
          <span>ສີຂຽວ: ກຳໄລ / ຍອດຂາຍເພີ່ມຂຶ້ນ (+%)</span>
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
          <span className="w-3 h-3 rounded-xs bg-amber-400 shrink-0" />
          <span>ສີເຫຼືອງ: ຕົ້ນທຶນ / ຈຸດເທົ່າທຶນ (0%)</span>
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800">
          <span className="w-3 h-3 rounded-xs bg-rose-500 shrink-0" />
          <span>ສີແດງ: ລາຍຈ່າຍ / ຂາດທຶນ (-%)</span>
        </span>
      </div>

      {/* 12-Month 3-Color Stacked Bar Chart */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[680px] grid grid-cols-12 gap-2 items-end pt-6 px-2 bg-white rounded-2xl border border-sky-100 p-4">
          {monthlyData.map((m) => {
            const isSelected = m.monthIndex === activeMonth.monthIndex;
            const totalStack = m.profitPositive + m.cost + m.lossOrExpenseAmount;
            const barHeightPct =
              maxStackTotal > 0 && totalStack > 0
                ? Math.max(14, Math.round((totalStack / maxStackTotal) * 100))
                : 8;

            const greenFlex =
              totalStack > 0
                ? Math.round((m.profitPositive / totalStack) * 100)
                : 0;
            const yellowFlex =
              totalStack > 0 ? Math.round((m.cost / totalStack) * 100) : 0;
            const redFlex =
              totalStack > 0
                ? Math.round((m.lossOrExpenseAmount / totalStack) * 100)
                : 0;

            const pctBadgeText =
              m.sales === 0 && totalStack === 0
                ? '0%'
                : m.profitPct > 0
                ? `+${m.profitPct}%`
                : `${m.profitPct}%`;

            const pctBadgeCls =
              m.profitPct > 0
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : m.profitPct < 0
                ? 'text-rose-700 bg-rose-50 border-rose-200'
                : 'text-amber-700 bg-amber-50 border-amber-200';

            return (
              <button
                key={m.monthIndex}
                type="button"
                data-chart-month={m.monthIndex + 1}
                onClick={() => {
                  setSelectedMonthIdx(m.monthIndex);
                  setExportStatus(null);
                }}
                className={`group flex flex-col items-center gap-1.5 p-1.5 rounded-xl transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 ring-2 ring-sky-500 shadow-xs'
                    : 'hover:bg-slate-50'
                }`}
              >
                {/* Sales total & percentage above each bar */}
                <div className="flex flex-col items-center gap-0.5 min-h-[34px] justify-end">
                  <span className="text-[9px] font-mono-tabular font-extrabold text-slate-800 whitespace-nowrap">
                    {formatCompactKip(m.sales)}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full border text-[9px] font-mono-tabular font-extrabold leading-none ${pctBadgeCls}`}
                  >
                    {pctBadgeText}
                  </span>
                </div>

                {/* Vertical Stacked Bar Track (148px tall) */}
                <div className="w-full max-w-[34px] h-[148px] bg-slate-100/80 rounded-xl p-0.5 flex flex-col justify-end overflow-hidden border border-slate-200/70">
                  {totalStack > 0 ? (
                    <div
                      style={{ height: `${barHeightPct}%` }}
                      className="w-full rounded-lg overflow-hidden flex flex-col justify-end transition-all duration-300"
                    >
                      {/* Top: Green (Profit / Growth) */}
                      {greenFlex > 0 && (
                        <div
                          style={{ height: `${greenFlex}%` }}
                          title={`ກຳໄລ: ${formatFullKip(m.profitPositive)} (+${Math.max(0, m.profitPct)}%)`}
                          className="w-full bg-gradient-to-b from-emerald-400 to-emerald-600 min-h-[4px]"
                        />
                      )}
                      {/* Middle: Yellow (Cost / Break-even 0%) */}
                      {yellowFlex > 0 && (
                        <div
                          style={{ height: `${yellowFlex}%` }}
                          title={`ຕົ້ນທຶນ: ${formatFullKip(m.cost)} (0%)`}
                          className="w-full bg-gradient-to-b from-amber-300 to-amber-500 min-h-[4px]"
                        />
                      )}
                      {/* Bottom: Red (Expenses / Loss -%) */}
                      {redFlex > 0 && (
                        <div
                          style={{ height: `${redFlex}%` }}
                          title={`ລາຍຈ່າຍ/ຂາດທຶນ: ${formatFullKip(m.lossOrExpenseAmount)} (${m.expensePct}%)`}
                          className="w-full bg-gradient-to-b from-rose-400 to-rose-600 min-h-[4px]"
                        />
                      )}
                    </div>
                  ) : (
                    /* Empty baseline (0% yellow neutral stub) */
                    <div className="w-full h-2 rounded-md bg-amber-200/70" />
                  )}
                </div>

                {/* Month label */}
                <span
                  className={`text-[11px] font-extrabold ${
                    isSelected ? 'text-sky-700' : 'text-slate-600'
                  }`}
                >
                  {m.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Month Detailed Breakdown + Export to Google Sheets Button */}
      <div className="p-4 rounded-2xl bg-white border border-sky-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-sky-950 flex items-center gap-2 flex-wrap">
              <span>
                ລາຍລະອຽດປະຈຳເດືອນ {activeMonth.fullLabel} {selectedYear}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-800 text-[11px] font-mono-tabular">
                {activeMonth.orders.length} ບິນ · {activeMonth.expenseItems.length} ລາຍຈ່າຍ
              </span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              ຍອດຂາຍລວມ:{' '}
              <strong className="text-sky-800 font-mono-tabular">
                {formatFullKip(activeMonth.sales)}
              </strong>
              {activeMonth.growthPct !== null && (
                <span
                  className={`ml-2 font-bold ${
                    activeMonth.growthPct >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-600'
                  }`}
                >
                  (ທຽບເດືອນກ່ອນ {activeMonth.growthPct >= 0 ? '+' : ''}
                  {activeMonth.growthPct}%)
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            data-export-month-sheets="true"
            disabled={exportingSheets}
            onClick={() => void handleExportMonthToGoogleSheets()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            {exportingSheets ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Sheet className="w-4 h-4 shrink-0" />
            )}
            <span>
              {exportingSheets
                ? 'ກຳລັງສົ່ງອອກ...'
                : `ສົ່ງອອກເດືອນ ${activeMonth.fullLabel} ເປັນ Google Sheets`}
            </span>
          </button>
        </div>

        {/* 4 Monthly Breakdown Metric Pills (Total Sales + Green Profit + Yellow Cost + Red Expense) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-sky-50/75 border border-sky-200 space-y-0.5">
            <p className="text-[11px] font-bold text-sky-800">ຍອດຂາຍລວມເດືອນນີ້</p>
            <p className="font-mono-tabular text-base font-extrabold text-sky-950">
              {formatFullKip(activeMonth.sales)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-0.5">
            <p className="text-[11px] font-bold text-emerald-800 flex items-center justify-between">
              <span>ກຳໄລສຸດທິ (ສີຂຽວ)</span>
              <span className="inline-flex items-center gap-0.5 font-mono-tabular">
                <TrendingUp className="w-3 h-3" />
                {activeMonth.profitPct >= 0 ? `+${activeMonth.profitPct}%` : '0%'}
              </span>
            </p>
            <p className="font-mono-tabular text-base font-extrabold text-emerald-950">
              +{formatFullKip(activeMonth.profitPositive)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-0.5">
            <p className="text-[11px] font-bold text-amber-800 flex items-center justify-between">
              <span>ຕົ້ນທຶນ / ເທົ່າທຶນ (ສີເຫຼືອງ)</span>
              <span className="font-mono-tabular">0%</span>
            </p>
            <p className="font-mono-tabular text-base font-extrabold text-amber-950">
              {formatFullKip(activeMonth.cost)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 space-y-0.5">
            <p className="text-[11px] font-bold text-rose-800 flex items-center justify-between">
              <span>ລາຍຈ່າຍ / ຂາດທຶນ (ສີແດງ)</span>
              <span className="inline-flex items-center gap-0.5 font-mono-tabular">
                <TrendingDown className="w-3 h-3" />
                {activeMonth.expensePct}%
              </span>
            </p>
            <p className="font-mono-tabular text-base font-extrabold text-rose-950">
              -{formatFullKip(activeMonth.lossOrExpenseAmount)}
            </p>
          </div>
        </div>

        {exportStatus && (
          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <span className="inline-flex items-center gap-1.5 font-bold">
              {exportStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{exportStatus.message}</span>
            </span>
            {exportStatus.url && (
              <a
                href={exportStatus.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold whitespace-nowrap"
              >
                <span>ເປີດ Google Sheets</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
