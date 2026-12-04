import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  Lock,
  RefreshCw,
  ScanFace,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerKycData,
  CustomerProfile,
  KycDocumentType,
} from '../types/shop';
import { searchWorldCountries, WorldCountry } from '../data/countries';
import { LOGO_KYC_URL } from '../data/brandLogos';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { PageNavBar } from './PageNavBar';
import { LiveCameraCaptureModal } from './LiveCameraCaptureModal';
import { compressImageFileToDataUrl } from '../utils/safeImage';

interface KycVerificationViewProps {
  currentCustomer: CustomerProfile | null;
  language: AppLanguage;
  onSubmitKyc: (kycData: CustomerKycData) => void;
  onBack: () => void;
  onGoHome: () => void;
}

const DOC_TYPES: Array<{ id: KycDocumentType; label: string }> = [
  { id: 'id_card', label: 'ບັດປະຈຳຕົວ' },
  { id: 'passport', label: 'ພາດສະປອດ' },
  { id: 'family_book', label: 'ສຳມະໂນຄົວ' },
  { id: 'driver_license', label: 'ໃບຂັບຂີ່' },
];

const DIGIT_REGEX = /[0-9\u0ED0-\u0ED9\u0E50-\u0E59]/;
const NON_DIGIT_REGEX = /[^0-9]/;

