import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { AppLanguage, WorkspaceConfig } from '../types/shop';
import {
  AdminApprovalPreview,
  AdminSessionState,
  approveAdminApprovalRequest,
  previewAdminApprovalRequest,
  recordAdminApprovalSheet,
  rejectAdminApprovalRequest,
} from '../services/adminAuthService';
import { auth, getAccessToken, googleSignIn } from '../services/firebaseAuth';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../services/firebaseDb';
import {
  appendApprovedAdminToSheet,
  createMiniShopSpreadsheet,
  sendAdminApprovedConfirmationGmail,
} from '../services/googleWorkspace';

interface AdminEmailApprovalModalProps {
  approvalToken: string | null;
  approvalRequestId?: string | null;
  language: AppLanguage;
  workspaceConfig: WorkspaceConfig;
  onUpdateWorkspaceSheet: (meta: {
    spreadsheetId: string;
    title: string;
    spreadsheetUrl: string;
  }) => void;
  onApprovedSession: (
    session: AdminSessionState,
    summary: { gmailSent: boolean; sheetSaved: boolean; spreadsheetUrl?: string }
  ) => void;
  onClose: () => void;
}

export const AdminEmailApprovalModal: React.FC<AdminEmailApprovalModalProps> = ({
  approvalToken,
  approvalRequestId,
  language,
  workspaceConfig,
  onUpdateWorkspaceSheet,
  onApprovedSession,
  onClose,
}) => {
  const [preview, setPreview] = useState<AdminApprovalPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSigningInOwner, setIsSigningInOwner] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedState, setCompletedState] = useState<{
    session: AdminSessionState;
    sheetSaved: boolean;
    gmailSent: boolean;
    spreadsheetUrl?: string;
    warning?: string;
  } | null>(null);
  const [rejectedDone, setRejectedDone] = useState(false);

  const isTh = language === 'th';

  useEffect(() => {
    if (!approvalToken) return;
    let active = true;
    setIsLoading(true);
    setError(null);
    setCompletedState(null);
    setRejectedDone(false);

    previewAdminApprovalRequest(approvalToken, approvalRequestId)
      .then((res) => {
        if (!active) return;
        setPreview(res);
      })
      .catch((err) => {
        if (!active) return;
        setPreview({
          valid: false,
          error:
            err instanceof Error
              ? err.message
              : 'ບໍ່ສາມາດໂຫຼດຂໍ້ມູນຄຳຂໍອະນຸມັດໄດ້',
        });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [approvalToken, approvalRequestId]);

  if (!approvalToken) return null;

  const acquireOwnerWorkspaceCredentials = async (): Promise<{
    idToken: string;
    accessToken: string;
    email: string;
  }> => {
    const existingToken = getAccessToken();
    const existingUser = auth.currentUser;
    if (
      existingToken &&
      existingUser &&
      existingUser.emailVerified &&
      existingUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL
    ) {
      const idToken = await existingUser.getIdToken(true);
      return {
        idToken,
        accessToken: existingToken,
        email: existingUser.email.toLowerCase(),
      };
    }
    const { user, accessToken } = await googleSignIn();
    const idToken = await user.getIdToken(true);
    return {
      idToken,
      accessToken,
      email: (user.email || BOOTSTRAPPED_ADMIN_EMAIL).toLowerCase(),
    };
  };

  const handleOwnerSignInToPreview = async () => {
    if (!approvalToken) return;
    setError(null);
    setIsSigningInOwner(true);
    try {
      const { user } = await googleSignIn();
      if (
        !user.emailVerified ||
        user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL
      ) {
        setError(
          `ກະລຸນາເລືອກບັນຊີ Google ເຈົ້າຂອງເວັບໄຊ (${BOOTSTRAPPED_ADMIN_EMAIL}) ເພື່ອກວດສອບ ແລະ ອະນຸມັດຄຳຂໍ`
        );
        return;
      }
      const nextPreview = await previewAdminApprovalRequest(
        approvalToken,
        approvalRequestId || preview?.requestId
      );
      setPreview(nextPreview);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດເຂົ້າສູ່ລະບົບດ້ວຍບັນຊີ Google ເຈົ້າຂອງເວັບໄດ້ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setIsSigningInOwner(false);
    }
  };

  const handleApprove = async () => {
    if (!approvalToken || !preview?.valid) return;
    setError(null);
    setIsApproving(true);
    try {
      const { idToken, accessToken, email } = await acquireOwnerWorkspaceCredentials();
      const session = await approveAdminApprovalRequest({
        token: approvalToken,
        requestId: approvalRequestId || preview.requestId,
        idToken,
        spreadsheetId: workspaceConfig.spreadsheetId || undefined,
        spreadsheetUrl: workspaceConfig.spreadsheetUrl || undefined,
      });

      const approvedAtStr = new Date(session.approvedAt || Date.now()).toLocaleString('lo-LA');
      let sheetSaved = false;
      let gmailSent = false;
      let targetSheetId = workspaceConfig.spreadsheetId || '';
      let targetSheetUrl = workspaceConfig.spreadsheetUrl || '';
      const warnings: string[] = [];

      // 1) Save approved admin profile to Google Sheets (Admins tab)
      try {
        if (!targetSheetId) {
          const created = await createMiniShopSpreadsheet(accessToken);
          targetSheetId = created.spreadsheetId;
          targetSheetUrl = created.spreadsheetUrl;
          onUpdateWorkspaceSheet({
            spreadsheetId: created.spreadsheetId,
            title: created.title,
            spreadsheetUrl: created.spreadsheetUrl,
          });
        }
        await appendApprovedAdminToSheet(accessToken, targetSheetId, {
          adminId: session.adminId || preview.adminId || '',
          phone: session.phone || preview.phone || '',
          approvedByEmail: session.approvedByEmail || email,
          approvedAt: approvedAtStr,
        });
        sheetSaved = true;
        await recordAdminApprovalSheet({
          spreadsheetId: targetSheetId,
          spreadsheetUrl: targetSheetUrl || undefined,
        });
      } catch (sheetErr) {
        warnings.push(
          sheetErr instanceof Error
            ? `Google Sheets: ${sheetErr.message}`
            : 'ບໍ່ສາມາດບັນທຶກຂໍ້ມູນລົງ Google Sheets ໄດ້ໃນຂະນະນີ້'
        );
      }

      // 2) Send approval confirmation & backup email to Owner Gmail
      try {
        await sendAdminApprovedConfirmationGmail(
          accessToken,
          preview.ownerEmail || BOOTSTRAPPED_ADMIN_EMAIL,
          {
            adminId: session.adminId || preview.adminId || '',
            phone: session.phone || preview.phone || '',
            approvedByEmail: session.approvedByEmail || email,
            approvedAt: approvedAtStr,
            spreadsheetUrl: targetSheetUrl || undefined,
          }
        );
        gmailSent = true;
      } catch (mailErr) {
        warnings.push(
          mailErr instanceof Error
            ? `Gmail: ${mailErr.message}`
            : 'ບໍ່ສາມາດສົ່ງອີເມວຢືນຢັນຜ່ານ Gmail ໄດ້ໃນຂະນະນີ້'
        );
      }

      setCompletedState({
        session,
        sheetSaved,
        gmailSent,
        spreadsheetUrl: targetSheetUrl || undefined,
        warning: warnings.length > 0 ? warnings.join(' · ') : undefined,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດອະນຸມັດຄຳຂໍໄດ້ ກະລຸນາກວດສອບບັນຊີ Google ເຈົ້າຂອງເວັບແລ້ວລອງໃໝ່'
      );
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (!approvalToken || !preview?.valid) return;
    setError(null);
    setIsRejecting(true);
    try {
      const { idToken } = await acquireOwnerWorkspaceCredentials();
      await rejectAdminApprovalRequest({
        token: approvalToken,
        requestId: approvalRequestId || preview.requestId,
        idToken,
      });
      setRejectedDone(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດປະຕິເສດຄຳຂໍໄດ້ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-sky-950/75 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-label="Admin Email Approval"
    >
      <div className="w-full max-w-lg bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[90dvh] flex flex-col my-auto">
        <div className="px-5 sm:px-6 py-4 sm:py-5 bg-sky-950 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <MailCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-bold truncate">
                {isTh
                  ? 'ยืนยันอนุมัติสิทธิ์แอดมินผ่านอีเมล'
                  : 'ຢືນຢັນອະນຸມັດສິດແອັດມິນຜ່ານອີເມວ'}
              </h2>
              <p className="text-xs text-sky-300 truncate">
                {preview?.ownerEmail || BOOTSTRAPPED_ADMIN_EMAIL}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-sky-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
          {isLoading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-7 h-7 animate-spin text-sky-600" />
              <p className="text-sm font-medium">
                {isTh ? 'กำลังตรวจสอบคำขออนุมัติ...' : 'ກຳລັງກວດສອບຄຳຂໍອະນຸມັດ...'}
              </p>
            </div>
          ) : completedState ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-emerald-950">
                    {isTh
                      ? 'อนุมัติและบันทึกสิทธิ์แอดมินสำเร็จแล้ว!'
                      : 'ອະນຸມັດ ແລະ ບັນທຶກສິດແອັດມິນສຳເລັດແລ້ວ!'}
                  </p>
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    {isTh
                      ? 'ต่อจากนี้คุณสามารถล็อกอินเข้าโหมดแอดมินได้ทุกครั้งทุกเมื่อ เพียงใส่เลขไอดีแอดมินหรือเบอร์โทรศัพท์พร้อมรหัสผ่านที่ตั้งไว้'
                      : 'ຕໍ່ຈາກນີ້ທ່ານສາມາດລັອກອິນເຂົ້າໂໝດແອັດມິນໄດ້ທຸກຄັ້ງ ພຽງປ້ອນເລກໄອດີ ຫຼື ເບີໂທ ພ້ອມລະຫັດຜ່ານທີ່ຕັ້ງໄວ້'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Admin ID</span>
                  <span className="font-bold font-mono-tabular text-sky-950">
                    {completedState.session.adminId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">ເບີໂທລະສັບ</span>
                  <span className="font-bold font-mono-tabular text-sky-950">
                    {completedState.session.phone}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-2 text-emerald-700 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>ບັນທຶກສິດແອັດມິນໃນລະບົບເຊີບເວີແລ້ວ</span>
                  </div>
                  <div
                    className={`flex items-center gap-2 font-medium ${
                      completedState.sheetSaved ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4 shrink-0" />
                    <span>
                      {completedState.sheetSaved
                        ? 'ບັນທຶກຂໍ້ມູນແອັດມິນລົງ Google Sheets (ແທັບ Admins) ແລ້ວ'
                        : 'ຍັງບໍ່ໄດ້ບັນທຶກລົງ Google Sheets (ສາມາດຊິງຄ໌ໃໝ່ໃນໂໝດແອັດມິນໄດ້)'}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-2 font-medium ${
                      completedState.gmailSent ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    <MailCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {completedState.gmailSent
                        ? 'ສົ່ງບັນທຶກຢືນຢັນເຂົ້າ Gmail ເຈົ້າຂອງເວັບຮຽບຮ້ອຍແລ້ວ'
                        : 'ຍັງບໍ່ໄດ້ສົ່ງອີເມວຢືນຢັນເຂົ້າ Gmail'}
                    </span>
                  </div>
                </div>
              </div>

              {completedState.spreadsheetUrl &&
                completedState.spreadsheetUrl.startsWith('https://') && (
                <a
                  href={completedState.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>ເປີດເບິ່ງຂໍ້ມູນແອັດມິນໃນ Google Sheets</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              {completedState.warning && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {completedState.warning}
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  onApprovedSession(completedState.session, {
                    gmailSent: completedState.gmailSent,
                    sheetSaved: completedState.sheetSaved,
                    spreadsheetUrl: completedState.spreadsheetUrl,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-950 hover:bg-sky-900 rounded-xl transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>ເຂົ້າສູ່ລະບົບຫຼັງບ້ານແອັດມິນທັນທີ</span>
              </button>
            </div>
          ) : rejectedDone ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-rose-950">ປະຕິເສດຄຳຂໍອະນຸມັດຮຽບຮ້ອຍແລ້ວ</p>
                  <p className="text-xs text-rose-800">
                    ຄຳຂໍນີ້ຖືກຍົກເລີກ ແລະ ບໍ່ສາມາດໃຊ້ເຂົ້າສູ່ລະບົບແອັດມິນໄດ້
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                ປິດໜ້າຕ່າງ
              </button>
            </div>
          ) : preview?.requiresOwnerSignIn ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2 text-xs text-sky-950 leading-relaxed">
                <p className="font-bold text-sm">
                  ຢືນຢັນບັນຊີ Google ເຈົ້າຂອງເວັບເພື່ອເປີດເບິ່ງ ແລະ ອະນຸມັດຄຳຂໍ
                </p>
                <p>
                  ເພື່ອຄວາມປອດໄພຂອງລະບົບ ກະລຸນາເຂົ້າສູ່ລະບົບດ້ວຍອີເມວເຈົ້າຂອງເວັບ{' '}
                  <strong className="font-mono-tabular">
                    {preview.ownerEmail || BOOTSTRAPPED_ADMIN_EMAIL}
                  </strong>{' '}
                  ເພື່ອກວດສອບເລກໄອດີແອັດມິນ ແລະ ກົດຢືນຢັນບັນທຶກລົງ Gmail + Google Sheets
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="button"
                disabled={isSigningInOwner}
                onClick={handleOwnerSignInToPreview}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-950 hover:bg-sky-900 disabled:bg-slate-400 rounded-xl transition-colors"
              >
                {isSigningInOwner ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>ກຳລັງຢືນຢັນບັນຊີ Google ເຈົ້າຂອງເວັບ...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span>ເຂົ້າສູ່ລະບົບ Google ເຈົ້າຂອງເວັບເພື່ອກວດສອບຄຳຂໍ</span>
                  </>
                )}
              </button>
            </div>
          ) : !preview?.valid ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-amber-950">
                    {preview?.status === 'approved'
                      ? 'ຄຳຂໍນີ້ໄດ້ຮັບການອະນຸມັດໄປແລ້ວ'
                      : preview?.status === 'rejected'
                        ? 'ຄຳຂໍນີ້ຖືກປະຕິເສດໄປແລ້ວ'
                        : preview?.status === 'expired'
                          ? 'ລິ້ງຄຳຂໍອະນຸມັດໝົດອາຍຸແລ້ວ'
                          : 'ບໍ່ພົບຄຳຂໍອະນຸມັດ'}
                  </p>
                  <p className="text-xs text-amber-800">
                    {preview?.status === 'approved'
                      ? 'ທ່ານສາມາດກົດເຂົ້າສູ່ລະບົບແອັດມິນດ້ວຍເລກໄອດີ ຫຼື ເບີໂທ ແລະ ລະຫັດຜ່ານໄດ້ທັນທີ'
                      : preview?.error || 'ກະລຸນາສົ່ງຄຳຂໍອະນຸມັດໃໝ່ອີກຄັ້ງຈາກໜ້າເຂົ້າສູ່ລະບົບແອັດມິນ'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full px-5 py-2.5 text-sm font-semibold text-white bg-sky-950 hover:bg-sky-900 rounded-xl transition-colors"
              >
                ກັບໄປໜ້າເຂົ້າສູ່ລະບົບ
              </button>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5">
                <p className="text-xs font-bold text-sky-950">
                  ລາຍລະອຽດຄຳຂໍລົງທະບຽນ/ອະນຸມັດສິດແອັດມິນ:
                </p>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-sky-100">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <BadgeCheck className="w-3.5 h-3.5 text-sky-600" />
                      ເລກໄອດີ (Admin ID)
                    </span>
                    <span className="font-bold font-mono-tabular text-sky-950">
                      {preview.adminId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-sky-100">
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <Smartphone className="w-3.5 h-3.5 text-sky-600" />
                      ເບີໂທລະສັບ
                    </span>
                    <span className="font-bold font-mono-tabular text-sky-950">
                      {preview.phone}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 leading-relaxed space-y-1">
                <p className="font-bold">
                  ຢືນຢັນການບັນທຶກຂໍ້ມູນແອັດມິນໄປຍັງ Gmail ແລະ Google Sheets:
                </p>
                <p>
                  ເມື່ອທ່ານກົດ <strong>“ຢືນຢັນອະນຸມັດ”</strong> ລະບົບຈະຢືນຢັນບັນຊີ Google ເຈົ້າຂອງເວັບ (
                  <span className="font-mono-tabular">{preview.ownerEmail}</span>) ແລ້ວບັນທຶກຂໍ້ມູນແອັດມິນນີ້ລົງ
                  <strong> Google Sheets (ແທັບ Admins)</strong> ພ້ອມສົ່ງບັນທຶກຢືນຢັນເຂົ້າ
                  <strong> Gmail</strong> (ບໍ່ບັນທຶກລະຫັດຜ່ານແບບເປີດເຜີຍ) ເພື່ອໃຫ້ທ່ານລັອກອິນໄດ້ທຸກຄັ້ງດ້ວຍເລກໄອດີ ຫຼື ເບີໂທ
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isApproving || isRejecting}
                  onClick={handleReject}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-60 rounded-xl transition-colors"
                >
                  {isRejecting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>ປະຕິເສດຄຳຂໍນີ້</span>
                </button>

                <button
                  type="button"
                  disabled={isApproving || isRejecting}
                  onClick={handleApprove}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-xl transition-colors shadow-xs"
                >
                  {isApproving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>ຢືນຢັນອະນຸມັດ & ບັນທຶກ</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
