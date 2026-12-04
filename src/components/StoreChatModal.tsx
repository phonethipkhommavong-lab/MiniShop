import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  FileText,
  ImagePlus,
  LogOut,
  Paperclip,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  Product,
  StoreProfile,
  SupportChatSession,
} from '../types/shop';
import { StoreLogoAvatar } from './StoreLogoAvatar';
import { ImageLightboxModal, LightboxImageItem } from './ImageLightboxModal';
import { ChatSpeechBubble, GradientSendIcon } from './ChatAndPayIcons';
import {
  adminCloseChat,
  appendMessageToSession,
  formatChatClock,
  formatFileSize,
  getOrCreateSupportSession,
  prepareChatAttachment,
  readSupportSessions,
  submitChatFeedback,
  subscribeChatSessionRealtime,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../services/supportChatService';
import { useCurrency } from '../context/CurrencyContext';
import { getLocalizedProductName } from '../i18n/translations';
import { notifyStoreChatWebhook } from '../services/gmailWebhookService';
import { markCustomerChatSessionSeen } from './CustomerChatInboxView';

interface StoreChatModalProps {
  store: StoreProfile;
  product?: Product | null;
  language: AppLanguage;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  onClose: () => void;
}

export const StoreChatModal: React.FC<StoreChatModalProps> = ({
  store,
  product,
  language,
  customerId,
  customerName,
  customerPhone,
  onClose,
}) => {
  const { formatPrice } = useCurrency();
  const resolvedCustomerId = customerId || 'GUEST-USER';
  const resolvedCustomerName = customerName || 'ລູກຄ້າ Mini Shop';
  const resolvedCustomerPhone = customerPhone || '-';

  const [session, setSession] = useState<SupportChatSession>(() =>
    getOrCreateSupportSession({
      channel: 'store',
      storeId: store.id,
      storeName: store.name,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
    })
  );
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);

  const [inputText, setInputText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingStars, setRatingStars] = useState(5);
  const [ratingComment, setRatingComment] = useState('');
  const [ratingDone, setRatingDone] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const openEmailSentRef = useRef<boolean>(false);
  const lastMsgEmailSentAtRef = useRef<number>(0);

  const sendStoreChatEmailAlert = (messageText?: string) => {
    void notifyStoreChatWebhook({
      storeId: store.id,
      storeName: store.name,
      storeOwnerEmail: store.ownerEmail,
      shopCode: store.shopCode,
      shopType: store.shopType === 'game_topup' ? 'game_topup' : 'general',
      sessionId: session.sessionId,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      messageText,
      productName: product ? getLocalizedProductName(product, language) : undefined,
    });
  };

  // Trigger #2A: Notify Store Owner email immediately when customer opens live chat for this store
  useEffect(() => {
    if (openEmailSentRef.current) return;
    openEmailSentRef.current = true;
    sendStoreChatEmailAlert();
  }, [store.id, session.sessionId]);

  useEffect(() => {
    const syncMemory = () => {
      const latest = readSupportSessions().find(
        (s) => s.sessionId === session.sessionId
      );
      if (latest) setSession(latest);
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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
    markCustomerChatSessionSeen(resolvedCustomerId, session.sessionId);
  }, [resolvedCustomerId, session.sessionId, session.messages.length]);

  const isClosed = session.status === 'closed';

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isClosed) return;
    setInputText('');

    const now = Date.now();
    const updated = appendMessageToSession(session.sessionId, {
      id: `stmsg-${now}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'customer',
      senderRole: 'customer',
      channel: 'store',
      sessionId: session.sessionId,
      storeId: store.id,
      storeName: store.name,
      text: trimmed,
      timeLabel: formatChatClock(),
      timestamp: now,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
    });
    if (updated) setSession(updated);
    if (now - lastMsgEmailSentAtRef.current >= 15_000) {
      lastMsgEmailSentAtRef.current = now;
      sendStoreChatEmailAlert(trimmed);
    }
  };

  const handleAttachFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isClosed) return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      const now = Date.now();
      const updated = appendMessageToSession(session.sessionId, {
        id: `stmsg-${now}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'customer',
        senderRole: 'customer',
        channel: 'store',
        sessionId: session.sessionId,
        storeId: store.id,
        storeName: store.name,
        text:
          prepared.attachmentType === 'image'
            ? `ສົ່ງຮູບພາບ: ${prepared.attachmentName}`
            : `ສົ່ງໄຟລ໌ແນບ: ${prepared.attachmentName}`,
        timeLabel: formatChatClock(),
        timestamp: now,
        customerId: resolvedCustomerId,
        customerName: resolvedCustomerName,
        customerPhone: resolvedCustomerPhone,
        ...prepared,
      });
      if (updated) setSession(updated);
      if (now - lastMsgEmailSentAtRef.current >= 15_000) {
        lastMsgEmailSentAtRef.current = now;
        sendStoreChatEmailAlert(
          prepared.attachmentType === 'image'
            ? `ສົ່ງຮູບພາບ: ${prepared.attachmentName}`
            : `ສົ່ງໄຟລ໌ແນບ: ${prepared.attachmentName}`
        );
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດແນບໄຟລ໌ນີ້ໄດ້'
      );
    }
  };

  const handleSendProductInquiry = () => {
    if (!product || isClosed) return;
    const prodName = getLocalizedProductName(product, language);
    const now = Date.now();
    const updated = appendMessageToSession(session.sessionId, {
      id: `stmsg-${now}-prod`,
      sender: 'customer',
      senderRole: 'customer',
      channel: 'store',
      sessionId: session.sessionId,
      storeId: store.id,
      storeName: store.name,
      text: `ສອບຖາມສິນຄ້າ: ${prodName} (${formatPrice(product.price)}) ມີພ້ອມສົ່ງບໍ່?`,
      timeLabel: formatChatClock(),
      timestamp: now,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
    });
    if (updated) setSession(updated);
  };

  const handleConfirmEndChat = () => {
    setShowCloseConfirm(false);
    const closed = adminCloseChat(session.sessionId);
    if (closed) setSession(closed);
    setShowRatingModal(true);
  };

  const handleSubmitRating = (skip: boolean) => {
    if (!skip) {
      const updated = submitChatFeedback(session.sessionId, {
        rating: ratingStars,
        comment: ratingComment.trim(),
        submittedAt: new Date().toLocaleString('lo-LA'),
      });
      if (updated) setSession(updated);
      setRatingDone(true);
      window.setTimeout(() => {
        setShowRatingModal(false);
        onClose();
      }, 800);
    } else {
      setShowRatingModal(false);
      onClose();
    }
  };

  const handleRestartStoreChat = () => {
    const fresh = getOrCreateSupportSession({
      channel: 'store',
      storeId: store.id,
      storeName: store.name,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerPhone: resolvedCustomerPhone,
      forceNew: true,
    });
    setSession(fresh);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={store.name}
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
    >
      <div className="bg-white rounded-3xl border border-sky-200 w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] my-auto">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <StoreLogoAvatar store={store} size="sm" />
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold truncate">
                {store.name}
              </h3>
              <p className="text-[11px] text-sky-50 truncate">
                ແຊັດກັບທາງຮ້ານໂດຍກົງ · ຕອບກັບຈາກລະບົບຫຼັງບ້ານ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isClosed && (
              <button
                type="button"
                onClick={() => setShowCloseConfirm(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-rose-500 text-white text-[11px] font-bold border border-white/25 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>ປິດແຊັດ</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ປິດໜ້າຕ່າງ"
              className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Referenced Product Mini Banner */}
        {product && (
          <div className="px-4 py-2.5 bg-[#F2F9FF] border-b border-sky-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={product.image}
                alt={product.name}
                className="w-10 h-10 rounded-xl object-contain bg-white border border-sky-200 p-0.5 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {getLocalizedProductName(product, language)}
                </p>
                <p className="text-[11px] font-bold text-sky-700 font-mono-tabular">
                  {formatPrice(product.price)}
                </p>
              </div>
            </div>
            {!isClosed && (
              <button
                type="button"
                onClick={handleSendProductInquiry}
                className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold shrink-0 cursor-pointer"
              >
                ສົ່ງຖາມສິນຄ້ານີ້
              </button>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8FCFF] min-h-[260px]">
          {session.messages.map((msg) => {
            const isCustomer = msg.sender === 'customer';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  isCustomer ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                  {isCustomer ? resolvedCustomerName : store.name} ·{' '}
                  {msg.timeLabel}
                </span>
                <ChatSpeechBubble side={isCustomer ? 'right' : 'left'}>
                  {msg.text && <p>{msg.text}</p>}
                  {msg.attachmentUrl && msg.attachmentType === 'image' && (
                    <button
                      type="button"
                      onClick={() => {
                        const imgMsgs = session.messages.filter(
                          (m) => m.attachmentUrl && m.attachmentType === 'image'
                        );
                        const images: LightboxImageItem[] = imgMsgs.map((m) => ({
                          url: m.attachmentUrl!,
                          caption: m.attachmentName || store.name,
                          subcaption: m.timeLabel,
                        }));
                        const clickedIdx = Math.max(
                          0,
                          imgMsgs.findIndex((m) => m.id === msg.id)
                        );
                        setLightboxState({ images, index: clickedIdx });
                      }}
                      className="block rounded-lg overflow-hidden cursor-zoom-in group relative focus:outline-none focus:ring-2 focus:ring-sky-300"
                    >
                      <img
                        src={msg.attachmentUrl}
                        alt={msg.attachmentName || 'image'}
                        className="max-h-44 rounded-lg object-contain transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </button>
                  )}
                  {msg.attachmentUrl && msg.attachmentType === 'file' && (
                    <a
                      href={msg.attachmentUrl}
                      download={msg.attachmentName || 'file'}
                      className="flex items-center gap-1.5 text-xs underline"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>
                        {msg.attachmentName} (
                        {formatFileSize(msg.attachmentSizeBytes || 0)})
                      </span>
                    </a>
                  )}
                </ChatSpeechBubble>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        {uploadError && (
          <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs font-semibold border-t border-rose-200">
            {uploadError}
          </div>
        )}

        {/* Input */}
        {isClosed ? (
          <div className="p-3.5 bg-slate-50 border-t border-sky-100 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-600 font-semibold">
              ແຊັດຮ້ານຄ້ານີ້ຖືກປິດແລ້ວ
            </span>
            <button
              type="button"
              onClick={handleRestartStoreChat}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ເລີ່ມແຊັດໃໝ່</span>
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSendText}
            className="p-3 bg-white border-t border-sky-100 flex items-center gap-1.5"
          >
            <label
              title="ແນບຮູບພາບ"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                onChange={handleAttachFile}
                className="hidden"
              />
            </label>
            <label
              title="ຖ່າຍຮູບ"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0"
            >
              <Camera className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleAttachFile}
                className="hidden"
              />
            </label>
            <label
              title="ແນບໄຟລ໌ (ສູງສຸດ 100 MB)"
              className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                onChange={handleAttachFile}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={`ພິມຂໍ້ຄວາມຫາ ${store.name}...`}
              className="flex-1 min-w-0 px-4 py-2 text-xs sm:text-sm border-2 border-blue-500 rounded-full focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200 bg-white transition-all"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              aria-label="ສົ່ງຂໍ້ຄວາມ"
              className="inline-flex items-center gap-1.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white border-2 border-blue-500 hover:bg-blue-50 disabled:opacity-50 text-blue-700 text-xs font-bold shrink-0 cursor-pointer disabled:cursor-not-allowed shadow-xs"
            >
              <GradientSendIcon className="w-7 h-7 shrink-0" />
              <span>ສົ່ງ</span>
            </button>
          </form>
        )}
      </div>

      {/* Close Confirmation */}
      {showCloseConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 bg-slate-900/50 flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="bg-white rounded-2xl border border-sky-200 max-w-xs w-full p-5 space-y-4 shadow-xl max-h-[calc(100dvh-1.75rem)] overflow-y-auto my-auto">
            <h4 className="font-display font-bold text-slate-900">
              ຢືນຢັນການປິດແຊັດຮ້ານຄ້າ?
            </h4>
            <p className="text-xs text-slate-600">
              ທ່ານຕ້ອງການອອກຈາກການສົນທະນາກັບ {store.name} ແທ້ບໍ່?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCloseConfirm(false)}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                ຍົກເລີກ
              </button>
              <button
                type="button"
                onClick={handleConfirmEndChat}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                ສືບຕໍ່ / ອອກ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-60 bg-slate-900/55 flex items-center justify-center p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
        >
          <div className="bg-white rounded-2xl border border-sky-200 max-w-sm w-full p-5 space-y-4 shadow-xl max-h-[calc(100dvh-1.75rem)] overflow-y-auto my-auto">
            {ratingDone ? (
              <div className="py-4 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="font-bold text-slate-900 text-sm">
                  ສົ່ງຄະແນນປະເມີນຮ້ານຄ້າສຳເລັດແລ້ວ!
                </p>
              </div>
            ) : (
              <>
                <h4 className="font-display font-bold text-slate-900 text-center">
                  ໃຫ້ຄະແນນການບໍລິການຂອງ {store.name}
                </h4>
                <div className="flex justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= ratingStars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                  placeholder="ຄວາມຄິດເຫັນເພີ່ມເຕີມ (ບໍ່ບັງຄັບ)..."
                  className="w-full px-3 py-2 text-xs border border-sky-200 rounded-xl"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(true)}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    ຂ້າມ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSubmitRating(false)}
                    className="px-4 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold cursor-pointer"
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
    </div>
  );
};
