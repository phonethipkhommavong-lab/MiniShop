import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Image as ImageIcon,
  Loader2,
  Sheet,
  TrendingDown,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import {
  AdminExpenseCategory,
  AdminExpenseRecord,
  OrderRecord,
  Product,
} from '../../types/shop';

export type FinanceReportCategory =
  | 'all'
  | 'shipping'
  | 'income'
  | 'expense'
  | 'profit';

export type FinanceReportPreset = '1m' | '3m' | '6m' | '1y' | 'all';

export interface GoogleSheetsExportPayload {
  title: string;
  dateRangeLabel: string;
  categoryLabel: string;
  headers: string[];
  rows: string[][];
  summaryRows: string[][];
}

interface FinanceReportFullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  adminExpenses: AdminExpenseRecord[];
  products?: Product[];
  storeTitle?: string;
  initialStartDate?: string;
  initialEndDate?: string;
  initialCategory?: FinanceReportCategory;
  onExportToGoogleSheets?: (
    payload: GoogleSheetsExportPayload
  ) => Promise<{ spreadsheetUrl: string }>;
}

const CATEGORY_OPTIONS: Array<{ id: FinanceReportCategory; label: string }> = [
  { id: 'all', label: 'ຍອດທັງໝົດ' },
  { id: 'shipping', label: 'ຍອດຄ່າຈັດສົ່ງ' },
  { id: 'income', label: 'ຍອດລາຍຮັບ' },
  { id: 'expense', label: 'ຍອດລາຍຈ່າຍ' },
  { id: 'profit', label: 'ກຳໄລສຸດທິ' },
];

const PRESET_OPTIONS: Array<{ id: FinanceReportPreset; label: string }> = [
  { id: '1m', label: '1 ເດືອນ' },
  { id: '3m', label: '3 ເດືອນ' },
  { id: '6m', label: '6 ເດືອນ' },
  { id: '1y', label: '1 ປີ' },
  { id: 'all', label: 'ທັງໝົດ' },
];

const EXPENSE_CATEGORY_LAO: Record<AdminExpenseCategory, string> = {
  supplier: 'ຄ່າສິນຄ້າ/ຕົ້ນທຶນ',
  shipping: 'ຄ່າຈັດສົ່ງ',
  packaging: 'ຄ່າກ່ອງ/ແພັກເກັດ',
  marketing: 'ຄ່າໂຄສະນາ',
  other: 'ລາຍຈ່າຍອື່ນໆ',
};

function toDateInputString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPresetDateRange(preset: FinanceReportPreset): {
  startDate: string;
  endDate: string;
} {
  if (preset === 'all') {
    return { startDate: '', endDate: '' };
  }
  const end = new Date();
  const start = new Date(end.getTime());
  if (preset === '1m') start.setMonth(start.getMonth() - 1);
  if (preset === '3m') start.setMonth(start.getMonth() - 3);
  if (preset === '6m') start.setMonth(start.getMonth() - 6);
  if (preset === '1y') start.setFullYear(start.getFullYear() - 1);
  return {
    startDate: toDateInputString(start),
    endDate: toDateInputString(end),
  };
}

