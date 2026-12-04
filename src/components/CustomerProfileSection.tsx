import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Frame,
  Lock,
  MapPin,
  Maximize2,
  Phone,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  Truck,
  User,
  Wallet,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerProfile,
  SavedAddress,
  SavedBankAccount,
} from '../types/shop';
import { AVATAR_FRAME_OPTIONS } from '../data/avatarFrames';
import { getCarrierInfoByNameOrId } from '../data/laoShipping';
import { TRANSLATIONS } from '../i18n/translations';
import { BackReturnButton } from './BackReturnButton';
import { PageNavBar } from './PageNavBar';
import { ShippingLocationSelector } from './ShippingLocationSelector';
import { PaymentWalletSection } from './PaymentWalletSection';
import { useCurrency } from '../context/CurrencyContext';
import {
  LOGO_ADMIN_PANEL_URL,
  LOGO_STORE_CREDIT_URL,
  LOGO_VOUCHER_URL,
} from '../data/brandLogos';
import {
  isAdminPhoneNumber,
  PRIMARY_ADMIN_MEMBER_ID,
} from '../services/firebaseAuth';

const MAX_SAVED_ADDRESSES = 3;

interface CustomerProfileSectionProps {
  currentCustomer: CustomerProfile | null;
  registeredCustomers: CustomerProfile[];
  language: AppLanguage;
  onBack: () => void;
  onGoHome?: () => void;
  onOpenAuth: () => void;
  onOpenStoreCredit?: () => void;
  onOpenVouchers?: () => void;
  onOpenKyc?: () => void;
  onUpdateAvatar: (avatarDataUrl: string) => void;
  onUpdateAvatarFrame: (frameColor: string) => void;
  onUpdateFullName: (fullName: string) => void;
  onUpdatePhone: (newPhone: string) => void;
  onAddAddress: (address: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress: (addressId: string) => void;
  onAddBankAccount?: (account: Omit<SavedBankAccount, 'id' | 'createdAt'>) => void;
  onDeleteBankAccount?: (accountId: string) => void;
  isAdminAccount?: boolean;
  onSwitchToAdminMode?: () => void;
  autoOpenAddressForm?: boolean;
  onConsumedAutoOpenAddressForm?: () => void;
  returnToCheckoutNotice?: boolean;
}

function cropImageToSquareDataUrl(file: File, size = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - minSide) / 2);
        const sy = Math.floor((img.height - minSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(typeof reader.result === 'string' ? reader.result : '');
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

function splitFullName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { first: parts[0] || '', last: '' };
  }
  return {
    first: parts[0],
    last: parts.slice(1).join(' '),
  };
}

