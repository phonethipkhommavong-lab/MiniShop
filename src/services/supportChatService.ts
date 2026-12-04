import {
  AppLanguage,
  OrderRecord,
  StoreChatMessage,
  SupportChatFeedback,
  SupportChatSession,
} from '../types/shop';
import { compressImageFileToDataUrl } from '../utils/safeImage';
import { auth } from './firebaseAuth';
import {
  subscribeAllChatsFromCloud,
  subscribeChatSessionByIdFromCloud,
  subscribeCustomerChatsFromCloud,
  upsertChatSessionToCloud,
} from './firebaseDb';
import {
  fetchSupportChatSessionsFromServer,
  syncSupportChatSessionToServer,
} from './accountSyncService';
import { readPersistedStrictAdminSession } from './adminAuthService';

export const SUPPORT_CHAT_UPDATED_EVENT = 'minishop-support-chat-updated';
export const MAX_CHAT_FILE_BYTES = 100 * 1024 * 1024; // 100 MB

// Purge any legacy localStorage chat keys on boot — Live Chat lives strictly in Firebase Firestore (`chats` collection).
try {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.removeItem('minishop_support_sessions_v1');
    localStorage.removeItem('minishop_store_chat_v1');
  }
} catch {
  // ignore storage access restrictions
}

// Pure in-memory reactive cache hydrated strictly from Firebase Firestore `onSnapshot` (ZERO localStorage)
let inMemorySessions: SupportChatSession[] = [];

function emitChatUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SUPPORT_CHAT_UPDATED_EVENT));
  }
}

