import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gamepad2,
  Headphones,
  MessageCircle,
  Search,
  Store,
  ChevronRight,
} from 'lucide-react';
import {
  AppLanguage,
  StoreProfile,
  SupportChatSession,
} from '../types/shop';
import {
  hydrateSupportSessionsFromServer,
  readSupportSessions,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../services/supportChatService';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { PageNavBar } from './PageNavBar';

const SEEN_STORAGE_PREFIX = 'minishop_customer_chat_seen_v1_';
export const CHAT_SEEN_UPDATED_EVENT = 'minishop-customer-chat-seen-updated';

export function readCustomerChatSeenMap(customerId?: string): Record<string, number> {
  if (typeof window === 'undefined' || !customerId) return {};
  try {
    const raw = window.localStorage.getItem(`${SEEN_STORAGE_PREFIX}${customerId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function markCustomerChatSessionSeen(
  customerId: string | undefined,
  sessionId: string | undefined
): void {
  if (typeof window === 'undefined' || !customerId || !sessionId) return;
  try {
    const current = readCustomerChatSeenMap(customerId);
    current[sessionId] = Date.now();
    window.localStorage.setItem(
      `${SEEN_STORAGE_PREFIX}${customerId}`,
      JSON.stringify(current)
    );
    window.dispatchEvent(new CustomEvent(CHAT_SEEN_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

function getLatestNonSystemMessage(session: SupportChatSession) {
  const msgs = session.messages || [];
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].senderRole !== 'system') {
      return msgs[i];
    }
  }
  return msgs[msgs.length - 1];
}

export function isSessionUnreadForCustomer(
  session: SupportChatSession,
  seenMap: Record<string, number>
): boolean {
  const msgs = session.messages || [];
  if (msgs.length === 0) return false;
  const hasCustomerMessage = msgs.some((m) => m.sender === 'customer');
  const lastMsg = getLatestNonSystemMessage(session);
  if (!lastMsg) return false;
  // Only count as unread if the store/admin actually sent the latest non-system message
  // (or replied after the customer started chatting)
  const isStoreReply =
    lastMsg.sender === 'store' &&
    (hasCustomerMessage || lastMsg.senderRole === 'admin' || lastMsg.senderRole === 'store');
  if (!isStoreReply) return false;
  const lastSeenAt = seenMap[session.sessionId] || 0;
  const msgTs = lastMsg.timestamp || session.updatedAt || 0;
  return msgTs > lastSeenAt;
}

export function countUnreadCustomerStoreChats(
  customerId: string | undefined,
  customerPhone?: string
): number {
  if (!customerId) return 0;
  const seenMap = readCustomerChatSeenMap(customerId);
  const sessions = readSupportSessions().filter(
    (s) =>
      s.channel === 'store' &&
      (s.customerId === customerId ||
        (customerPhone && s.customerPhone === customerPhone))
  );
  return sessions.filter((s) => isSessionUnreadForCustomer(s, seenMap)).length;
}

interface CustomerChatInboxViewProps {
  language: AppLanguage;
  customerId: string;
  customerPhone?: string;
  stores: StoreProfile[];
  onOpenStoreChat: (store: StoreProfile) => void;
  onOpenSupportCenter: () => void;
  onBack: () => void;
  onGoHome: () => void;
}

const INBOX_I18N: Record<
  AppLanguage,
  {
    title: string;
    subtitle: (total: number, pending: number) => string;
    searchPlaceholder: string;
    tabAll: string;
    tabPending: string;
    tabStores: string;
    badgeNewReply: string;
    badgeWaitingStore: string;
    badgeActive: string;
    badgeClosed: string;
    shopTypeGeneral: string;
    shopTypeGame: string;
    shopTypeSupport: string;
    youPrefix: string;
    storePrefix: string;
    photoPreview: string;
    filePreview: string;
    orderCardPreview: string;
    noMessagesYet: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyPendingTitle: string;
    emptyPendingDesc: string;
    quickStartTitle: string;
    chatNowBtn: string;
    supportFooterLabel: string;
    supportFooterBtn: string;
  }
> = {
  lo: {
    title: 'ກ່ອງຂໍ້ຄວາມແຊັດ',
    subtitle: (total, pending) =>
      pending > 0
        ? `ປະຫວັດແຊັດ ${total} ຫ້ອງ · ມີແຊັດຄ້າງ ${pending} ລາຍການ`
        : `ປະຫວັດການສົນທະນາກັບຮ້ານຄ້າທັງໝົດ (${total} ຫ້ອງ)`,
    searchPlaceholder: 'ຄົ້ນຫາຊື່ຮ້ານຄ້າ ຫຼື ຂໍ້ຄວາມ...',
    tabAll: 'ທັງໝົດ',
    tabPending: 'ແຊັດຄ້າງ / ຍັງບໍ່ອ່ານ',
    tabStores: 'ຮ້ານຄ້າ',
    badgeNewReply: 'ຂໍ້ຄວາມໃໝ່',
    badgeWaitingStore: 'ລໍຖ້າຮ້ານຕອບ',
    badgeActive: 'ກຳລັງສົນທະນາ',
    badgeClosed: 'ຈົບແຊັດແລ້ວ',
    shopTypeGeneral: 'ຮ້ານຄ້າ',
    shopTypeGame: 'ຮ້ານເຕີມເກມ',
    shopTypeSupport: 'ສູນບໍລິການ',
    youPrefix: 'ທ່ານ',
    storePrefix: 'ຮ້ານ',
    photoPreview: '📷 ສົ່ງຮູບພາບ',
    filePreview: '📎 ສົ່ງໄຟລ໌ແນບ',
    orderCardPreview: '🧾 ສົ່ງໃບບິນຄຳສັ່ງຊື້',
    noMessagesYet: 'ເລີ່ມສົນທະນາກັບຮ້ານຄ້າ',
    emptyTitle: 'ຍັງບໍ່ມີປະຫວັດການແຊັດກັບຮ້ານຄ້າ',
    emptyDesc:
      'ເມື່ອທ່ານກົດແຊັດສອບຖາມຮ້ານຄ້າ ຫຼື ຮ້ານເຕີມເກມ ປະຫວັດການສົນທະນາທັງໝົດຈະມາລວມຢູ່ບ່ອນນີ້',
    emptyPendingTitle: 'ບໍ່ມີແຊັດຄ້າງ ຫຼື ຂໍ້ຄວາມໃໝ່',
    emptyPendingDesc: 'ທ່ານອ່ານຂໍ້ຄວາມຈາກທຸກຮ້ານຄົບແລ້ວ',
    quickStartTitle: 'ເລີ່ມແຊັດກັບຮ້ານຄ້າໃນລະບົບ',
    chatNowBtn: 'ແຊັດເລີຍ',
    supportFooterLabel: 'ຕ້ອງການຕິດຕໍ່ແອັດມິນ ຫຼື ແຈ້ງບັນຫາ?',
    supportFooterBtn: 'ຕິດຕໍ່ສູນບໍລິການ',
  },
  th: {
    title: 'กล่องข้อความแชท',
    subtitle: (total, pending) =>
      pending > 0
        ? `ประวัติแชท ${total} ห้อง · มีแชทค้าง ${pending} รายการ`
        : `ประวัติการสนทนากับร้านค้าทั้งหมด (${total} ห้อง)`,
    searchPlaceholder: 'ค้นหาชื่อร้านค้า หรือข้อความ...',
    tabAll: 'ทั้งหมด',
    tabPending: 'แชทค้าง / ยังไม่อ่าน',
    tabStores: 'ร้านค้า',
    badgeNewReply: 'ข้อความใหม่',
    badgeWaitingStore: 'รอร้านตอบกลับ',
    badgeActive: 'กำลังสนทนา',
    badgeClosed: 'จบแชทแล้ว',
    shopTypeGeneral: 'ร้านค้า',
    shopTypeGame: 'ร้านเติมเกม',
    shopTypeSupport: 'ศูนย์บริการ',
    youPrefix: 'คุณ',
    storePrefix: 'ร้าน',
    photoPreview: '📷 ส่งรูปภาพ',
    filePreview: '📎 ส่งไฟล์แนบ',
    orderCardPreview: '🧾 ส่งบิลคำสั่งซื้อ',
    noMessagesYet: 'เริ่มสนทนากับร้านค้า',
    emptyTitle: 'ยังไม่มีประวัติการแชทกับร้านค้า',
    emptyDesc:
      'เมื่อคุณกดแชทสอบถามร้านค้าหรือร้านเติมเกม ประวัติการสนทนาทั้งหมดจะมารวมอยู่ในหน้านี้',
    emptyPendingTitle: 'ไม่มีแชทค้างหรือข้อความใหม่',
    emptyPendingDesc: 'คุณอ่านข้อความจากทุกร้านเรียบร้อยแล้ว',
    quickStartTitle: 'เริ่มแชทกับร้านค้าในระบบ',
    chatNowBtn: 'แชทเลย',
    supportFooterLabel: 'ต้องการติดต่อแอดมินหรือแจ้งปัญหา?',
    supportFooterBtn: 'ติดต่อศูนย์บริการ',
  },
  en: {
    title: 'Chat Inbox',
    subtitle: (total, pending) =>
      pending > 0
        ? `${total} conversations · ${pending} pending or unread`
        : `All your store conversations (${total})`,
    searchPlaceholder: 'Search store name or message...',
    tabAll: 'All',
    tabPending: 'Pending / Unread',
    tabStores: 'Stores',
    badgeNewReply: 'New Reply',
    badgeWaitingStore: 'Awaiting Reply',
    badgeActive: 'Active',
    badgeClosed: 'Closed',
    shopTypeGeneral: 'Store',
    shopTypeGame: 'Game Top-Up',
    shopTypeSupport: 'Support',
    youPrefix: 'You',
    storePrefix: 'Store',
    photoPreview: '📷 Sent a photo',
    filePreview: '📎 Sent an attachment',
    orderCardPreview: '🧾 Sent an order receipt',
    noMessagesYet: 'Start chatting with this store',
    emptyTitle: 'No store conversations yet',
    emptyDesc:
      'Whenever you message a shop or game top-up store, all your chat history will appear here.',
    emptyPendingTitle: 'No pending or unread chats',
    emptyPendingDesc: 'You are all caught up with every store.',
    quickStartTitle: 'Start a chat with a store',
    chatNowBtn: 'Chat',
    supportFooterLabel: 'Need help from platform support?',
    supportFooterBtn: 'Customer Support',
  },
  zh: {
    title: '聊天消息',
    subtitle: (total, pending) =>
      pending > 0
        ? `共 ${total} 个会话 · ${pending} 个待回复/未读`
        : `全部店铺聊天记录（${total} 个会话）`,
    searchPlaceholder: '搜索店铺名称或聊天内容...',
    tabAll: '全部',
    tabPending: '待回复 / 未读',
    tabStores: '店铺',
    badgeNewReply: '新消息',
    badgeWaitingStore: '等待店铺回复',
    badgeActive: '进行中',
    badgeClosed: '已结束',
    shopTypeGeneral: '店铺',
    shopTypeGame: '游戏充值店',
    shopTypeSupport: '客服中心',
    youPrefix: '我',
    storePrefix: '店铺',
    photoPreview: '📷 发送了图片',
    filePreview: '📎 发送了附件',
    orderCardPreview: '🧾 发送了订单凭据',
    noMessagesYet: '开始与店铺聊天',
    emptyTitle: '暂无店铺聊天记录',
    emptyDesc: '当您向店铺或游戏充值店咨询后，所有聊天记录都会显示在这里。',
    emptyPendingTitle: '暂无待处理或未读消息',
    emptyPendingDesc: '所有店铺消息均已查看完毕。',
    quickStartTitle: '向店铺发起咨询',
    chatNowBtn: '去聊天',
    supportFooterLabel: '需要联系平台客服或反馈问题？',
    supportFooterBtn: '联系客服中心',
  },
};

export const CustomerChatInboxView: React.FC<CustomerChatInboxViewProps> = ({
  language,
  customerId,
  customerPhone,
  stores,
  onOpenStoreChat,
  onOpenSupportCenter,
  onBack,
  onGoHome,
}) => {
  const copy = INBOX_I18N[language] || INBOX_I18N.lo;
  const [sessions, setSessions] = useState<SupportChatSession[]>(() =>
    readSupportSessions()
  );
  const [seenMap, setSeenMap] = useState<Record<string, number>>(() =>
    readCustomerChatSeenMap(customerId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'stores'>('all');

  useEffect(() => {
    const syncSessions = () => {
      setSessions(readSupportSessions());
    };
    const syncSeen = () => {
      setSeenMap(readCustomerChatSeenMap(customerId));
    };
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncSessions);
    window.addEventListener(CHAT_SEEN_UPDATED_EVENT, syncSeen);
    void hydrateSupportSessionsFromServer('customer').then(() => {
      setSessions(readSupportSessions());
    });
    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncSessions);
      window.removeEventListener(CHAT_SEEN_UPDATED_EVENT, syncSeen);
    };
  }, [customerId]);

  const storeById = useMemo(
    () => new Map(stores.map((s) => [s.id, s])),
    [stores]
  );

  // Filter strictly to THIS customer's chat sessions (prioritizing store chats + any support chat with messages)
  const customerChats = useMemo(() => {
    const owned = sessions.filter((s) => {
      const matchesCustomer =
        s.customerId === customerId ||
        (Boolean(customerPhone) && s.customerPhone === customerPhone);
      if (!matchesCustomer) return false;
      if (s.channel === 'store') return true;
      // Show support chat in history only if customer has actually sent at least 1 message there
      return (s.messages || []).some((m) => m.sender === 'customer');
    });

    // Deduplicate by storeId for store chats (keep newest)
    const seenKeys = new Set<string>();
    const deduped: SupportChatSession[] = [];
    for (const s of owned) {
      const key = s.channel === 'store' ? `store:${s.storeId || s.sessionId}` : `support:${s.sessionId}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      deduped.push(s);
    }

    return deduped.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }, [sessions, customerId, customerPhone]);

  const enrichedChats = useMemo(() => {
    return customerChats.map((session) => {
      const matchedStore = session.storeId
        ? storeById.get(session.storeId)
        : undefined;
      const lastMsg = getLatestNonSystemMessage(session);
      const unread = isSessionUnreadForCustomer(session, seenMap);
      const waitingStoreReply =
        session.status !== 'closed' &&
        Boolean(lastMsg) &&
        lastMsg.sender === 'customer';
      const isPending = unread || waitingStoreReply || session.status !== 'closed';
      const displayName =
        session.channel === 'support'
          ? copy.shopTypeSupport
          : matchedStore?.name || session.storeName || copy.shopTypeGeneral;

      let previewText = copy.noMessagesYet;
      if (lastMsg) {
        const prefix =
          lastMsg.sender === 'customer' ? `${copy.youPrefix}: ` : '';
        if (lastMsg.text && lastMsg.text.trim()) {
          previewText = `${prefix}${lastMsg.text.trim()}`;
        } else if (lastMsg.orderCard) {
          previewText = `${prefix}${copy.orderCardPreview}`;
        } else if (lastMsg.attachmentType === 'image') {
          previewText = `${prefix}${copy.photoPreview}`;
        } else if (lastMsg.attachmentUrl) {
          previewText = `${prefix}${copy.filePreview}`;
        }
      }

      const timeDisplay =
        lastMsg?.timeLabel ||
        (session.updatedAt
          ? new Date(session.updatedAt).toLocaleTimeString('lo-LA', {
              hour: '2-digit',
              minute: '2-digit',
            })
          : '');

      return {
        session,
        matchedStore,
        displayName,
        previewText,
        timeDisplay,
        unread,
        waitingStoreReply,
        isPending,
        messageCount: (session.messages || []).length,
      };
    });
  }, [customerChats, storeById, seenMap, copy]);

  const pendingCount = useMemo(
    () => enrichedChats.filter((c) => c.unread || c.waitingStoreReply).length,
    [enrichedChats]
  );

  const visibleChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedChats.filter((item) => {
      if (filterTab === 'pending' && !(item.unread || item.waitingStoreReply)) {
        return false;
      }
      if (filterTab === 'stores' && item.session.channel !== 'store') {
        return false;
      }
      if (!q) return true;
      return (
        item.displayName.toLowerCase().includes(q) ||
        item.previewText.toLowerCase().includes(q)
      );
    });
  }, [enrichedChats, filterTab, searchQuery]);

  const handleOpenConversation = (entry: (typeof enrichedChats)[number]) => {
    markCustomerChatSessionSeen(customerId, entry.session.sessionId);
    if (entry.session.channel === 'support') {
      onOpenSupportCenter();
      return;
    }
    const targetStore: StoreProfile = entry.matchedStore || {
      id: entry.session.storeId || entry.session.sessionId,
      name: entry.displayName,
      city: { lo: 'ນະຄອນຫຼວງວຽງຈັນ', th: 'เวียงจันทน์', en: 'Vientiane', zh: '万象' },
    };
    onOpenStoreChat(targetStore);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-20 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#60CFFF] via-[#2AA8F0] to-[#0284C7] text-white flex items-center justify-center shadow-[0_8px_18px_-4px_rgba(14,165,233,0.45)] shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A2540] truncate">
              {copy.title}
            </h1>
            <p className="text-xs text-[#3C5675] font-medium truncate">
              {copy.subtitle(enrichedChats.length, pendingCount)}
            </p>
          </div>
        </div>
        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Search & Filter Tabs */}
      <div className="glass-panel rounded-3xl p-3.5 sm:p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-sky-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full h-10 pl-10 pr-4 text-xs sm:text-sm rounded-2xl bg-white/90 border border-sky-200/80 text-[#0A2540] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-300"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: `${copy.tabAll} (${enrichedChats.length})` },
              {
                id: 'pending',
                label: `${copy.tabPending}${pendingCount > 0 ? ` (${pendingCount})` : ''}`,
              },
              {
                id: 'stores',
                label: `${copy.tabStores} (${
                  enrichedChats.filter((c) => c.session.channel === 'store').length
                })`,
              },
            ] as const
          ).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'btn-3d-blue text-white'
                    : 'bg-sky-50/90 hover:bg-sky-100 text-[#0B3B68] border border-sky-200/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation List */}
      {visibleChats.length > 0 ? (
        <div className="space-y-2.5">
          {visibleChats.map((entry) => {
            const isGameShop = entry.matchedStore?.shopType === 'game_topup';
            const isSupport = entry.session.channel === 'support';
            return (
              <button
                key={entry.session.sessionId}
                type="button"
                onClick={() => handleOpenConversation(entry)}
                className={`w-full text-left glass-card rounded-3xl p-3.5 sm:p-4 flex items-center gap-3.5 transition-all hover:-translate-y-0.5 cursor-pointer ${
                  entry.unread
                    ? 'ring-2 ring-sky-400/70 border-sky-300'
                    : 'hover:border-sky-300'
                }`}
              >
                {/* Avatar */}
                <div className="relative shrink-0">
                  {isSupport ? (
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center shadow-sm">
                      <Headphones className="w-6 h-6" />
                    </div>
                  ) : entry.matchedStore ? (
                    <StoreLogoAvatar store={entry.matchedStore} size="md" />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                  )}
                  {entry.unread && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-sm" />
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-sm font-extrabold text-[#0A2540] truncate">
                        {entry.displayName}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          isSupport
                            ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                            : isGameShop
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {isGameShop && <Gamepad2 className="w-2.5 h-2.5" />}
                        <span>
                          {isSupport
                            ? copy.shopTypeSupport
                            : isGameShop
                            ? copy.shopTypeGame
                            : copy.shopTypeGeneral}
                        </span>
                      </span>
                    </div>
                    {entry.timeDisplay && (
                      <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                        {entry.timeDisplay}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs truncate ${
                      entry.unread
                        ? 'font-bold text-[#0A2540]'
                        : 'text-slate-600'
                    }`}
                  >
                    {entry.previewText}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    {entry.unread ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                        <span>{copy.badgeNewReply}</span>
                      </span>
                    ) : entry.waitingStoreReply ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{copy.badgeWaitingStore}</span>
                      </span>
                    ) : entry.session.status === 'closed' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>{copy.badgeClosed}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold">
                        <span>{copy.badgeActive}</span>
                      </span>
                    )}
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-sky-400 shrink-0" />
              </button>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-7 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center">
            <MessageCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <p className="font-display text-base font-extrabold text-[#0A2540]">
              {filterTab === 'pending' ? copy.emptyPendingTitle : copy.emptyTitle}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              {filterTab === 'pending' ? copy.emptyPendingDesc : copy.emptyDesc}
            </p>
          </div>
        </div>
      )}

      {/* Quick Start Chat with Stores in System */}
      {stores.length > 0 && (
        <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3">
          <p className="text-xs font-extrabold text-[#0A2540] flex items-center gap-1.5">
            <Store className="w-4 h-4 text-sky-600" />
            <span>{copy.quickStartTitle}</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {stores.slice(0, 6).map((shop) => (
              <button
                key={`quick-chat-${shop.id}`}
                type="button"
                onClick={() => onOpenStoreChat(shop)}
                className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-white/85 hover:bg-white border border-sky-100 hover:border-sky-300 transition-all text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <StoreLogoAvatar store={shop} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0A2540] truncate">
                      {shop.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {shop.shopType === 'game_topup'
                        ? copy.shopTypeGame
                        : copy.shopTypeGeneral}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-extrabold shrink-0">
                  {copy.chatNowBtn}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Subtle footer shortcut if customer wants Platform Support Center */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Headphones className="w-4 h-4 text-sky-600 shrink-0" />
          <span>{copy.supportFooterLabel}</span>
        </div>
        <button
          type="button"
          onClick={onOpenSupportCenter}
          className="px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold transition-colors cursor-pointer"
        >
          {copy.supportFooterBtn}
        </button>
      </div>
    </div>
  );
};
