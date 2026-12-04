import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  Lock,
  MapPin,
  MessageSquare,
  Package,
  PackageX,
  ReceiptText,
  RotateCcw,
  Search,
  Store,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { ChatSpeechBubble, GradientSendIcon } from '../ChatAndPayIcons';
import {
  AppLanguage,
  OrderFulfillmentStage,
  OrderRecord,
  OrderTrackingStatus,
  Product,
  StoreChatMessage,
  StoreProfile,
} from '../../types/shop';
import { getProductStoreMeta } from '../../data/storeReviews';
import { ADMIN_I18N } from '../../i18n/adminTranslations';
import { resolveOrderStage } from '../CartOrderStatusPanels';
import { useCurrency } from '../../context/CurrencyContext';
import {
  appendStoreChatMessage,
  formatChatTimeLabel,
  readStoreChatMessages,
  STORE_CHAT_UPDATED_EVENT,
} from '../../utils/storeChatStorage';
import { compressImageFileToDataUrl } from '../../utils/safeImage';
import { ImageLightboxModal, LightboxImageItem } from '../ImageLightboxModal';
import { LiveCameraCaptureModal } from '../LiveCameraCaptureModal';
import {
  AdminCancelModalMode,
  AdminCancelOrderModal,
} from './AdminCancelOrderModal';
import {
  AdminOrderStageOptions,
  isOrderStageOptionSelectable,
} from '../../utils/orderStageRules';

interface AdminOrderLookupTabProps {
  language: AppLanguage;
  orders: OrderRecord[];
  products: Product[];
  stores: StoreProfile[];
  initialSearchQuery?: string;
  initialFocusOrderId?: string;
  shippingNotifyByOrder?: Record<
    string,
    import('../../services/accountSyncService').CustomerShippingNotifyResult
  >;
  onOpenReceipt: (order: OrderRecord) => void;
  onUpdateOrderTrackingStatus: (orderId: string, status: OrderTrackingStatus) => void;
  onAdminUpdateOrderStage?: (
    orderId: string,
    stage: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled',
    note?: string,
    proofImageUrl?: string,
    options?: AdminOrderStageOptions
  ) => void;
  onAdminSetOrderOutcome: (
    orderId: string,
    outcome: 'completed' | 'cancelled',
    note?: string
  ) => void;
  onConfirmBankPaymentReceived: (orderId: string) => void;
  onMarkOrderOutOfStockRefund?: (orderId: string) => void;
  onUploadShippingBill?: (orderId: string, billImageUrl: string) => void;
  isShopOwnerView?: boolean;
  onClearAllOrders?: () => Promise<void> | void;
}

type StatusFilter = 'all' | 'pending' | 'active' | 'completed' | 'cancelled';