export function formatChatClock(): string {
  return new Date().toLocaleTimeString('lo-LA', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readSupportSessions(): SupportChatSession[] {
  return inMemorySessions;
}

export function clearInMemorySupportSessions(): void {
  inMemorySessions = [];
  emitChatUpdate();
}

export function setInMemorySupportSessions(sessions: SupportChatSession[]): void {
  inMemorySessions = sessions
    .slice()
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  emitChatUpdate();
}

function mergeSessionIntoMemory(session: SupportChatSession): SupportChatSession[] {
  const next = [
    session,
    ...inMemorySessions.filter((item) => item.sessionId !== session.sessionId),
  ]
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  inMemorySessions = next;
  emitChatUpdate();
  return next;
}

/**
 * Starts a real-time Firestore `onSnapshot` listener on the `chats` collection.
 * - For Admin (`02097315462` / bootstrapped email): listens to ALL customer chat rooms live.
 * - For Customer: listens to all chat rooms owned by `uid` live.
 */
export function startFirestoreChatSync(params: {
  mode: 'admin' | 'customer';
  uid: string;
  onUpdate?: (sessions: SupportChatSession[]) => void;
}): () => void {
  const handleSnapshot = (remoteSessions: SupportChatSession[]) => {
    setInMemorySupportSessions(remoteSessions);
    params.onUpdate?.(inMemorySessions);
  };

  if (params.mode === 'admin') {
    return subscribeAllChatsFromCloud(handleSnapshot);
  }
  return subscribeCustomerChatsFromCloud(params.uid, handleSnapshot);
}

/**
 * Subscribes directly to a single Firestore chat room (`chats/{sessionId}`) via `onSnapshot`
 * so replies from Admin or Customer appear instantaneously without page refresh.
 */
export function subscribeChatSessionRealtime(
  sessionId: string,
  onSession: (session: SupportChatSession) => void
): () => void {
  return subscribeChatSessionByIdFromCloud(sessionId, (remote) => {
    if (!remote) return;
    mergeSessionIntoMemory(remote);
    onSession(remote);
  });
}

export async function hydrateSupportSessionsFromServer(
  mode: 'admin' | 'customer'
): Promise<SupportChatSession[]> {
  const remote = await fetchSupportChatSessionsFromServer(mode);
  if (!remote || remote.length === 0) return inMemorySessions;
  const byId = new Map<string, SupportChatSession>();
  for (const s of inMemorySessions) {
    byId.set(s.sessionId, s);
  }
  for (const r of remote) {
    const existing = byId.get(r.sessionId);
    if (!existing || (r.updatedAt || 0) >= (existing.updatedAt || 0)) {
      byId.set(r.sessionId, r);
    }
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 120);
  inMemorySessions = merged;
  emitChatUpdate();
  return merged;
}

export function upsertSupportSession(
  session: SupportChatSession
): SupportChatSession[] {
  const ownerUid = session.ownerUid || auth.currentUser?.uid;
  const enriched: SupportChatSession = ownerUid
    ? { ...session, ownerUid }
    : session;
  const next = mergeSessionIntoMemory(enriched);
  void upsertChatSessionToCloud(enriched, ownerUid).catch(() => {
    // Firestore errors are logged by handleFirestoreError
  });
  const lastMsg = enriched.messages[enriched.messages.length - 1];
  const isFromAdmin =
    Boolean(readPersistedStrictAdminSession()?.authenticated) &&
    lastMsg?.sender === 'store';
  void syncSupportChatSessionToServer(enriched, isFromAdmin);
  return next;
}

export function findExistingOpenSession(params: {
  channel: 'support' | 'store';
  customerId: string;
  storeId?: string;
}): SupportChatSession | null {
  const uid = auth.currentUser?.uid;
  const existing = inMemorySessions.find(
    (s) =>
      s.channel === params.channel &&
      s.status !== 'closed' &&
      (uid ? s.ownerUid === uid || s.customerId === params.customerId : s.customerId === params.customerId) &&
      (params.channel === 'support' || s.storeId === params.storeId)
  );
  return existing || null;
}

export function getOrCreateSupportSession(params: {
  channel: 'support' | 'store';
  customerId: string;
  customerName: string;
  customerPhone: string;
  storeId?: string;
  storeName?: string;
  forceNew?: boolean;
}): SupportChatSession {
  if (!params.forceNew) {
    const existing = findExistingOpenSession({
      channel: params.channel,
      customerId: params.customerId,
      storeId: params.storeId,
    });
    if (existing) return existing;
  }

  const now = Date.now();
  const safeCustomerKey = (params.customerId || 'member').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeStoreKey = (params.storeId || 'shop').replace(/[^a-zA-Z0-9_-]/g, '');
  const sessionId =
    params.channel === 'store'
      ? `store-${safeStoreKey}-${safeCustomerKey}-${now}`
      : `sup-${safeCustomerKey}-${now}`;

  const welcomeMsg: StoreChatMessage =
    params.channel === 'support'
      ? {
          id: `msg-${now}-welcome`,
          sender: 'store',
          senderRole: 'ai',
          channel: 'support',
          sessionId,
          text: 'ສະບາຍດີ ຍິນດີຕ້ອນຮັບສູ່ສູນບໍລິການລູກຄ້າ Mini Shop ກະລຸນາເລືອກຫົວຂໍ້ທີ່ຕ້ອງການສອບຖາມ ຫຼື ພິມຂໍ້ຄວາມຫາພວກເຮົາໄດ້ເລີຍ',
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: params.customerId,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          storeName: 'ແອັດມິນ',
        }
      : {
          id: `msg-${now}-store-welcome`,
          sender: 'store',
          senderRole: 'store',
          channel: 'store',
          sessionId,
          storeId: params.storeId,
          text: `ສະບາຍດີ ຍິນດີຕ້ອນຮັບສູ່ຮ້ານ ${params.storeName || 'Mini Shop'} ມີຂໍ້ສົງໄສກ່ຽວກັບສິນຄ້າ ຂະໜາດ ສີ ຫຼື ການຈັດສົ່ງ ສາມາດສອບຖາມໄດ້ເລີຍ`,
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: params.customerId,
          customerName: params.customerName,
          customerPhone: params.customerPhone,
          storeName: params.storeName || 'Mini Shop',
        };

  const created: SupportChatSession = {
    sessionId,
    ownerUid: auth.currentUser?.uid,
    channel: params.channel,
    storeId: params.storeId,
    storeName: params.channel === 'store' ? params.storeName : 'ແອັດມິນ',
    customerId: params.customerId,
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    status: 'ai',
    unreadByAdmin: 0,
    messages: [welcomeMsg],
    createdAt: now,
    updatedAt: now,
  };

  upsertSupportSession(created);
  return created;
}

export function appendMessageToSession(
  sessionId: string,
  message: StoreChatMessage,
  overrides?: Partial<SupportChatSession>
): SupportChatSession | null {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const isFromCustomer = message.sender === 'customer';
  const updated: SupportChatSession = {
    ...target,
    ...overrides,
    messages: [...target.messages, message].slice(-200),
    unreadByAdmin: isFromCustomer
      ? (target.unreadByAdmin || 0) + 1
      : overrides?.unreadByAdmin ?? target.unreadByAdmin ?? 0,
    updatedAt: Date.now(),
  };

  upsertSupportSession(updated);
  return updated;
}

export function requestHumanAgent(sessionId: string): SupportChatSession | null {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const now = Date.now();
  const noticeMsg: StoreChatMessage = {
    id: `msg-${now}-wait-agent`,
    sender: 'store',
    senderRole: 'ai',
    channel: target.channel,
    sessionId,
    text: 'ຕອນນີ້ລະບົບຂອງພວກເຮົາກຳລັງຕິດຕໍ່ ຫຼື ລໍຖ້າພະນັກງານມາຕອບກັບ ກະລຸນາລໍຖ້າຈັກຄາວ',
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: 'ແອັດມິນ',
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'waiting_agent',
    unreadByAdmin: (target.unreadByAdmin || 0) + 1,
    messages: [...target.messages, noticeMsg].slice(-200),
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function adminAcceptChat(
  sessionId: string,
  adminProfileName: string
): SupportChatSession | null {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const cleanName = adminProfileName.trim() || 'ແອັດມິນ';
  const now = Date.now();
  const joinMsg: StoreChatMessage = {
    id: `msg-${now}-agent-join`,
    sender: 'store',
    senderRole: 'system',
    channel: target.channel,
    sessionId,
    text: `ພະນັກງານ ${cleanName} ຢືນຢັນຮັບແຊັດ ແລະ ເຂົ້າຮ່ວມສົນທະນາກັບທ່ານແລ້ວ`,
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: target.channel === 'store' ? target.storeName : 'ແອັດມິນ',
    adminProfileName: cleanName,
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'agent_active',
    assignedAdminName: cleanName,
    unreadByAdmin: 0,
    messages: [...target.messages, joinMsg].slice(-200),
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function adminCloseChat(
  sessionId: string,
  closedByName?: string
): SupportChatSession | null {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const now = Date.now();
  const closeMsg: StoreChatMessage = {
    id: `msg-${now}-closed`,
    sender: 'store',
    senderRole: 'system',
    channel: target.channel,
    sessionId,
    text: closedByName
      ? `ພະນັກງານ ${closedByName} ໄດ້ປິດການສົນທະນານີ້ແລ້ວ ຂອບໃຈທີ່ໃຊ້ບໍລິການ Mini Shop`
      : 'ການສົນທະນານີ້ຖືກປິດແລ້ວ ຂອບໃຈທີ່ໃຊ້ບໍລິການ Mini Shop',
    timeLabel: formatChatClock(),
    timestamp: now,
    customerId: target.customerId,
    customerName: target.customerName,
    customerPhone: target.customerPhone,
    storeName: target.channel === 'store' ? target.storeName : 'ແອັດມິນ',
  };

  const updated: SupportChatSession = {
    ...target,
    status: 'closed',
    unreadByAdmin: 0,
    messages: [...target.messages, closeMsg].slice(-200),
    updatedAt: now,
  };
  upsertSupportSession(updated);
  return updated;
}

export function submitChatFeedback(
  sessionId: string,
  feedback: SupportChatFeedback
): SupportChatSession | null {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target) return null;

  const updated: SupportChatSession = {
    ...target,
    status: 'closed',
    feedback,
    updatedAt: Date.now(),
  };
  upsertSupportSession(updated);
  return updated;
}

export function markSessionReadByAdmin(sessionId: string): void {
  const target = inMemorySessions.find((s) => s.sessionId === sessionId);
  if (!target || !target.unreadByAdmin) return;
  const updated: SupportChatSession = {
    ...target,
    unreadByAdmin: 0,
    updatedAt: Date.now(),
  };
  upsertSupportSession(updated);
}

export async function prepareChatAttachment(file: File): Promise<{
  attachmentUrl: string;
  attachmentName: string;
  attachmentType: 'image' | 'file';
  attachmentSizeBytes: number;
}> {
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('ຂະໜາດໄຟລ໌ເກີນກຳນົດ (ຮອງຮັບສູງສຸດບໍ່ເກີນ 100 MB)');
  }

  const isImage = file.type.startsWith('image/');
  if (isImage) {
    // Compress images cleanly so they fit well within Firestore document size limits for instant cross-device delivery
    const dataUrl = await compressImageFileToDataUrl(file, 720, 0.72);
    return {
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentType: 'image',
      attachmentSizeBytes: file.size,
    };
  }

  if (file.size <= 150 * 1024) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('ບໍ່ສາມາດອ່ານໄຟລ໌ທີ່ເລືອກໄດ້'));
      reader.readAsDataURL(file);
    });
    return {
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentType: 'file',
      attachmentSizeBytes: file.size,
    };
  }

  const blobUrl = URL.createObjectURL(file);
  return {
    attachmentUrl: blobUrl,
    attachmentName: file.name,
    attachmentType: 'file',
    attachmentSizeBytes: file.size,
  };
}

