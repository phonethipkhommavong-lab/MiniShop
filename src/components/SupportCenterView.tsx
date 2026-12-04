import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Package,
  Paperclip,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  OrderRecord,
  StoreChatMessage,
  SupportChatSession,
} from '../types/shop';
import { PageNavBar } from './PageNavBar';
import { ImageLightboxModal, LightboxImageItem } from './ImageLightboxModal';
import { ChatSpeechBubble, GradientSendIcon } from './ChatAndPayIcons';
import {
  adminCloseChat,
  appendMessageToSession,
  askSupportAiReply,
  formatChatClock,
  formatFileSize,
  getOrCreateSupportSession,
  prepareChatAttachment,
  readSupportSessions,
  requestHumanAgent,
  submitChatFeedback,
  subscribeChatSessionRealtime,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../services/supportChatService';
import { useCurrency } from '../context/CurrencyContext';
import { notifySupportContactWebhook } from '../services/gmailWebhookService';

interface SupportCenterViewProps {
  language: AppLanguage;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  orders: OrderRecord[];
  onBack: () => void;
  onGoHome: () => void;
  onStoreChatReply?: (replyText: Record<AppLanguage, string>) => void;
}

type SupportFlowStep =
  | 'idle'
  | 'product_order_id'
  | 'payment_sub_options'
  | 'payment_upload_slip'
  | 'not_received_order_id'
  | 'damaged_item_evidence';

const ADMIN_AVATAR_URL = '/assets/clean/logo_admin_panel.png';

const QUICK_TOPICS = [
  { id: 'product', label: 'ສິນຄ້າມີບັນຫາ' },
  { id: 'payment', label: 'ໂອນເງິນ / ຢືນຢັນຍອດ' },
  { id: 'not_received', label: 'ຍັງບໍ່ໄດ້ຮັບເຄື່ອງ' },
  { id: 'damaged', label: 'ສິນຄ້າແຕກຫັກ / ເສຍຫາຍ' },
  { id: 'agent', label: 'ລົມກັບພະນັກງານໂດຍກົງ' },
] as const;

const PAYMENT_SUB_OPTIONS = [
  { id: 'failed', label: 'ໂອນບໍ່ຜ່ານ / ຊຳລະບໍ່ສຳເລັດ' },
  { id: 'unapproved', label: 'ໂອນແລ້ວແຕ່ຍອດຍັງບໍ່ອັບເດດ' },
  { id: 'cannot_pay', label: 'ສະແກນ QR ຫຼື ກົດຊຳລະບໍ່ໄດ້' },
  { id: 'refund', label: 'ສອບຖາມເລື່ອງເງິນຄືນ' },
] as const;

export const SupportCenterView: React.FC<SupportCenterViewProps> = ({
  language,
  customerId,
  customerName,
  customerPhone,
  orders,
  onBack,
  onGoHome,
  onStoreChatReply,
}) => {
  const { formatPrice } = useCurrency();
  const resolvedCustomerId = customerId || 'GUEST-USER';
  const resolvedCustomerName = customerName || 'ລູກຄ້າ Mini Shop';
  const resolvedCustomerPhone = customerPhone || '-';

  const [session, setSession] = useState<SupportChatSession>(() =>
    getOrCreateSupportSession({
      channel: 'support',
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
    })
  );

  const [flowStep, setFlowStep] = useState<SupportFlowStep>('idle');
  const [selectedTopicId, setSelectedTopicId] = useState<
    (typeof QUICK_TOPICS)[number]['id'] | null
  >(() =>
    session.status === 'waiting_agent' || session.status === 'agent_active'
      ? 'agent'
      : null
  );
  const [inputText, setInputText] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [damageComment, setDamageComment] = useState('');
  const [pendingEvidence, setPendingEvidence] = useState<{
    attachmentUrl: string;
    attachmentName: string;
    attachmentType: 'image' | 'file';
    attachmentSizeBytes: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);
  const [isAiThinking, setIsAiThinking] = useState(false);

  // Close confirmation & rating modal
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const prevStatusRef = useRef<SupportChatSession['status']>(session.status);
  const supportWebhookNotifiedRef = useRef(false);

  // Automatic Gmail Webhook when customer opens Customer Support
  useEffect(() => {
    if (supportWebhookNotifiedRef.current) return;
    supportWebhookNotifiedRef.current = true;
    void notifySupportContactWebhook({
      customerName: resolvedCustomerName,
      customerId: resolvedCustomerId,
      phone: resolvedCustomerPhone,
      topic: 'ເປີດໜ້າແຊັດຕິດຕໍ່ສູນບໍລິການ',
    });
  }, [resolvedCustomerName, resolvedCustomerId, resolvedCustomerPhone]);

  // Real-time Firestore onSnapshot sync (when Admin accepts, replies, or closes chat on another device)
  useEffect(() => {
    const syncMemory = () => {
      const latest = readSupportSessions().find(
        (s) => s.sessionId === session.sessionId
      );
      if (latest) {
        setSession(latest);
      }
    };
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncMemory);
    const unsubFirestore = subscribeChatSessionRealtime(
      session.sessionId,
      (remote) => {
        setSession(remote);
      }
    );

    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncMemory);
      unsubFirestore();
    };
  }, [session.sessionId]);

  // If Admin closes the chat remotely, immediately open Rating Modal & lock chat
  useEffect(() => {
    if (
      prevStatusRef.current !== 'closed' &&
      session.status === 'closed' &&
      !session.feedback
    ) {
      setShowRatingModal(true);
      setRatingSubmitted(false);
    }
    prevStatusRef.current = session.status;
  }, [session.status, session.feedback]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session.messages.length, flowStep, isAiThinking]);

  const isLocked = session.status === 'closed';
  const isAiPaused =
    session.status === 'waiting_agent' || session.status === 'agent_active';
  const hasCustomerSelectedTopic =
    Boolean(selectedTopicId) ||
    isAiPaused ||
    session.messages.some((m) => m.sender === 'customer');
  const isComposerLocked = isLocked || !hasCustomerSelectedTopic;

  const pushMessage = (
    msg: Omit<StoreChatMessage, 'id' | 'timeLabel' | 'timestamp' | 'channel' | 'sessionId'>,
    overrides?: Partial<SupportChatSession>
  ) => {
    const now = Date.now();
    const fullMsg: StoreChatMessage = {
      ...msg,
      id: `supmsg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      channel: 'support',
      sessionId: session.sessionId,
      timeLabel: formatChatClock(),
      timestamp: now,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      storeName: msg.sender === 'store' ? msg.storeName || 'ແອັດມິນ' : undefined,
    };
    const updated = appendMessageToSession(session.sessionId, fullMsg, overrides);
    if (updated) {
      setSession(updated);
    }
    if (msg.sender === 'store' && msg.text) {
      onStoreChatReply?.({
        th: msg.text,
        lo: msg.text,
        en: msg.text,
        zh: msg.text,
      });
    }
  };

  const handleSelectTopic = (topicId: (typeof QUICK_TOPICS)[number]['id']) => {
    if (isLocked) return;
    const topic = QUICK_TOPICS.find((item) => item.id === topicId);
    if (!topic) return;

    setSelectedTopicId(topicId);
    setUploadError(null);
    setPendingEvidence(null);
    setOrderIdInput('');
    setDamageComment('');

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: topic.label,
    });

    void notifySupportContactWebhook({
      customerName: resolvedCustomerName,
      customerId: resolvedCustomerId,
      phone: resolvedCustomerPhone,
      topic: topic.label,
    });

    if (topicId === 'agent') {
      setFlowStep('idle');
      const updated = requestHumanAgent(session.sessionId);
      if (updated) setSession(updated);
      return;
    }

    // If waiting/talking to human agent, do NOT run AI auto-replies
    if (isAiPaused) return;

    if (topicId === 'product') {
      setFlowStep('product_order_id');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາປ້ອນເລກຄຳສັ່ງຊື້ (Order ID) ຂອງສິນຄ້າທີ່ພົບບັນຫາ ແລ້ວກົດຢືນຢັນເພື່ອໃຫ້ລະບົບສະແດງລາຍລະອຽດຄຳສັ່ງຊື້',
      });
      return;
    }

    if (topicId === 'payment') {
      setFlowStep('payment_sub_options');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາເລືອກຫົວຂໍ້ຍ່ອຍກ່ຽວກັບບັນຫາການຊຳລະເງິນດ້ານລຸ່ມ',
      });
      return;
    }

    if (topicId === 'not_received') {
      setFlowStep('not_received_order_id');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາປ້ອນເລກຄຳສັ່ງຊື້ (Order ID) ທີ່ຍັງບໍ່ໄດ້ຮັບສິນຄ້າ ແລ້ວກົດຢືນຢັນ',
      });
      return;
    }

    if (topicId === 'damaged') {
      setFlowStep('damaged_item_evidence');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາແນບຫຼັກຖານສິນຄ້າທີ່ເສຍຫາຍ ສາມາດແນບຮູບພາບໄດ້ເລີຍ',
      });
    }
  };

  const handleSelectPaymentSubOption = (
    subId: (typeof PAYMENT_SUB_OPTIONS)[number]['id']
  ) => {
    if (isLocked) return;
    const item = PAYMENT_SUB_OPTIONS.find((s) => s.id === subId);
    if (!item) return;

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: item.label,
    });

    if (isAiPaused) return;

    if (subId === 'failed') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ລົບກວນລູກຄ້າກົດສັ່ງຊື້ໃໝ່ ແລ້ວທຳການຊຳລະເງິນມາອີກຄັ້ງ',
      });
    } else if (subId === 'unapproved') {
      setFlowStep('payment_upload_slip');
      setPendingEvidence(null);
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ລົບກວນອັບໂຫຼດຫຼັກຖານສະລິບການຈ່າຍເງິນໃນແຊັດນີ້',
      });
    } else if (subId === 'cannot_pay') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາກວດສອບຍອດເງິນໃນບັນຊີຂອງທ່ານ ແລ້ວເລືອກສິນຄ້າ ພ້ອມເພີ່ມທີ່ຢູ່ສາຂາຂົນສົ່ງໃຫ້ຖືກຕ້ອງ',
      });
    } else if (subId === 'refund') {
      setFlowStep('idle');
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ຂໍອະໄພ ທາງເຮົາບໍ່ມີນະໂຍບາຍເຄຼມເງິນ ຫຼື ຄືນເງິນໃຫ້ກັບລູກຄ້າທຸກກໍລະນີທີ່ຊຳລະເງິນມາແລ້ວ',
      });
      window.setTimeout(() => {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: 'ລູກຄ້າມີຫຍັງໃຫ້ຊ່ວຍເຫຼືອອີກບໍ່?',
        });
      }, 350);
    }
  };

  const handleConfirmOrderLookup = (mode: 'product' | 'not_received') => {
    const cleaned = orderIdInput.trim();
    if (!cleaned) return;

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: `ເລກຄຳສັ່ງຊື້: ${cleaned}`,
      orderId: cleaned,
    });
    setOrderIdInput('');
    setFlowStep('idle');

    if (isAiPaused) return;

    const matchedOrder = orders.find(
      (o) => o.orderId.toLowerCase() === cleaned.toLowerCase()
    );

    if (mode === 'product') {
      if (matchedOrder) {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: `ພົບລາຍລະອຽດຄຳສັ່ງຊື້ ${matchedOrder.orderId} ຮຽບຮ້ອຍແລ້ວ (ສະແດງຂໍ້ມູນສຳລັບກວດສອບເທົ່ານັ້ນ ບໍ່ສາມາດແກ້ໄຂໄດ້) ສາມາດພິມສອບຖາມເພີ່ມເຕີມກັບ AI ໄດ້ເລີຍ`,
          orderCard: matchedOrder,
        });
      } else {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: `ບໍ່ພົບເລກຄຳສັ່ງຊື້ "${cleaned}" ໃນບັນຊີຂອງທ່ານ ກະລຸນາກວດສອບລະຫັດຄຳສັ່ງຊື້ອີກຄັ້ງ ຫຼື ພິມລາຍລະອຽດບັນຫາເພີ່ມເຕີມໄດ້ເລີຍ`,
        });
      }
      return;
    }

    // Topic 3: Not received order
    pushMessage({
      sender: 'store',
      senderRole: 'ai',
      text: 'ຂອບໃຈທີ່ແຈ້ງຂໍ້ມູນ ຫຼື ສົ່ງບັນຫາໃຫ້ກັບທາງເຮົາ ພວກເຮົາຈະກວດສອບໃຫ້ບໍ່ເກີນ 48 ຊົ່ວໂມງ',
      orderCard: matchedOrder,
    });
    window.setTimeout(() => {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ທ່ານຕ້ອງການຄວາມຊ່ວຍເຫຼືອ ຫຼື ສອບຖາມຫຍັງເພີ່ມເຕີມອີກບໍ່?',
      });
    }, 350);
  };

  const handleEvidenceFilePick = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      setPendingEvidence(prepared);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດແນບໄຟລ໌ນີ້ໄດ້'
      );
    }
  };

  const handleConfirmSlipUpload = () => {
    if (!pendingEvidence) return;
    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: 'ສົ່ງຫຼັກຖານສະລິບການຈ່າຍເງິນຮຽບຮ້ອຍແລ້ວ',
      ...pendingEvidence,
    });
    setPendingEvidence(null);
    setFlowStep('idle');

    if (!isAiPaused) {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ກະລຸນາລໍຖ້າທາງແອັດມິນຮ້ານກວດສອບຍອດເງິນ',
      });
    }
  };

  const handleConfirmDamagedEvidence = () => {
    if (!pendingEvidence && !damageComment.trim()) return;
    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text:
        damageComment.trim() ||
        'ແນບຫຼັກຖານຮູບພາບສິນຄ້າທີ່ເສຍຫາຍຮຽບຮ້ອຍແລ້ວ',
      ...(pendingEvidence || {}),
    });
    setPendingEvidence(null);
    setDamageComment('');
    setFlowStep('idle');

    if (!isAiPaused) {
      pushMessage({
        sender: 'store',
        senderRole: 'ai',
        text: 'ລະບົບໄດ້ຮັບຫຼັກຖານ ແລະ ລາຍລະອຽດສິນຄ້າເສຍຫາຍຂອງທ່ານແລ້ວ ທາງແອັດມິນຈະເລັ່ງກວດສອບ ແລະ ຕິດຕໍ່ກັບໂດຍໄວທີ່ສຸດ ລູກຄ້າມີຫຍັງໃຫ້ຊ່ວຍອີກບໍ່?',
      });
    }
  };

  const handleQuickChatFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isComposerLocked) return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      pushMessage({
        sender: 'customer',
        senderRole: 'customer',
        text:
          prepared.attachmentType === 'image'
            ? `ສົ່ງຮູບພາບ: ${prepared.attachmentName}`
            : `ສົ່ງໄຟລ໌ແນບ: ${prepared.attachmentName}`,
        ...prepared,
      });

      if (flowStep === 'payment_upload_slip' && !isAiPaused) {
        setFlowStep('idle');
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: 'ກະລຸນາລໍຖ້າທາງແອັດມິນຮ້ານກວດສອບຍອດເງິນ',
        });
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດແນບໄຟລ໌ນີ້ໄດ້'
      );
    }
  };

  const handleSendTextMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isComposerLocked) return;

    setInputText('');
    setUploadError(null);

    pushMessage({
      sender: 'customer',
      senderRole: 'customer',
      text: trimmed,
    });

    // If waiting for human agent or human agent is active, DO NOT trigger AI auto-replies
    if (isAiPaused) return;

    setIsAiThinking(true);
    try {
      const aiReply = await askSupportAiReply({
        message: trimmed,
        language,
        customerName: resolvedCustomerName,
        recentOrders: orders,
      });
      // Re-check latest session status in case Admin accepted while AI was thinking
      const latest = readSupportSessions().find(
        (s) => s.sessionId === session.sessionId
      );
      if (latest && latest.status === 'ai') {
        pushMessage({
          sender: 'store',
          senderRole: 'ai',
          text: aiReply,
        });
      }
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleConfirmCustomerCloseChat = () => {
    setShowCloseConfirm(false);
    const closed = adminCloseChat(session.sessionId);
    if (closed) setSession(closed);
    setShowRatingModal(true);
    setRatingSubmitted(false);
  };

  const handleSubmitRating = (skip: boolean) => {
    if (!skip) {
      const updated = submitChatFeedback(session.sessionId, {
        rating: ratingStars,
        comment: ratingComment.trim(),
        submittedAt: new Date().toLocaleString('lo-LA'),
      });
      if (updated) setSession(updated);
      setRatingSubmitted(true);
      window.setTimeout(() => {
        setShowRatingModal(false);
      }, 900);
    } else {
      setShowRatingModal(false);
    }
  };

  const handleStartNewSession = () => {
    const fresh = getOrCreateSupportSession({
      channel: 'support',
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      forceNew: true,
    });
    setSession(fresh);
    setFlowStep('idle');
    setSelectedTopicId(null);
    setRatingComment('');
    setRatingStars(5);
    setRatingSubmitted(false);
  };

  const statusBadge =
    session.status === 'waiting_agent'
      ? {
          text: 'ກຳລັງລໍຖ້າພະນັກງານຕອບກັບ...',
          cls: 'bg-amber-50 border-amber-200 text-amber-800',
          dot: 'bg-amber-500 animate-pulse',
        }
      : session.status === 'agent_active'
      ? {
          text: `ພະນັກງານ: ${session.assignedAdminName || 'ແອັດມິນ'}`,
          cls: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          dot: 'bg-emerald-500',
        }
      : session.status === 'closed'
      ? {
          text: 'ປິດແຊັດແລ້ວ',
          cls: 'bg-slate-100 border-slate-200 text-slate-600',
          dot: 'bg-slate-400',
        }
      : {
          text: 'AI & ແອັດມິນ ພ້ອມໃຫ້ບໍລິການ',
          cls: 'bg-sky-50 border-sky-200 text-sky-800',
          dot: 'bg-sky-500 animate-pulse',
        };

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 py-5 sm:py-6 space-y-4">
      <PageNavBar
        language={language}
        onBack={onBack}
        onGoHome={onGoHome}
      />

      <div className="bg-white rounded-3xl border border-sky-200/90 shadow-lg shadow-sky-900/5 overflow-hidden flex flex-col">
        {/* Chat Header: Admin Logo + Name "ແອັດມິນ" ONLY */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#38BDF8] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-11 h-11 rounded-2xl bg-white p-0.5 shadow-md shrink-0 overflow-hidden">
              <img
                src={ADMIN_AVATAR_URL}
                alt="ແອັດມິນ"
                className="w-full h-full object-cover rounded-[14px]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
                  ແອັດມິນ
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-bold backdrop-blur-xs">
                  <ShieldCheck className="w-3 h-3" />
                  ສູນບໍລິການທາງການ
                </span>
              </div>
              <p className="text-[11px] text-sky-50 truncate">
                {session.status === 'agent_active'
                  ? `ກຳລັງສົນທະນາກັບພະນັກງານ ${session.assignedAdminName || 'ແອັດມິນ'}`
                  : 'ແຊັດບໍລິການລູກຄ້າ Mini Shop (ເລືອກຫົວຂໍ້ດ້ານລຸ່ມເພື່ອເລີ່ມສົນທະນາ)'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold ${statusBadge.cls}`}
            >
              <span className={`w-2 h-2 rounded-full ${statusBadge.dot}`} />
              <span>{statusBadge.text}</span>
            </span>

            {!isLocked && (
              <button
                type="button"
                onClick={() => setShowCloseConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-rose-500 text-white text-xs font-bold border border-white/30 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ປິດແຊັດ</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages Area (Quick topics moved to bottom right above input bar) */}
        <div className="p-4 sm:p-6 h-[420px] sm:h-[480px] lg:h-[calc(100vh-320px)] lg:min-h-[460px] overflow-y-auto bg-gradient-to-b from-[#F8FCFF] to-white space-y-3">
          {session.messages.map((msg) => {
            if (msg.senderRole === 'system') {
              return (
                <div key={msg.id} className="flex justify-center my-2">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-900 text-center">
                    <UserCheck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{msg.text}</span>
                  </div>
                </div>
              );
            }

            const isCustomer = msg.sender === 'customer';
            const senderLabel = isCustomer
              ? resolvedCustomerName
              : msg.senderRole === 'admin' && msg.adminProfileName
              ? `ແອັດມິນ (${msg.adminProfileName})`
              : msg.senderRole === 'ai'
              ? 'ແອັດມິນ (AI)'
              : 'ແອັດມິນ';

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isCustomer ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[10px] font-medium text-slate-400 mb-1 px-1">
                  {senderLabel} · {msg.timeLabel}
                </span>

                <ChatSpeechBubble side={isCustomer ? 'right' : 'left'}>
                  {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}

                  {/* Attachment Preview */}
                  {msg.attachmentUrl && msg.attachmentType === 'image' && (
                    <button
                      type="button"
                      onClick={() => {
                        const imgMsgs = session.messages.filter(
                          (m) => m.attachmentUrl && m.attachmentType === 'image'
                        );
                        const images: LightboxImageItem[] = imgMsgs.map((m) => ({
                          url: m.attachmentUrl!,
                          caption: m.attachmentName || 'ຮູບພາບໃນແຊັດ',
                          subcaption: m.timeLabel,
                        }));
                        const clickedIdx = Math.max(
                          0,
                          imgMsgs.findIndex((m) => m.id === msg.id)
                        );
                        setLightboxState({ images, index: clickedIdx });
                      }}
                      className="block rounded-xl overflow-hidden border border-white/20 bg-black/5 cursor-zoom-in group focus:outline-none focus:ring-2 focus:ring-sky-300"
                    >
                      <img
                        src={msg.attachmentUrl}
                        alt={msg.attachmentName || 'ແນບຮູບພາບ'}
                        className="max-h-52 w-auto object-contain rounded-lg transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                  )}

                  {msg.attachmentUrl && msg.attachmentType === 'file' && (
                    <a
                      href={msg.attachmentUrl}
                      download={msg.attachmentName || 'attachment'}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold ${
                        isCustomer
                          ? 'bg-white/15 border-white/25 text-white hover:bg-white/25'
                          : 'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100'
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span className="truncate max-w-[200px]">
                        {msg.attachmentName || 'ໄຟລ໌ແນບ'}
                      </span>
                      {typeof msg.attachmentSizeBytes === 'number' && (
                        <span className="text-[10px] opacity-80 shrink-0">
                          ({formatFileSize(msg.attachmentSizeBytes)})
                        </span>
                      )}
                    </a>
                  )}

                  {/* Read-Only Order Card (Topic 1 & 3) */}
                  {msg.orderCard && (
                    <div className="mt-2 p-3 rounded-xl bg-[#F4FAFF] border border-sky-200 text-slate-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-sky-100">
                        <span className="font-bold text-sky-950 flex items-center gap-1">
                          <Package className="w-3.5 h-3.5 text-sky-600" />
                          <span>ຄຳສັ່ງຊື້ {msg.orderCard.orderId}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-[10px] font-bold">
                          ອ່ານຢ່າງດຽວ
                        </span>
                      </div>
                      <p>
                        <span className="text-slate-500">ລາຍການສິນຄ້າ:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.itemsSummary}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ຍອດລວມ:</span>{' '}
                        <span className="font-bold text-sky-800 font-mono-tabular">
                          {formatPrice(msg.orderCard.total)}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ສະຖານະຊຳລະເງິນ:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.paymentStatus}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ສະຖານະຈັດສົ່ງ:</span>{' '}
                        <span className="font-semibold">
                          {msg.orderCard.trackingStatus}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-500">ປາຍທາງ:</span>{' '}
                        <span>
                          {msg.orderCard.province} · {msg.orderCard.shippingBranch}
                        </span>
                      </p>
                    </div>
                  )}
                </ChatSpeechBubble>
              </div>
            );
          })}

          {isAiThinking && (
            <div className="flex items-center gap-2 text-xs text-sky-700 px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>ແອັດມິນ AI ກຳລັງພິມຄຳຕອບ...</span>
            </div>
          )}

          {/* Contextual Interactive Panels inside Chat */}
          {!isLocked && !isAiPaused && flowStep === 'payment_sub_options' && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2">
              <p className="text-xs font-bold text-sky-950">
                ເລືອກບັນຫາການຊຳລະເງິນທີ່ພົບ:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PAYMENT_SUB_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectPaymentSubOption(opt.id)}
                    className="px-3 py-2 rounded-xl bg-white hover:bg-sky-600 hover:text-white text-sky-900 border border-sky-200 text-xs font-semibold text-left transition-colors cursor-pointer"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!isLocked &&
            !isAiPaused &&
            (flowStep === 'product_order_id' ||
              flowStep === 'not_received_order_id') && (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
                <p className="text-xs font-bold text-sky-950">
                  ປ້ອນເລກຄຳສັ່ງຊື້ (Order ID) ເພື່ອກວດສອບ:
                </p>
                {orders.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {orders.slice(0, 4).map((o) => (
                      <button
                        key={o.orderId}
                        type="button"
                        onClick={() => setOrderIdInput(o.orderId)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-[11px] font-mono-tabular font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                      >
                        {o.orderId}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={orderIdInput}
                    onChange={(e) => setOrderIdInput(e.target.value)}
                    placeholder="ເຊັ່ນ ORD-123456"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500 font-mono-tabular"
                  />
                  <button
                    type="button"
                    disabled={!orderIdInput.trim()}
                    onClick={() =>
                      handleConfirmOrderLookup(
                        flowStep === 'product_order_id'
                          ? 'product'
                          : 'not_received'
                      )
                    }
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                  >
                    ຢືນຢັນ
                  </button>
                </div>
              </div>
            )}

          {!isLocked && !isAiPaused && flowStep === 'payment_upload_slip' && (
            <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
              <p className="text-xs font-bold text-sky-950">
                ອັບໂຫຼດຫຼັກຖານສະລິບການຈ່າຍເງິນ ແລ້ວກົດຢືນຢັນ:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-sky-600" />
                  <span>ເລືອກຮູບສະລິບ</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-sky-200 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer">
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>ຖ່າຍຮູບສະລິບ</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
              </div>
              {pendingEvidence && (
                <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-sky-200">
                  <div className="flex items-center gap-2 min-w-0">
                    {pendingEvidence.attachmentType === 'image' && (
                      <img
                        src={pendingEvidence.attachmentUrl}
                        alt="slip"
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                    )}
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {pendingEvidence.attachmentName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmSlipUpload}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                  >
                    ຢືນຢັນສົ່ງສະລິບ
                  </button>
                </div>
              )}
            </div>
          )}

          {!isLocked && !isAiPaused && flowStep === 'damaged_item_evidence' && (
            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5">
              <p className="text-xs font-bold text-rose-900">
                ແນບຮູບພາບຫຼັກຖານສິນຄ້າເສຍຫາຍ ແລະ ພິມຄຳອະທິບາຍລາຍລະອຽດ:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-900 hover:bg-rose-50 cursor-pointer">
                  <ImagePlus className="w-4 h-4 text-rose-600" />
                  <span>ແນບຮູບສິນຄ້າເສຍຫາຍ</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-rose-900 hover:bg-rose-50 cursor-pointer">
                  <Camera className="w-4 h-4 text-rose-600" />
                  <span>ຖ່າຍຮູບຫຼັກຖານ</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleEvidenceFilePick}
                    className="hidden"
                  />
                </label>
              </div>
              {pendingEvidence && pendingEvidence.attachmentType === 'image' && (
                <div className="flex items-center gap-2 p-2 rounded-xl bg-white border border-rose-200">
                  <img
                    src={pendingEvidence.attachmentUrl}
                    alt="damaged evidence"
                    className="w-12 h-12 rounded-lg object-cover shrink-0"
                  />
                  <span className="text-xs text-slate-700 truncate flex-1">
                    {pendingEvidence.attachmentName}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingEvidence(null)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={damageComment}
                  onChange={(e) => setDamageComment(e.target.value)}
                  placeholder="ລະບຸອາການເສຍຫາຍຂອງສິນຄ້າ ແລະ ເລກຄຳສັ່ງຊື້..."
                  className="flex-1 px-3 py-2 text-xs bg-white border border-rose-200 rounded-xl focus:outline-none focus:border-rose-400"
                />
                <button
                  type="button"
                  disabled={!pendingEvidence && !damageComment.trim()}
                  onClick={handleConfirmDamagedEvidence}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white text-xs font-bold cursor-pointer"
                >
                  ຢືນຢັນສົ່ງຫຼັກຖານ
                </button>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Upload Error */}
        {uploadError && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs font-semibold text-rose-700 flex items-center justify-between">
            <span>{uploadError}</span>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="p-0.5 text-rose-500 hover:text-rose-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom Quick-Select Support Topics (Required before unlocking chat input & image upload) */}
        {!isLocked && (
          <div className="px-4 py-3 bg-[#F0F8FF] border-t-2 border-blue-500/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-sky-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  {hasCustomerSelectedTopic
                    ? 'ປ່ຽນຫົວຂໍ້ ຫຼື ກົດ "ລົມກັບພະນັກງານໂດຍກົງ" ໄດ້ຕະຫຼອດ'
                    : 'ເລືອກຫົວຂໍ້ດ້ານລຸ່ມກ່ອນ ຈຶ່ງຈະພິມຂໍ້ຄວາມ ແລະ ແນບຮູບໄດ້'}
                </span>
              </p>
              {!hasCustomerSelectedTopic && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-200 text-amber-800 text-[10px] font-bold">
                  <Lock className="w-3 h-3" />
                  <span>ເລືອກຫົວຂໍ້ກ່ອນພິມ</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_TOPICS.map((topic) => {
                const isSelected = selectedTopicId === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectTopic(topic.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border-2 transition-all cursor-pointer text-left ${
                      topic.id === 'agent'
                        ? 'bg-indigo-600 text-white border-blue-600 hover:bg-indigo-700 shadow-xs'
                        : isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-blue-900 border-blue-500 hover:border-blue-600 hover:bg-blue-50'
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chat Input Bar OR Closed Session Restart Bar */}
        {isLocked ? (
          <div className="p-4 bg-slate-50 border-t border-sky-100 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-slate-600">
              ການສົນທະນານີ້ປິດລົງແລ້ວ ບໍ່ສາມາດພິມຂໍ້ຄວາມຕໍ່ໄດ້
            </p>
            <div className="flex items-center gap-2">
              {!session.feedback && (
                <button
                  type="button"
                  onClick={() => setShowRatingModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>ໃຫ້ຄະແນນການບໍລິການ</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleStartNewSession}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ເລີ່ມແຊັດໃໝ່</span>
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSendTextMessage}
            className={`p-3 border-t border-sky-100 flex items-center gap-1.5 sm:gap-2 ${
              isComposerLocked ? 'bg-slate-50/90' : 'bg-white'
            }`}
          >
            {/* Image Upload */}
            <label
              title={
                isComposerLocked
                  ? 'ກະລຸນາເລືອກຫົວຂໍ້ຕິດຕໍ່ກ່ອນສົ່ງຮູບພາບ'
                  : 'ສົ່ງຮູບພາບ'
              }
              className={`p-2 rounded-xl border shrink-0 transition-colors ${
                isComposerLocked
                  ? 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed opacity-60'
                  : 'text-sky-700 hover:bg-sky-50 border-sky-100 cursor-pointer'
              }`}
            >
              <ImagePlus className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                disabled={isComposerLocked}
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            {/* Camera Capture */}
            <label
              title={
                isComposerLocked
                  ? 'ກະລຸນາເລືອກຫົວຂໍ້ຕິດຕໍ່ກ່ອນຖ່າຍຮູບ'
                  : 'ຖ່າຍຮູບຈາກກ້ອງ'
              }
              className={`p-2 rounded-xl border shrink-0 transition-colors ${
                isComposerLocked
                  ? 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed opacity-60'
                  : 'text-sky-700 hover:bg-sky-50 border-sky-100 cursor-pointer'
              }`}
            >
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={isComposerLocked}
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            {/* Any File Upload (Max 100 MB) */}
            <label
              title={
                isComposerLocked
                  ? 'ກະລຸນາເລືອກຫົວຂໍ້ຕິດຕໍ່ກ່ອນແນບໄຟລ໌'
                  : 'ແນບໄຟລ໌ (ສູງສຸດ 100 MB)'
              }
              className={`p-2 rounded-xl border shrink-0 transition-colors ${
                isComposerLocked
                  ? 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed opacity-60'
                  : 'text-sky-700 hover:bg-sky-50 border-sky-100 cursor-pointer'
              }`}
            >
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                disabled={isComposerLocked}
                onChange={handleQuickChatFileUpload}
                className="hidden"
              />
            </label>

            <input
              type="text"
              value={inputText}
              disabled={isComposerLocked}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isComposerLocked
                  ? 'ເລືອກຫົວຂໍ້ດ້ານເທິງກ່ອນ ຈຶ່ງຈະພິມຂໍ້ຄວາມໄດ້...'
                  : session.status === 'waiting_agent'
                  ? 'ພິມຂໍ້ຄວາມເພີ່ມເຕີມລະຫວ່າງລໍພະນັກງານຕອບ...'
                  : 'ພິມຂໍ້ຄວາມຫາທີມງານ...'
              }
              className="flex-1 min-w-0 px-4 py-2 text-xs sm:text-sm border-2 border-blue-500 rounded-full focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200 bg-white disabled:bg-slate-100 disabled:border-blue-300 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
            />

            <button
              type="submit"
              disabled={isComposerLocked || !inputText.trim() || isAiThinking}
              aria-label="ສົ່ງຂໍ້ຄວາມ"
              className="inline-flex items-center gap-1.5 pl-1.5 pr-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#0A2540] bg-white border-2 border-blue-500 hover:bg-blue-50 disabled:opacity-50 rounded-full transition-all shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-xs"
            >
              <GradientSendIcon className="w-7 h-7 shrink-0" />
              <span className="hidden sm:inline text-blue-700">ສົ່ງ</span>
            </button>
          </form>
        )}
      </div>

      {/* Close Chat Confirmation Dialog */}
      {showCloseConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="bg-white rounded-3xl border border-sky-200 max-w-sm w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[calc(100dvh-1.75rem)] overflow-y-auto my-auto">
            <h3 className="font-display text-lg font-bold text-slate-900">
              ຢືນຢັນການປິດແຊັດ?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              ທ່ານຕ້ອງການອອກ ແລະ ປິດການສົນທະນານີ້ແທ້ບໍ່? ຫາກປິດແຊັດແລ້ວທ່ານສາມາດໃຫ້ຄະແນນຄວາມພໍໃຈໄດ້ທັນທີ
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                ຍົກເລີກ
              </button>
              <button
                type="button"
                onClick={handleConfirmCustomerCloseChat}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
              >
                ສືບຕໍ່ / ອອກ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1–5 Star Service Rating Modal */}
      {showRatingModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="bg-white rounded-3xl border border-sky-200 max-w-md w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[calc(100dvh-1.75rem)] overflow-y-auto my-auto">
            {ratingSubmitted ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  ຂອບໃຈສຳລັບຄະແນນປະເມີນ!
                </h3>
                <p className="text-xs text-slate-500">
                  ພວກເຮົາຈະນຳຄຳແນະນຳຂອງທ່ານໄປພັດທະນາການບໍລິການໃຫ້ດີຍິ່ງຂຶ້ນ
                </p>
              </div>
            ) : (
              <>
                <div className="text-center space-y-1">
                  <h3 className="font-display text-lg font-bold text-sky-950">
                    ໃຫ້ຄະແນນການບໍລິການ
                  </h3>
                  <p className="text-xs text-slate-500">
                    ກະລຸນາໃຫ້ຄະແນນຄວາມພໍໃຈ 1–5 ດາວ ແລະ ສະແດງຄວາມຄິດເຫັນເພີ່ມເຕີມໄດ້
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1.5 transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= ratingStars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="ຄຳຄິດເຫັນ ຫຼື ຂໍ້ສະເໜີແນະເພີ່ມເຕີມ (ບໍ່ບັງຄັບ)..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-sky-200 rounded-2xl focus:outline-none focus:border-sky-500 bg-[#F8FCFF]"
                />

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(true)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    ຂ້າມ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(false)}
                    className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                  >
                    ສົ່ງຄະແນນ
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      <ImageLightboxModal
        isOpen={Boolean(lightboxState)}
        images={lightboxState?.images || []}
        initialIndex={lightboxState?.index || 0}
        onClose={() => setLightboxState(null)}
      />
    </section>
  );
};