function parseTimestamp(
  ts?: number,
  fallbackDateStr?: string
): number | null {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  if (fallbackDateStr) {
    const parsed = Date.parse(fallbackDateStr);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function formatKip(amount: number): string {
  const rounded = Math.round(amount || 0);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₭${Math.abs(rounded).toLocaleString('en-US')}`;
}

export function computeOrderCost(
  order: OrderRecord,
  productById: Map<string, Product>
): number {
  if (typeof order.totalCost === 'number' && Number.isFinite(order.totalCost) && order.totalCost > 0) {
    return Math.round(order.totalCost);
  }
  return Math.round(
    (order.items || []).reduce((sum, item) => {
      const unitCost =
        typeof item.unitCost === 'number' && Number.isFinite(item.unitCost)
          ? item.unitCost
          : productById.get(item.productId)?.costPrice || 0;
      return sum + Math.max(0, unitCost) * Math.max(1, Number(item.quantity || 1));
    }, 0)
  );
}

interface UnifiedReportRow {
  id: string;
  timestamp: number;
  dateLabel: string;
  typeLabel: string;
  kind: 'order' | 'expense';
  refCode: string;
  description: string;
  cost: number;
  income: number;
  expense: number;
  shipping: number;
  profit: number;
}

export const FinanceReportFullscreenModal: React.FC<
  FinanceReportFullscreenModalProps
> = ({
  isOpen,
  onClose,
  orders,
  adminExpenses,
  products = [],
  storeTitle,
  initialStartDate = '',
  initialEndDate = '',
  initialCategory = 'all',
  onExportToGoogleSheets,
}) => {
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [activePreset, setActivePreset] = useState<FinanceReportPreset | null>(
    !initialStartDate && !initialEndDate ? 'all' : null
  );
  const [category, setCategory] =
    useState<FinanceReportCategory>(initialCategory);

  const [isExportingImage, setIsExportingImage] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingSheets, setIsExportingSheets] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    url?: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStartDate(initialStartDate);
      setEndDate(initialEndDate);
      setCategory(initialCategory);
      setActivePreset(!initialStartDate && !initialEndDate ? 'all' : null);
      setExportFeedback(null);
    }
  }, [isOpen, initialStartDate, initialEndDate, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const startMs = useMemo(() => {
    if (!startDate) return null;
    const d = new Date(`${startDate}T00:00:00`);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }, [startDate]);

  const endMs = useMemo(() => {
    if (!endDate) return null;
    const d = new Date(`${endDate}T23:59:59.999`);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }, [endDate]);

  const paidOrdersInRange = useMemo(() => {
    return orders.filter((order) => {
      if (order.paymentStatus !== 'ຈ່າຍແລ້ວ') return false;
      const ts = parseTimestamp(order.orderTimestamp, order.paidAt || order.orderDate);
      if (startMs !== null && ts !== null && ts < startMs) return false;
      if (endMs !== null && ts !== null && ts > endMs) return false;
      return true;
    });
  }, [orders, startMs, endMs]);

  const expensesInRange = useMemo(() => {
    return adminExpenses.filter((exp) => {
      const ts = parseTimestamp(exp.timestamp, exp.createdAt);
      if (startMs !== null && ts !== null && ts < startMs) return false;
      if (endMs !== null && ts !== null && ts > endMs) return false;
      return true;
    });
  }, [adminExpenses, startMs, endMs]);

  const allRows = useMemo<UnifiedReportRow[]>(() => {
    const orderRows: UnifiedReportRow[] = paidOrdersInRange.map((order) => {
      const cost = computeOrderCost(order, productById);
      const income = Math.round(Number(order.total || 0));
      const shipping = Math.round(Number(order.shippingFee || 0));
      const profit = income - cost - shipping;
      return {
        id: `ord-${order.orderId}`,
        timestamp: parseTimestamp(order.orderTimestamp, order.paidAt || order.orderDate) || 0,
        dateLabel: order.paidAt || order.orderDate || '-',
        typeLabel: 'ລາຍຮັບອໍເດີ້',
        kind: 'order',
        refCode: `#${order.orderId}`,
        description: `${order.customerName} · ${order.itemsSummary}`,
        cost,
        income,
        expense: 0,
        shipping,
        profit,
      };
    });

    const expRows: UnifiedReportRow[] = expensesInRange.map((exp) => {
      const amount = Math.round(Number(exp.amount || 0));
      const catLabel = EXPENSE_CATEGORY_LAO[exp.category] || 'ລາຍຈ່າຍອື່ນໆ';
      return {
        id: `exp-${exp.id}`,
        timestamp: parseTimestamp(exp.timestamp, exp.createdAt) || 0,
        dateLabel: exp.createdAt || '-',
        typeLabel: `ລາຍຈ່າຍ (${catLabel})`,
        kind: 'expense',
        refCode: exp.id,
        description: exp.note ? `${exp.title} — ${exp.note}` : exp.title,
        cost: 0,
        income: 0,
        expense: amount,
        shipping: exp.category === 'shipping' ? amount : 0,
        profit: -amount,
      };
    });

    return [...orderRows, ...expRows].sort((a, b) => b.timestamp - a.timestamp);
  }, [paidOrdersInRange, expensesInRange, productById]);

  const visibleRows = useMemo(() => {
    if (category === 'all') return allRows;
    if (category === 'income') return allRows.filter((r) => r.kind === 'order');
    if (category === 'expense') return allRows.filter((r) => r.kind === 'expense' || r.cost > 0);
    if (category === 'shipping') return allRows.filter((r) => r.shipping > 0);
    // profit
    return allRows;
  }, [allRows, category]);

  const totals = useMemo(() => {
    let totalIncome = 0;
    let totalProductCost = 0;
    let totalOperatingExpense = 0;
    let totalShipping = 0;
    let totalOrderShipping = 0;

    allRows.forEach((row) => {
      totalIncome += row.income;
      totalProductCost += row.cost;
      totalOperatingExpense += row.expense;
      if (row.kind === 'order') {
        totalOrderShipping += row.shipping;
      }
      totalShipping += row.shipping;
    });

    const totalAllExpenses = totalProductCost + totalOperatingExpense;
    const netProfit =
      totalIncome - totalProductCost - totalOperatingExpense - totalOrderShipping;

    return {
      totalIncome,
      totalProductCost,
      totalOperatingExpense,
      totalAllExpenses,
      totalShipping,
      totalOrderShipping,
      netProfit,
      orderCount: paidOrdersInRange.length,
      expenseCount: expensesInRange.length,
    };
  }, [allRows, paidOrdersInRange.length, expensesInRange.length]);

  if (!isOpen) return null;

  const activeCategoryLabel =
    CATEGORY_OPTIONS.find((c) => c.id === category)?.label || 'ຍອດທັງໝົດ';
  const dateRangeLabel =
    startDate && endDate
      ? `${startDate} ຫາ ${endDate}`
      : startDate
      ? `ຕັ້ງແຕ່ ${startDate} ເຖິງປະຈຸບັນ`
      : endDate
      ? `ທັງໝົດເຖິງ ${endDate}`
      : 'ທັງໝົດຕັ້ງແຕ່ເລີ່ມຕົ້ນ';

  const reportTitle = storeTitle
    ? `ລາຍງານລາຍຮັບ-ລາຍຈ່າຍ · ${storeTitle}`
    : 'ລາຍງານລາຍຮັບ-ລາຍຈ່າຍ (ລະບົບຫຼັງບ້ານ)';

  const handleSelectPreset = (preset: FinanceReportPreset) => {
    const range = getPresetDateRange(preset);
    setActivePreset(preset);
    setStartDate(range.startDate);
    setEndDate(range.endDate);
  };

  const buildTableMatrix = () => {
    const headers = [
      'ວັນ-ເວລາ',
      'ປະເພດ',
      'ເລກບິນ / ອ້າງອີງ',
      'ລາຍລະອຽດ',
      'ຕົ້ນທຶນສິນຄ້າ (ກີບ)',
      'ລາຍຮັບ (ກີບ)',
      'ລາຍຈ່າຍ (ກີບ)',
      'ຄ່າຈັດສົ່ງ (ກີບ)',
      'ກຳໄລສຸດທິ (ກີບ)',
    ];

    const rows = visibleRows.map((r) => [
      r.dateLabel,
      r.typeLabel,
      r.refCode,
      r.description,
      String(r.cost),
      String(r.income),
      String(r.expense),
      String(r.shipping),
      String(r.profit),
    ]);

    const summaryRows = [
      ['ລວມລາຍຮັບທັງໝົດ', formatKip(totals.totalIncome)],
      ['ລວມຕົ້ນທຶນສິນຄ້າ', formatKip(totals.totalProductCost)],
      ['ລວມລາຍຈ່າຍດຳເນີນງານ', formatKip(totals.totalOperatingExpense)],
      ['ລວມຄ່າຈັດສົ່ງ', formatKip(totals.totalShipping)],
      ['ກຳໄລສຸດທິລວມ', formatKip(totals.netProfit)],
    ];

    return { headers, rows, summaryRows };
  };

  // Export 1: Save as high-DPI PNG image using pure HTML5 Canvas (zero oklch / html2canvas issues)
  const handleExportImage = () => {
    setIsExportingImage(true);
    setExportFeedback(null);
    try {
      const maxRowsToDraw = 55;
      const drawnRows = visibleRows.slice(0, maxRowsToDraw);
      const canvasWidth = 1480;
      const headerHeight = 250;
      const tableHeaderHeight = 44;
      const rowHeight = 36;
      const footerHeight = 96;
      const extraNoteHeight = visibleRows.length > maxRowsToDraw ? 34 : 0;
      const canvasHeight =
        headerHeight +
        tableHeaderHeight +
        Math.max(1, drawnRows.length) * rowHeight +
        extraNoteHeight +
        footerHeight +
        40;

      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = canvasWidth * scale;
      canvas.height = canvasHeight * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('ບໍ່ສາມາດສ້າງພື້ນທີ່ຮູບພາບໄດ້');

      ctx.scale(scale, scale);

      // Background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Top Brand Header Bar
      ctx.fillStyle = '#0369A1';
      ctx.fillRect(0, 0, canvasWidth, 92);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px "Noto Sans Lao", "Phetsarath OT", sans-serif';
      ctx.fillText(reportTitle, 32, 42);

      ctx.fillStyle = '#E0F2FE';
      ctx.font = '14px "Noto Sans Lao", "Phetsarath OT", sans-serif';
      ctx.fillText(
        `ຊ່ວງເວລາ: ${dateRangeLabel}   |   ໝວດໝູ່: ${activeCategoryLabel}   |   ອອກລາຍງານເມື່ອ: ${new Date().toLocaleString('lo-LA')}`,
        32,
        72
      );

      // 5 KPI Summary Cards
      const kpis = [
        { label: 'ຍອດລາຍຮັບ', value: formatKip(totals.totalIncome), bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46' },
        { label: 'ຕົ້ນທຶນສິນຄ້າ', value: formatKip(totals.totalProductCost), bg: '#FFFBEB', border: '#FCD34D', text: '#92400E' },
        { label: 'ຍອດລາຍຈ່າຍ', value: formatKip(totals.totalOperatingExpense), bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239' },
        { label: 'ຍອດຄ່າຈັດສົ່ງ', value: formatKip(totals.totalShipping), bg: '#F0F9FF', border: '#7DD3FC', text: '#075985' },
        {
          label: 'ກຳໄລສຸດທິ',
          value: formatKip(totals.netProfit),
          bg: totals.netProfit >= 0 ? '#EEF2FF' : '#FFF1F2',
          border: totals.netProfit >= 0 ? '#818CF8' : '#FB7185',
          text: totals.netProfit >= 0 ? '#3730A3' : '#9F1239',
        },
      ];

      const cardGap = 14;
      const cardW = (canvasWidth - 64 - cardGap * 4) / 5;
      kpis.forEach((kpi, idx) => {
        const x = 32 + idx * (cardW + cardGap);
        const y = 112;
        const h = 104;
        ctx.fillStyle = kpi.bg;
        ctx.strokeStyle = kpi.border;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, cardW, h, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = kpi.text;
        ctx.font = 'bold 14px "Noto Sans Lao", "Phetsarath OT", sans-serif';
        ctx.fillText(kpi.label, x + 16, y + 34);

        ctx.font = 'bold 22px "Noto Sans Lao", sans-serif';
        ctx.fillText(kpi.value, x + 16, y + 74);
      });

      // Spreadsheet Table Header
      const colWidths = [160, 145, 130, 325, 135, 135, 130, 125, 131];
      const colLabels = [
        'ວັນ-ເວລາ',
        'ປະເພດ',
        'ເລກບິນ',
        'ລາຍລະອຽດ',
        'ຕົ້ນທຶນ',
        'ລາຍຮັບ',
        'ລາຍຈ່າຍ',
        'ຄ່າຈັດສົ່ງ',
        'ກຳໄລສຸດທິ',
      ];

      let curY = headerHeight;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(32, curY, canvasWidth - 64, tableHeaderHeight);

      let curX = 32;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 13px "Noto Sans Lao", "Phetsarath OT", sans-serif';
      colLabels.forEach((label, idx) => {
        ctx.fillText(label, curX + 10, curY + 27);
        curX += colWidths[idx];
      });

      curY += tableHeaderHeight;

      const truncateText = (txt: string, maxChars: number) =>
        txt.length > maxChars ? `${txt.slice(0, maxChars - 1)}…` : txt;

      if (drawnRows.length === 0) {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(32, curY, canvasWidth - 64, rowHeight);
        ctx.fillStyle = '#64748B';
        ctx.font = '13px "Noto Sans Lao", sans-serif';
        ctx.fillText('ບໍ່ມີລາຍການໃນຊ່ວງເວລາທີ່ເລືອກ', 48, curY + 23);
        curY += rowHeight;
      } else {
        drawnRows.forEach((row, idx) => {
          ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
          ctx.fillRect(32, curY, canvasWidth - 64, rowHeight);

          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1;
          ctx.strokeRect(32, curY, canvasWidth - 64, rowHeight);

          const cells = [
            truncateText(row.dateLabel, 19),
            truncateText(row.typeLabel, 17),
            truncateText(row.refCode, 15),
            truncateText(row.description, 38),
            row.cost > 0 ? formatKip(row.cost) : '-',
            row.income > 0 ? `+${formatKip(row.income)}` : '-',
            row.expense > 0 ? `-${formatKip(row.expense)}` : '-',
            row.shipping > 0 ? formatKip(row.shipping) : '-',
            formatKip(row.profit),
          ];

          let cx = 32;
          cells.forEach((val, ci) => {
            if (ci === 5 && row.income > 0) ctx.fillStyle = '#047857';
            else if (ci === 6 && row.expense > 0) ctx.fillStyle = '#BE123C';
            else if (ci === 8)
              ctx.fillStyle = row.profit >= 0 ? '#1D4ED8' : '#BE123C';
            else ctx.fillStyle = '#1E293B';

            ctx.font =
              ci >= 4
                ? 'bold 12px "Noto Sans Lao", sans-serif'
                : '12px "Noto Sans Lao", "Phetsarath OT", sans-serif';
            ctx.fillText(val, cx + 10, curY + 22);
            cx += colWidths[ci];
          });

          curY += rowHeight;
        });
      }

      if (visibleRows.length > maxRowsToDraw) {
        ctx.fillStyle = '#64748B';
        ctx.font = '12px "Noto Sans Lao", sans-serif';
        ctx.fillText(
          `* ສະແດງ ${maxRowsToDraw} ລາຍການຫຼ້າສຸດຈາກທັງໝົດ ${visibleRows.length} ລາຍການ (ສົ່ງອອກ Excel ເພື່ອເບິ່ງຄົບທຸກລາຍການ)`,
          32,
          curY + 22
        );
        curY += extraNoteHeight;
      }

      // Summary Totals Footer Bar
      curY += 16;
      ctx.fillStyle = '#0C4A6E';
      ctx.beginPath();
      ctx.roundRect(32, curY, canvasWidth - 64, footerHeight - 16, 12);
      ctx.fill();

      ctx.fillStyle = '#BAE6FD';
      ctx.font = 'bold 13px "Noto Sans Lao", sans-serif';
      ctx.fillText('ສະຫຼຸບຍອດລວມທັງໝົດ', 52, curY + 28);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 17px "Noto Sans Lao", sans-serif';
      ctx.fillText(
        `ລາຍຮັບ: ${formatKip(totals.totalIncome)}   |   ຕົ້ນທຶນ: ${formatKip(totals.totalProductCost)}   |   ລາຍຈ່າຍ: ${formatKip(totals.totalOperatingExpense)}   |   ຄ່າຈັດສົ່ງ: ${formatKip(totals.totalShipping)}   |   ກຳໄລສຸດທິ: ${formatKip(totals.netProfit)}`,
        52,
        curY + 58
      );

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `minishop-finance-report-${toDateInputString(new Date())}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportFeedback({
        type: 'success',
        message: 'ບັນທຶກຮູບພາບລາຍງານ (.png) ສຳເລັດແລ້ວ',
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'ບໍ່ສາມາດບັນທຶກຮູບພາບລາຍງານໄດ້',
      });
    } finally {
      setIsExportingImage(false);
    }
  };

  // Export 2: Excel (.xlsx)
  const handleExportExcel = () => {
    setIsExportingExcel(true);
    setExportFeedback(null);
    try {
      const { headers, rows, summaryRows } = buildTableMatrix();
      const sheetData: Array<Array<string | number>> = [
        [reportTitle],
        [`ຊ່ວງເວລາ: ${dateRangeLabel}`, `ໝວດໝູ່: ${activeCategoryLabel}`],
        [],
        headers,
        ...visibleRows.map((r) => [
          r.dateLabel,
          r.typeLabel,
          r.refCode,
          r.description,
          r.cost,
          r.income,
          r.expense,
          r.shipping,
          r.profit,
        ]),
        [],
        ['ສະຫຼຸບຍອດລວມ', '', '', '', totals.totalProductCost, totals.totalIncome, totals.totalOperatingExpense, totals.totalShipping, totals.netProfit],
        [],
        ...summaryRows,
      ];

      const ws = XLSX.utils.aoa_to_sheet(sheetData);
      ws['!cols'] = [
        { wch: 22 },
        { wch: 20 },
        { wch: 18 },
        { wch: 42 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ລາຍງານການເງິນ');
      XLSX.writeFile(
        wb,
        `minishop-finance-report-${toDateInputString(new Date())}.xlsx`
      );
      void rows;

      setExportFeedback({
        type: 'success',
        message: 'ດາວໂຫຼດໄຟລ໌ Excel (.xlsx) ສຳເລັດແລ້ວ',
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'ບໍ່ສາມາດສົ່ງອອກໄຟລ໌ Excel ໄດ້',
      });
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Export 3: Google Sheets
  const handleExportGoogleSheets = async () => {
    if (!onExportToGoogleSheets) {
      setExportFeedback({
        type: 'error',
        message:
          'ກະລຸນາເຊື່ອມຕໍ່ Google Sheets ໃນແຖບ Google Workspace ກ່ອນສົ່ງອອກ',
      });
      return;
    }
    setIsExportingSheets(true);
    setExportFeedback(null);
    try {
      const { headers, rows, summaryRows } = buildTableMatrix();
      const result = await onExportToGoogleSheets({
        title: reportTitle,
        dateRangeLabel,
        categoryLabel: activeCategoryLabel,
        headers,
        rows,
        summaryRows,
      });
      setExportFeedback({
        type: 'success',
        message: 'ສົ່ງອອກລາຍງານໄປ Google Sheets ສຳເລັດແລ້ວ',
        url: result.spreadsheetUrl,
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'ບໍ່ສາມາດສົ່ງອອກໄປ Google Sheets ໄດ້ ກະລຸນາເຊື່ອມຕໍ່ບັນຊີ Google ກ່ອນ',
      });
    } finally {
      setIsExportingSheets(false);
    }
  };

  return (
    <div
      data-fullscreen-dialog="true"
      className="fixed inset-0 z-[90] bg-white flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={reportTitle}
    >
      {/* Top Sticky Action Bar */}
      <header className="shrink-0 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#2563EB] text-white px-4 sm:px-6 lg:px-8 py-3.5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-xs sm:text-sm font-extrabold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>ກັບຄືນ</span>
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-extrabold truncate">
                {reportTitle}
              </h2>
              <p className="text-[11px] sm:text-xs text-sky-100 truncate">
                ຊ່ວງເວລາ: {dateRangeLabel} · ໝວດໝູ່: {activeCategoryLabel} ({visibleRows.length} ລາຍການ)
              </p>
            </div>
          </div>

          {/* 3 Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isExportingImage}
              onClick={handleExportImage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-sky-900 hover:bg-sky-50 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isExportingImage ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4 text-sky-600" />
              )}
              <span>ບັນທຶກເປັນຮູບພາບ</span>
            </button>

            <button
              type="button"
              disabled={isExportingExcel}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isExportingExcel ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>ໄຟລ໌ Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              disabled={isExportingSheets}
              onClick={handleExportGoogleSheets}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {isExportingSheets ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sheet className="w-4 h-4" />
              )}
              <span>ສົ່ງອອກໄປ Google Sheets</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto bg-[#F8FBFF] px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {exportFeedback && (
          <div
            className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 ${
              exportFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              {exportFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>{exportFeedback.message}</span>
            </span>
            {exportFeedback.url && (
              <a
                href={exportFeedback.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold"
              >
                <span>ເປີດ Google Sheets</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Filter Controls: Date Presets + Custom Start/End Date + Category Selector */}
        <div className="bg-white border border-sky-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            {/* Quick Date Presets */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-600" />
                <span>ເລືອກຊ່ວງເວລາດ່ວນ</span>
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                {PRESET_OPTIONS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                      activePreset === preset.id
                        ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                        : 'bg-sky-50/70 text-sky-900 border-sky-200 hover:bg-sky-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Date Range Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">
                  ວັນທີເລີ່ມຕົ້ນ (Start Date)
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setActivePreset(null);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600 block">
                  ວັນທີສິ້ນສຸດ (End Date)
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setActivePreset(null);
                  }}
                  className="w-full px-3 py-1.5 text-xs font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 mr-1">
              ໝວດໝູ່ລາຍງານ:
            </span>
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategory(opt.id)}
                className={`px-3.5 py-2 text-xs font-extrabold rounded-xl border transition-colors cursor-pointer ${
                  category === opt.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* 5 Financial KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
            <div className="flex items-center justify-between text-emerald-800">
              <span className="text-xs font-bold">ຍອດລາຍຮັບ</span>
              <TrendingUp className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-xl font-extrabold text-emerald-950">
              +{formatKip(totals.totalIncome)}
            </p>
            <p className="text-[11px] text-emerald-700">
              {totals.orderCount} ບິນທີ່ຊຳລະແລ້ວ
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
            <div className="flex items-center justify-between text-amber-800">
              <span className="text-xs font-bold">ຕົ້ນທຶນສິນຄ້າ</span>
              <Wallet className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-xl font-extrabold text-amber-950">
              {formatKip(totals.totalProductCost)}
            </p>
            <p className="text-[11px] text-amber-800">
              ຄຳນວນຈາກລາຄາຕົ້ນທຶນສິນຄ້າ
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
            <div className="flex items-center justify-between text-rose-800">
              <span className="text-xs font-bold">ຍອດລາຍຈ່າຍ</span>
              <TrendingDown className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-xl font-extrabold text-rose-950">
              -{formatKip(totals.totalOperatingExpense)}
            </p>
            <p className="text-[11px] text-rose-700">
              {totals.expenseCount} ລາຍການບັນທຶກ
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-1">
            <div className="flex items-center justify-between text-sky-800">
              <span className="text-xs font-bold">ຍອດຄ່າຈັດສົ່ງ</span>
              <Truck className="w-4 h-4 shrink-0" />
            </div>
            <p className="font-mono-tabular text-xl font-extrabold text-sky-950">
              {formatKip(totals.totalShipping)}
            </p>
            <p className="text-[11px] text-sky-700">
              ຄ່າຂົນສົ່ງທັງໝົດໃນຊ່ວງເວລາ
            </p>
          </div>

          <div
            className={`p-4 rounded-2xl border space-y-1 ${
              totals.netProfit >= 0
                ? 'bg-indigo-50 border-indigo-300'
                : 'bg-rose-100/70 border-rose-300'
            }`}
          >
            <div className="flex items-center justify-between text-indigo-900">
              <span className="text-xs font-bold">ກຳໄລສຸດທິ</span>
              <Wallet className="w-4 h-4 shrink-0" />
            </div>
            <p
              className={`font-mono-tabular text-xl font-extrabold ${
                totals.netProfit >= 0 ? 'text-indigo-950' : 'text-rose-800'
              }`}
            >
              {totals.netProfit >= 0 ? '+' : ''}
              {formatKip(totals.netProfit)}
            </p>
            <p className="text-[11px] text-indigo-800">
              ລາຍຮັບ − ຕົ້ນທຶນ − ລາຍຈ່າຍ − ຄ່າສົ່ງ
            </p>
          </div>
        </div>

        {/* Excel-Style Spreadsheet Table */}
        <div className="bg-white border border-slate-300 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span className="text-xs sm:text-sm font-extrabold">
                ຕາຕະລາງສະຫຼຸບລາຍການ ({activeCategoryLabel}) · {visibleRows.length} ແຖວ
              </span>
            </div>
            <span className="text-[11px] text-slate-300">
              ເລື່ອນຊ້າຍ-ຂວາເພື່ອເບິ່ງທຸກຖັນໄດ້
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-extrabold border-b border-slate-300">
                  <th className="px-3 py-2.5 text-left border-r border-slate-200 whitespace-nowrap">
                    ວັນ-ເວລາ
                  </th>
                  <th className="px-3 py-2.5 text-left border-r border-slate-200 whitespace-nowrap">
                    ປະເພດ
                  </th>
                  <th className="px-3 py-2.5 text-left border-r border-slate-200 whitespace-nowrap">
                    ເລກບິນ / ອ້າງອີງ
                  </th>
                  <th className="px-3 py-2.5 text-left border-r border-slate-200">
                    ລາຍລະອຽດ
                  </th>
                  {(category === 'all' || category === 'expense' || category === 'profit') && (
                    <th className="px-3 py-2.5 text-right border-r border-slate-200 whitespace-nowrap">
                      ຕົ້ນທຶນສິນຄ້າ
                    </th>
                  )}
                  {(category === 'all' || category === 'income' || category === 'profit') && (
                    <th className="px-3 py-2.5 text-right border-r border-slate-200 whitespace-nowrap">
                      ລາຍຮັບ
                    </th>
                  )}
                  {(category === 'all' || category === 'expense' || category === 'profit') && (
                    <th className="px-3 py-2.5 text-right border-r border-slate-200 whitespace-nowrap">
                      ລາຍຈ່າຍ
                    </th>
                  )}
                  {(category === 'all' || category === 'shipping' || category === 'profit') && (
                    <th className="px-3 py-2.5 text-right border-r border-slate-200 whitespace-nowrap">
                      ຄ່າຈັດສົ່ງ
                    </th>
                  )}
                  {(category === 'all' || category === 'profit') && (
                    <th className="px-3 py-2.5 text-right whitespace-nowrap">
                      ກຳໄລສຸດທິ
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-slate-500 font-semibold"
                    >
                      ບໍ່ມີຂໍ້ມູນລາຍການໃນຊ່ວງເວລາ ແລະ ໝວດໝູ່ທີ່ເລືອກ
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={`border-b border-slate-200 hover:bg-sky-50/70 transition-colors ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'
                      }`}
                    >
                      <td className="px-3 py-2 font-mono-tabular text-slate-600 border-r border-slate-200 whitespace-nowrap">
                        {row.dateLabel}
                      </td>
                      <td className="px-3 py-2 border-r border-slate-200 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold ${
                            row.kind === 'order'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {row.typeLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono-tabular font-bold text-sky-950 border-r border-slate-200 whitespace-nowrap">
                        {row.refCode}
                      </td>
                      <td className="px-3 py-2 text-slate-700 border-r border-slate-200 max-w-[360px] truncate">
                        {row.description}
                      </td>
                      {(category === 'all' || category === 'expense' || category === 'profit') && (
                        <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-amber-800 border-r border-slate-200 whitespace-nowrap">
                          {row.cost > 0 ? formatKip(row.cost) : '-'}
                        </td>
                      )}
                      {(category === 'all' || category === 'income' || category === 'profit') && (
                        <td className="px-3 py-2 text-right font-mono-tabular font-bold text-emerald-700 border-r border-slate-200 whitespace-nowrap">
                          {row.income > 0 ? `+${formatKip(row.income)}` : '-'}
                        </td>
                      )}
                      {(category === 'all' || category === 'expense' || category === 'profit') && (
                        <td className="px-3 py-2 text-right font-mono-tabular font-bold text-rose-700 border-r border-slate-200 whitespace-nowrap">
                          {row.expense > 0 ? `-${formatKip(row.expense)}` : '-'}
                        </td>
                      )}
                      {(category === 'all' || category === 'shipping' || category === 'profit') && (
                        <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-sky-800 border-r border-slate-200 whitespace-nowrap">
                          {row.shipping > 0 ? formatKip(row.shipping) : '-'}
                        </td>
                      )}
                      {(category === 'all' || category === 'profit') && (
                        <td
                          className={`px-3 py-2 text-right font-mono-tabular font-extrabold whitespace-nowrap ${
                            row.profit >= 0 ? 'text-indigo-800' : 'text-rose-700'
                          }`}
                        >
                          {row.profit >= 0 ? '+' : ''}
                          {formatKip(row.profit)}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-sky-950 text-white font-extrabold border-t-2 border-sky-800">
                  <td colSpan={4} className="px-3 py-3 text-right uppercase tracking-wide">
                    ສະຫຼຸບຍອດລວມ ({activeCategoryLabel})
                  </td>
                  {(category === 'all' || category === 'expense' || category === 'profit') && (
                    <td className="px-3 py-3 text-right font-mono-tabular text-amber-300 whitespace-nowrap">
                      {formatKip(totals.totalProductCost)}
                    </td>
                  )}
                  {(category === 'all' || category === 'income' || category === 'profit') && (
                    <td className="px-3 py-3 text-right font-mono-tabular text-emerald-300 whitespace-nowrap">
                      +{formatKip(totals.totalIncome)}
                    </td>
                  )}
                  {(category === 'all' || category === 'expense' || category === 'profit') && (
                    <td className="px-3 py-3 text-right font-mono-tabular text-rose-300 whitespace-nowrap">
                      -{formatKip(totals.totalOperatingExpense)}
                    </td>
                  )}
                  {(category === 'all' || category === 'shipping' || category === 'profit') && (
                    <td className="px-3 py-3 text-right font-mono-tabular text-sky-300 whitespace-nowrap">
                      {formatKip(totals.totalShipping)}
                    </td>
                  )}
                  {(category === 'all' || category === 'profit') && (
                    <td
                      className={`px-3 py-3 text-right font-mono-tabular whitespace-nowrap ${
                        totals.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {totals.netProfit >= 0 ? '+' : ''}
                      {formatKip(totals.netProfit)}
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Sticky Summary Bar when "ຍອດທັງໝົດ" is selected */}
      {category === 'all' && (
        <footer className="shrink-0 bg-slate-900 text-white px-4 sm:px-6 lg:px-8 py-3 border-t border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="font-extrabold text-sky-300">
              ສະຫຼຸບຍອດທັງໝົດ ({dateRangeLabel}):
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono-tabular font-bold">
              <span className="text-emerald-300">
                ລາຍຮັບ: +{formatKip(totals.totalIncome)}
              </span>
              <span className="text-amber-300">
                ຕົ້ນທຶນ: {formatKip(totals.totalProductCost)}
              </span>
              <span className="text-rose-300">
                ລາຍຈ່າຍ: -{formatKip(totals.totalOperatingExpense)}
              </span>
              <span className="text-sky-300">
                ຄ່າຈັດສົ່ງ: {formatKip(totals.totalShipping)}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-lg font-extrabold ${
                  totals.netProfit >= 0
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                    : 'bg-rose-500/20 text-rose-200 border border-rose-400/40'
                }`}
              >
                ກຳໄລສຸດທິ: {totals.netProfit >= 0 ? '+' : ''}
                {formatKip(totals.netProfit)}
              </span>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