export const AdminOrderLookupTab: React.FC<AdminOrderLookupTabProps> = ({
  language,
  orders,
  products,
  stores,
  initialSearchQuery = '',
  initialFocusOrderId,
  shippingNotifyByOrder,
  onOpenReceipt,
  onUpdateOrderTrackingStatus,
  onAdminUpdateOrderStage,
  onAdminSetOrderOutcome,
  onConfirmBankPaymentReceived,
  onMarkOrderOutOfStockRefund,
  onUploadShippingBill,
  isShopOwnerView = false,
  onClearAllOrders,
}) => {
  const [isClearingOrders, setIsClearingOrders] = useState(false);
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialFocusOrderId || null
  );
  const [chatMessages, setChatMessages] = useState<StoreChatMessage[]>(readStoreChatMessages);
  const [activeChatOrder, setActiveChatOrder] = useState<OrderRecord | null>(null);
  const [adminReplyText, setAdminReplyText] = useState('');
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [stageDrafts, setStageDrafts] = useState<
    Record<string, 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled'>
  >({});
  const [confirmedStageId, setConfirmedStageId] = useState<string | null>(null);
  const [billUploadStatus, setBillUploadStatus] = useState<Record<string, string>>({});
  const [pendingProofCapture, setPendingProofCapture] = useState<{
    orderId: string;
    stage: 'packing' | 'delivered';
    note?: string;
  } | null>(null);
  const [cancelModalState, setCancelModalState] = useState<{
    order: OrderRecord;
    mode: AdminCancelModalMode;
    note?: string;
  } | null>(null);

  const handleShippingBillFileChange = async (
    orderId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadShippingBill) return;
    try {
      let dataUrl: string;
      if (file.type === 'application/pdf') {
        if (file.size > 3 * 1024 * 1024) {
          throw new Error('PDF file too large');
        }
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read PDF'));
          reader.readAsDataURL(file);
        });
      } else {
        dataUrl = await compressImageFileToDataUrl(file, 1080, 0.85);
      }
      onUploadShippingBill(orderId, dataUrl);
      setBillUploadStatus((prev) => ({
        ...prev,
        [orderId]:
          'ອັບໂຫຼດບິນຂົນສົ່ງສຳເລັດແລ້ວ! ກົດອັບເດດສະຖານະເປັນ "ກຳລັງຈັດສົ່ງ" ເພື່ອສົ່ງຂໍ້ຄວາມແຈ້ງເຕືອນລູກຄ້າທັນທີ',
      }));
      window.setTimeout(() => {
        setBillUploadStatus((prev) => {
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
      }, 6000);
    } catch {
      setBillUploadStatus((prev) => ({
        ...prev,
        [orderId]: 'ບໍ່ສາມາດອັບໂຫຼດໄຟລ໌ບິນຂົນສົ່ງໄດ້ (ຮອງຮັບຮູບພາບ ຫຼື PDF ບໍ່ເກີນ 3MB)',
      }));
    }
  };

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    if (initialFocusOrderId && orders.some((o) => o.orderId === initialFocusOrderId)) {
      setSelectedOrderId(initialFocusOrderId);
    }
  }, [initialFocusOrderId, orders]);

  useEffect(() => {
    const syncChats = () => setChatMessages(readStoreChatMessages());
    window.addEventListener(STORE_CHAT_UPDATED_EVENT, syncChats);
    window.addEventListener('storage', syncChats);
    return () => {
      window.removeEventListener(STORE_CHAT_UPDATED_EVENT, syncChats);
      window.removeEventListener('storage', syncChats);
    };
  }, []);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const computeOrderFinancials = (order: OrderRecord) => {
    const computedCost =
      typeof order.totalCost === 'number'
        ? order.totalCost
        : order.items.reduce((sum, item) => {
            const matchedProd =
              productMap.get(item.productId) ||
              products.find((p) => p.sku.toLowerCase() === item.sku.toLowerCase());
            const unitCost =
              typeof item.unitCost === 'number'
                ? item.unitCost
                : matchedProd?.costPrice || 0;
            return sum + unitCost * item.quantity;
          }, 0);
    const revenue = order.total || 0;
    const netProfit =
      typeof order.netProfit === 'number'
        ? order.netProfit
        : revenue - computedCost - (order.shippingFee || 0);
    return { cost: computedCost, revenue, netProfit };
  };

  const resolveOrderStoreNames = (order: OrderRecord): string[] => {
    const names = new Set<string>();
    order.items.forEach((item) => {
      if (item.storeName) {
        names.add(item.storeName);
        return;
      }
      const matchedProduct =
        productMap.get(item.productId) ||
        products.find((p) => p.sku.toLowerCase() === item.sku.toLowerCase());
      if (matchedProduct) {
        const meta = getProductStoreMeta(matchedProduct, language, stores);
        names.add(meta.storeName);
      } else {
        names.add('Mini Shop');
      }
    });
    return names.size > 0 ? Array.from(names) : ['Mini Shop'];
  };

  const getMessagesForOrder = (order: OrderRecord): StoreChatMessage[] => {
    const cleanPhone = order.customerPhone.replace(/\D/g, '');
    return chatMessages.filter((msg) => {
      if (msg.orderId && msg.orderId === order.orderId) return true;
      if (msg.customerId && msg.customerId === order.customerId) return true;
      if (
        msg.customerPhone &&
        cleanPhone &&
        msg.customerPhone.replace(/\D/g, '') === cleanPhone
      ) {
        return true;
      }
      if (!msg.customerId && !msg.customerPhone && !msg.orderId) return true;
      return false;
    });
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => (b.orderTimestamp || 0) - (a.orderTimestamp || 0))
      .filter((order) => {
        const stage: OrderFulfillmentStage = resolveOrderStage(order);
        if (statusFilter === 'pending' && stage !== 'pending_payment') return false;
        if (
          statusFilter === 'active' &&
          stage !== 'paid' &&
          stage !== 'packing' &&
          stage !== 'shipping'
        ) {
          return false;
        }
        if (statusFilter === 'completed' && stage !== 'delivered') return false;
        if (statusFilter === 'cancelled' && stage !== 'cancelled') return false;

        if (!q) return true;
        const storeNames = resolveOrderStoreNames(order).join(' ').toLowerCase();
        const itemMatch = order.items.some(
          (item) =>
            item.sku.toLowerCase().includes(q) ||
            item.productId.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q)
        );
        return (
          itemMatch ||
          order.orderId.toLowerCase().includes(q) ||
          order.customerName.toLowerCase().includes(q) ||
          order.customerPhone.toLowerCase().includes(q) ||
          order.customerId.toLowerCase().includes(q) ||
          storeNames.includes(q)
        );
      });
  }, [orders, searchQuery, statusFilter, products, stores, language]);

  const counts = useMemo(() => {
    let pending = 0;
    let active = 0;
    let completed = 0;
    let cancelled = 0;
    orders.forEach((o) => {
      const st = resolveOrderStage(o);
      if (st === 'pending_payment') pending += 1;
      else if (st === 'delivered') completed += 1;
      else if (st === 'cancelled') cancelled += 1;
      else active += 1;
    });
    return { all: orders.length, pending, active, completed, cancelled };
  }, [orders]);

  const handleSendAdminChatReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatOrder) return;
    const trimmed = adminReplyText.trim();
    if (!trimmed) return;
    const primaryStore = resolveOrderStoreNames(activeChatOrder)[0] || 'Mini Shop Admin';
    const nextMsg: StoreChatMessage = {
      id: `chat-${Date.now()}-admin`,
      sender: 'store',
      text: trimmed,
      timeLabel: formatChatTimeLabel(),
      timestamp: Date.now(),
      customerId: activeChatOrder.customerId,
      customerName: activeChatOrder.customerName,
      customerPhone: activeChatOrder.customerPhone,
      storeName: primaryStore,
      orderId: activeChatOrder.orderId,
    };
    const updated = appendStoreChatMessage(nextMsg);
    setChatMessages(updated);
    setAdminReplyText('');
  };

  const renderStageText = (stage: OrderFulfillmentStage) => {
    switch (stage) {
      case 'pending_payment':
        return { label: 'ລໍຖ້າຊຳລະເງິນ', cls: 'text-amber-700 bg-amber-50 border-amber-200' };
      case 'paid':
        return { label: 'ຊຳລະເງິນແລ້ວ', cls: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
      case 'packing':
        return { label: 'ກຳລັງແພັກສິນຄ້າ', cls: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
      case 'shipping':
        return { label: 'ກຳລັງຈັດສົ່ງ', cls: 'text-orange-700 bg-orange-50 border-orange-200' };
      case 'delivered':
        return { label: 'ສຳເລັດແລ້ວ', cls: 'text-emerald-800 bg-emerald-50 border-emerald-300' };
      case 'cancelled':
        return { label: 'ຍົກເລີກ', cls: 'text-rose-800 bg-rose-50 border-rose-300' };
    }
  };

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.orderId === selectedOrderId) || null
    : null;
  const activeChatList = activeChatOrder ? getMessagesForOrder(activeChatOrder) : [];

  const stageOptions: Array<{
    value: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled';
    label: string;
  }> = [
    { value: 'paid', label: 'ຊຳລະເງິນສຳເລັດ' },
    { value: 'packing', label: 'ກຳລັງແພັກສິນຄ້າ' },
    { value: 'shipping', label: 'ຢູ່ລະຫວ່າງການຈັດສົ່ງ' },
    { value: 'delivered', label: 'ຈັດສົ່ງສຳເລັດ' },
    { value: 'cancelled', label: 'ຍົກເລີກ' },
  ];

  return (
    <div className="space-y-5">
      {/* Search & Status Filters Bar */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              ຄົ້ນຫາ ແລະ ຈັດການຄຳສັ່ງຊື້
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ຕາຕະລາງກະທັດຮັດ (ເລື່ອນຊ້າຍ-ຂວາໄດ້) · ກົດທີ່ແຖວອໍເດີ້ເພື່ອເປີດເບິ່ງລາຍລະອຽດ ແລະ ອັບເດດສະຖານະ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="text-xs text-slate-500 font-mono-tabular whitespace-nowrap">
              ທັງໝົດ {orders.length} · ສຳເລັດ {counts.completed} · ຍົກເລີກ {counts.cancelled}
            </div>
            {onClearAllOrders && orders.length > 0 && (
              <button
                type="button"
                disabled={isClearingOrders}
                onClick={async () => {
                  const confirmed = window.confirm(
                    `ຢືນຢັນລຶບປະຫວັດຄຳສັ່ງຊື້ທັງໝົດ (${orders.length} ລາຍການ)?\nຂໍ້ມູນລູກຄ້າ, ຮ້ານຄ້າ ແລະ ສິນຄ້າຈະຍັງຢູ່ຄົບຖ້ວນ.`
                  );
                  if (!confirmed) return;
                  setIsClearingOrders(true);
                  try {
                    await onClearAllOrders();
                    setSelectedOrderId(null);
                  } finally {
                    setIsClearingOrders(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isClearingOrders ? 'ກຳລັງລຶບ...' : 'ລຶບປະຫວັດຄຳສັ່ງຊື້ທັງໝົດ'}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ຄົ້ນຫາດ້ວຍເລກບິນ, ຊື່ລູກຄ້າ, ເບີໂທ, ລະຫັດ CUS-, SKU ຫຼື ຊື່ຮ້ານ..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="ລ້າງຄຳຄົ້ນຫາ"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Segmented Status Filter */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto shrink-0">
            {(
              [
                { id: 'all', label: `ທັງໝົດ (${counts.all})` },
                { id: 'pending', label: `ລໍຖ້າຊຳລະ (${counts.pending})` },
                { id: 'active', label: `ກຳລັງດຳເນີນ (${counts.active})` },
                { id: 'completed', label: `ສຳເລັດ (${counts.completed})` },
                { id: 'cancelled', label: `ຍົກເລີກ (${counts.cancelled})` },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-sky-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Horizontal-Scroll Table */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-sky-100 rounded-2xl p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-sky-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            {orders.length === 0 ? 'ຍັງບໍ່ມີຄຳສັ່ງຊື້ໃນລະບົບ' : 'ບໍ່ພົບຄຳສັ່ງຊື້ທີ່ຕົງກັບຄຳຄົ້ນຫາ'}
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ສະແດງຄຳສັ່ງຊື້ທັງໝົດ</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-xs border-collapse">
              <thead className="bg-[#F2F9FE] text-sky-950 border-b border-sky-200">
                <tr>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ເລກບິນ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ວັນ-ເວລາ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ລູກຄ້າ / ID / ເບີໂທ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ຮ້ານຄ້າ</th>
                  <th className="px-3 py-3 font-bold text-center whitespace-nowrap">ຈຳນວນ</th>
                  <th className="px-3 py-3 font-bold text-right whitespace-nowrap">ຕົ້ນທຶນ</th>
                  <th className="px-3 py-3 font-bold text-right whitespace-nowrap">ຍອດລວມ</th>
                  <th className="px-3 py-3 font-bold text-right whitespace-nowrap">ກຳໄລສຸດທິ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ສະຖານະ</th>
                  <th className="px-3.5 py-3 font-bold text-right whitespace-nowrap">ຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const stage = resolveOrderStage(order);
                  const stageInfo = renderStageText(stage);
                  const storeNames = resolveOrderStoreNames(order);
                  const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
                  const fin = computeOrderFinancials(order);

                  return (
                    <tr
                      key={order.orderId}
                      onClick={() => setSelectedOrderId(order.orderId)}
                      className="hover:bg-sky-50/60 transition-colors cursor-pointer"
                    >
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono-tabular font-extrabold text-sky-900">
                        #{order.orderId}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap font-mono-tabular text-[11px] text-slate-600">
                        {order.paidAt || order.orderDate}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <p className="font-bold text-slate-900 max-w-[180px] truncate">
                          {order.customerName}
                        </p>
                        <p className="text-[10px] font-mono-tabular text-slate-500">
                          {order.customerId} · {order.customerPhone}
                        </p>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-700 max-w-[150px] truncate">
                        {storeNames.join(' / ')}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap font-mono-tabular font-bold text-slate-800">
                        {totalQty} ຊິ້ນ
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap font-mono-tabular text-slate-600">
                        {formatPrice(fin.cost)}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap font-mono-tabular font-extrabold text-sky-900">
                        {formatPrice(fin.revenue)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right whitespace-nowrap font-mono-tabular font-extrabold ${
                          fin.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatPrice(fin.netProfit)}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-bold rounded-lg border ${stageInfo.cls}`}
                        >
                          {stageInfo.label}
                        </span>
                      </td>
                      <td
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-3 text-right whitespace-nowrap"
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.orderId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>ລາຍລະອຽດ</span>
                          </button>
                          {stage === 'pending_payment' && (
                            <button
                              type="button"
                              onClick={() => onConfirmBankPaymentReceived(order.orderId)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>ຢືນຢັນຍອດ</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Order Detail Modal when clicking any row */}
      {selectedOrder &&
        (() => {
          const order = selectedOrder;
          const stage = resolveOrderStage(order);
          const stageInfo = renderStageText(stage);
          const storeNames = resolveOrderStoreNames(order);
          const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0);
          const orderChats = getMessagesForOrder(order);
          const fin = computeOrderFinancials(order);
          const noteVal = noteInputs[order.orderId] ?? order.adminStatusNote ?? '';
          const currentEditableStage:
            | 'paid'
            | 'packing'
            | 'shipping'
            | 'delivered'
            | 'cancelled' = stage === 'pending_payment' ? 'paid' : stage;
          const selectedStage = stageDrafts[order.orderId] ?? currentEditableStage;

          const applyOrderStageUpdate = (
            targetStage: 'paid' | 'packing' | 'shipping' | 'delivered' | 'cancelled',
            trimmedNote?: string,
            proofImageUrl?: string,
            options?: AdminOrderStageOptions
          ) => {
            if (onAdminUpdateOrderStage) {
              onAdminUpdateOrderStage(
                order.orderId,
                targetStage,
                trimmedNote,
                proofImageUrl,
                options
              );
            } else if (targetStage === 'delivered') {
              onAdminSetOrderOutcome(order.orderId, 'completed', trimmedNote);
            } else if (targetStage === 'cancelled') {
              onAdminSetOrderOutcome(order.orderId, 'cancelled', trimmedNote);
            } else {
              const trackingFallback: OrderTrackingStatus =
                targetStage === 'paid'
                  ? 'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ'
                  : targetStage === 'packing'
                  ? 'ກຳລັງກຽມອໍເດີ້'
                  : 'ກຳລັງຢູ່ໃນການຈັດສົ່ງ';
              onUpdateOrderTrackingStatus(order.orderId, trackingFallback);
            }
            setStageDrafts((prev) => {
              const next = { ...prev };
              delete next[order.orderId];
              return next;
            });
            setConfirmedStageId(order.orderId);
            window.setTimeout(() => {
              setConfirmedStageId((prev) => (prev === order.orderId ? null : prev));
            }, 2500);
          };

          const handleConfirmStage = () => {
            const trimmedNote = noteVal.trim() || undefined;
            if (selectedStage === 'cancelled' && !isShopOwnerView) {
              setCancelModalState({
                order,
                mode: 'cancel',
                note: trimmedNote,
              });
              return;
            }
            if (
              currentEditableStage === 'cancelled' &&
              selectedStage === 'delivered' &&
              !isShopOwnerView
            ) {
              setCancelModalState({
                order,
                mode: 'restore_delivered',
                note: trimmedNote,
              });
              return;
            }
            if (
              selectedStage !== currentEditableStage &&
              (selectedStage === 'packing' || selectedStage === 'delivered')
            ) {
              setPendingProofCapture({
                orderId: order.orderId,
                stage: selectedStage,
                note: trimmedNote,
              });
              return;
            }
            applyOrderStageUpdate(selectedStage, trimmedNote, undefined, {
              isAdminActor: !isShopOwnerView,
            });
          };

          return (
            <div
              className="fixed inset-0 z-[72] flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-3 sm:p-5"
              role="dialog"
              aria-modal="true"
              onClick={() => setSelectedOrderId(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-4xl bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
              >
                {/* Modal Header */}
                <div className="px-5 py-4 bg-gradient-to-r from-[#0C4A6E] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-mono-tabular text-base sm:text-lg font-extrabold">
                        ລາຍລະອຽດຄຳສັ່ງຊື້ #{order.orderId}
                      </h4>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] font-bold rounded-lg border ${stageInfo.cls}`}
                      >
                        {stageInfo.label}
                      </span>
                    </div>
                    <p className="text-xs text-sky-100 mt-0.5 truncate">
                      {order.customerName} ({order.customerId}) · ໂທ {order.customerPhone} ·{' '}
                      {order.paidAt || order.orderDate}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-5 overflow-y-auto space-y-5">
                  {/* Top Info + Financial Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="p-3.5 rounded-2xl bg-[#F8FCFF] border border-sky-100 text-xs space-y-1.5">
                      <p className="font-bold text-sky-950 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>ຂໍ້ມູນການຈັດສົ່ງ</span>
                      </p>
                      <p>
                        <span className="text-slate-500">ຮ້ານຄ້າ:</span>{' '}
                        <strong className="text-sky-900">{storeNames.join(' / ')}</strong>
                      </p>
                      <p>
                        <span className="text-slate-500">ແຂວງ / ສາຂາຂົນສົ່ງ:</span>{' '}
                        <strong className="text-slate-800">
                          {order.province} · {order.shippingBranch}
                        </strong>
                      </p>
                      {order.note && (
                        <p>
                          <span className="text-slate-500">ລາຍລະອຽດການຈັດສົ່ງ:</span>{' '}
                          <span className="text-slate-800">{order.note}</span>
                        </p>
                      )}
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1.5">
                      <p className="font-bold text-emerald-950 flex items-center gap-1.5">
                        <Store className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>ສະຫຼຸບຍອດເງິນ & ກຳໄລ ({totalQty} ຊິ້ນ)</span>
                      </p>
                      <div className="flex justify-between">
                        <span className="text-slate-600">ຍອດຂາຍລວມ:</span>
                        <strong className="font-mono-tabular text-sky-900">
                          {formatPrice(fin.revenue)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">ຕົ້ນທຶນສິນຄ້າ:</span>
                        <strong className="font-mono-tabular text-rose-700">
                          {formatPrice(fin.cost)}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">ຄ່າຈັດສົ່ງ:</span>
                        <strong className="font-mono-tabular text-slate-700">
                          {formatPrice(order.shippingFee || 0)}
                        </strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-emerald-200">
                        <span className="font-bold text-emerald-900">ກຳໄລສຸດທິ:</span>
                        <strong className="font-mono-tabular text-emerald-700">
                          {formatPrice(fin.netProfit)}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons Strip */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl cursor-pointer"
                    >
                      <ReceiptText className="w-3.5 h-3.5" />
                      <span>ເບິ່ງໃບບິນ</span>
                    </button>

                    {onUploadShippingBill && order.paymentStatus === 'ຈ່າຍແລ້ວ' && (
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer">
                        {order.shippingBillImageUrl ? (
                          <FileImage className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-emerald-600" />
                        )}
                        <span>
                          {order.shippingBillImageUrl
                            ? 'ປ່ຽນບິນຂົນສົ່ງ (ອັບໂຫຼດແລ້ວ)'
                            : 'ອັບໂຫຼດຮູບພາບບິນຂົນສົ່ງ'}
                        </span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => handleShippingBillFileChange(order.orderId, e)}
                          className="hidden"
                        />
                      </label>
                    )}

                    {onMarkOrderOutOfStockRefund &&
                      order.paymentStatus === 'ຈ່າຍແລ້ວ' &&
                      !order.outOfStockRefunded && (
                        <button
                          type="button"
                          onClick={() => onMarkOrderOutOfStockRefund(order.orderId)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl cursor-pointer"
                        >
                          <PackageX className="w-3.5 h-3.5 text-amber-600" />
                          <span>ສິນຄ້າໝົດ (ຄືນເງິນເຂົ້າຍອດສະສົມ)</span>
                        </button>
                      )}

                    {order.outOfStockRefunded && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-xl bg-amber-100 text-amber-900 border border-amber-300">
                        ຄືນເຂົ້າຍອດສະສົມແລ້ວ (
                        {formatPrice(order.outOfStockRefundAmount || order.total)})
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveChatOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>ເບິ່ງແຊັດລູກຄ້າ ({orderChats.length})</span>
                    </button>

                    {stage === 'pending_payment' && (
                      <button
                        type="button"
                        onClick={() => onConfirmBankPaymentReceived(order.orderId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer ml-auto"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>ຢືນຢັນໄດ້ຮັບເງິນແລ້ວ</span>
                      </button>
                    )}
                  </div>

                  {billUploadStatus[order.orderId] && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                      {billUploadStatus[order.orderId]}
                    </div>
                  )}

                  {/* Uploaded Shipping Bill Preview Card */}
                  {order.shippingBillImageUrl && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {order.shippingBillImageUrl.startsWith('data:application/pdf') ? (
                          <div className="w-14 h-14 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-xs shrink-0">
                            PDF
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxState({
                                images: [
                                  {
                                    url: order.shippingBillImageUrl!,
                                    caption: `ບິນຂົນສົ່ງ · #${order.orderId}`,
                                    subcaption: order.shippingBillUploadedAt,
                                  },
                                ],
                                index: 0,
                              })
                            }
                            className="w-14 h-14 rounded-xl overflow-hidden border border-emerald-300 bg-white shrink-0 cursor-zoom-in"
                          >
                            <img
                              src={order.shippingBillImageUrl}
                              alt={`ບິນຂົນສົ່ງ #${order.orderId}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )}
                        <div className="min-w-0 text-xs">
                          <p className="font-bold text-emerald-950">
                            ແນບບິນຂົນສົ່ງແລ້ວ (ລູກຄ້າເບິ່ງໄດ້ໃນໜ້າເວັບໄຊ)
                          </p>
                          {order.shippingBillUploadedAt && (
                            <p className="text-[11px] text-emerald-700 mt-0.5">
                              ອັບໂຫຼດເມື່ອ: {order.shippingBillUploadedAt}
                            </p>
                          )}
                        </div>
                      </div>
                      {order.shippingBillImageUrl.startsWith('data:application/pdf') && (
                        <a
                          href={order.shippingBillImageUrl}
                          download={`shipping-bill-${order.orderId}.pdf`}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                        >
                          ເປີດ/ດາວໂຫຼດ PDF
                        </a>
                      )}
                    </div>
                  )}

                  {/* Automatic Customer Shipping Notification Status (WhatsApp API / SMS API + 1-Tap wa.me fallback) */}
                  {shippingNotifyByOrder?.[order.orderId] && (
                    <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-sky-950">
                          {shippingNotifyByOrder[order.orderId].sentAutomatically
                            ? `ສົ່ງຂໍ້ຄວາມແຈ້ງເຕືອນຈັດສົ່ງແລ້ວ (${shippingNotifyByOrder[order.orderId].sentVia})`
                            : 'ພ້ອມສົ່ງຂໍ້ຄວາມ WhatsApp ແຈ້ງລູກຄ້າ'}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-sky-800">
                          {shippingNotifyByOrder[order.orderId].senderPhone} →{' '}
                          {shippingNotifyByOrder[order.orderId].recipientPhone}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 bg-white/90 border border-sky-100 rounded-xl px-3 py-2 leading-relaxed">
                        {shippingNotifyByOrder[order.orderId].messageText}
                      </p>
                      {!shippingNotifyByOrder[order.orderId].sentAutomatically &&
                        shippingNotifyByOrder[order.orderId].whatsappUrl && (
                          <a
                            href={shippingNotifyByOrder[order.orderId].whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                          >
                            <span>ສົ່ງ WhatsApp ຈາກເບີ 02097315462 ຫາລູກຄ້າ</span>
                          </a>
                        )}
                    </div>
                  )}

                  {/* Itemized Products Table */}
                  <div className="border border-sky-100 rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#F8FCFF] text-slate-600 border-b border-sky-100">
                          <tr>
                            <th className="px-3.5 py-2.5 font-bold">SKU</th>
                            <th className="px-3.5 py-2.5 font-bold">ສິນຄ້າ & ຕົວເລືອກ</th>
                            <th className="px-3.5 py-2.5 font-bold">ຮ້ານຄ້າ</th>
                            <th className="px-3 py-2.5 font-bold text-right">ຈຳນວນ</th>
                            <th className="px-3 py-2.5 font-bold text-right">ຕົ້ນທຶນ/ຊິ້ນ</th>
                            <th className="px-3.5 py-2.5 font-bold text-right">ລາຄາລວມ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {order.items.map((item, idx) => {
                            const matchedProd = productMap.get(item.productId);
                            const itemStore =
                              item.storeName ||
                              (matchedProd
                                ? getProductStoreMeta(matchedProd, language, stores).storeName
                                : storeNames[0]);
                            const unitCost =
                              typeof item.unitCost === 'number'
                                ? item.unitCost
                                : matchedProd?.costPrice || 0;
                            return (
                              <tr key={`${order.orderId}-${item.sku}-${idx}`}>
                                <td className="px-3.5 py-2.5 font-mono-tabular font-bold text-sky-800 whitespace-nowrap">
                                  {item.sku}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <p className="font-semibold text-slate-900">{item.name}</p>
                                  <p className="text-[11px] text-slate-500">{item.variant}</p>
                                  {item.selectedCustomOptions && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {Object.entries(item.selectedCustomOptions).map(
                                        ([g, val]) => (
                                          <span
                                            key={`${g}-${val}`}
                                            className="px-1.5 py-0.5 rounded bg-violet-50 border border-violet-200 text-violet-800 text-[10px] font-semibold"
                                          >
                                            {g}: {val}
                                          </span>
                                        )
                                      )}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700 whitespace-nowrap">
                                  {itemStore}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono-tabular font-bold text-slate-900">
                                  {item.quantity}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono-tabular text-slate-600 whitespace-nowrap">
                                  {formatPrice(unitCost)}
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                                  {formatPrice(item.unitPrice * item.quantity)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Stage Update Bar */}
                  <div className="p-4 rounded-2xl bg-[#F6FBFE] border border-sky-200 space-y-3">
                    <p className="text-xs font-bold text-sky-950">
                      ອັບເດດສະຖານະຄຳສັ່ງຊື້ & ບັນທຶກໝາຍເຫດແອັດມິນ
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setNoteInputs((prev) => ({
                            ...prev,
                            [order.orderId]: e.target.value,
                          }))
                        }
                        placeholder="ໝາຍເຫດແອັດມິນ (ເຊັ່ນ ເລກພັດສະດຸ ຫຼື ເຫດຜົນ)..."
                        className="flex-1 min-w-[200px] px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                      <select
                        value={selectedStage}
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
                        className="px-3 py-2 text-xs font-bold bg-white border border-sky-300 text-sky-950 rounded-xl"
                      >
                        {stageOptions
                          .filter(
                            (opt) =>
                              opt.value !== 'cancelled' ||
                              !isShopOwnerView ||
                              currentEditableStage === 'cancelled'
                          )
                          .map((opt) => (
                            <option
                              key={opt.value}
                              value={opt.value}
                              disabled={
                                !isOrderStageOptionSelectable(
                                  currentEditableStage,
                                  opt.value,
                                  isShopOwnerView
                                )
                              }
                            >
                              {opt.label}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        data-save-guard="true"
                        disabled={
                          (selectedStage === currentEditableStage &&
                            noteVal.trim() === (order.adminStatusNote || '').trim()) ||
                          (selectedStage !== currentEditableStage &&
                            !isOrderStageOptionSelectable(
                              currentEditableStage,
                              selectedStage,
                              isShopOwnerView
                            ))
                        }
                        onClick={handleConfirmStage}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-colors ${
                          selectedStage === 'cancelled'
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-sky-600 hover:bg-sky-700 text-white'
                        }`}
                      >
                        {selectedStage === 'cancelled' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>ຢືນຢັນອັບເດດສະຖານະ</span>
                      </button>
                      {confirmedStageId === order.orderId && (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                          ອັບເດດສຳເລັດ!
                        </span>
                      )}
                    </div>

                    <div className="pt-2 border-t border-sky-100 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                          <Camera className="w-3.5 h-3.5 text-sky-600" />
                          <span>ຫຼັກຖານຮູບພາບການແພັກສິນຄ້າ & ການຈັດສົ່ງ (ຮ້ານຄ້າ / Rider Smart)</span>
                        </p>
                        {currentEditableStage === 'delivered' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-600">
                            <Lock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {language === 'th'
                                ? 'ล็อกรูปหลักฐานการจัดส่งแล้ว (แก้ไขไม่ได้)'
                                : 'ລັອກຮູບຫຼັກຖານການຈັດສົ່ງແລ້ວ (ແກ້ໄຂບໍ່ໄດ້)'}
                            </span>
                          </span>
                        ) : (
                          currentEditableStage !== 'cancelled' && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingProofCapture({
                                    orderId: order.orderId,
                                    stage: 'packing',
                                    note: noteVal || undefined,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-800 transition-colors cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {order.packingProofImageUrl
                                    ? 'ປ່ຽນຮູບແພັກສິນຄ້າ'
                                    : 'ອັບໂຫຼດຮູບແພັກສິນຄ້າ'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingProofCapture({
                                    orderId: order.orderId,
                                    stage: 'delivered',
                                    note: noteVal || undefined,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 transition-colors cursor-pointer"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                <span>
                                  {language === 'th'
                                    ? 'ถ่ายรูปจัดส่งสำเร็จ (กล้องสด)'
                                    : 'ຖ່າຍຮູບຈັດສົ່ງສຳເລັດ (ກ້ອງສົດ)'}
                                </span>
                              </button>
                            </div>
                          )
                        )}
                      </div>
                      {(order.packingProofImageUrl || order.deliveryProofImageUrl) && (
                        <div className="flex flex-wrap gap-2">
                          {order.packingProofImageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  images: [
                                    {
                                      url: order.packingProofImageUrl!,
                                      caption: `ຫຼັກຖານການແພັກສິນຄ້າ · #${order.orderId}`,
                                      subcaption: order.packingProofAt,
                                    },
                                  ],
                                  index: 0,
                                })
                              }
                              className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-indigo-200 hover:border-indigo-400 cursor-zoom-in text-left"
                            >
                              <img
                                src={order.packingProofImageUrl}
                                alt="ຫຼັກຖານການແພັກສິນຄ້າ"
                                className="w-12 h-12 rounded-lg object-cover border border-indigo-100"
                              />
                              <div>
                                <p className="text-[11px] font-bold text-indigo-900">
                                  ຫຼັກຖານການແພັກສິນຄ້າ
                                </p>
                                {order.packingProofAt && (
                                  <p className="text-[10px] font-mono-tabular text-slate-500">
                                    {order.packingProofAt}
                                  </p>
                                )}
                              </div>
                            </button>
                          )}
                          {order.deliveryProofImageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxState({
                                  images: [
                                    {
                                      url: order.deliveryProofImageUrl!,
                                      caption: `ຫຼັກຖານການຈັດສົ່ງເຖິງມືລູກຄ້າ · #${order.orderId}`,
                                      subcaption: order.deliveryProofAt,
                                    },
                                  ],
                                  index: 0,
                                })
                              }
                              className="flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-white border border-emerald-200 hover:border-emerald-400 cursor-zoom-in text-left"
                            >
                              <img
                                src={order.deliveryProofImageUrl}
                                alt="ຫຼັກຖານການຈັດສົ່ງເຖິງມືລູກຄ້າ"
                                className="w-12 h-12 rounded-lg object-cover border border-emerald-100"
                              />
                              <div>
                                <p className="text-[11px] font-bold text-emerald-900">
                                  ຫຼັກຖານການຈັດສົ່ງເຖິງມືລູກຄ້າ
                                </p>
                                {order.deliveryProofAt && (
                                  <p className="text-[10px] font-mono-tabular text-slate-500">
                                    {order.deliveryProofAt}
                                  </p>
                                )}
                              </div>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {(order.deliveredAt || order.cancelledAt || order.adminStatusNote) && (
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3 pt-1">
                        {order.deliveredAt && (
                          <span className="text-emerald-700 font-medium flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            ສຳເລັດເມື່ອ {order.deliveredAt}
                          </span>
                        )}
                        {order.cancelledAt && (
                          <span className="text-rose-700 font-medium">
                            ຍົກເລີກເມື່ອ {order.cancelledAt}
                          </span>
                        )}
                        {order.adminStatusNote && (
                          <span className="text-slate-600">
                            ໝາຍເຫດ: {order.adminStatusNote}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Store <-> Customer Chat Viewer Modal */}
      {activeChatOrder && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveChatOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white border border-sky-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="px-5 py-3.5 bg-sky-950 text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {t.chatHeaderPrefix} {activeChatOrder.customerName}
                </p>
                <p className="text-[11px] text-sky-300 font-mono-tabular truncate">
                  {t.chatBillLabel} #{activeChatOrder.orderId} · {t.storeLabel}{' '}
                  {resolveOrderStoreNames(activeChatOrder).join(', ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveChatOrder(null)}
                aria-label={t.closeChatAria}
                className="p-1.5 rounded-lg text-sky-200 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-[#F8FCFF] space-y-3 min-h-[260px]">
              {activeChatList.length === 0 ? (
                <div className="h-52 flex flex-col items-center justify-center text-center text-slate-400 space-y-2">
                  <MessageSquare className="w-7 h-7 text-sky-300" />
                  <p className="text-xs">{t.noChatYet}</p>
                  <p className="text-[11px] text-slate-400">{t.noChatHint}</p>
                </div>
              ) : (
                activeChatList.map((msg) => {
                  const isStore = msg.sender === 'store';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isStore ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {isStore
                          ? msg.storeName || t.storeAdminSenderFallback
                          : msg.customerName || activeChatOrder.customerName}{' '}
                        · {msg.timeLabel}
                      </span>
                      <ChatSpeechBubble side={isStore ? 'right' : 'left'}>
                        {msg.text && <p>{msg.text}</p>}
                        {msg.attachmentUrl && msg.attachmentType === 'image' && (
                          <button
                            type="button"
                            onClick={() => {
                              const imgs = activeChatList
                                .filter((m) => m.attachmentUrl && m.attachmentType === 'image')
                                .map((m) => ({
                                  url: m.attachmentUrl!,
                                  caption: m.attachmentName || activeChatOrder.orderId,
                                  subcaption: m.timeLabel,
                                }));
                              const idx = Math.max(
                                0,
                                imgs.findIndex((i) => i.url === msg.attachmentUrl)
                              );
                              setLightboxState({ images: imgs, index: idx });
                            }}
                            className="block rounded-lg overflow-hidden cursor-zoom-in"
                          >
                            <img
                              src={msg.attachmentUrl}
                              alt={msg.attachmentName || 'image'}
                              className="max-h-44 rounded-lg object-contain"
                            />
                          </button>
                        )}
                      </ChatSpeechBubble>
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={handleSendAdminChatReply}
              className="p-3 bg-white border-t border-sky-100 flex items-center gap-2"
            >
              <input
                type="text"
                value={adminReplyText}
                onChange={(e) => setAdminReplyText(e.target.value)}
                placeholder={t.chatReplyPlaceholder}
                className="flex-1 min-w-0 px-4 py-2 text-xs sm:text-sm border-2 border-blue-500 rounded-full focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200 bg-white transition-all"
              />
              <button
                type="submit"
                disabled={!adminReplyText.trim()}
                aria-label={t.sendMessageBtn}
                className="inline-flex items-center gap-1.5 pl-1.5 pr-3.5 py-1.5 text-xs sm:text-sm font-bold text-blue-700 bg-white border-2 border-blue-500 hover:bg-blue-50 disabled:opacity-50 rounded-full transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-xs"
              >
                <GradientSendIcon className="w-7 h-7 shrink-0" />
                <span>{t.sendMessageBtn}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      <ImageLightboxModal
        isOpen={Boolean(lightboxState)}
        images={lightboxState?.images || []}
        initialIndex={lightboxState?.index || 0}
        onClose={() => setLightboxState(null)}
      />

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
          const { orderId, stage, note } = pendingProofCapture;
          setPendingProofCapture(null);
          if (onAdminUpdateOrderStage) {
            onAdminUpdateOrderStage(
              orderId,
              stage,
              note,
              capturedDataUrl,
              { isAdminActor: !isShopOwnerView }
            );
          } else if (stage === 'delivered') {
            onAdminSetOrderOutcome(orderId, 'completed', note);
          } else {
            onUpdateOrderTrackingStatus(orderId, 'ກຳລັງກຽມອໍເດີ້');
          }
          setStageDrafts((prev) => {
            const next = { ...prev };
            delete next[orderId];
            return next;
          });
          setConfirmedStageId(orderId);
          window.setTimeout(() => {
            setConfirmedStageId((prev) => (prev === orderId ? null : prev));
          }, 2500);
        }}
      />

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
          } else {
            onAdminSetOrderOutcome(orderId, 'cancelled', reason);
          }
          setStageDrafts((prev) => {
            const next = { ...prev };
            delete next[orderId];
            return next;
          });
          setConfirmedStageId(orderId);
          window.setTimeout(() => {
            setConfirmedStageId((prev) => (prev === orderId ? null : prev));
          }, 2500);
        }}
        onConfirmRestoreDelivered={(targetOrder) => {
          if (targetOrder.deliveryProofImageUrl) {
            if (onAdminUpdateOrderStage) {
              onAdminUpdateOrderStage(
                targetOrder.orderId,
                'delivered',
                cancelModalState?.note,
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
              setConfirmedStageId((prev) =>
                prev === targetOrder.orderId ? null : prev
              );
            }, 2500);
          } else {
            setPendingProofCapture({
              orderId: targetOrder.orderId,
              stage: 'delivered',
              note: cancelModalState?.note,
            });
          }
        }}
      />
    </div>
  );
};
