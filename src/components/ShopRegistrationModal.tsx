import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  FileCheck2,
  Gamepad2,
  ImagePlus,
  Landmark,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  Upload,
  User,
  X,
  XCircle,
} from 'lucide-react';
import {
  CustomerBankId,
  CustomerProfile,
  KycDocumentType,
  ShopApplicationRecord,
  ShopType,
} from '../types/shop';
import { LAO_PROVINCE_DISTRICTS } from '../data/laoShipping';
import { BankLogo, CUSTOMER_BANK_OPTIONS } from './BankLogos';
import { LiveCameraCaptureModal } from './LiveCameraCaptureModal';
import {
  processLogoFileToTransparentDataUrl,
  processStoreBannerFileToDataUrl,
  STORE_BANNER_GUIDE_TH,
} from '../utils/safeImage';
import { SubmitShopApplicationPayload } from '../services/accountSyncService';

const DOC_TYPE_OPTIONS: Array<{ id: KycDocumentType; label: string }> = [
  { id: 'id_card', label: 'ບັດປະຈຳຕົວ' },
  { id: 'passport', label: 'ໜັງສືຜ່ານແດນ (Passport)' },
  { id: 'family_book', label: 'ສຳມະໂນຄົວ' },
  { id: 'driver_license', label: 'ໃບຂັບຂີ່' },
];

const PROFANITY_LIST = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'ควย',
  'เหี้ย',
  'สัส',
  'เย็ด',
  'ມຶງ',
  'ກູ',
  'ສັດ',
  'ຫີ',
  'ຄວຍ',
  'ສີ້',
];

const BLOCKED_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'test.com',
  'test.local',
  'localhost',
  'invalid.com',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'fake.com',
  'asdf.com',
]);

export function validateShopEmail(rawEmail: string): {
  status: 'empty' | 'valid' | 'invalid';
  message?: string;
} {
  const email = rawEmail.trim().toLowerCase();
  if (!email) return { status: 'empty' };
  const emailRegex = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,12}$/i;
  if (!emailRegex.test(email)) {
    return {
      status: 'invalid',
      message: 'ອີເມວນີ້ບໍ່ສາມາດໃຊ້ງານໄດ້ ກະລຸນາກວດສອບຮູບແບບອີເມວໃຫ້ຖືກຕ້ອງ',
    };
  }
  const [localPart, domainPart] = email.split('@');
  if (
    !localPart ||
    localPart.length < 2 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !domainPart ||
    domainPart.startsWith('-') ||
    domainPart.endsWith('-') ||
    domainPart.includes('..') ||
    BLOCKED_EMAIL_DOMAINS.has(domainPart)
  ) {
    return {
      status: 'invalid',
      message: 'ອີເມວນີ້ບໍ່ສາມາດໃຊ້ງານໄດ້ ກະລຸນາໃຊ້ອີເມວຈິງທີ່ສາມາດຕິດຕໍ່ໄດ້ (ເຊັ່ນ @gmail.com)',
    };
  }
  const domainLabels = domainPart.split('.');
  const tld = domainLabels[domainLabels.length - 1];
  if (!tld || tld.length < 2 || domainLabels.some((lbl) => !lbl.length)) {
    return {
      status: 'invalid',
      message: 'ໂດເມນອີເມວບໍ່ຖືກຕ້ອງ ບໍ່ສາມາດໃຊ້ງານໄດ້',
    };
  }
  return { status: 'valid' };
}

function containsProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return PROFANITY_LIST.some((bad) => lower.includes(bad));
}

type CameraCaptureStep =
  | null
  | 'doc_front'
  | 'doc_back'
  | 'doc_selfie'
  | 'owner_face';

interface ShopRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCustomer: CustomerProfile | null;
  existingApplication?: ShopApplicationRecord | null;
  onRequireLogin: () => void;
  onSubmitApplication: (
    payload: SubmitShopApplicationPayload
  ) => Promise<ShopApplicationRecord>;
}