export const CustomerProfileSection: React.FC<CustomerProfileSectionProps> = ({
  currentCustomer,
  registeredCustomers,
  language,
  onBack,
  onGoHome,
  onOpenAuth,
  onOpenStoreCredit,
  onOpenVouchers,
  onOpenKyc,
  onUpdateAvatar,
  onUpdateAvatarFrame,
  onUpdateFullName,
  onUpdatePhone,
  onAddAddress,
  onDeleteAddress,
  onAddBankAccount,
  onDeleteBankAccount,
  isAdminAccount,
  onSwitchToAdminMode,
  autoOpenAddressForm = false,
  onConsumedAutoOpenAddressForm,
  returnToCheckoutNotice = false,
}) => {
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [kycLockedNotice, setKycLockedNotice] = useState(false);
  const isKycVerified = currentCustomer?.kyc?.status === 'verified';
  const KYC_LOCKED_EXACT_MSG =
    'ທ່ານບໍ່ສາມາດປ່ຽນຂໍ້ມູນໄດ້ດ້ວຍຕົນເອງ ກະລຸນາຕິດຕໍ່ຫາແອັດມິນເພື່ອທຳການປ່ຽນແປງຂໍ້ມູນໃໝ່';
  const isAdmin = Boolean(
    isAdminAccount || isAdminPhoneNumber(currentCustomer?.phone)
  );
  const displayMemberId = isAdmin
    ? PRIMARY_ADMIN_MEMBER_ID
    : currentCustomer?.customerId || '';

  // Unified "ແກ້ໄຂໂປຣໄຟລ໌" modal state (includes Address & Wallet/Payment Methods)
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [editProfileTab, setEditProfileTab] = useState<
    'menu' | 'name' | 'phone' | 'avatar' | 'frame' | 'address' | 'wallet'
  >('menu');
  const [draftAvatarPreview, setDraftAvatarPreview] = useState<string | null>(
    null
  );

  // Lightbox for large profile photo & frame picker state
  const [showLargeAvatar, setShowLargeAvatar] = useState(false);
  const [draftFrameColor, setDraftFrameColor] = useState<string>('none');

  // Edit First + Last Name state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  // Change Phone State (Password Confirmation -> New Phone)
  const [phoneStep, setPhoneStep] = useState<'password' | 'new-phone'>('password');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);

  // Delivery location toggle inside Edit Profile -> Address
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    if (!autoOpenAddressForm || !currentCustomer) return;
    setEditProfileTab('address');
    setShowEditProfileModal(true);
    setShowAddForm(currentCustomer.addresses.length < MAX_SAVED_ADDRESSES);
    onConsumedAutoOpenAddressForm?.();
  }, [autoOpenAddressForm, currentCustomer, onConsumedAutoOpenAddressForm]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const squareDataUrl = await cropImageToSquareDataUrl(file, 600);
      if (squareDataUrl) {
        if (showEditProfileModal && editProfileTab === 'avatar') {
          setDraftAvatarPreview(squareDataUrl);
        } else {
          onUpdateAvatar(squareDataUrl);
        }
      }
    } catch {
      // ignore invalid file
    }
  };

  const handleOpenUnifiedEditModal = (
    initialTab:
      | 'menu'
      | 'name'
      | 'phone'
      | 'avatar'
      | 'frame'
      | 'address'
      | 'wallet' = 'menu'
  ) => {
    if (!currentCustomer) return;
    const { first, last } = splitFullName(currentCustomer.fullName);
    setFirstName(first);
    setLastName(last);
    setDraftFrameColor(currentCustomer.avatarFrameColor || 'none');
    setDraftAvatarPreview(currentCustomer.avatarUrl || null);
    setPhoneStep('password');
    setPasswordInput('');
    setPasswordVerified(false);
    setNewPhoneInput('');
    setPhoneError(null);
    setShowAddForm(false);
    setShowLargeAvatar(false);
    setEditProfileTab(initialTab);
    setShowEditProfileModal(true);
  };

  const handleConfirmAvatarChange = () => {
    if (isKycVerified) return;
    if (draftAvatarPreview) {
      onUpdateAvatar(draftAvatarPreview);
    }
    setShowEditProfileModal(false);
  };

  const handleConfirmFramePicker = () => {
    onUpdateAvatarFrame(draftFrameColor);
    setShowEditProfileModal(false);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (isKycVerified) return;
    const combined = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!combined) return;
    onUpdateFullName(combined);
    setShowEditProfileModal(false);
  };

  const normalizePhone = (raw: string) => raw.replace(/[\s-]/g, '').trim();

  const handleConfirmPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCustomer) return;
    setPhoneError(null);

    if (passwordInput !== currentCustomer.password) {
      setPhoneError('ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ ກະລຸນາລອງໃໝ່');
      return;
    }

    setPasswordVerified(true);
    setPhoneStep('new-phone');
  };

  const handleSaveNewPhone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCustomer) return;
    setPhoneError(null);
    if (!passwordVerified) {
      setPhoneStep('password');
      setPhoneError('ກະລຸນາຢືນຢັນລະຫັດຜ່ານກ່ອນ');
      return;
    }
    const cleaned = normalizePhone(newPhoneInput);
    const digitsCount = cleaned.replace(/\D/g, '').length;
    if (digitsCount < 8) {
      setPhoneError('ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ (ຢ່າງໜ້ອຍ 8 ຕົວເລກ)');
      return;
    }
    if (cleaned === normalizePhone(currentCustomer.phone)) {
      setPhoneError('ເບີໂທໃໝ່ຕ້ອງແຕກຕ່າງຈາກເບີໂທປັດຈຸບັນ');
      return;
    }
    const duplicate = registeredCustomers.some(
      (c) =>
        c.customerId !== currentCustomer.customerId &&
        normalizePhone(c.phone) === cleaned
    );
    if (duplicate) {
      setPhoneError('ເບີໂທລະສັບນີ້ຖືກໃຊ້ງານໃນລະບົບແລ້ວ');
      return;
    }

    onUpdatePhone(cleaned);
    setShowEditProfileModal(false);
  };

  useEffect(() => {
    if (!showLargeAvatar && !showEditProfileModal) return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [showLargeAvatar, showEditProfileModal]);

  return (
    <section id="account" className="w-full py-8 sm:py-10 bg-transparent">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#0369A1] mb-1.5">
              {t.profileKicker}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0A2540] tracking-tight">
              {t.profileTitle}
            </h2>
          </div>

          <PageNavBar
            language={language}
            onBack={onBack}
            onGoHome={onGoHome || onBack}
          />
        </div>

        {/* Hidden reusable file input for unlimited avatar changes */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarFileChange}
          className="hidden"
        />

        {!currentCustomer ? (
          <div className="glass-panel rounded-3xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#0A2540]">
                ທ່ານຍັງບໍ່ໄດ້ເຂົ້າສູ່ລະບົບ
              </h3>
              <p className="text-sm text-slate-600">
                ເຂົ້າສູ່ລະບົບ ຫຼື ລົງທະບຽນດ້ວຍເບີໂທ ແລະ ລະຫັດຜ່ານ ເພື່ອຈັດການໂປຣໄຟລ໌ ແລະ ບັນທຶກແຂວງ/ຂົນສົ່ງ
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-3d-blue px-5 py-2.5 text-sm font-extrabold rounded-2xl transition-all active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              ເຂົ້າສູ່ລະບົບ / ລົງທະບຽນ
            </button>
          </div>
        ) : (
          <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
            {/* Profile Header: Animated Luminous Avatar Halo + Crisp Name & ID + 3D Buttons */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 pb-6 border-b border-white/80">
              <div className="flex items-start gap-4">
                {/* Square Avatar Thumbnail (Click to enlarge) + 2 Clean Action Choices */}
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <div className="relative p-[3px] rounded-[22px] overflow-hidden shadow-[0_12px_28px_-8px_rgba(2,132,199,0.48)]">
                    <span
                      aria-hidden="true"
                      className="animate-avatar-halo pointer-events-none absolute -inset-4 bg-[conic-gradient(from_0deg,#38BDF8,#2563EB,#93C5FD,#10B981,#38BDF8)] opacity-85"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLargeAvatar(true)}
                      style={
                        currentCustomer.avatarFrameColor &&
                        currentCustomer.avatarFrameColor !== 'none'
                          ? { borderColor: currentCustomer.avatarFrameColor }
                          : undefined
                      }
                      className={`group relative w-22 h-22 sm:w-24 sm:h-24 aspect-square rounded-[18px] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 ${
                        currentCustomer.avatarFrameColor &&
                        currentCustomer.avatarFrameColor !== 'none'
                          ? 'border-[3px] p-[2px] bg-white'
                          : 'border-2 border-white bg-white p-[2px]'
                      }`}
                      aria-label={t.largeAvatarTitle}
                    >
                      <div className="w-full h-full rounded-[13px] overflow-hidden bg-gradient-to-br from-sky-50 to-blue-100 flex items-center justify-center">
                        {currentCustomer.avatarUrl ? (
                          <img
                            src={currentCustomer.avatarUrl}
                            alt={currentCustomer.fullName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-sky-600">
                            <User className="w-8 h-8" />
                          </div>
                        )}
                      </div>
                      <span className="absolute bottom-2 right-2 w-6 h-6 rounded-lg bg-[#0A2540]/70 backdrop-blur-xs text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </button>
                    {/* Glowing 3D KYC Status Dot */}
                    <span
                      title={isKycVerified ? 'ຢືນຢັນສຳເລັດ' : 'ຍັງບໍ່ຢືນຢັນຕົວຕົນ'}
                      className={`absolute top-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-white ${
                        isKycVerified
                          ? 'badge-3d-green'
                          : 'badge-3d-red'
                      }`}
                    />
                  </div>

                  {isKycVerified ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 border border-emerald-200/90 shadow-[0_4px_12px_-4px_rgba(16,185,129,0.4)] text-[10px] font-extrabold text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
                      <span>ຢືນຢັນຕົວຕົນແລ້ວ</span>
                    </span>
                  ) : currentCustomer.kyc?.status === 'pending' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 border border-amber-200/90 shadow-xs text-[10px] font-extrabold text-amber-800">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span>ລໍຖ້າອະນຸມັດ</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 border border-rose-200/90 shadow-[0_4px_12px_-4px_rgba(244,63,94,0.35)] text-[10px] font-extrabold text-rose-700">
                      <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]" />
                      <span>ຍັງບໍ່ຢືນຢັນຕົວຕົນ</span>
                    </span>
                  )}
                </div>

                {/* Member Name + Role Badge + 3D Volumetric "ແກ້ໄຂໂປຣໄຟລ໌" Button */}
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#0A2540] break-words">
                        {currentCustomer.fullName}
                      </h3>
                      {isAdmin ? (
                        <span className="btn-3d-blue inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>ແອັດມິນ</span>
                        </span>
                      ) : (
                        <span className="glass-capsule inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[#0B3B68] text-[11px] font-extrabold whitespace-nowrap">
                          <User className="w-3 h-3 text-[#0284C7] shrink-0" />
                          <span>ສະມາຊິກທົ່ວໄປ</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-1.5">
                      <span className="text-xs text-[#2B4B6F] font-mono-tabular font-semibold whitespace-nowrap">
                        {currentCustomer.phone}
                      </span>
                      <span
                        className={
                          isAdmin
                            ? 'inline-flex items-center whitespace-nowrap text-xs font-mono-tabular font-extrabold text-[#0369A1] bg-white/85 border border-sky-200/90 px-2.5 py-0.5 rounded-full shadow-2xs'
                            : 'inline-flex items-center whitespace-nowrap text-xs font-mono-tabular font-extrabold text-[#0A2540] bg-white/75 border border-white px-2.5 py-0.5 rounded-full'
                        }
                      >
                        {isAdmin ? `[${displayMemberId}]` : `ID: ${displayMemberId}`}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 mt-3">
                      <button
                        type="button"
                        onClick={() => handleOpenUnifiedEditModal('menu')}
                        className="btn-3d-blue inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-extrabold rounded-full transition-all active:scale-[0.97] cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {language === 'th'
                            ? 'แก้ไข'
                            : language === 'en'
                            ? 'Edit'
                            : language === 'zh'
                            ? '编辑'
                            : 'ແກ້ໄຂ'}
                        </span>
                      </button>
                      <span className="text-[11px] font-medium text-[#476A8F]">
                        ແຕະຮູບເພື່ອຂະຫຍາຍໃຫຍ່
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Clean Main Profile Bento Cards (Address, Bank Account & KYC live exclusively inside Edit Profile & Settings) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {onOpenStoreCredit && (
                <button
                  type="button"
                  onClick={onOpenStoreCredit}
                  className="group glass-card p-4 sm:p-5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-300 active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="ms-logo-box ms-logo-box-emerald w-12 h-12 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={LOGO_STORE_CREDIT_URL}
                        alt="ຍອດສະສົມ"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0A2540]">
                        ຍອດສະສົມ (Store Credit)
                      </p>
                      <p className="font-mono-tabular text-base sm:text-lg font-extrabold text-emerald-700 truncate">
                        {formatPrice(currentCustomer.storeCreditBalance || 0)}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              )}

              {onOpenVouchers && (
                <button
                  type="button"
                  onClick={onOpenVouchers}
                  className="group glass-card p-4 sm:p-5 rounded-2xl flex items-center justify-between gap-3 text-left transition-all hover:-translate-y-0.5 hover:border-rose-300 active:scale-[0.99] cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="ms-logo-box ms-logo-box-rose w-12 h-12 rounded-2xl p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src={LOGO_VOUCHER_URL}
                        alt="ບັດສ່ວນຫຼຸດ"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0A2540]">
                        ບັດສ່ວນຫຼຸດຂອງຂ້ອຍ
                      </p>
                      <p className="font-mono-tabular text-base sm:text-lg font-extrabold text-rose-600 truncate">
                        {(currentCustomer.savedVoucherCodes || []).length} ໃບ
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-rose-500 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </button>
              )}
            </div>
          </div>
        )}

        {onSwitchToAdminMode && (
          <button
            type="button"
            onClick={onSwitchToAdminMode}
            className="btn-3d-blue w-full rounded-3xl p-4 sm:p-5 transition-all hover:-translate-y-0.5 active:scale-[0.99] flex items-center justify-between gap-4 text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="ms-logo-box-admin-btn w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 p-1.5">
                <img
                  src={LOGO_ADMIN_PANEL_URL}
                  alt="Admin Panel Logo"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm sm:text-base font-extrabold text-white truncate">
                    ເຂົ້າສູ່ລະບົບຫຼັງບ້ານ (ແອັດມິນ / ເຈົ້າຂອງຮ້ານ)
                  </p>
                  {isAdmin && (
                    <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-bold font-mono-tabular shrink-0">
                      [{PRIMARY_ADMIN_MEMBER_ID}]
                    </span>
                  )}
                </div>
                <p className="text-xs text-sky-100 mt-0.5 line-clamp-1">
                  ສຳລັບແອັດມິນ ແລະ ເຈົ້າຂອງຮ້ານ — ຢືນຢັນດ້ວຍເບີໂທ, Admin ID ແລະ ລະຫັດຜ່ານ (ຈື່ສະຖານະ 7 ວັນ)
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        )}
      </div>

      {/* Large Square Avatar Viewer Modal with 2 Clean Choices: Change Photo & Change Frame */}
      {showLargeAvatar &&
        currentCustomer &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0C4A6E]/65 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label={t.largeAvatarTitle}
            onClick={() => setShowLargeAvatar(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-2.5rem)] sm:max-h-[90dvh] flex flex-col my-auto"
            >
              <div className="px-5 py-3.5 border-b border-sky-100 flex items-center justify-between gap-3 bg-[#F6FBFE] shrink-0">
                <h3 className="font-display text-base font-bold text-sky-950 truncate">
                  {t.largeAvatarTitle}
                </h3>
                <BackReturnButton
                  compact
                  label={t.backBtn}
                  onClick={() => setShowLargeAvatar(false)}
                />
              </div>

              <div className="p-5 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y">
                <div
                  style={
                    currentCustomer.avatarFrameColor &&
                    currentCustomer.avatarFrameColor !== 'none'
                      ? { borderColor: currentCustomer.avatarFrameColor }
                      : undefined
                  }
                  className={`w-full aspect-square rounded-2xl transition-all ${
                    currentCustomer.avatarFrameColor &&
                    currentCustomer.avatarFrameColor !== 'none'
                      ? `border-[4px] p-[3px] bg-white ${
                          currentCustomer.avatarFrameColor === '#FFFFFF'
                            ? 'ring-1 ring-slate-200'
                            : ''
                        }`
                      : 'border border-sky-200 bg-sky-50'
                  }`}
                >
                  <div className="w-full h-full rounded-[11px] overflow-hidden bg-sky-50 flex items-center justify-center">
                    {currentCustomer.avatarUrl ? (
                      <img
                        src={currentCustomer.avatarUrl}
                        alt={currentCustomer.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-sky-500 gap-2">
                        <User className="w-20 h-20" />
                        <p className="text-xs font-medium text-slate-500">
                          {currentCustomer.fullName}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick trigger into Unified Edit Profile Modal */}
                {isKycVerified && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900 flex items-start gap-2">
                    <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{KYC_LOCKED_EXACT_MSG}</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isKycVerified}
                    onClick={() => {
                      if (isKycVerified) return;
                      handleOpenUnifiedEditModal('avatar');
                    }}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-xl transition-colors"
                  >
                    {isKycVerified ? (
                      <Lock className="w-4 h-4 shrink-0" />
                    ) : (
                      <Camera className="w-4 h-4 shrink-0" />
                    )}
                    <span className="truncate">ປ່ຽນຮູບໂປຣໄຟລ໌</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenUnifiedEditModal('frame')}
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-semibold text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors"
                  >
                    <Frame className="w-4 h-4 shrink-0 text-sky-700" />
                    <span className="truncate">ປ່ຽນກອບຮູບ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Unified "ແກ້ໄຂໂປຣໄຟລ໌" Modal (Name, Phone, Avatar, Frame, Address, Wallet) */}
      {showEditProfileModal &&
        currentCustomer &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0C4A6E]/60 backdrop-blur-xs p-3.5 sm:p-5 overflow-y-auto overscroll-contain"
            role="dialog"
            aria-modal="true"
            aria-label="ແກ້ໄຂໂປຣໄຟລ໌"
            onClick={() => setShowEditProfileModal(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full ${
                editProfileTab === 'address' || editProfileTab === 'wallet'
                  ? 'max-w-xl'
                  : 'max-w-md'
              } bg-white border border-sky-200 rounded-3xl shadow-2xl overflow-hidden max-h-[calc(100dvh-2.5rem)] sm:max-h-[90dvh] flex flex-col my-auto transition-all`}
            >
              <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-sky-100 flex items-center justify-between gap-3 bg-[#F6FBFE] shrink-0">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-sky-950 truncate">
                    {editProfileTab === 'menu'
                      ? language === 'th'
                        ? 'แก้ไข'
                        : language === 'en'
                        ? 'Edit'
                        : language === 'zh'
                        ? '编辑'
                        : 'ແກ້ໄຂ'
                      : editProfileTab === 'name'
                      ? 'ແກ້ໄຂຊື່-ນາມສະກຸນ'
                      : editProfileTab === 'phone'
                      ? 'ປ່ຽນເບີໂທລະສັບ'
                      : editProfileTab === 'avatar'
                      ? 'ປ່ຽນຮູບໂປຣໄຟລ໌'
                      : editProfileTab === 'address'
                      ? 'ທີ່ຢູ່ / ທີ່ຕັ້ງຈັດສົ່ງ'
                      : editProfileTab === 'wallet'
                      ? 'ກະເປົາເງິນ & ບັນຊີຮັບຊຳລະເງິນ'
                      : 'ປ່ຽນກອບຮູບໂປຣໄຟລ໌'}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {editProfileTab === 'menu'
                      ? 'ເລືອກລາຍການທີ່ຕ້ອງການແກ້ໄຂ ຫຼື ຕັ້ງຄ່າ'
                      : editProfileTab === 'address'
                      ? 'ຈັດການສາຂາຂົນສົ່ງ HAL / ອະນຸສິດ ທີ່ບັນທຶກໄວ້'
                      : editProfileTab === 'wallet'
                      ? 'ຈັດການບັນຊີທະນາຄານຮັບຊຳລະເງິນຂອງທ່ານ'
                      : 'ກວດສອບຂໍ້ມູນແລ້ວກົດ ຢືນຢັນ'}
                  </p>
                </div>
                <BackReturnButton
                  compact
                  label="ກັບຄືນ"
                  onClick={() => {
                    if (editProfileTab === 'phone' && phoneStep === 'new-phone') {
                      setPhoneStep('password');
                    } else if (editProfileTab !== 'menu') {
                      setShowAddForm(false);
                      setEditProfileTab('menu');
                    } else {
                      setShowEditProfileModal(false);
                    }
                  }}
                />
              </div>

              <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y space-y-4">
              {editProfileTab === 'menu' && (
                <div className="space-y-2.5">
                  {/* Locked warning banner when KYC is verified */}
                  {isKycVerified && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-950 flex items-start gap-2.5">
                      <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{KYC_LOCKED_EXACT_MSG}</span>
                    </div>
                  )}

                  {/* 1. Name (Locked if KYC Verified) */}
                  <button
                    type="button"
                    disabled={isKycVerified}
                    onClick={() => {
                      if (isKycVerified) return;
                      setEditProfileTab('name');
                    }}
                    className={`w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                      isKycVerified
                        ? 'border-slate-200 bg-slate-50/90 opacity-70 cursor-not-allowed'
                        : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                          isKycVerified
                            ? 'bg-slate-800 text-slate-300 border-slate-700'
                            : 'bg-slate-950 text-white border-slate-800'
                        }`}
                      >
                        {isKycVerified ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Edit3 className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          ແກ້ໄຂຊື່-ນາມສະກຸນ
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {currentCustomer.fullName}
                        </p>
                      </div>
                    </div>
                    {isKycVerified ? (
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        ລັອກແລ້ວ
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {/* 2. Phone (Locked if KYC Verified) */}
                  <button
                    type="button"
                    disabled={isKycVerified}
                    onClick={() => {
                      if (isKycVerified) return;
                      setPhoneStep('password');
                      setPasswordInput('');
                      setPasswordVerified(false);
                      setNewPhoneInput('');
                      setPhoneError(null);
                      setEditProfileTab('phone');
                    }}
                    className={`w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                      isKycVerified
                        ? 'border-slate-200 bg-slate-50/90 opacity-70 cursor-not-allowed'
                        : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                          isKycVerified
                            ? 'bg-slate-800 text-slate-300 border-slate-700'
                            : 'bg-slate-950 text-white border-slate-800'
                        }`}
                      >
                        {isKycVerified ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Phone className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          ປ່ຽນເບີໂທລະສັບ
                        </p>
                        <p className="text-xs text-slate-500 font-mono-tabular truncate">
                          {currentCustomer.phone}
                        </p>
                      </div>
                    </div>
                    {isKycVerified ? (
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        ລັອກແລ້ວ
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {/* 3. Avatar Photo (Locked if KYC Verified) */}
                  <button
                    type="button"
                    disabled={isKycVerified}
                    onClick={() => {
                      if (isKycVerified) return;
                      setDraftAvatarPreview(currentCustomer.avatarUrl || null);
                      setEditProfileTab('avatar');
                    }}
                    className={`w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-colors ${
                      isKycVerified
                        ? 'border-slate-200 bg-slate-50/90 opacity-70 cursor-not-allowed'
                        : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                          isKycVerified
                            ? 'bg-slate-800 text-slate-300 border-slate-700'
                            : 'bg-slate-950 text-white border-slate-800'
                        }`}
                      >
                        {isKycVerified ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Camera className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          ປ່ຽນຮູບໂປຣໄຟລ໌
                        </p>
                        <p className="text-xs text-slate-500">
                          {isKycVerified
                            ? 'ບໍ່ສາມາດປ່ຽນໄດ້ຫຼັງຢືນຢັນຕົວຕົນ'
                            : 'ອັບໂຫຼດຮູບໂປຣໄຟລ໌ໃໝ່'}
                        </p>
                      </div>
                    </div>
                    {isKycVerified ? (
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        ລັອກແລ້ວ
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {/* 4. Avatar Frame (ALWAYS editable even after KYC verification) */}
                  <button
                    type="button"
                    onClick={() => {
                      setDraftFrameColor(currentCustomer.avatarFrameColor || 'none');
                      setEditProfileTab('frame');
                    }}
                    className="w-full p-3.5 rounded-2xl border border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-slate-950 text-white border border-slate-800 shadow-xs flex items-center justify-center shrink-0">
                        <Frame className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          ປ່ຽນກອບຮູບໂປຣໄຟລ໌
                        </p>
                        <p className="text-xs text-slate-500">
                          ເລືອກສີກອບຮູບຕາມຕ້ອງການ (ແກ້ໄຂໄດ້ຕະຫຼອດ)
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  {/* 5. Shipping Addresses (ທີ່ຢູ່ / ທີ່ຕັ້ງຈັດສົ່ງ) */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setEditProfileTab('address');
                    }}
                    className="w-full p-3.5 rounded-2xl border border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl bg-slate-950 text-white border border-slate-800 shadow-xs flex items-center justify-center shrink-0">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          ທີ່ຢູ່ / ທີ່ຕັ້ງຈັດສົ່ງ
                        </p>
                        <p className="text-xs text-slate-500">
                          ບັນທຶກແລ້ວ {currentCustomer.addresses.length}/{MAX_SAVED_ADDRESSES} ທີ່ຕັ້ງ (HAL / ອະນຸສິດ)
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  {/* 6. Wallet & Payment Methods (ກະເປົາເງິນ & ບັນຊີຮັບຊຳລະເງິນ) */}
                  {onAddBankAccount && onDeleteBankAccount && (
                    <button
                      type="button"
                      onClick={() => setEditProfileTab('wallet')}
                      className="w-full p-3.5 rounded-2xl border border-slate-200 hover:border-slate-400 hover:bg-slate-50/80 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-slate-950 text-white border border-slate-800 shadow-xs flex items-center justify-center shrink-0">
                          <Wallet className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">
                            ກະເປົາເງິນ & ບັນຊີຮັບຊຳລະເງິນ
                          </p>
                          <p className="text-xs text-slate-500">
                            ຜູກແລ້ວ {(currentCustomer.bankAccounts || []).length}/1 ບັນຊີທະນາຄານ
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  )}

                  {/* 7. Identity Verification (ຢືນຢັນຕົວຕົນ KYC) — consolidated inside ແກ້ໄຂໂປຣໄຟລ໌ */}
                  {onOpenKyc && (() => {
                    const kycStatus = currentCustomer.kyc?.status;
                    const isKycPending = kycStatus === 'pending';
                    const isKycRejected = kycStatus === 'rejected';
                    const kycRejectionReason = currentCustomer.kyc?.rejectionReason;
                    return (
                      <div className="pt-2 border-t border-slate-200 space-y-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isKycVerified) {
                              setKycLockedNotice((prev) => !prev);
                              return;
                            }
                            setShowEditProfileModal(false);
                            onOpenKyc();
                          }}
                          className={`w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                            isKycVerified
                              ? 'bg-emerald-50/70 border-emerald-200'
                              : isKycPending
                              ? 'bg-amber-50/80 hover:bg-amber-50 border-amber-300'
                              : isKycRejected
                              ? 'bg-rose-50/80 hover:bg-rose-50 border-rose-300'
                              : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/80'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative w-10 h-10 rounded-xl bg-slate-950 text-white border border-slate-800 flex items-center justify-center shrink-0 shadow-xs">
                              <ShieldCheck className="w-4 h-4 text-white" />
                              <span
                                className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
                                  isKycVerified
                                    ? 'bg-emerald-500'
                                    : isKycPending
                                    ? 'bg-amber-500 animate-pulse'
                                    : 'bg-rose-500'
                                }`}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900">
                                ຢືນຢັນຕົວຕົນ (KYC)
                              </p>
                              {isKycVerified ? (
                                <p className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  <span>ຢືນຢັນຕົວຕົນແລ້ວ</span>
                                </p>
                              ) : isKycPending ? (
                                <p className="text-xs font-bold text-amber-800 truncate">
                                  ລໍຖ້າແອັດມິນກວດສອບອະນຸມັດ
                                </p>
                              ) : isKycRejected ? (
                                <p className="text-xs font-bold text-rose-700 truncate">
                                  ຖືກປະຕິເສດ {kycRejectionReason ? `· ${kycRejectionReason}` : '— ກົດເພື່ອແກ້ໄຂ'}
                                </p>
                              ) : (
                                <p className="text-xs font-semibold text-rose-600">
                                  ກົດເພື່ອຢືນຢັນຕົວຕົນ
                                </p>
                              )}
                            </div>
                          </div>
                          {isKycVerified ? (
                            <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-sky-600 shrink-0" />
                          )}
                        </button>
                        {kycLockedNotice && isKycVerified && (
                          <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
                            {KYC_LOCKED_EXACT_MSG}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {editProfileTab === 'address' && (
                <div className="space-y-4">
                  {returnToCheckoutNotice && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>
                        {language === 'th'
                          ? 'เพิ่มและบันทึกที่อยู่เสร็จแล้ว ระบบจะพากลับไปหน้าชำระเงินทันที'
                          : language === 'en'
                          ? 'After saving your address, you will return directly to Checkout.'
                          : language === 'zh'
                          ? '保存地址后将自动返回结算页面'
                          : 'ຫຼັງຈາກບັນທຶກທີ່ຢູ່ສຳເລັດ ລະບົບຈະພາກັບໄປໜ້າຊຳລະເງິນທັນທີ'}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-700">
                      ທີ່ຕັ້ງຈັດສົ່ງທີ່ບັນທຶກໄວ້ ({currentCustomer.addresses.length}/
                      {MAX_SAVED_ADDRESSES})
                    </p>
                    {currentCustomer.addresses.length < MAX_SAVED_ADDRESSES ? (
                      <button
                        type="button"
                        onClick={() => setShowAddForm((prev) => !prev)}
                        className="btn-3d-red inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-full transition-all active:scale-[0.97] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                        <span>{showAddForm ? 'ປິດຟອມເພີ່ມ' : 'ເພີ່ມທີ່ຕັ້ງໃໝ່'}</span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                        ຄົບສູງສຸດ {MAX_SAVED_ADDRESSES}/{MAX_SAVED_ADDRESSES} ທີ່ຕັ້ງ
                      </span>
                    )}
                  </div>

                  {currentCustomer.addresses.length >= MAX_SAVED_ADDRESSES && (
                    <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
                      ເພີ່ມທີ່ຕັ້ງຈັດສົ່ງໄດ້ສູງສຸດ 3 ທີ່ຕັ້ງເທົ່ານັ້ນ — ຫາກຕ້ອງການເພີ່ມໃໝ່ ກະລຸນາລຶບທີ່ຕັ້ງທີ່ບໍ່ໄດ້ໃຊ້ອອກກ່ອນ
                    </div>
                  )}

                  {showAddForm && currentCustomer.addresses.length < MAX_SAVED_ADDRESSES && (
                    <ShippingLocationSelector
                      language={language}
                      confirmButtonLabel={t.saveLocationBtn}
                      onCancel={() => setShowAddForm(false)}
                      onConfirm={(sel) => {
                        if (currentCustomer.addresses.length >= MAX_SAVED_ADDRESSES) {
                          setShowAddForm(false);
                          return;
                        }
                        onAddAddress({
                          label: `${sel.province}${sel.district ? ` · ${sel.district}` : ''}`,
                          carrierId: sel.carrierId,
                          province: sel.province,
                          village: '',
                          district: sel.district,
                          branchName: sel.branchName,
                          addressDetail: sel.branchName,
                          shippingBranch: sel.shippingBranch,
                        });
                        setShowAddForm(false);
                        if (returnToCheckoutNotice) {
                          setShowEditProfileModal(false);
                        }
                      }}
                    />
                  )}

                  {currentCustomer.addresses.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-rose-50/50 border border-rose-100 text-center text-xs font-medium text-slate-500">
                      ຍັງບໍ່ມີທີ່ຕັ້ງຈັດສົ່ງທີ່ບັນທຶກໄວ້ ກະລຸນາກົດ &ldquo;ເພີ່ມທີ່ຕັ້ງໃໝ່&rdquo;
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentCustomer.addresses.map((addr) => {
                        const carrierInfo = getCarrierInfoByNameOrId(
                          addr.carrierId,
                          addr.shippingBranch
                        );
                        const branchDisplay = addr.branchName || addr.addressDetail || '';
                        return (
                          <div
                            key={addr.id}
                            className="p-3.5 rounded-2xl bg-[#F8FBFF] border border-sky-200/80 space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                {carrierInfo ? (
                                  <div className="ms-logo-box ms-logo-box-carrier w-10 h-10 rounded-xl p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                    <img
                                      src={carrierInfo.logoUrl}
                                      alt={carrierInfo.labels.lo}
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                ) : (
                                  <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                    <Truck className="w-4 h-4" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-xs font-extrabold text-[#0A2540] truncate">
                                    {carrierInfo ? carrierInfo.labels.lo : addr.shippingBranch}
                                  </p>
                                  <p className="text-xs font-semibold text-slate-600 truncate flex items-center gap-1 mt-0.5">
                                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                                    <span>
                                      {addr.province}
                                      {addr.district ? ` · ${addr.district}` : ''}
                                    </span>
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => onDeleteAddress(addr.id)}
                                className="btn-3d-red w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer"
                                aria-label="ລຶບທີ່ຕັ້ງ"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {branchDisplay && (
                              <p className="text-xs font-semibold text-rose-800 bg-white border border-rose-200/70 px-3 py-1.5 rounded-xl truncate">
                                ສາຂາ: {branchDisplay}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {editProfileTab === 'wallet' &&
                onAddBankAccount &&
                onDeleteBankAccount && (
                  <PaymentWalletSection
                    embedded
                    currentCustomer={currentCustomer}
                    language={language}
                    onAddBankAccount={onAddBankAccount}
                    onDeleteBankAccount={onDeleteBankAccount}
                  />
                )}

              {editProfileTab === 'name' && (
                <form onSubmit={handleSaveName} className="space-y-4">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ຊື່ *
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        ນາມສະກຸນ
                      </label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditProfileTab('menu')}
                      className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
                    >
                      ຍົກເລີກ
                    </button>
                    <button
                      type="submit"
                      data-save-guard="true"
                      disabled={
                        !firstName.trim() ||
                        [firstName.trim(), lastName.trim()]
                          .filter(Boolean)
                          .join(' ') === currentCustomer.fullName.trim()
                      }
                      className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>ຢືນຢັນ</span>
                    </button>
                  </div>
                </form>
              )}

              {editProfileTab === 'phone' && phoneStep === 'password' && (
                <form onSubmit={handleConfirmPassword} className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-100 text-xs space-y-1">
                    <p className="text-slate-500">ເບີໂທປັດຈຸບັນ</p>
                    <p className="font-mono-tabular text-sm font-bold text-sky-950">
                      {currentCustomer.phone}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ຢືນຢັນລະຫັດຜ່ານເພື່ອປ່ຽນເບີໂທ
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="ປ້ອນລະຫັດຜ່ານປັດຈຸບັນ"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                  {phoneError && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                      {phoneError}
                    </p>
                  )}
                  <button
                    type="submit"
                    data-save-guard="true"
                    disabled={!passwordInput.trim()}
                    className="w-full px-4 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                  >
                    ຢືນຢັນລະຫັດຜ່ານ
                  </button>
                </form>
              )}

              {editProfileTab === 'phone' && phoneStep === 'new-phone' && (
                <form onSubmit={handleSaveNewPhone} className="space-y-4">
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{currentCustomer.phone} · ຢືນຢັນລະຫັດຜ່ານສຳເລັດ</span>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      ເບີໂທລະສັບໃໝ່
                    </label>
                    <div className="relative">
                      <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={newPhoneInput}
                        onChange={(e) => setNewPhoneInput(e.target.value)}
                        placeholder="020xxxxxxxx"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono-tabular bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                  {phoneError && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                      {phoneError}
                    </p>
                  )}
                  <button
                    type="submit"
                    data-save-guard="true"
                    disabled={
                      !newPhoneInput.trim() ||
                      newPhoneInput.trim() === currentCustomer.phone.trim()
                    }
                    className="w-full px-4 py-3 text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl transition-colors"
                  >
                    ຢືນຢັນ
                  </button>
                </form>
              )}

              {editProfileTab === 'avatar' && (
                <div className="space-y-4">
                  <div className="flex flex-col items-center gap-3 py-2">
                    <div className="w-36 h-36 rounded-2xl border-2 border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shadow-xs">
                      {draftAvatarPreview ? (
                        <img
                          src={draftAvatarPreview}
                          alt={currentCustomer.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-12 h-12 text-sky-400" />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      <span>ເລືອກຮູບພາບໃໝ່ຈາກເຄື່ອງ</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditProfileTab('menu')}
                      className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
                    >
                      ຍົກເລີກ
                    </button>
                    <button
                      type="button"
                      data-save-guard="true"
                      disabled={
                        !draftAvatarPreview ||
                        draftAvatarPreview === (currentCustomer.avatarUrl || '')
                      }
                      onClick={handleConfirmAvatarChange}
                      className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>ຢືນຢັນ</span>
                    </button>
                  </div>
                </div>
              )}

              {editProfileTab === 'frame' && (
                <div className="space-y-4">
                  <div className="flex flex-col items-center gap-2 py-2">
                    <div
                      style={
                        draftFrameColor !== 'none'
                          ? { borderColor: draftFrameColor }
                          : undefined
                      }
                      className={`w-28 h-28 aspect-square rounded-2xl transition-all ${
                        draftFrameColor !== 'none'
                          ? `border-[4px] p-[3px] bg-white shadow-sm ${
                              draftFrameColor === '#FFFFFF' ? 'ring-1 ring-slate-200' : ''
                            }`
                          : 'border-2 border-sky-200 bg-sky-50'
                      }`}
                    >
                      <div className="w-full h-full rounded-[10px] overflow-hidden bg-sky-50 flex items-center justify-center">
                        {currentCustomer.avatarUrl ? (
                          <img
                            src={currentCustomer.avatarUrl}
                            alt={currentCustomer.fullName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-10 h-10 text-sky-500" />
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {AVATAR_FRAME_OPTIONS.find((opt) => opt.hex === draftFrameColor)
                        ?.labels.lo || ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {AVATAR_FRAME_OPTIONS.map((opt) => {
                      const isSelected = draftFrameColor === opt.hex;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDraftFrameColor(opt.hex)}
                          className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1.5 transition-all ${
                            isSelected
                              ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-500'
                              : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            style={
                              opt.hex === 'none'
                                ? undefined
                                : { backgroundColor: opt.hex }
                            }
                            className={`w-7 h-7 rounded-lg flex items-center justify-center border ${
                              opt.hex === 'none'
                                ? 'bg-slate-100 border-dashed border-slate-400 text-slate-500'
                                : opt.hex === '#FFFFFF'
                                ? 'border-slate-300'
                                : 'border-black/10'
                            }`}
                          >
                            {isSelected && (
                              <Check
                                className={`w-4 h-4 stroke-[3] ${
                                  opt.hex === '#FFFFFF' ||
                                  opt.hex === '#EAB308' ||
                                  opt.hex === 'none'
                                    ? 'text-slate-900'
                                    : 'text-white'
                                }`}
                              />
                            )}
                          </span>
                          <span className="text-[11px] font-medium text-slate-700 leading-tight line-clamp-1">
                            {opt.labels.lo}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setEditProfileTab('menu')}
                      className="px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl"
                    >
                      ຍົກເລີກ
                    </button>
                    <button
                      type="button"
                      data-save-guard="true"
                      disabled={
                        draftFrameColor ===
                        (currentCustomer.avatarFrameColor || 'none')
                      }
                      onClick={handleConfirmFramePicker}
                      className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Check className="w-4 h-4" />
                      <span>ຢືນຢັນ</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
};
