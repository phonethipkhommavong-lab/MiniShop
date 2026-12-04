import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  FileText,
  Headphones,
  ImagePlus,
  LogOut,
  MessageSquare,
  Paperclip,
  Star,
  Store,
  UserCheck,
} from 'lucide-react';
import { AppLanguage, SupportChatSession } from '../../types/shop';
import {
  adminAcceptChat,
  adminCloseChat,
  appendMessageToSession,
  formatChatClock,
  formatFileSize,
  markSessionReadByAdmin,
  prepareChatAttachment,
  readSupportSessions,
  startFirestoreChatSync,
  SUPPORT_CHAT_UPDATED_EVENT,
} from '../../services/supportChatService';
import { auth } from '../../services/firebaseAuth';
import { isAppAdminUser } from '../../services/firebaseDb';
import { ImageLightboxModal, LightboxImageItem } from '../ImageLightboxModal';
import { ChatSpeechBubble, GradientSendIcon } from '../ChatAndPayIcons';

interface AdminChatCenterTabProps {
  language: AppLanguage;
  adminDisplayName: string;
  isShopOwnerView?: boolean;
  scopedStoreId?: string;
  scopedStoreName?: string;
}

export const AdminChatCenterTab: React.FC<AdminChatCenterTabProps> = ({
  adminDisplayName,
  isShopOwnerView = false,
  scopedStoreId,
  scopedStoreName,
}) => {
  const [sessions, setSessions] = useState<SupportChatSession[]>(() =>
    readSupportSessions()
  );
  const [channelTab, setChannelTab] = useState<'support' | 'store'>(
    isShopOwnerView ? 'store' : 'support'
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    index: number;
  } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isShopOwnerView) {
      setChannelTab('store');
      setSelectedSessionId(null);
    }
  }, [isShopOwnerView, scopedStoreId]);

  useEffect(() => {
    const syncMemory = () => setSessions(readSupportSessions());
    window.addEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncMemory);

    let unsubFirestore: (() => void) | null = null;
    const currentUser = auth.currentUser;
    if (currentUser && isAppAdminUser(currentUser)) {
      unsubFirestore = startFirestoreChatSync({
        mode: 'admin',
        uid: currentUser.uid,
        onUpdate: (liveSessions) => setSessions(liveSessions),
      });
    }

    return () => {
      window.removeEventListener(SUPPORT_CHAT_UPDATED_EVENT, syncMemory);
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  const filteredSessions = useMemo(() => {
    const effectiveChannel = isShopOwnerView ? 'store' : channelTab;
    return sessions
      .filter((s) => {
        if (s.channel !== effectiveChannel) return false;
        if (isShopOwnerView && scopedStoreId) {
          return s.storeId === scopedStoreId;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'waiting_agent' && b.status !== 'waiting_agent') return -1;
        if (b.status === 'waiting_agent' && a.status !== 'waiting_agent') return 1;
        return (b.updatedAt || 0) - (a.updatedAt || 0);
      });
  }, [sessions, channelTab, isShopOwnerView, scopedStoreId]);

  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = filteredSessions.find((s) => s.sessionId === selectedSessionId);
      if (found) return found;
    }
    return filteredSessions[0] || null;
  }, [filteredSessions, selectedSessionId]);

  useEffect(() => {
    if (activeSession?.sessionId) {
      markSessionReadByAdmin(activeSession.sessionId);
    }
  }, [activeSession?.sessionId, activeSession?.messages.length]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length]);

  const waitingSupportCount = useMemo(
    () =>
      isShopOwnerView
        ? 0
        : sessions.filter(
            (s) => s.channel === 'support' && s.status === 'waiting_agent'
          ).length,
    [sessions, isShopOwnerView]
  );

  const unreadStoreCount = useMemo(
    () =>
      sessions
        .filter(
          (s) =>
            s.channel === 'store' &&
            (!isShopOwnerView || !scopedStoreId || s.storeId === scopedStoreId)
        )
        .reduce((sum, s) => sum + (s.unreadByAdmin || 0), 0),
    [sessions, isShopOwnerView, scopedStoreId]
  );

  const handleAcceptChat = (session: SupportChatSession) => {
    const updated = adminAcceptChat(
      session.sessionId,
      adminDisplayName || 'ແອັດມິນ'
    );
    if (updated) {
      setSessions(readSupportSessions());
    }
  };

  const handleCloseChat = (session: SupportChatSession) => {
    const updated = adminCloseChat(
      session.sessionId,
      adminDisplayName || 'ແອັດມິນ'
    );
    if (updated) {
      setSessions(readSupportSessions());
    }
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession || activeSession.status === 'closed') return;
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setReplyText('');

    const now = Date.now();
    const isStore = activeSession.channel === 'store';
    appendMessageToSession(
      activeSession.sessionId,
      {
        id: `adm-msg-${now}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'store',
        senderRole: isStore ? 'store' : 'admin',
        channel: activeSession.channel,
        sessionId: activeSession.sessionId,
        storeId: activeSession.storeId,
        storeName: isStore ? activeSession.storeName : 'ແອັດມິນ',
        adminProfileName: adminDisplayName || 'ແອັດມິນ',
        text: trimmed,
        timeLabel: formatChatClock(),
        timestamp: now,
        customerId: activeSession.customerId,
        customerName: activeSession.customerName,
        customerPhone: activeSession.customerPhone,
      },
      { unreadByAdmin: 0 }
    );
    setSessions(readSupportSessions());
  };

  const handleAttachAdminFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeSession || activeSession.status === 'closed') return;
    setUploadError(null);
    try {
      const prepared = await prepareChatAttachment(file);
      const now = Date.now();
      const isStore = activeSession.channel === 'store';
      appendMessageToSession(
        activeSession.sessionId,
        {
          id: `adm-file-${now}`,
          sender: 'store',
          senderRole: isStore ? 'store' : 'admin',
          channel: activeSession.channel,
          sessionId: activeSession.sessionId,
          storeId: activeSession.storeId,
          storeName: isStore ? activeSession.storeName : 'ແອັດມິນ',
          adminProfileName: adminDisplayName || 'ແອັດມິນ',
          text:
            prepared.attachmentType === 'image'
              ? `ສົ່ງຮູບພາບ: ${prepared.attachmentName}`
              : `ສົ່ງໄຟລ໌ແນບ: ${prepared.attachmentName}`,
          timeLabel: formatChatClock(),
          timestamp: now,
          customerId: activeSession.customerId,
          customerName: activeSession.customerName,
          customerPhone: activeSession.customerPhone,
          ...prepared,
        },
        { unreadByAdmin: 0 }
      );
      setSessions(readSupportSessions());
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດແນບໄຟລ໌ໄດ້'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-sky-200 rounded-2xl p-3">
        <div className="flex items-center gap-2">
          {!isShopOwnerView && (
            <button
              type="button"
              onClick={() => {
                setChannelTab('support');
                setSelectedSessionId(null);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                channelTab === 'support'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>ແຊັດສູນບໍລິການ / ລໍຖ້າພະນັກງານ</span>
              {waitingSupportCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold animate-pulse">
                  ລໍຖ້າຮັບ {waitingSupportCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setChannelTab('store');
              setSelectedSessionId(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isShopOwnerView || channelTab === 'store'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>
              {isShopOwnerView
                ? `ແຊັດຮ້ານຄ້າຂອງຂ້ອຍ${scopedStoreName ? ` (${scopedStoreName})` : ''}`
                : 'ແຊັດຮ້ານຄ້າທັງໝົດ'}
            </span>
            {unreadStoreCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                {unreadStoreCount}
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-slate-500 px-2">
          {isShopOwnerView ? 'ຜູ້ຕອບແຊັດ (ເຈົ້າຂອງຮ້ານ): ' : 'ຊື່ໂປຣໄຟລ໌ແອັດມິນປັດຈຸບັນ: '}
          <span className="font-bold text-sky-900">{adminDisplayName || 'ແອັດມິນ'}</span>
        </p>
      </div>

      {/* Main Split Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Session List */}
        <div className="lg:col-span-4 bg-white border border-sky-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-[#F4FAFF] border-b border-sky-100 text-xs font-bold text-sky-950">
            {channelTab === 'support'
              ? `ລາຍການແຊັດສູນບໍລິການ (${filteredSessions.length})`
              : `ລາຍການແຊັດຮ້ານຄ້າ (${filteredSessions.length})`}
          </div>

          <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-100">
            {filteredSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 space-y-2">
                <MessageSquare className="w-7 h-7 text-sky-200 mx-auto" />
                <p>ຍັງບໍ່ມີຂໍ້ຄວາມແຊັດໃນໝວດນີ້</p>
              </div>
            ) : (
              filteredSessions.map((s) => {
                const isSelected = activeSession?.sessionId === s.sessionId;
                const lastMsg = s.messages[s.messages.length - 1];
                return (
                  <button
                    key={s.sessionId}
                    type="button"
                    onClick={() => setSelectedSessionId(s.sessionId)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1 ${
                      isSelected ? 'bg-sky-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {s.customerName}{' '}
                        <span className="text-[10px] font-normal text-slate-500">
                          ({s.customerPhone})
                        </span>
                      </p>
                      {s.status === 'waiting_agent' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold animate-pulse shrink-0">
                          <BellRing className="w-3 h-3" />
                          ລໍຖ້າພະນັກງານ
                        </span>
                      )}
                      {s.status === 'agent_active' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                          ຮັບແຊັດແລ້ວ
                        </span>
                      )}
                      {s.status === 'closed' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold shrink-0">
                          ປິດແລ້ວ
                        </span>
                      )}
                    </div>
                    {s.channel === 'store' && s.storeName && (
                      <p className="text-[11px] font-bold text-sky-700 truncate">
                        ຮ້ານ: {s.storeName}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 truncate">
                      {lastMsg?.text || 'ສົ່ງໄຟລ໌ແນບ'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation */}
        <div className="lg:col-span-8 bg-white border border-sky-200 rounded-2xl overflow-hidden flex flex-col">
          {!activeSession ? (
            <div className="p-12 text-center text-sm text-slate-400">
              ເລືອກຫ້ອງສົນທະນາດ້ານຊ້າຍເພື່ອອ່ານ ແລະ ຕອບກັບລູກຄ້າ
            </div>
          ) : (
            <>
              {/* Top Action Bar */}
              <div className="px-4 py-3.5 bg-gradient-to-r from-[#EFF7FF] to-white border-b border-sky-100 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {activeSession.customerName} · {activeSession.customerId}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {activeSession.channel === 'store'
                      ? `ຕອບໃນນາມຮ້ານຄ້າ: ${activeSession.storeName}`
                      : activeSession.status === 'agent_active'
                      ? `ຜູ້ດູແລແຊັດ: ${activeSession.assignedAdminName || adminDisplayName}`
                      : activeSession.status === 'waiting_agent'
                      ? 'ລູກຄ້າລໍຖ້າພະນັກງານຕອບກັບ (AI ຢຸດເຮັດວຽກແລ້ວ)'
                      : 'AI ກຳລັງສົນທະນາ — ແອັດມິນສາມາດພິມແຊກ ຫຼື ກົດຢືນຢັນແຊັດໄດ້ທັນທີ'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeSession.status !== 'closed' &&
                    activeSession.channel === 'support' &&
                    activeSession.status !== 'agent_active' && (
                      <button
                        type="button"
                        onClick={() => handleAcceptChat(activeSession)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>ຢືນຢັນແຊັດ</span>
                      </button>
                    )}

                  {activeSession.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => handleCloseChat(activeSession)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>ປິດແຊັດ</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="p-4 h-[380px] overflow-y-auto bg-[#F8FCFF] space-y-2.5">
                {activeSession.messages.map((msg) => {
                  const isCustomer = msg.sender === 'customer';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isCustomer ? 'items-start' : 'items-end'
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {isCustomer
                          ? activeSession.customerName
                          : msg.senderRole === 'ai'
                          ? 'AI ບັອດ'
                          : msg.adminProfileName || msg.storeName || 'ແອັດມິນ'}{' '}
                        · {msg.timeLabel}
                      </span>
                      <ChatSpeechBubble side={isCustomer ? 'left' : 'right'}>
                        {msg.text && <p className="whitespace-pre-line">{msg.text}</p>}
                        {msg.attachmentUrl && msg.attachmentType === 'image' && (
                          <button
                            type="button"
                            onClick={() => {
                              const imgMsgs = activeSession.messages.filter(
                                (m) => m.attachmentUrl && m.attachmentType === 'image'
                              );
                              const images: LightboxImageItem[] = imgMsgs.map((m) => ({
                                url: m.attachmentUrl!,
                                caption: m.attachmentName || activeSession.customerName,
                                subcaption: m.timeLabel,
                              }));
                              const clickedIdx = Math.max(
                                0,
                                imgMsgs.findIndex((m) => m.id === msg.id)
                              );
                              setLightboxState({ images, index: clickedIdx });
                            }}
                            className="block rounded-lg overflow-hidden cursor-zoom-in group focus:outline-none focus:ring-2 focus:ring-sky-300"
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
                <div ref={messagesEndRef} />
              </div>

              {/* Customer Rating Display (if submitted) */}
              {activeSession.feedback && (
                <div className="px-4 py-3 bg-amber-50 border-t border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <CheckCircle2 className="w-4 h-4 text-amber-600" />
                    <span>ຄະແນນຈາກລູກຄ້າ:</span>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: activeSession.feedback.rating }).map(
                        (_, i) => (
                          <Star
                            key={i}
                            className="w-3.5 h-3.5 fill-amber-400 text-amber-400"
                          />
                        )
                      )}
                    </span>
                  </div>
                  {activeSession.feedback.comment && (
                    <span className="text-amber-800">
                      “{activeSession.feedback.comment}”
                    </span>
                  )}
                </div>
              )}

              {uploadError && (
                <div className="px-4 py-2 bg-rose-50 text-rose-700 text-xs font-semibold border-t border-rose-200">
                  {uploadError}
                </div>
              )}

              {/* Reply Input */}
              {activeSession.status === 'closed' ? (
                <div className="p-3 bg-slate-50 border-t border-sky-100 text-center text-xs font-semibold text-slate-500">
                  ການສົນທະນານີ້ປິດຮຽບຮ້ອຍແລ້ວ
                </div>
              ) : (
                <form
                  onSubmit={handleSendReply}
                  className="p-3 bg-white border-t border-sky-100 flex items-center gap-2"
                >
                  <label className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0">
                    <ImagePlus className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAttachAdminFile}
                      className="hidden"
                    />
                  </label>
                  <label className="p-2 rounded-xl text-sky-700 hover:bg-sky-50 border border-sky-100 cursor-pointer shrink-0">
                    <Paperclip className="w-4 h-4" />
                    <input
                      type="file"
                      onChange={handleAttachAdminFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      activeSession.channel === 'store'
                        ? `ພິມຕອບລູກຄ້າໃນນາມ ${activeSession.storeName}...`
                        : 'ພິມຂໍ້ຄວາມຕອບກັບລູກຄ້າ...'
                    }
                    className="flex-1 min-w-0 px-4 py-2 text-xs sm:text-sm border-2 border-blue-500 rounded-full focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200 bg-white transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim()}
                    aria-label="ສົ່ງຂໍ້ຄວາມ"
                    className="inline-flex items-center gap-1.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white border-2 border-blue-500 hover:bg-blue-50 disabled:opacity-50 text-blue-700 text-xs font-bold cursor-pointer disabled:cursor-not-allowed shrink-0 shadow-xs"
                  >
                    <GradientSendIcon className="w-7 h-7 shrink-0" />
                    <span>ສົ່ງ</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
      <ImageLightboxModal
        isOpen={Boolean(lightboxState)}
        images={lightboxState?.images || []}
        initialIndex={lightboxState?.index || 0}
        onClose={() => setLightboxState(null)}
      />
    </div>
  );
};