export async function askSupportAiReply(params: {
  message: string;
  language: AppLanguage;
  customerName?: string;
  recentOrders?: OrderRecord[];
}): Promise<string> {
  try {
    const res = await fetch('/api/gemini', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        action: 'support-chat',
        message: params.message,
        language: params.language,
        customerName: params.customerName || 'ລູກຄ້າ',
        recentOrders: (params.recentOrders || []).slice(0, 5).map((o) => ({
          orderId: o.orderId,
          total: o.total,
          paymentStatus: o.paymentStatus,
          trackingStatus: o.trackingStatus,
          itemsSummary: o.itemsSummary,
        })),
      }),
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { reply?: string };
      if (typeof data.reply === 'string' && data.reply.trim()) {
        return data.reply.trim();
      }
    }
  } catch {
    // Fallback below if server unavailable
  }

  const lower = params.message.toLowerCase();
  if (
    lower.includes('ສົ່ງ') ||
    lower.includes('ຂົນສົ່ງ') ||
    lower.includes('ຈັດສົ່ງ') ||
    lower.includes('ส่ง') ||
    lower.includes('ขนส่ง')
  ) {
    return 'ທາງຮ້ານຈັດສົ່ງຜ່ານຂົນສົ່ງ HAL ແລະ ອານຸສິດ ໂດຍສາມາດຕິດຕາມສະຖານະຄຳສັ່ງຊື້ໄດ້ທີ່ໜ້າກະຕ່າສິນຄ້າ > ແທັບກຳລັງຈັດສົ່ງ ຫາກຕ້ອງການຕິດຕໍ່ພະນັກງານ ກົດເລືອກຫົວຂໍ້ "ຂ້ອຍຕ້ອງການຕິດຕໍ່ກັບພະນັກງານບໍລິການ" ໄດ້ເລີຍ';
  }
  if (
    lower.includes('ຈ່າຍ') ||
    lower.includes('ໂອນ') ||
    lower.includes('ຊຳລະ') ||
    lower.includes('จ่าย') ||
    lower.includes('โอน') ||
    lower.includes('qr')
  ) {
    return 'ລູກຄ້າສາມາດຊຳລະເງິນຜ່ານ QR Code ຫຼື ໂອນເຂົ້າບັນຊີທາງການຂອງທາງຮ້ານ (PHONETHIP KHAMMAVONG MR ເລກບັນຊີ 0191213197000) ແລະ ແນບສະລິບໃນໜ້າຊຳລະເງິນໄດ້ເລີຍ';
  }
  if (
    lower.includes('ສ່ວນຫຼຸດ') ||
    lower.includes('ຄູປອງ') ||
    lower.includes('ບັດ') ||
    lower.includes('ส่วนลด') ||
    lower.includes('คูปอง')
  ) {
    return 'ລູກຄ້າສາມາດຮັບລະຫັດບັດສ່ວນຫຼຸດຮູບແບບ #minishopXXXXXXX ໄດ້ທີ່ເມນູ "ບັດສ່ວນຫຼຸດ" ແລະ ເລືອກໃຊ້ໄດ້ທັນທີໃນໜ້າຊຳລະເງິນ';
  }
  return 'ຂອບໃຈທີ່ສອບຖາມ ລະບົບ AI ຮັບຊາບຂໍ້ຄວາມຂອງທ່ານແລ້ວ ຫາກຕ້ອງການກວດສອບຄຳສັ່ງຊື້ ແຈ້ງບັນຫາສິນຄ້າ/ການຊຳລະເງິນ ຫຼື ລົມກັບພະນັກງານໂດຍກົງ ສາມາດກົດເລືອກຫົວຂໍ້ດ່ວນດ້ານເທິງໄດ້ເລີຍ';
}