export const KycVerificationView: React.FC<KycVerificationViewProps> = ({
  currentCustomer,
  language,
  onSubmitKyc,
  onBack,
  onGoHome,
}) => {
  const existingKyc = currentCustomer?.kyc;
  const isVerifiedLocked = existingKyc?.status === 'verified' && existingKyc.locked;
  const isPendingReview = existingKyc?.status === 'pending';
  const isRejected = existingKyc?.status === 'rejected';

  // Step fields (pre-fill from previous submission if rejected so customer can quickly revise)
  const [fullName, setFullName] = useState(
    existingKyc?.fullName || currentCustomer?.fullName || ''
  );
  const [docType, setDocType] = useState<KycDocumentType | ''>(
    existingKyc?.docType || ''
  );
  const [docDropdownOpen, setDocDropdownOpen] = useState(false);
  const [docNumber, setDocNumber] = useState(existingKyc?.docNumber || '');

  // Document selfie (Live Camera ONLY — Gallery Upload Disabled)
  const [docSelfiePhotoUrl, setDocSelfiePhotoUrl] = useState(
    existingKyc?.docSelfiePhotoUrl || ''
  );
  const [showDocCameraModal, setShowDocCameraModal] = useState(false);
  const docCameraInputRef = useRef<HTMLInputElement | null>(null);

  // Live Face Scan ONLY (strictly camera stream, NO gallery upload!)
  const [liveFacePhotoUrl, setLiveFacePhotoUrl] = useState(
    existingKyc?.liveFacePhotoUrl || ''
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Bank Binding (Warning + 4 banks hiding unselected + Name letters-only + Number digits-only + Confirm)
  const [selectedBankId, setSelectedBankId] = useState<CustomerBankId | ''>(
    existingKyc?.bankId || ''
  );
  const [bankAccountName, setBankAccountName] = useState(
    existingKyc?.bankAccountName || ''
  );
  const [bankAccountNumber, setBankAccountNumber] = useState(
    existingKyc?.bankAccountNumber || ''
  );
  const [bankConfirmed, setBankConfirmed] = useState(false);

  // Personal info
  const [birthDate, setBirthDate] = useState(existingKyc?.birthDate || '');
  const [gender, setGender] = useState<'male' | 'female' | ''>(
    existingKyc?.gender || ''
  );
  const [age, setAge] = useState(existingKyc?.age ? String(existingKyc.age) : '');
  const [addressVillage, setAddressVillage] = useState(
    existingKyc?.addressVillage || ''
  );
  const [addressDistrict, setAddressDistrict] = useState(
    existingKyc?.addressDistrict || ''
  );
  const [addressProvince, setAddressProvince] = useState(
    existingKyc?.addressProvince || ''
  );
  const [religion, setReligion] = useState(existingKyc?.religion || '');

  // Multilingual world country search
  const [countryQuery, setCountryQuery] = useState(
    existingKyc?.countryLabel || ''
  );
  const [selectedCountry, setSelectedCountry] = useState<WorldCountry | null>(() => {
    if (!existingKyc?.countryCode) return null;
    return (
      searchWorldCountries(existingKyc.countryCode).find(
        (c) => c.code === existingKyc.countryCode
      ) || null
    );
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stop live camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Auto-calculate age when birthDate changes
  useEffect(() => {
    if (!birthDate) return;
    const dob = new Date(birthDate);
    if (Number.isNaN(dob.getTime())) return;
    const today = new Date();
    let years = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      years -= 1;
    }
    if (years >= 0 && years <= 120) {
      setAge(String(years));
    }
  }, [birthDate]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startLiveFaceCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'ເບຣົາເຊີນີ້ບໍ່ຮອງຮັບການເປີດກ້ອງສົດ ກະລຸນາເປີດຜ່ານເບຣົາເຊີມືຖື ຫຼື ອຸປະກອນທີ່ມີກ້ອງ'
        );
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError(
        'ບໍ່ສາມາດເຂົ້າເຖິງກ້ອງໄດ້ ກະລຸນາອະນຸຍາດສິດການໃຊ້ກ້ອງເພື່ອສະແກນໃບໜ້າແບບສົດ'
      );
    }
  };

  const captureLiveFace = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setLiveFacePhotoUrl(dataUrl);
    stopCamera();
  };

  const handleDocSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 900, 0.85);
      setDocSelfiePhotoUrl(dataUrl);
    } catch {
      setErrorMsg('ບໍ່ສາມາດອ່ານໄຟລ໌ຮູບພາບໄດ້ ກະລຸນາລອງໃໝ່');
    }
  };

  const selectedBank = CUSTOMER_BANK_OPTIONS.find((b) => b.id === selectedBankId) || null;
  const hasDigitsInBankName = DIGIT_REGEX.test(bankAccountName);
  const isBankNameValid = bankAccountName.trim().length >= 2 && !hasDigitsInBankName;
  const hasNonDigitsInBankNum =
    bankAccountNumber.length > 0 && NON_DIGIT_REGEX.test(bankAccountNumber);
  const isBankNumValid =
    bankAccountNumber.trim().length >= 6 && !NON_DIGIT_REGEX.test(bankAccountNumber.trim());

  const countryResults = useMemo(
    () => (selectedCountry ? [] : searchWorldCountries(countryQuery)),
    [countryQuery, selectedCountry]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('ກະລຸນາປ້ອນຊື່ ແລະ ນາມສະກຸນແທ້');
      return;
    }
    if (!docType || !docNumber.trim()) {
      setErrorMsg('ກະລຸນາເລືອກປະເພດເອກະສານ ແລະ ປ້ອນເລກທີເອກະສານໃຫ້ຄົບຖ້ວນ');
      return;
    }
    if (!docSelfiePhotoUrl) {
      setErrorMsg('ກະລຸນາອັບໂຫຼດ ຫຼື ຖ່າຍຮູບພາບຢືນຢັນຕົວຕົນຄູ່ກັບເອກະສານ');
      return;
    }
    if (!liveFacePhotoUrl) {
      setErrorMsg('ກະລຸນາສະແກນໃບໜ້າແບບສົດຜ່ານກ້ອງກ່ອນຢືນຢັນ');
      return;
    }
    if (!selectedBank || !isBankNameValid || !isBankNumValid || !bankConfirmed) {
      setErrorMsg('ກະລຸນາຜູກ ແລະ ກົດຢືນຢັນບັນຊີທະນາຄານຈິງໃຫ້ຮຽບຮ້ອຍ');
      return;
    }
    if (!birthDate || !gender || !age || Number(age) < 12) {
      setErrorMsg('ກະລຸນາປ້ອນວັນເດືອນປີເກີດ ເພດ ແລະ ອາຍຸໃຫ້ຖືກຕ້ອງ');
      return;
    }
    if (!addressVillage.trim() || !addressDistrict.trim() || !addressProvince.trim()) {
      setErrorMsg('ກະລຸນາປ້ອນທີ່ຢູ່ປັດຈຸບັນ (ບ້ານ ເມືອງ ແຂວງ) ໃຫ້ຄົບຖ້ວນ');
      return;
    }
    if (!religion.trim()) {
      setErrorMsg('ກະລຸນາປ້ອນສາສະໜາ');
      return;
    }
    if (!selectedCountry) {
      setErrorMsg('ກະລຸນາຄົ້ນຫາ ແລະ ກົດເລືອກປະເທດ/ສັນຊາດຈາກລາຍການທີ່ສະແດງ');
      return;
    }

    const nowLabel = new Date().toLocaleString('lo-LA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const kycRecord: CustomerKycData = {
      status: 'pending',
      fullName: fullName.trim(),
      docType,
      docNumber: docNumber.trim(),
      docSelfiePhotoUrl,
      liveFacePhotoUrl,
      bankId: selectedBank.id,
      bankName: selectedBank.shortName,
      bankAccountName: bankAccountName.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      birthDate,
      gender,
      age: Number(age),
      addressVillage: addressVillage.trim(),
      addressDistrict: addressDistrict.trim(),
      addressProvince: addressProvince.trim(),
      religion: religion.trim(),
      countryCode: selectedCountry.code,
      countryLabel: `${selectedCountry.lo} (${selectedCountry.en})`,
      submittedAt: nowLabel,
      verifiedAt: '',
      rejectionReason: undefined,
      locked: false,
    };

    onSubmitKyc(kycRecord);
  };

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-16 min-h-[75vh] space-y-5">
      {/* Header + PageNavBar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="ms-logo-box ms-logo-box-sky w-12 h-12 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src={LOGO_KYC_URL}
              alt="ຢືນຢັນຕົວຕົນ KYC"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-sky-950">
              ຢືນຢັນຕົວຕົນ (KYC)
            </h1>
            <p className="text-xs text-slate-500">
              ຢືນຢັນຕົວຕົນເພື່ອຄວາມປອດໄພຂອງບັນຊີ ແລະ ຜູກບັນຊີທະນາຄານຈິງ
            </p>
          </div>
        </div>

        <PageNavBar language={language} onBack={onBack} onGoHome={onGoHome} />
      </div>

      {/* Once Verified, Lock Re-Submission & Self-Edits */}
      {isVerifiedLocked && existingKyc ? (
        <div className="bg-white border-2 border-emerald-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-3.5 pb-4 border-b border-emerald-100">
            <div className="ms-logo-box ms-logo-box-emerald w-14 h-14 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={LOGO_KYC_URL}
                alt="ຢືນຢັນສຳເລັດ KYC"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <h2 className="font-display text-lg font-extrabold text-emerald-900">
                  ຢືນຢັນສຳເລັດ
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                ຢືນຢັນຕົວຕົນເມື່ອ: {existingKyc.verifiedAt}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-semibold">
              ລະບົບໄດ້ລັອກຂໍ້ມູນຢືນຢັນຕົວຕົນ ແລະ ບັນຊີທະນາຄານຂອງທ່ານຮຽບຮ້ອຍແລ້ວ ບໍ່ສາມາດຍື່ນຢືນຢັນຕົວຕົນຊ້ຳ ຫຼື ແກ້ໄຂດ້ວຍຕົນເອງໄດ້ ຫາກຕ້ອງການປ່ຽນແປງຂໍ້ມູນກະລຸນາຕິດຕໍ່ແອັດມິນຜ່ານແຊັດສູນບໍລິການ
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-sky-50/50 border border-sky-100 rounded-2xl p-4">
            <div>
              <span className="text-slate-500">ຊື່-ນາມສະກຸນແທ້:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.fullName}</p>
            </div>
            <div>
              <span className="text-slate-500">ເອກະສານຢືນຢັນຕົວຕົນ:</span>
              <p className="font-bold text-slate-900 mt-0.5 font-mono-tabular">
                {DOC_TYPES.find((d) => d.id === existingKyc.docType)?.label} ·{' '}
                {existingKyc.docNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">ບັນຊີທະນາຄານທີ່ຜູກ (ຖາວອນ):</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {existingKyc.bankName} · {existingKyc.bankAccountName}
              </p>
              <p className="font-mono-tabular text-sky-700 font-bold">
                {existingKyc.bankAccountNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">ສັນຊາດ / ປະເທດ:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.countryLabel}</p>
            </div>
            <div>
              <span className="text-slate-500">ເພດ / ອາຍຸ / ວັນເກີດ:</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {existingKyc.gender === 'male' ? 'ເພດຊາຍ' : 'ເພດຍິງ'} · {existingKyc.age} ປີ ({existingKyc.birthDate})
              </p>
            </div>
            <div>
              <span className="text-slate-500">ທີ່ຢູ່ປັດຈຸບັນ / ສາສະໜາ:</span>
              <p className="font-bold text-slate-900 mt-0.5">
                ບ້ານ {existingKyc.addressVillage}, ເມືອງ {existingKyc.addressDistrict}, ແຂວງ {existingKyc.addressProvince} · {existingKyc.religion}
              </p>
            </div>
          </div>
        </div>
      ) : isPendingReview && existingKyc ? (
        <div className="bg-white border-2 border-amber-300 rounded-3xl p-6 sm:p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-3.5 pb-4 border-b border-amber-100">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <Clock className="w-7 h-7 text-amber-600 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse inline-block" />
                <h2 className="font-display text-lg font-extrabold text-amber-950">
                  {language === 'th'
                    ? 'ส่งคำขอยืนยันตัวตนแล้ว — รอแอดมินตรวจสอบอนุมัติ'
                    : language === 'en'
                    ? 'KYC Submitted — Pending Admin Approval'
                    : language === 'zh'
                    ? '实名认证已提交 — 等待管理员审核'
                    : 'ສົ່ງຄຳຂໍຢືນຢັນຕົວຕົນແລ້ວ — ລໍຖ້າແອັດມິນກວດສອບອະນຸມັດ'}
                </h2>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {language === 'th' ? 'ส่งคำขอเมื่อ:' : 'ສົ່ງຄຳຂໍເມື່ອ:'}{' '}
                {existingKyc.submittedAt || '-'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed font-semibold">
            {language === 'th'
              ? 'คำขอยืนยันตัวตนของคุณถูกส่งไปยังหน้ารายการรออนุมัติของแอดมินเรียบร้อยแล้ว เมื่อแอดมินตรวจสอบและอนุมัติ (หรือแจ้งให้แก้ไข) ระบบจะส่งข้อความเข้ากล่องแจ้งเตือนของคุณทันที'
              : language === 'en'
              ? 'Your identity verification request has been sent to the Admin review queue. You will receive an instant notification once reviewed.'
              : language === 'zh'
              ? '您的实名认证申请已发送至管理员待审核列表，审核结果将第一时间推送到您的消息通知中心。'
              : 'ຄຳຂໍຢືນຢັນຕົວຕົນຂອງທ່ານຖືກສົ່ງໄປຍັງໜ້າລາຍການລໍຖ້າອະນຸມັດຂອງແອັດມິນແລ້ວ ເມື່ອແອັດມິນກວດສອບສຳເລັດ ລະບົບຈະແຈ້ງເຕືອນເຂົ້າກ່ອງແຈ້ງເຕືອນຂອງທ່ານທັນທີ'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-sky-50/50 border border-sky-100 rounded-2xl p-4">
            <div>
              <span className="text-slate-500">ຊື່-ນາມສະກຸນແທ້:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.fullName}</p>
            </div>
            <div>
              <span className="text-slate-500">ເອກະສານຢືນຢັນຕົວຕົນ:</span>
              <p className="font-bold text-slate-900 mt-0.5 font-mono-tabular">
                {DOC_TYPES.find((d) => d.id === existingKyc.docType)?.label} ·{' '}
                {existingKyc.docNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">ບັນຊີທະນາຄານທີ່ຍື່ນຜູກ:</span>
              <p className="font-bold text-slate-900 mt-0.5">
                {existingKyc.bankName} · {existingKyc.bankAccountName}
              </p>
              <p className="font-mono-tabular text-sky-700 font-bold">
                {existingKyc.bankAccountNumber}
              </p>
            </div>
            <div>
              <span className="text-slate-500">ສັນຊາດ / ປະເທດ:</span>
              <p className="font-bold text-slate-900 mt-0.5">{existingKyc.countryLabel}</p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {isRejected && existingKyc && (
            <div className="p-4 sm:p-5 rounded-3xl bg-rose-50 border-2 border-rose-300 space-y-2 shadow-xs">
              <div className="flex items-center gap-2 text-rose-800 font-extrabold text-sm">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                <span>
                  {language === 'th'
                    ? 'คำขอยืนยันตัวตนครั้งก่อนถูกปฏิเสธโดยแอดมิน — กรุณาแก้ไขและส่งใหม่'
                    : language === 'en'
                    ? 'Previous KYC Submission Rejected — Please Revise & Resubmit'
                    : language === 'zh'
                    ? '上次实名认证未通过 — 请修改后重新提交'
                    : 'ຄຳຂໍຢືນຢັນຕົວຕົນຄັ້ງກ່ອນຖືກປະຕິເສດໂດຍແອັດມິນ — ກະລຸນາແກ້ໄຂ ແລະ ສົ່ງໃໝ່'}
                </span>
              </div>
              {existingKyc.rejectionReason && (
                <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-rose-200 text-xs sm:text-sm text-rose-900 font-bold">
                  {language === 'th' ? 'เหตุผลจากแอดมิน: ' : 'ເຫດຜົນຈາກແອັດມິນ: '}
                  {existingKyc.rejectionReason}
                </div>
              )}
              {existingKyc.reviewedAt && (
                <p className="text-[11px] text-rose-600 font-mono-tabular">
                  {existingKyc.reviewedAt}
                </p>
              )}
            </div>
          )}

          {/* Section 1: Real Name + ID Document */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" />
              <span>1. ຂໍ້ມູນຊື່ແທ້ ແລະ ເອກະສານຢືນຢັນຕົວຕົນ</span>
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">
                ຊື່-ນາມສະກຸນແທ້ *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="ປ້ອນຊື່-ນາມສະກຸນແທ້ຕາມເອກະສານທາງການ"
                className="w-full px-3.5 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Dropdown 4 ID choices — once picked, hide other choices */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                ເລືອກເອກະສານຢືນຢັນຕົວຕົນ *
              </label>

              {!docType ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setDocDropdownOpen((o) => !o)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6FBFE] border border-sky-200 rounded-xl flex items-center justify-between text-slate-700 font-semibold hover:border-sky-400"
                  >
                    <span>-- ກົດເລືອກເອກະສານຢືນຢັນຕົວຕົນ (4 ຕົວເລືອກ) --</span>
                    <ChevronDown className="w-4 h-4 text-sky-600" />
                  </button>

                  {docDropdownOpen && (
                    <div className="mt-1.5 bg-white border border-sky-200 rounded-2xl shadow-lg divide-y divide-sky-50 overflow-hidden">
                      {DOC_TYPES.map((dt) => (
                        <button
                          key={dt.id}
                          type="button"
                          onClick={() => {
                            setDocType(dt.id);
                            setDocDropdownOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-sky-50 hover:text-sky-800 transition-colors"
                        >
                          {dt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3 p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-950">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>
                        ເອກະສານທີ່ເລືອກ: {DOC_TYPES.find((d) => d.id === docType)?.label}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDocType('');
                        setDocNumber('');
                      }}
                      className="text-[11px] font-semibold text-sky-700 hover:underline"
                    >
                      ປ່ຽນເອກະສານ
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      ເລກທີ{DOC_TYPES.find((d) => d.id === docType)?.label} (ຮອງຮັບຕົວອັກສອນ ຕົວເລກ ແລະ ສັນຍາລັກ) *
                    </label>
                    <input
                      type="text"
                      required
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="ເຊັ່ນ P1234567 / 01-23456789"
                      className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Selfie with Document (Live Camera ONLY — Gallery Upload Disabled) */}
            <div className="space-y-2 pt-2 border-t border-sky-100">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-cyan-600" />
                <span>
                  ຮູບຖ່າຍຢືນຢັນຕົວຕົນຄູ່ກັບເອກະສານ (ເປີດກ້ອງຖ່າຍສົດເທົ່ານັ້ນ — ຫ້າມອັບໂຫຼດຈາກອັນລະບັ້ມ) *
                </span>
              </label>

              <input
                ref={docCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleDocSelfieUpload}
                className="hidden"
              />

              {docSelfiePhotoUrl ? (
                <div className="relative rounded-2xl border-2 border-emerald-400 bg-slate-50 p-2">
                  <img
                    src={docSelfiePhotoUrl}
                    alt="Document Selfie"
                    className="w-full max-h-56 object-contain rounded-xl bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setDocSelfiePhotoUrl('');
                      setShowDocCameraModal(true);
                    }}
                    className="mt-2 w-full py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ເປີດກ້ອງຖ່າຍຮູບເອກະສານໃໝ່</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowDocCameraModal(true)}
                  className="w-full py-4 px-4 rounded-xl border-2 border-dashed border-cyan-400 bg-cyan-50/50 hover:bg-cyan-50 text-xs sm:text-sm font-bold text-cyan-900 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Camera className="w-4 h-4 text-cyan-600" />
                  <span>ເປີດກ້ອງຖ່າຍພາບຄູ່ກັບເອກະສານ (ກ້ອງສົດເທົ່ານັ້ນ)</span>
                </button>
              )}
            </div>

            {/* Live Face Scan ONLY — Strictly NO gallery file upload! */}
            <div className="space-y-2.5 pt-2 border-t border-sky-100">
              <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ScanFace className="w-4 h-4 text-indigo-600" />
                <span>ສະແກນໃບໜ້າແບບສົດ (ເປີດກ້ອງເທົ່ານັ້ນ — ຫ້າມເລືອກຮູບຈາກອັນລະບັ້ມ) *</span>
              </label>

              {liveFacePhotoUrl ? (
                <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50/40 p-3 space-y-2">
                  <img
                    src={liveFacePhotoUrl}
                    alt="Live Face Scan"
                    className="w-48 h-48 mx-auto object-cover rounded-2xl border border-emerald-200"
                  />
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>ສະແກນໃບໜ້າສົດສຳເລັດ</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setLiveFacePhotoUrl('');
                      void startLiveFaceCamera();
                    }}
                    className="w-full py-2 text-xs font-semibold text-sky-800 bg-white border border-sky-200 rounded-xl hover:bg-sky-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>ສະແກນໃບໜ້າໃໝ່ອີກຄັ້ງ</span>
                  </button>
                </div>
              ) : cameraActive ? (
                <div className="rounded-2xl border-2 border-sky-400 bg-slate-950 p-3 space-y-3 text-center">
                  <div className="relative mx-auto w-60 h-60 rounded-full overflow-hidden border-4 border-cyan-400 shadow-lg">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                  </div>
                  <p className="text-xs text-cyan-200 font-medium">
                    ກະລຸນາວາງໃບໜ້າໃຫ້ຢູ່ເຄິ່ງກາງກອບ ແລ້ວກົດຖ່າຍສະແກນສົດ
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-semibold"
                    >
                      ຍົກເລີກ
                    </button>
                    <button
                      type="button"
                      onClick={captureLiveFace}
                      className="px-5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" />
                      <span>ຈັບພາບໃບໜ້າສົດ</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => void startLiveFaceCamera()}
                    className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs"
                  >
                    <ScanFace className="w-5 h-5" />
                    <span>ເປີດກ້ອງສະແກນໃບໜ້າແບບສົດ</span>
                  </button>
                  {cameraError && (
                    <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      {cameraError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Bind Real Bank Account (Replaces old profile bank & locks forever) */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="space-y-1.5">
              <h2 className="text-sm font-bold text-sky-950">
                2. ຜູກບັນຊີທະນາຄານຈິງ
              </h2>
              <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>ເມື່ອຜູກແລ້ວຈະບໍ່ສາມາດປ່ຽນແປງໄດ້</span>
              </div>
            </div>

            {!selectedBank ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  ເລືອກທະນາຄານຫຼັກ (ເລືອກແລ້ວຈະຊ່ອນທະນາຄານອື່ນທັນທີ):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CUSTOMER_BANK_OPTIONS.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      onClick={() => {
                        setSelectedBankId(bank.id);
                        setBankConfirmed(false);
                      }}
                      className="p-3 rounded-2xl border-2 border-sky-100 hover:border-sky-400 bg-white hover:bg-sky-50/50 flex items-center gap-3 text-left transition-all"
                    >
                      <BankLogo bankId={bank.id} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{bank.shortName}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {bank.fullName[language]}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4 rounded-2xl bg-sky-50/60 border border-sky-200">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BankLogo bankId={selectedBank.id} className="w-10 h-10 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-sky-950 truncate">
                        {selectedBank.fullName[language]}
                      </p>
                      <p className="text-[11px] text-slate-500">{selectedBank.shortName}</p>
                    </div>
                  </div>
                  {!bankConfirmed && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBankId('');
                        setBankConfirmed(false);
                      }}
                      className="text-[11px] font-semibold text-sky-700 hover:underline shrink-0"
                    >
                      ປ່ຽນທະນາຄານ
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    ຊື່ບັນຊີ (ປ້ອນໄດ້ສະເພາະຕົວອັກສອນເທົ່ານັ້ນ ຫ້າມມີຕົວເລກ) *
                  </label>
                  <input
                    type="text"
                    disabled={bankConfirmed}
                    value={bankAccountName}
                    onChange={(e) => {
                      setBankAccountName(e.target.value);
                      setBankConfirmed(false);
                    }}
                    placeholder="ເຊັ່ນ BOUNMEE XAYYAVONG MR"
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border-2 rounded-xl focus:outline-none ${
                      hasDigitsInBankName
                        ? 'border-rose-500 text-rose-900'
                        : 'border-sky-200 focus:border-sky-500'
                    }`}
                  />
                  {hasDigitsInBankName && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      ຊື່ບັນຊີຫ້າມມີຕົວເລກ ປ້ອນໄດ້ສະເພາະຕົວອັກສອນເທົ່ານັ້ນ
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    ເລກບັນຊີ (ປ້ອນໄດ້ສະເພາະຕົວເລກເທົ່ານັ້ນ) *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={bankConfirmed}
                    value={bankAccountNumber}
                    onChange={(e) => {
                      setBankAccountNumber(e.target.value);
                      setBankConfirmed(false);
                    }}
                    placeholder="ເຊັ່ນ 0191213197000"
                    className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border-2 rounded-xl focus:outline-none ${
                      hasNonDigitsInBankNum
                        ? 'border-rose-500 text-rose-900'
                        : 'border-sky-200 focus:border-sky-500'
                    }`}
                  />
                  {hasNonDigitsInBankNum && (
                    <p className="text-[11px] font-semibold text-rose-600 mt-1">
                      ເລກບັນຊີຕ້ອງເປັນຕົວເລກເທົ່ານັ້ນ (ຫ້າມມີຕົວອັກສອນ ຫຼື ສັນຍາລັກ)
                    </p>
                  )}
                </div>

                {!bankConfirmed ? (
                  <button
                    type="button"
                    disabled={!isBankNameValid || !isBankNumValid}
                    onClick={() => setBankConfirmed(true)}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>ຢືນຢັນບັນຊີທະນາຄານນີ້</span>
                  </button>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs font-bold text-emerald-800">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>ຢືນຢັນຂໍ້ມູນບັນຊີທະນາຄານຮຽບຮ້ອຍ</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setBankConfirmed(false)}
                      className="text-[11px] underline text-slate-600"
                    >
                      ແກ້ໄຂກ່ອນສົ່ງ
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 3: Personal Info + World Country Multilingual Search */}
          <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600" />
              <span>3. ຂໍ້ມູນສ່ວນຕົວ ແລະ ສັນຊາດ/ປະເທດ</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ວັນເດືອນປີເກີດ *
                </label>
                <input
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ເພດ *
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGender('male')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      gender === 'male'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    ເພດຊາຍ
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender('female')}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                      gender === 'female'
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                    }`}
                  >
                    ເພດຍິງ
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ອາຍຸ (ປີ) *
                </label>
                <input
                  type="number"
                  min={12}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="ເຊັ່ນ 25"
                  className="w-full px-3 py-2.5 text-sm font-mono-tabular border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ບ້ານ *
                </label>
                <input
                  type="text"
                  required
                  value={addressVillage}
                  onChange={(e) => setAddressVillage(e.target.value)}
                  placeholder="ຊື່ບ້ານ"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ເມືອງ *
                </label>
                <input
                  type="text"
                  required
                  value={addressDistrict}
                  onChange={(e) => setAddressDistrict(e.target.value)}
                  placeholder="ຊື່ເມືອງ"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  ແຂວງ *
                </label>
                <input
                  type="text"
                  required
                  value={addressProvince}
                  onChange={(e) => setAddressProvince(e.target.value)}
                  placeholder="ຊື່ແຂວງ"
                  className="w-full px-3 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                ສາສະໜາ *
              </label>
              <input
                type="text"
                required
                value={religion}
                onChange={(e) => setReligion(e.target.value)}
                placeholder="ເຊັ່ນ ພຸດ, ຄຣິດ, ອິດສະລາມ"
                className="w-full px-3.5 py-2.5 text-sm border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Multilingual Country Search (Lao, Thai, English, Chinese) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                ສັນຊາດ / ປະເທດ (ຄົ້ນຫາໄດ້ທັງພາສາລາວ ໄທ ອັງກິດ ຈີນ — ຕ້ອງກົດເລືອກຈາກລາຍການ) *
              </label>

              {selectedCountry ? (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {selectedCountry.lo} · {selectedCountry.en} ({selectedCountry.zh})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCountry(null);
                      setCountryQuery('');
                    }}
                    className="text-xs font-semibold text-sky-700 hover:underline shrink-0"
                  >
                    ປ່ຽນ
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={countryQuery}
                    onChange={(e) => setCountryQuery(e.target.value)}
                    placeholder="ພິມຊື່ປະເທດ ເຊັ່ນ ລາວ, ໄທ, Laos, Thailand, 老挝, 中国..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F6FBFE] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
                  />
                  <div className="max-h-48 overflow-y-auto bg-white border border-sky-200 rounded-2xl divide-y divide-sky-50 shadow-xs">
                    {countryResults.length === 0 ? (
                      <p className="p-3 text-xs text-slate-500 text-center">
                        ບໍ່ພົບປະເທດທີ່ກົງກັບຄຳຄົ້ນຫາ ກະລຸນາລອງພິມໃໝ່ອີກຄັ້ງ
                      </p>
                    ) : (
                      countryResults.map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => {
                            setSelectedCountry(c);
                            setCountryQuery(c.lo);
                          }}
                          className="w-full px-3.5 py-2.5 text-left text-xs hover:bg-sky-50 flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="font-bold text-slate-900">
                            {c.lo}
                          </span>
                          <span className="text-slate-500">
                            {c.en} · {c.zh}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-bold text-rose-700 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 via-cyan-500 to-teal-500 hover:from-sky-700 hover:to-teal-600 text-white text-sm sm:text-base font-extrabold shadow-md transition-all"
          >
            ສົ່ງຂໍ້ມູນຢືນຢັນຕົວຕົນ (KYC)
          </button>
        </form>
      )}

      <LiveCameraCaptureModal
        isOpen={showDocCameraModal}
        title="ຖ່າຍຮູບຢືນຢັນຕົວຕົນຄູ່ກັບເອກະສານ"
        instructionText="ກະລຸນາຖືເອກະສານຢືນຢັນຕົວຕົນໃຫ້ເຫັນຊັດເຈນພ້ອມໃບໜ້າ ແລ້ວກົດຖ່າຍຮູບສົດ (ປິດການອັບໂຫຼດຈາກອັນລະບັ້ມ)"
        guideType="card"
        initialFacingMode="user"
        allowCameraSwitch
        allowFileUpload={false}
        onCapture={(dataUrl) => {
          setDocSelfiePhotoUrl(dataUrl);
          setErrorMsg(null);
          setShowDocCameraModal(false);
        }}
        onClose={() => setShowDocCameraModal(false)}
      />
    </section>
  );
};