export const ShopRegistrationModal: React.FC<ShopRegistrationModalProps> = ({
  isOpen,
  onClose,
  currentCustomer,
  existingApplication,
  onRequireLogin,
  onSubmitApplication,
}) => {
  const logoFileInputRef = useRef<HTMLInputElement | null>(null);
  const bannerFileInputRef = useRef<HTMLInputElement | null>(null);

  const [shopType, setShopType] = useState<ShopType>('general');
  const [storeName, setStoreName] = useState('');
  const [ownerFullName, setOwnerFullName] = useState('');
  const [productCategoryText, setProductCategoryText] = useState('');
  const [phone, setPhone] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');

  // Cascading Location: Province -> District -> Village + Confirm Button
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [village, setVillage] = useState('');
  const [locationConfirmed, setLocationConfirmed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Documents (Live camera OR flexible device file upload)
  const [docType, setDocType] = useState<KycDocumentType>('id_card');
  const [docNumber, setDocNumber] = useState('');
  const [docFrontImageUrl, setDocFrontImageUrl] = useState('');
  const [docBackImageUrl, setDocBackImageUrl] = useState('');
  const [docSelfieImageUrl, setDocSelfieImageUrl] = useState('');
  const [ownerFaceImageUrl, setOwnerFaceImageUrl] = useState('');

  // Bank Account
  const [bankId, setBankId] = useState<CustomerBankId>('bcel_one');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');

  // Email
  const [email, setEmail] = useState('');

  // Camera & Multi-step modals
  const [cameraStep, setCameraStep] = useState<CameraCaptureStep>(null);
  const [modalStep, setModalStep] = useState<'form' | 'summary' | 'agreement' | 'done'>(
    'form'
  );
  const [acceptedAgreement, setAcceptedAgreement] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hydrate existing application or customer defaults when opening
  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setModalStep('form');
    setAcceptedAgreement(false);

    if (existingApplication) {
      setShopType(existingApplication.shopType === 'game_topup' ? 'game_topup' : 'general');
      setStoreName(existingApplication.storeName || '');
      setOwnerFullName(existingApplication.ownerFullName || '');
      setProductCategoryText(existingApplication.productCategoryText || '');
      setPhone(existingApplication.phone || '');
      setLogoUrl(existingApplication.logoUrl || '');
      setBannerUrl(existingApplication.bannerUrl || '');
      setProvince(existingApplication.province || '');
      setDistrict(existingApplication.district || '');
      setVillage(existingApplication.village || '');
      setLocationConfirmed(
        Boolean(
          existingApplication.province &&
            existingApplication.district &&
            existingApplication.village
        )
      );
      setDocType(existingApplication.docType || 'id_card');
      setDocNumber(existingApplication.docNumber || '');
      setDocFrontImageUrl(existingApplication.docFrontImageUrl || '');
      setDocBackImageUrl(existingApplication.docBackImageUrl || '');
      setDocSelfieImageUrl(existingApplication.docSelfieImageUrl || '');
      setOwnerFaceImageUrl(existingApplication.ownerFaceImageUrl || '');
      setBankId(existingApplication.bankId || 'bcel_one');
      setBankAccountName(existingApplication.bankAccountName || '');
      setBankAccountNumber(existingApplication.bankAccountNumber || '');
      setEmail(existingApplication.email || '');
    } else if (currentCustomer) {
      setShopType('general');
      setBannerUrl('');
      setOwnerFullName(currentCustomer.fullName || '');
      setPhone(currentCustomer.phone || '');
      setBankAccountName('');
    }
  }, [isOpen, existingApplication, currentCustomer]);

  const districtsForProvince = useMemo(() => {
    const entry = LAO_PROVINCE_DISTRICTS.find((p) => p.province === province);
    return entry ? entry.districts : [];
  }, [province]);

  const emailCheck = useMemo(() => validateShopEmail(email), [email]);

  const rejectedMap = useMemo(() => {
    const map = new Map<string, string>();
    if (existingApplication?.status === 'rejected' && existingApplication.rejectedFields) {
      for (const item of existingApplication.rejectedFields) {
        map.set(item.fieldKey, item.reason);
      }
    }
    return map;
  }, [existingApplication]);

  const sectionTypeRef = useRef<HTMLDivElement | null>(null);
  const sectionInfoRef = useRef<HTMLDivElement | null>(null);
  const sectionLocationRef = useRef<HTMLDivElement | null>(null);
  const sectionDocsRef = useRef<HTMLDivElement | null>(null);
  const sectionBankRef = useRef<HTMLDivElement | null>(null);

  const [previewCodeDigits] = useState<string>(() =>
    String(Math.floor(1000 + Math.random() * 9000))
  );

  const liveShopCode = useMemo(() => {
    if (existingApplication?.approvedShopCode) {
      return existingApplication.approvedShopCode;
    }
    return shopType === 'game_topup'
      ? `GAMESHOP-${previewCodeDigits}`
      : `SHOP-${previewCodeDigits}`;
  }, [existingApplication?.approvedShopCode, shopType, previewCodeDigits]);

  const registrationProgress = useMemo(() => {
    const hasStoreName =
      storeName.trim().length > 0 && !containsProfanity(storeName);
    const hasOwnerName = ownerFullName.trim().length > 0;
    const hasPhone = phone.replace(/\D/g, '').length >= 6;
    const hasCategory = productCategoryText.trim().length > 0;
    const hasLogo = Boolean(logoUrl);
    const hasBanner = Boolean(bannerUrl);
    const hasProvince = Boolean(province.trim());
    const hasDistrict = Boolean(district.trim());
    const hasVillage = Boolean(village.trim());
    const hasDocNumber = docNumber.trim().length > 0;
    const hasDocFront = Boolean(docFrontImageUrl);
    const hasDocBack = Boolean(docBackImageUrl);
    const hasDocSelfie = Boolean(docSelfieImageUrl);
    const hasOwnerFace = Boolean(ownerFaceImageUrl);
    const hasBankName = bankAccountName.trim().length > 0;
    const hasBankNumber = bankAccountNumber.replace(/\D/g, '').length >= 4;
    const hasValidEmail = emailCheck.status === 'valid';

    // Weighted progress across all 5 sections (total = 100%)
    let score = 0;
    // 0. Shop type selected (8%)
    score += 8;
    // 1. Store & owner basic info (42%)
    if (hasStoreName) score += 12;
    if (hasOwnerName) score += 8;
    if (hasPhone) score += 8;
    if (hasCategory) score += 6;
    if (shopType === 'game_topup') {
      if (hasLogo) score += 4;
      if (hasBanner) score += 4;
    } else if (hasLogo) {
      score += 8;
    }
    // 2. Location (22%)
    if (hasProvince) score += 7;
    if (hasDistrict) score += 7;
    if (hasVillage) score += locationConfirmed ? 8 : 6;
    // 3. Identity documents (12%)
    let docScore = 0;
    if (hasDocNumber) docScore += 3;
    if (hasDocFront) docScore += 4;
    if ((docType === 'id_card' && hasDocBack) || hasDocSelfie) docScore += 3;
    if (hasOwnerFace) docScore += 2;
    score += Math.min(12, docScore);
    // 4. Bank & Email (16%)
    if (hasBankName) score += 5;
    if (hasBankNumber) score += 5;
    if (hasValidEmail) score += 6;

    const formPercent = Math.min(100, Math.max(0, Math.round(score)));
    const isApproved = existingApplication?.status === 'approved';
    const percent =
      isApproved || modalStep === 'done'
        ? 100
        : modalStep === 'agreement'
        ? acceptedAgreement
          ? 100
          : Math.max(formPercent, 95)
        : modalStep === 'summary'
        ? Math.max(formPercent, 90)
        : formPercent;

    const sections = [
      {
        id: 'type' as const,
        step: 1,
        label: 'ປະເພດຮ້ານ',
        done: true,
        partial: true,
      },
      {
        id: 'info' as const,
        step: 2,
        label: 'ຂໍ້ມູນຮ້ານ',
        done: hasStoreName && hasOwnerName && hasPhone,
        partial:
          hasStoreName || hasOwnerName || hasPhone || hasCategory || hasLogo,
      },
      {
        id: 'location' as const,
        step: 3,
        label: 'ທີ່ຕັ້ງ',
        done: hasProvince && hasDistrict && hasVillage,
        partial: hasProvince || hasDistrict || hasVillage,
      },
      {
        id: 'docs' as const,
        step: 4,
        label: 'ເອກະສານ',
        done: hasDocFront && (hasDocSelfie || hasOwnerFace || hasDocBack),
        partial:
          hasDocNumber ||
          hasDocFront ||
          hasDocBack ||
          hasDocSelfie ||
          hasOwnerFace,
      },
      {
        id: 'bank' as const,
        step: 5,
        label: 'ບັນຊີ & ອີເມວ',
        done: hasBankName && hasBankNumber && hasValidEmail,
        partial: hasBankName || hasBankNumber || hasValidEmail,
      },
    ];

    return { percent, sections };
  }, [
    shopType,
    storeName,
    ownerFullName,
    phone,
    productCategoryText,
    logoUrl,
    bannerUrl,
    province,
    district,
    village,
    locationConfirmed,
    docType,
    docNumber,
    docFrontImageUrl,
    docBackImageUrl,
    docSelfieImageUrl,
    ownerFaceImageUrl,
    bankAccountName,
    bankAccountNumber,
    emailCheck.status,
    existingApplication?.status,
    modalStep,
    acceptedAgreement,
  ]);

  const scrollToSection = (
    sectionId: 'type' | 'info' | 'location' | 'docs' | 'bank'
  ) => {
    const map = {
      type: sectionTypeRef,
      info: sectionInfoRef,
      location: sectionLocationRef,
      docs: sectionDocsRef,
      bank: sectionBankRef,
    };
    map[sectionId].current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  if (!isOpen) return null;

  const selectedBank =
    CUSTOMER_BANK_OPTIONS.find((b) => b.id === bankId) || CUSTOMER_BANK_OPTIONS[0];

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    try {
      const transparentLogo = await processLogoFileToTransparentDataUrl(file, 420);
      setLogoUrl(transparentLogo);
    } catch {
      setFormError('ບໍ່ສາມາດອັບໂຫຼດໂລໂກ້ຮ້ານໄດ້ ກະລຸນາເລືອກໄຟລ໌ຮູບພາບອື່ນ');
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    try {
      const processed = await processStoreBannerFileToDataUrl(file);
      setBannerUrl(processed.dataUrl);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດອັບໂຫຼດແບນເນີຮ້ານໄດ້ ກະລຸນາໃຊ້ຮູບຄວາມລະອຽດຢ່າງໜ້ອຍ 1700 × 400 px'
      );
    }
  };

  const handleCameraCaptured = (dataUrl: string) => {
    if (cameraStep === 'doc_front') {
      setDocFrontImageUrl(dataUrl);
      if (docType === 'id_card') {
        setCameraStep('doc_back');
        return;
      }
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'doc_back') {
      setDocBackImageUrl(dataUrl);
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'doc_selfie') {
      setDocSelfieImageUrl(dataUrl);
      setCameraStep(null);
      return;
    }
    if (cameraStep === 'owner_face') {
      setOwnerFaceImageUrl(dataUrl);
      setCameraStep(null);
    }
  };

  const validateBeforeSummary = (): { firstError: string | null; errors: Record<string, string> } => {
    const errors: Record<string, string> = {};
    if (!storeName.trim()) {
      errors.storeName = 'ກະລຸນາປ້ອນຊື່ຮ້ານຄ້າ';
    } else if (containsProfanity(storeName)) {
      errors.storeName = 'ຊື່ຮ້ານມີຄຳຫຍາບຄາຍ ກະລຸນາປ່ຽນຊື່ຮ້ານໃໝ່';
    }
    if (!ownerFullName.trim()) {
      errors.ownerFullName = 'ກະລຸນາປ້ອນຊື່ ແລະ ນາມສະກຸນເຈົ້າຂອງຮ້ານ';
    }
    if (phone.replace(/\D/g, '').length < 6) {
      errors.phone = 'ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (ຢ່າງໜ້ອຍ 6 ຕົວເລກ)';
    }
    if (!province.trim()) {
      errors.province = 'ກະລຸນາເລືອກແຂວງທີ່ຕັ້ງຮ້ານ';
    }
    if (!district.trim()) {
      errors.district = 'ກະລຸນາເລືອກເມືອງທີ່ຕັ້ງຮ້ານ';
    }
    if (province && district && !village.trim()) {
      errors.village = 'ກະລຸນາປ້ອນຊື່ບ້ານທີ່ຕັ້ງຮ້ານ';
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ ກະລຸນາກວດສອບຄືນ';
    }
    const keys = Object.keys(errors);
    return {
      firstError: keys.length > 0 ? 'ກະລຸນາກວດສອບ ແລະ ປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນໃນຊ່ອງທີ່ຂຶ້ນຂອບສີແດງ' : null,
      errors,
    };
  };

  const handleProceedToSummary = (e: React.FormEvent) => {
    e.preventDefault();
    const { firstError, errors } = validateBeforeSummary();
    setFieldErrors(errors);
    if (firstError) {
      setFormError(firstError);
      return;
    }
    setFormError(null);
    setModalStep('summary');
  };

  const handleFinalSubmit = async () => {
    if (!acceptedAgreement) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      await onSubmitApplication({
        applicationId:
          existingApplication && existingApplication.status !== 'approved'
            ? existingApplication.id
            : undefined,
        shopType,
        storeName: storeName.trim(),
        ownerFullName: ownerFullName.trim(),
        productCategoryText:
          productCategoryText.trim() ||
          (shopType === 'game_topup' ? 'ເຕີມເກມ & ແພັກເກັດເກມ' : 'ສິນຄ້າທົ່ວໄປ'),
        phone: phone.trim(),
        logoUrl: logoUrl || undefined,
        bannerUrl: bannerUrl || undefined,
        province,
        district,
        village: village.trim(),
        docType,
        docNumber: docNumber.trim(),
        docFrontImageUrl,
        docBackImageUrl: docBackImageUrl || undefined,
        docSelfieImageUrl,
        ownerFaceImageUrl,
        bankId,
        bankName: selectedBank.shortName,
        bankAccountName: bankAccountName.trim(),
        bankAccountNumber: bankAccountNumber.replace(/\D/g, ''),
        email: email.trim().toLowerCase(),
      });
      setModalStep('done');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າໄດ້ ກະລຸນາລອງໃໝ່'
      );
      setModalStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderFieldRejection = (fieldKey: string) => {
    const reason = rejectedMap.get(fieldKey);
    if (!reason) return null;
    return (
      <p className="mt-1 px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-300 text-[11px] font-bold text-rose-700 flex items-start gap-1.5">
        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>ຈຸດທີ່ແອັດມິນແຈ້ງໃຫ້ແກ້ໄຂ: {reason}</span>
      </p>
    );
  };

  // Camera modal config based on active step
  const cameraConfig = (() => {
    if (cameraStep === 'doc_front') {
      return {
        title:
          docType === 'id_card'
            ? 'ຖ່າຍຮູບດ້ານໜ້າບັດປະຈຳຕົວ'
            : 'ຖ່າຍຮູບເອກະສານປະຈຳຕົວ',
        instruction:
          docType === 'id_card'
            ? 'ກະລຸນາຖ່າຍດ້ານໜ້າບັດປະຈຳຕົວ'
            : 'ກະລຸນາຖ່າຍຮູບໃຫ້ຊັດເຈນ ແລະ ຢູ່ໃນກອບທີ່ກຳນົດ',
        guideType: 'card' as const,
        initialFacingMode: 'environment' as const,
        allowCameraSwitch: true,
      };
    }
    if (cameraStep === 'doc_back') {
      return {
        title: 'ຖ່າຍຮູບດ້ານຫຼັງບັດປະຈຳຕົວ',
        instruction: 'ກະລຸນາຖ່າຍດ້ານຫຼັງບັດປະຈຳຕົວ',
        guideType: 'card' as const,
        initialFacingMode: 'environment' as const,
        allowCameraSwitch: true,
      };
    }
    if (cameraStep === 'doc_selfie') {
      return {
        title: 'ຖ່າຍຮູບຄູ່ກັບເອກະສານ (ກ້ອງໜ້າ)',
        instruction: 'ກະລຸນາຖ່າຍຮູບຄູ່ກັບເອກະສານຂອງຕົນເອງ ໃຫ້ພາບຊັດເຈນ',
        guideType: 'proof' as const,
        initialFacingMode: 'user' as const,
        allowCameraSwitch: false,
      };
    }
    return {
      title: 'ຖ່າຍຮູບເຈົ້າຂອງຮ້ານ (ກ້ອງໜ້າ)',
      instruction:
        'ກະລຸນາຖ່າຍໃບໜ້າໃຫ້ຢູ່ໃນກອບ ຫ້າມຢູ່ບ່ອນມືດ ຫ້າມໃສ່ຜ້າປິດປາກ ຫຼື ແວ່ນຕາ',
      guideType: 'face' as const,
      initialFacingMode: 'user' as const,
      allowCameraSwitch: false,
    };
  })();

  const isAlreadyApproved = existingApplication?.status === 'approved';
  const isPending = existingApplication?.status === 'pending';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C4A6E]/65 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-label="ສະໝັກຮ້ານຄ້າ"
      >
        <div className="w-full max-w-3xl bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-1.75rem)] sm:max-h-[92dvh] flex flex-col my-auto">
          {/* Header — Lao Modern UI with Live Auto Shop Code & Real-Time Progress Bar */}
          <div className="px-5 pt-4 pb-3.5 bg-gradient-to-r from-[#0284C7] via-[#1B6BE6] to-[#2563EB] text-white shrink-0">
            <div className="flex items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-full bg-white text-[#0A2540] shadow-[0_4px_14px_rgba(0,0,0,0.18)] flex items-center justify-center shrink-0">
                  {shopType === 'game_topup' ? (
                    <Gamepad2 className="w-5 h-5 text-indigo-700" />
                  ) : (
                    <Store className="w-5 h-5 text-[#0A2540]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                      ສະໝັກຮ້ານຄ້າ (ຮ້ານຄ້າທົ່ວໄປ / ຮ້ານເຕີມເກມ)
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-[11px] font-extrabold font-mono-tabular text-white shadow-xs shrink-0">
                      <span className="w-2 h-2 rounded-full bg-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.95)]" />
                      <span>{liveShopCode}</span>
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-sky-100/95 mt-0.5 truncate">
                    ເລືອກປະເພດຮ້ານຄ້າ • ລະບົບອອກລະຫັດຮ້ານອັດຕະໂນມັດ ແລະ ແຈ້ງເຕືອນທັນທີ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 border border-white/25 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="ປິດໜ້າຕ່າງ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Progress Bar & Percentage */}
            {currentCustomer && (
              <div className="mt-3.5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className="flex-1 h-2 rounded-full bg-[#0A2540]/30 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={registrationProgress.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="ຄວາມຄືບໜ້າການປ້ອນຂໍ້ມູນ"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${Math.max(4, registrationProgress.percent)}%`,
                        background:
                          registrationProgress.percent >= 100
                            ? 'linear-gradient(90deg, #34D399 0%, #6EE7B7 50%, #A7F3D0 100%)'
                            : 'linear-gradient(90deg, #5EEAD4 0%, #99F6E4 48%, #FDE68A 100%)',
                        boxShadow: '0 0 10px rgba(153, 246, 228, 0.55)',
                      }}
                    />
                  </div>
                  <span className="text-[11px] sm:text-xs font-extrabold font-mono-tabular text-white whitespace-nowrap shrink-0">
                    ຄວາມຄືບໜ້າ {registrationProgress.percent}%
                  </span>
                </div>

                {/* Clickable Section Progress Checklist */}
                {!isAlreadyApproved && modalStep === 'form' && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {registrationProgress.sections.map((sec) => (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 border transition-all cursor-pointer ${
                          sec.done
                            ? 'bg-emerald-400/25 border-emerald-200/60 text-white hover:bg-emerald-400/35'
                            : sec.partial
                            ? 'bg-white/20 border-amber-200/60 text-white hover:bg-white/30'
                            : 'bg-white/10 border-white/20 text-sky-100 hover:bg-white/20'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full inline-flex items-center justify-center text-[10px] font-extrabold shrink-0 ${
                            sec.done
                              ? 'bg-emerald-300 text-[#064E3B]'
                              : sec.partial
                              ? 'bg-amber-200 text-[#78350F]'
                              : 'bg-white/20 text-white'
                          }`}
                        >
                          {sec.done ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : sec.step}
                        </span>
                        <span>{sec.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
            {!currentCustomer ? (
              <div className="p-6 rounded-2xl bg-sky-50 border border-sky-200 text-center space-y-3">
                <p className="text-sm font-bold text-slate-900">
                  ກະລຸນາເຂົ້າສູ່ລະບົບບັນຊີລູກຄ້າກ່ອນສະໝັກຮ້ານຄ້າ
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequireLogin();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                >
                  ເຂົ້າສູ່ລະບົບ / ລົງທະບຽນ
                </button>
              </div>
            ) : isAlreadyApproved && existingApplication ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-4 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white mx-auto flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-extrabold text-emerald-950">
                    ຮ້ານຄ້າຂອງທ່ານໄດ້ຮັບການອະນຸມັດແລ້ວ!
                  </h3>
                  <p className="text-xs sm:text-sm text-emerald-800">
                    ຮ້ານ: <strong>{existingApplication.storeName}</strong> · ເຈົ້າຂອງ:{' '}
                    <strong>{existingApplication.ownerFullName}</strong>
                  </p>
                </div>
                <div className="max-w-md mx-auto p-4 rounded-2xl bg-white border border-emerald-200 text-left space-y-1.5 text-xs">
                  <p>
                    <span className="text-slate-500">ລະຫັດຮ້ານຄ້າ (Shop ID):</span>{' '}
                    <strong className="font-mono-tabular text-sm text-sky-700">
                      {existingApplication.approvedShopCode || '-'}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500">ເບີໂທເຂົ້າສູ່ລະບົບ:</span>{' '}
                    <strong className="font-mono-tabular text-slate-900">
                      {existingApplication.phone}
                    </strong>
                  </p>
                  <p className="text-[11px] text-emerald-700 pt-1">
                    ທ່ານສາມາດເຂົ້າສູ່ລະບົບຫຼັງບ້ານໃນໂໝດ &quot;ເຈົ້າຂອງຮ້ານ&quot; ຜ່ານໜ້າໂປຣໄຟລ໌ ໂດຍໃຊ້ເບີໂທ, Shop ID ແລະ ລະຫັດຜ່ານທີ່ແອັດມິນກຳນົດໃຫ້
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                >
                  ປິດໜ້າຕ່າງ
                </button>
              </div>
            ) : modalStep === 'done' ? (
              <div className="p-6 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-sky-600 text-white mx-auto flex items-center justify-center shadow-sm">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-extrabold text-sky-950">
                    ສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າສຳເລັດແລ້ວ!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                    ລະບົບໄດ້ສົ່ງຂໍ້ມູນ ແລະ ຫຼັກຖານຂອງທ່ານໄປຍັງແອັດມິນແລ້ວ ກະລຸນາລໍຖ້າແອັດມິນກວດສອບ ແລະ ຕິດຕໍ່ກັບ. ທ່ານຈະໄດ້ຮັບແຈ້ງເຕືອນທັນທີເມື່ອອະນຸມັດ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
                >
                  ກັບສູ່ໜ້າຫຼັກ
                </button>
              </div>
            ) : modalStep === 'summary' ? (
              /* STEP 1: Summary & Confirmation Modal */
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-sky-950">
                    ສະຫຼຸບຂໍ້ມູນການສະໝັກຮ້ານຄ້າ — ກະລຸນາກວດສອບກ່ອນຢືນຢັນ
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    ກວດສອບຄວາມຖືກຕ້ອງຂອງຂໍ້ມູນ ແລະ ຮູບພາບທັງໝົດ ກ່ອນກົດ &quot;ຢືນຢັນ&quot;
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/70 p-4 rounded-2xl border border-slate-200">
                  <div>
                    <span className="text-slate-500 block">ປະເພດຮ້ານຄ້າ</span>
                    <strong className="text-sky-800 text-sm">
                      {shopType === 'game_topup'
                        ? 'ຮ້ານເຕີມເກມ (GAMESHOP-XXXX)'
                        : 'ຮ້ານຄ້າທົ່ວໄປ (SHOP-XXXX)'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ຊື່ຮ້ານຄ້າ</span>
                    <strong className="text-slate-900 text-sm">{storeName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ຊື່-ນາມສະກຸນເຈົ້າຂອງຮ້ານ</span>
                    <strong className="text-slate-900 text-sm">{ownerFullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ປະເພດສິນຄ້າທີ່ຈະຂາຍ</span>
                    <strong className="text-slate-900">
                      {productCategoryText ||
                        (shopType === 'game_topup' ? 'ເຕີມເກມ & ແພັກເກັດເກມ' : 'ສິນຄ້າທົ່ວໄປ')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ເບີໂທລະສັບ</span>
                    <strong className="font-mono-tabular text-slate-900">{phone}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ສະຖານທີ່ຕັ້ງຮ້ານ</span>
                    <strong className="text-slate-900">
                      {[village ? `ບ້ານ ${village}` : '', district, province]
                        .filter(Boolean)
                        .join(' · ') || '-'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ເອກະສານປະຈຳຕົວ</span>
                    <strong className="text-slate-900">
                      {DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.label}
                      {docNumber ? ` · ${docNumber}` : ''}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">ອີເມວຮ້ານຄ້າ</span>
                    <strong className="text-emerald-700">{email || '-'}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block">ບັນຊີທະນາຄານຮັບ-ຈ່າຍ</span>
                    <strong className="text-slate-900">
                      {bankAccountName || bankAccountNumber
                        ? `${selectedBank.shortName} · ${bankAccountName || '-'} (${bankAccountNumber || '-'})`
                        : '-'}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {docFrontImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docFrontImageUrl}
                        alt="ເອກະສານດ້ານໜ້າ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ເອກະສານ (ດ້ານໜ້າ)
                      </p>
                    </div>
                  )}
                  {docType === 'id_card' && docBackImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docBackImageUrl}
                        alt="ເອກະສານດ້ານຫຼັງ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ບັດປະຈຳຕົວ (ດ້ານຫຼັງ)
                      </p>
                    </div>
                  )}
                  {docSelfieImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={docSelfieImageUrl}
                        alt="ຮູບຄູ່ກັບເອກະສານ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ຮູບຄູ່ກັບເອກະສານ
                      </p>
                    </div>
                  )}
                  {ownerFaceImageUrl && (
                    <div className="p-2 rounded-xl border border-sky-200 bg-white space-y-1">
                      <img
                        src={ownerFaceImageUrl}
                        alt="ຮູບເຈົ້າຂອງຮ້ານ"
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <p className="text-[10px] font-bold text-slate-600 text-center">
                        ຮູບໃບໜ້າເຈົ້າຂອງຮ້ານ
                      </p>
                    </div>
                  )}
                </div>

                {/* Exact 3 Summary Buttons: ຢືນຢັນ, ແກ້ໄຂ, ຍົກເລີກ */}
                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-sky-100">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3 py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep('form')}
                    className="px-3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ແກ້ໄຂ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAcceptedAgreement(false);
                      setModalStep('agreement');
                    }}
                    className="px-3 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    ຢືນຢັນ
                  </button>
                </div>
              </div>
            ) : modalStep === 'agreement' ? (
              /* STEP 2: Mandatory Lao Agreement Checkbox */
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm sm:text-base">
                    <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>ຢືນຢັນຂໍ້ຕົກລົງກ່ອນສົ່ງແບບຟອມ</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-amber-900 leading-relaxed">
                    ຫາກສົ່ງແບບຟອມລົງທະບຽນຮ້ານຄ້າແລ້ວ ທ່ານຍອມຮັບໃຫ້ພະນັກງານຕິດຕໍ່ກັບ ແລະ ດຳເນີນການເປີດຂາຍໃນເວັບໄຊນີ້ຫຼືບໍ່?
                  </p>
                </div>

                <label
                  className={`flex items-start gap-3 p-4 rounded-2xl border-2 transition-colors cursor-pointer select-none ${
                    acceptedAgreement
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                      : 'border-sky-200 bg-white hover:border-sky-400 text-slate-800'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={acceptedAgreement}
                    onChange={(e) => setAcceptedAgreement(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded-md border-2 border-sky-400 text-emerald-600 focus:ring-2 focus:ring-emerald-500 shrink-0 cursor-pointer"
                  />
                  <div className="space-y-1">
                    <span className="block text-sm font-extrabold">
                      ຂ້ອຍຍອມຮັບເງື່ອນໄຂ
                    </span>
                    <span className="block text-xs text-slate-600 leading-relaxed">
                      ຂ້ອຍໄດ້ກວດສອບຂໍ້ມູນທັງໝົດຖືກຕ້ອງແລ້ວ ແລະ ຍອມຮັບໃຫ້ພະນັກງານຕິດຕໍ່ກັບ ເພື່ອດຳເນີນການເປີດຮ້ານຄ້າໃນເວັບໄຊ MiniShop
                    </span>
                  </div>
                </label>

                {!acceptedAgreement && (
                  <p className="text-[11px] font-semibold text-amber-700 text-center">
                    ກະລຸນາຕິກຖືກໃນຊ່ອງ &quot;ຂ້ອຍຍອມຮັບເງື່ອນໄຂ&quot; ກ່ອນກົດສົ່ງແບບຟອມ
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalStep('summary')}
                    className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ກັບຄືນ
                  </button>
                  <button
                    type="button"
                    disabled={!acceptedAgreement || isSubmitting}
                    onClick={handleFinalSubmit}
                    className="px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    {isSubmitting ? 'ກຳລັງສົ່ງຂໍ້ມູນ...' : 'ຢືນຢັນສົ່ງແບບຟອມສະໝັກຮ້ານຄ້າ'}
                  </button>
                </div>
              </div>
            ) : (
              /* MAIN REGISTRATION FORM */
              <form onSubmit={handleProceedToSummary} noValidate className="space-y-5">
                {isPending && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-xs text-amber-900 font-semibold flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-extrabold text-amber-950">
                        ຄຳຂໍສະໝັກຮ້ານ &quot;{existingApplication?.storeName}&quot; ຢູ່ລະຫວ່າງລໍຖ້າແອັດມິນກວດສອບອະນຸມັດ
                      </p>
                      <p className="mt-0.5">
                        ທ່ານສາມາດກວດສອບ ຫຼື ແກ້ໄຂຂໍ້ມູນແລ້ວສົ່ງໃໝ່ໄດ້ຫາກຕ້ອງການປັບປຸງ
                      </p>
                    </div>
                  </div>
                )}

                {existingApplication?.status === 'rejected' && (
                  <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-xs text-rose-900 space-y-2">
                    <p className="font-extrabold text-rose-950 flex items-center gap-1.5 text-sm">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>ຄຳຂໍສະໝັກຮ້ານຄ້າຖືກປະຕິເສດ — ກະລຸນາແກ້ໄຂຈຸດທີ່ແຈ້ງແລ້ວສົ່ງໃໝ່</span>
                    </p>
                    {existingApplication.adminNote && (
                      <p className="font-semibold text-rose-800">
                        ໝາຍເຫດແອັດມິນ: {existingApplication.adminNote}
                      </p>
                    )}
                    {(existingApplication.rejectedFields || []).length > 0 && (
                      <ul className="list-disc list-inside space-y-0.5 text-rose-800 font-semibold">
                        {(existingApplication.rejectedFields || []).map((rf) => (
                          <li key={rf.fieldKey}>
                            <strong>{rf.fieldLabel}:</strong> {rf.reason}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {formError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-xs font-bold text-rose-800">
                    {formError}
                  </div>
                )}

                {/* Section 0: Shop Type Selector */}
                <div
                  ref={sectionTypeRef}
                  className="scroll-mt-4 p-4 rounded-2xl bg-[#F8FCFF] border border-sky-200 space-y-2.5"
                >
                  <label className="text-xs font-extrabold text-sky-950 block">
                    ເລືອກປະເພດຮ້ານຄ້າທີ່ຕ້ອງການສະໝັກ *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setShopType('general')}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        shopType === 'general'
                          ? 'border-sky-600 bg-sky-50/90 shadow-xs'
                          : 'border-sky-100 bg-white hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm text-[#0A2540]">
                        <Store className="w-4 h-4 text-sky-600 shrink-0" />
                        <span>ຮ້ານຄ້າທົ່ວໄປ</span>
                        <span className="ml-auto text-[10px] font-mono-tabular px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                          SHOP-XXXX
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        ຂາຍສິນຄ້າທົ່ວໄປ ເສື້ອຜ້າ, ກະເປົາ, ເຄື່ອງໃຊ້, ອຸປະກອນໄອທີ ໃນໜ້າຮ້ານຄ້າຫຼັກ
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShopType('game_topup')}
                      className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        shopType === 'game_topup'
                          ? 'border-indigo-600 bg-indigo-50/90 shadow-xs'
                          : 'border-sky-100 bg-white hover:border-indigo-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-extrabold text-xs sm:text-sm text-[#0A2540]">
                        <Gamepad2 className="w-4 h-4 text-indigo-600 shrink-0" />
                        <span>ຮ້ານເຕີມເກມ</span>
                        <span className="ml-auto text-[10px] font-mono-tabular px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                          GAMESHOP-XXXX
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        ສະເພາະເຕີມເກມ, ຂາຍເພັດ/ຄູປອງ ແລະ ແພັກເກັດເກມ ແຍກໝວດໝູ່ເຕີມເກມໂດຍສະເພາະ
                      </p>
                    </button>
                  </div>
                </div>

                {/* Section 1: Basic Store Info */}
                <div
                  ref={sectionInfoRef}
                  className="scroll-mt-4 p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5"
                >
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <Store className="w-4 h-4 text-sky-600" />
                    <span>1. ຂໍ້ມູນຮ້ານຄ້າ ແລະ ເຈົ້າຂອງຮ້ານ</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ຮ້ານ *
                      </label>
                      <input
                        type="text"
                        value={storeName}
                        onChange={(e) => {
                          setStoreName(e.target.value);
                          clearFieldError('storeName');
                        }}
                        placeholder={
                          shopType === 'game_topup'
                            ? 'ເຊັ່ນ: Lao Game TopUp Pro'
                            : 'ປ້ອນຊື່ຮ້ານຄ້າຂອງທ່ານ...'
                        }
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          fieldErrors.storeName || rejectedMap.has('storeName') || containsProfanity(storeName)
                            ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {fieldErrors.storeName && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.storeName}</p>
                      )}
                      {renderFieldRejection('storeName')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ ແລະ ນາມສະກຸນເຈົ້າຂອງຮ້ານ *
                      </label>
                      <input
                        type="text"
                        value={ownerFullName}
                        onChange={(e) => {
                          setOwnerFullName(e.target.value);
                          clearFieldError('ownerFullName');
                        }}
                        placeholder="ປ້ອນຊື່ ແລະ ນາມສະກຸນເຈົ້າຂອງຮ້ານ"
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          fieldErrors.ownerFullName || rejectedMap.has('ownerFullName')
                            ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {fieldErrors.ownerFullName && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.ownerFullName}</p>
                      )}
                      {renderFieldRejection('ownerFullName')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {shopType === 'game_topup'
                          ? 'ເກມທີ່ໃຫ້ບໍລິການເຕີມ (ບໍ່ບັງຄັບ)'
                          : 'ປະເພດສິນຄ້າທີ່ຈະຂາຍ (ບໍ່ບັງຄັບ)'}
                      </label>
                      <input
                        type="text"
                        value={productCategoryText}
                        onChange={(e) => setProductCategoryText(e.target.value)}
                        placeholder={
                          shopType === 'game_topup'
                            ? 'ເຊັ່ນ: PUBG Mobile, Mobile Legends, Free Fire, RoV...'
                            : 'ເຊັ່ນ: ເສື້ອຜ້າແຟຊັ່ນ, ອຸປະກອນໄອທີ, ເຄື່ອງໃຊ້ໃນເຮືອນ...'
                        }
                        className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none ${
                          rejectedMap.has('productCategoryText')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {renderFieldRejection('productCategoryText')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເບີໂທລະສັບ *
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value);
                            clearFieldError('phone');
                          }}
                          placeholder="020xxxxxxxx"
                          className={`w-full pl-9 pr-3.5 py-2.5 text-sm font-mono-tabular rounded-xl border bg-white focus:outline-none ${
                            fieldErrors.phone || rejectedMap.has('phone')
                              ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                              : 'border-sky-200 focus:border-sky-500'
                          }`}
                        />
                      </div>
                      {fieldErrors.phone && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.phone}</p>
                      )}
                      {renderFieldRejection('phone')}
                    </div>
                  </div>

                  {/* Store Logo (Auto-Transparent) & Optional Store Banner Note */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        ໂລໂກ້ຮ້ານ (ລະບົບຕັດພື້ນຫຼັງໂປ່ງໃສອັດຕະໂນມັດ)
                      </label>
                      <input
                        ref={logoFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex items-center gap-3">
                        <div className="w-16 h-16 rounded-2xl ms-logo-box ms-logo-box-store p-1.5 overflow-hidden flex items-center justify-center shrink-0">
                          {logoUrl ? (
                            <img
                              src={logoUrl}
                              alt="ໂລໂກ້ຮ້ານ"
                              className="w-full h-full object-contain ms-transparent-logo"
                            />
                          ) : (
                            <Store className="w-6 h-6 text-sky-400" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <button
                            type="button"
                            onClick={() => logoFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-xs font-bold text-sky-800 cursor-pointer"
                          >
                            <ImagePlus className="w-4 h-4 text-sky-600" />
                            <span>{logoUrl ? 'ປ່ຽນໂລໂກ້ຮ້ານ' : 'ອັບໂຫຼດໂລໂກ້ຮ້ານ'}</span>
                          </button>
                          <p className="text-[10px] text-slate-500 leading-snug">
                            ຕັດພື້ນຫຼັງອັດຕະໂນມັດ ເພື່ອໃຫ້ສົມດຸນທັງໂໝດສະຫວ່າງ &amp; ໂໝດມືດ
                          </p>
                        </div>
                      </div>
                      {renderFieldRejection('logoUrl')}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        ແບນເນີຮ້ານຄ້າ (1700 × 400 px · ເພີ່ມພາຍຫຼັງອະນຸມັດໄດ້)
                      </label>
                      <input
                        ref={bannerFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleBannerUpload}
                        className="hidden"
                      />
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="w-28 h-12 rounded-xl border-2 border-indigo-200 bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                            {bannerUrl ? (
                              <img
                                src={bannerUrl}
                                alt="ແບນເນີຮ້ານ"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Gamepad2 className="w-5 h-5 text-indigo-300" />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => bannerFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-800 cursor-pointer"
                          >
                            <ImagePlus className="w-4 h-4 text-indigo-600" />
                            <span>{bannerUrl ? 'ປ່ຽນແບນເນີ' : 'ອັບໂຫຼດແບນເນີ (ບໍ່ບັງຄັບ)'}</span>
                          </button>
                        </div>
                        <p className="text-[10px] text-sky-700 leading-snug font-medium">
                          {STORE_BANNER_GUIDE_TH} (ຂະໜາດແນະນຳ 1700 × 400 px · ສາມາດເພີ່ມພາຍຫຼັງເປີດຮ້ານໄດ້)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Cascading Shop Location */}
                <div
                  ref={sectionLocationRef}
                  className="scroll-mt-4 p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3"
                >
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sky-600" />
                    <span>2. ສະຖານທີ່ຕັ້ງຮ້ານ (ເລືອກແຂວງ → ເລືອກເມືອງ → ຊື່ບ້ານ)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ແຂວງ *
                      </label>
                      <select
                        value={province}
                        onChange={(e) => {
                          setProvince(e.target.value);
                          setDistrict('');
                          setVillage('');
                          setLocationConfirmed(false);
                          clearFieldError('province');
                        }}
                        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none ${
                          fieldErrors.province
                            ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      >
                        <option value="">-- ເລືອກແຂວງ --</option>
                        {LAO_PROVINCE_DISTRICTS.map((p) => (
                          <option key={p.province} value={p.province}>
                            {p.province}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.province && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.province}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເມືອງ *
                      </label>
                      <select
                        value={district}
                        disabled={!province}
                        onChange={(e) => {
                          setDistrict(e.target.value);
                          setLocationConfirmed(false);
                          clearFieldError('district');
                        }}
                        className={`w-full px-3.5 py-2.5 text-sm bg-white disabled:bg-slate-100 border rounded-xl focus:outline-none ${
                          fieldErrors.district
                            ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      >
                        <option value="">
                          {province ? '-- ເລືອກເມືອງ --' : '-- ເລືອກແຂວງກ່ອນ --'}
                        </option>
                        {districtsForProvince.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.district && (
                        <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.district}</p>
                      )}
                    </div>
                  </div>

                  {/* Village Input reveals after District is selected */}
                  {province && district && (
                    <div className="p-3 rounded-xl bg-white border border-sky-200 space-y-2.5">
                      <label className="block text-xs font-bold text-slate-700">
                        ຊື່ບ້ານ *
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={village}
                          onChange={(e) => {
                            setVillage(e.target.value);
                            setLocationConfirmed(false);
                            clearFieldError('village');
                          }}
                          placeholder="ປ້ອນຊື່ບ້ານທີ່ຕັ້ງຮ້ານ..."
                          className={`flex-1 px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none ${
                            fieldErrors.village
                              ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                              : 'border-sky-200 focus:border-sky-500'
                          }`}
                        />
                        <button
                          type="button"
                          disabled={!village.trim()}
                          onClick={() => setLocationConfirmed(true)}
                          className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>ບັນທຶກທີ່ຕັ້ງ</span>
                        </button>
                      </div>
                      {fieldErrors.village && (
                        <p className="text-[11px] font-bold text-rose-600">{fieldErrors.village}</p>
                      )}
                      {locationConfirmed && (
                        <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            ບັນທຶກທີ່ຕັ້ງແລ້ວ: ບ້ານ {village}, {district}, {province}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                  {renderFieldRejection('location')}
                </div>

                {/* Section 3: Identity Document (Flexible Upload OR Live Camera — Unlocked) */}
                <div
                  ref={sectionDocsRef}
                  className="scroll-mt-4 p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5"
                >
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-sky-600" />
                    <span>3. ເອກະສານປະຈຳຕົວ (ບໍ່ຈຳກັດຮູບແບບ — ອັບໂຫຼດຮູບ ຫຼື ຖ່າຍກ້ອງໄດ້ຕາມສະດວກ)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ປະເພດເອກະສານປະຈຳຕົວ
                      </label>
                      <select
                        value={docType}
                        onChange={(e) => {
                          const next = e.target.value as KycDocumentType;
                          setDocType(next);
                        }}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      >
                        {DOC_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເລກທີ່ເອກະສານ (ບໍ່ບັງຄັບ)
                      </label>
                      <input
                        type="text"
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder="ປ້ອນເລກທີ່ເອກະສານ (ຖ້າມີ)..."
                        className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('docNumber')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {renderFieldRejection('docNumber')}
                    </div>
                  </div>

                  {/* Capture 1: Document Photo (Live Camera ONLY — Gallery Upload Disabled) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          ຮູບເອກະສານ ({DOC_TYPE_OPTIONS.find((d) => d.id === docType)?.label})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ບັງຄັບເປີດກ້ອງຖ່າຍຮູບສົດເທົ່ານັ້ນ (ປິດການອັບໂຫຼດຈາກອັນລະບັ້ມ)
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setCameraStep('doc_front')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>
                            {docFrontImageUrl ? 'ຖ່າຍດ້ານໜ້າໃໝ່' : 'ເປີດກ້ອງຖ່າຍດ້ານໜ້າ'}
                          </span>
                        </button>
                        {docType === 'id_card' && (
                          <button
                            type="button"
                            onClick={() => setCameraStep('doc_back')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>
                              {docBackImageUrl ? 'ຖ່າຍດ້ານຫຼັງໃໝ່' : 'ເປີດກ້ອງຖ່າຍດ້ານຫຼັງ'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {(docFrontImageUrl || docBackImageUrl) && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        {docFrontImageUrl && (
                          <div className="space-y-1">
                            <img
                              src={docFrontImageUrl}
                              alt="ດ້ານໜ້າເອກະສານ"
                              className="w-full h-28 object-cover rounded-xl border border-emerald-300"
                            />
                            <p className="text-[11px] font-bold text-emerald-700 text-center">
                              ✓ ດ້ານໜ້າ
                            </p>
                          </div>
                        )}
                        {docBackImageUrl && (
                          <div className="space-y-1">
                            <img
                              src={docBackImageUrl}
                              alt="ດ້ານຫຼັງບັດ"
                              className="w-full h-28 object-cover rounded-xl border border-emerald-300"
                            />
                            <p className="text-[11px] font-bold text-emerald-700 text-center">
                              ✓ ດ້ານຫຼັງ
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                    {renderFieldRejection('docFrontImageUrl')}
                    {renderFieldRejection('docBackImageUrl')}
                  </div>

                  {/* Capture 2: Selfie with Document (Live Camera ONLY — Gallery Upload Disabled) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          ຮູບຄູ່ກັບເອກະສານ (ກ້ອງສົດ)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ບັງຄັບຖ່າຍພາບຈາກກ້ອງສົດເທົ່ານັ້ນ (ບໍ່ຮອງຮັບການເລືອກຮູບຈາກເຄື່ອງ)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCameraStep('doc_selfie')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>
                          {docSelfieImageUrl ? 'ຖ່າຍຮູບຄູ່ເອກະສານໃໝ່' : 'ເປີດກ້ອງຖ່າຍຮູບ'}
                        </span>
                      </button>
                    </div>
                    {docSelfieImageUrl && (
                      <img
                        src={docSelfieImageUrl}
                        alt="ຮູບຄູ່ກັບເອກະສານ"
                        className="w-40 h-28 object-cover rounded-xl border border-emerald-300"
                      />
                    )}
                    {renderFieldRejection('docSelfieImageUrl')}
                  </div>

                  {/* Capture 3: Owner Face Photo (Live Camera ONLY — Gallery Upload Disabled) */}
                  <div className="p-3.5 rounded-xl bg-white border border-sky-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-sky-600" />
                          <span>ຮູບໃບໜ້າເຈົ້າຂອງຮ້ານ (ກ້ອງສົດ)</span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ບັງຄັບຖ່າຍພາບຈາກກ້ອງໜ້າແບບສົດເທົ່ານັ້ນ (ບໍ່ຮອງຮັບການເລືອກຮູບຈາກເຄື່ອງ)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCameraStep('owner_face')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>
                          {ownerFaceImageUrl ? 'ຖ່າຍໃບໜ້າໃໝ່' : 'ເປີດກ້ອງໜ້າຖ່າຍສົດ'}
                        </span>
                      </button>
                    </div>
                    {ownerFaceImageUrl && (
                      <img
                        src={ownerFaceImageUrl}
                        alt="ຮູບເຈົ້າຂອງຮ້ານ"
                        className="w-32 h-32 object-cover rounded-2xl border border-emerald-300"
                      />
                    )}
                    {renderFieldRejection('ownerFaceImageUrl')}
                  </div>
                </div>

                {/* Section 4: Bank Account & Email (Unlocked — Bank name does NOT need to match owner name) */}
                <div
                  ref={sectionBankRef}
                  className="scroll-mt-4 p-4 rounded-2xl bg-[#F8FCFF] border border-sky-100 space-y-3.5"
                >
                  <h3 className="text-xs font-extrabold text-sky-900 flex items-center gap-1.5">
                    <Landmark className="w-4 h-4 text-sky-600" />
                    <span>4. ບັນຊີລາຍຮັບ-ລາຍຈ່າຍ ແລະ ອີເມວຮ້ານຄ້າ (ບໍ່ບັງຄັບຊື່ບັນຊີຕົງກັບຊື່ເຈົ້າຂອງ)</span>
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      ເລືອກທະນາຄານ (4 ທະນາຄານຫຼັກໃນລາວ)
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {CUSTOMER_BANK_OPTIONS.map((bank) => {
                        const active = bankId === bank.id;
                        return (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => setBankId(bank.id)}
                            className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                              active
                                ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-400'
                                : 'border-sky-100 bg-white hover:border-sky-300'
                            }`}
                          >
                            <BankLogo bankId={bank.id} className="w-7 h-7 shrink-0" />
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {bank.shortName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ຊື່ບັນຊີທະນາຄານ (ໃສ່ຊື່ບັນຊີໃດກໍໄດ້)
                      </label>
                      <input
                        type="text"
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value)}
                        placeholder="ປ້ອນຊື່ບັນຊີທະນາຄານສຳລັບຮັບເງິນ..."
                        className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('bankAccount')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        ເລກບັນຊີທະນາຄານ
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={bankAccountNumber}
                        onChange={(e) =>
                          setBankAccountNumber(e.target.value.replace(/[^0-9\s-]/g, ''))
                        }
                        placeholder="ປ້ອນເລກບັນຊີທະນາຄານ..."
                        className={`w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                          rejectedMap.has('bankAccount')
                            ? 'border-rose-400 ring-1 ring-rose-200'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                    </div>
                  </div>
                  {renderFieldRejection('bankAccount')}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      ອີເມວຮ້ານຄ້າ (ບໍ່ບັງຄັບ)
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError('email');
                        }}
                        placeholder="shopname@gmail.com (ຖ້າມີ)"
                        className={`w-full pl-9 pr-10 py-2.5 text-sm rounded-xl border bg-white focus:outline-none transition-colors ${
                          fieldErrors.email || rejectedMap.has('email')
                            ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40 text-rose-900'
                            : emailCheck.status === 'valid'
                            ? 'border-emerald-500 bg-emerald-50/30 text-emerald-950'
                            : 'border-sky-200 focus:border-sky-500'
                        }`}
                      />
                      {emailCheck.status === 'valid' && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
                      )}
                    </div>
                    {fieldErrors.email && (
                      <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.email}</p>
                    )}
                    {renderFieldRejection('email')}
                  </div>
                </div>

                {/* Submit to Summary Step */}
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    ຍົກເລີກ
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer"
                  >
                    ກວດສອບຂໍ້ມູນ ແລະ ດຳເນີນການຕໍ່
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Live Camera Modal (Strictly No File Upload) */}
      <LiveCameraCaptureModal
        isOpen={cameraStep !== null}
        title={cameraConfig.title}
        instructionText={cameraConfig.instruction}
        guideType={cameraConfig.guideType}
        initialFacingMode={cameraConfig.initialFacingMode}
        allowCameraSwitch={cameraConfig.allowCameraSwitch}
        onCapture={handleCameraCaptured}
        onClose={() => setCameraStep(null)}
      />
    </>
  );
};
