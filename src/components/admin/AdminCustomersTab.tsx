import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  KeyRound,
  MapPin,
  Monitor,
  Phone,
  Plus,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Tablet,
  Trash2,
  Unlock,
  Upload,
  User,
  UserPlus,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AppLanguage,
  CustomerBankId,
  CustomerKycData,
  CustomerProfile,
  OrderRecord,
  SavedAddress,
  SavedBankAccount,
} from '../../types/shop';
import { ADMIN_I18N } from '../../i18n/adminTranslations';
import { useCurrency } from '../../context/CurrencyContext';
import { LOGO_KYC_URL } from '../../data/brandLogos';
import { CUSTOMER_BANK_OPTIONS } from '../BankLogos';
import { compressImageFileToDataUrl } from '../../utils/safeImage';
import { ImageLightboxModal } from '../ImageLightboxModal';
import { AdminPasswordConfirmModal } from './AdminPasswordConfirmModal';
import { adminBulkCustomersActionOnServer } from '../../services/accountSyncService';
import { adminSetCustomerBlockedInCloud } from '../../services/firebaseDb';

function formatOfflineDurationLao(lastActiveAt: number | undefined, nowTs: number): string {
  if (!lastActiveAt || !Number.isFinite(lastActiveAt)) {
    return 'ຍັງບໍ່ມີຂໍ້ມູນອອນລາຍ';
  }
  const diffMs = Math.max(0, nowTs - lastActiveAt);
  const totalMinutes = Math.floor(diffMs / 60_000);
  if (totalMinutes < 2) return 'ອອຟລາຍຫາກໍອອກ';
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `ອອຟລາຍ ${days} ມື້ ${hours} ຊົ່ວໂມງກ່ອນ`;
  if (hours > 0) return `ອອຟລາຍ ${hours} ຊົ່ວໂມງ ${mins} ນາທີກ່ອນ`;
  return `ອອຟລາຍ ${mins} ນາທີກ່ອນ`;
}

function renderDeviceIcon(device?: string) {
  const d = (device || '').toLowerCase();
  if (d.includes('ipad')) return <Tablet className="w-3 h-3 shrink-0" />;
  if (d.includes('iphone') || d.includes('android')) return <Smartphone className="w-3 h-3 shrink-0" />;
  return <Monitor className="w-3 h-3 shrink-0" />;
}

interface SheetCustomerRow {
  customerId: string;
  registeredAt: string;
  fullName: string;
  phone: string;
  otpStatus: string;
}

export interface AdminCreateCustomerPayload {
  fullName: string;
  phone: string;
  password: string;
  avatarUrl?: string;
  addresses?: SavedAddress[];
  bankAccounts?: SavedBankAccount[];
}

export interface AdminUpdateCustomerPayload {
  fullName?: string;
  phone?: string;
  avatarUrl?: string | null;
  addresses?: SavedAddress[];
  bankAccounts?: SavedBankAccount[];
  newPassword?: string;
}

interface AdminCustomersTabProps {
  language: AppLanguage;
  customers: CustomerProfile[];
  sheetCustomers: SheetCustomerRow[];
  orders: OrderRecord[];
  onResetCustomerPassword: (customerId: string, newPassword: string) => void;
  onInspectCustomerOrders: (searchValue: string) => void;
  onAdminUpdateCustomerKyc?: (
    customerId: string,
    nextKyc: CustomerKycData,
    nextBankAccounts: SavedBankAccount[]
  ) => void;
  onApproveCustomerKyc?: (customerId: string) => void;
  onRejectCustomerKyc?: (customerId: string, reason: string) => void;
  onAdminCreateCustomer?: (payload: AdminCreateCustomerPayload) => Promise<void>;
  onAdminUpdateCustomer?: (
    customerId: string,
    payload: AdminUpdateCustomerPayload
  ) => Promise<void>;
  onToggleBlockCustomer?: (customerId: string, blocked: boolean) => Promise<void>;
  onDeleteCustomer?: (customerId: string) => Promise<void>;
  onCustomersBulkUpdated?: () => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  language,
  customers,
  sheetCustomers,
  orders,
  onResetCustomerPassword,
  onInspectCustomerOrders,
  onAdminUpdateCustomerKyc,
  onApproveCustomerKyc,
  onRejectCustomerKyc,
  onAdminCreateCustomer,
  onAdminUpdateCustomer,
  onToggleBlockCustomer,
  onDeleteCustomer,
  onCustomersBulkUpdated,
}) => {
  const t = ADMIN_I18N[language] || ADMIN_I18N.lo;
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState('');
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleteConfirmOpen, setBulkDeleteConfirmOpen] = useState(false);
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [newPassDraft, setNewPassDraft] = useState('');
  const [resetSuccessId, setResetSuccessId] = useState<string | null>(null);
  const [kycModalCustomer, setKycModalCustomer] = useState<CustomerProfile | null>(null);
  const [kycDraft, setKycDraft] = useState<CustomerKycData | null>(null);
  const [rejectTargetCustomer, setRejectTargetCustomer] = useState<CustomerProfile | null>(null);
  const [rejectReasonDraft, setRejectReasonDraft] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState('');
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);
  const [inspectedCustomerId, setInspectedCustomerId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTs(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // Admin Create New Customer modal state
  const createAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [createFullName, setCreateFullName] = useState('');
  const [createPhone, setCreatePhone] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createAvatarUrl, setCreateAvatarUrl] = useState<string>('');
  const [createProvince, setCreateProvince] = useState('');
  const [createDistrict, setCreateDistrict] = useState('');
  const [createVillage, setCreateVillage] = useState('');
  const [createShippingBranch, setCreateShippingBranch] = useState('');
  const [createBankId, setCreateBankId] = useState<CustomerBankId>('bcel_one');
  const [createBankAccName, setCreateBankAccName] = useState('');
  const [createBankAccNumber, setCreateBankAccNumber] = useState('');
  const [createCustomerBusy, setCreateCustomerBusy] = useState(false);
  const [createCustomerError, setCreateCustomerError] = useState('');

  // Admin Edit Customer Full Profile modal state
  const editAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerProfile | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null);
  const [editNewPassword, setEditNewPassword] = useState('');
  const [editAddresses, setEditAddresses] = useState<SavedAddress[]>([]);
  const [editHasBank, setEditHasBank] = useState(false);
  const [editBankId, setEditBankId] = useState<CustomerBankId>('bcel_one');
  const [editBankAccName, setEditBankAccName] = useState('');
  const [editBankAccNumber, setEditBankAccNumber] = useState('');
  const [editCustomerBusy, setEditCustomerBusy] = useState(false);
  const [editCustomerError, setEditCustomerError] = useState('');
  const [customerActionBanner, setCustomerActionBanner] = useState<string | null>(null);
  const [deleteModalCustomer, setDeleteModalCustomer] = useState<CustomerProfile | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busyCustomerActionId, setBusyCustomerActionId] = useState<string | null>(null);

  const handleToggleBlock = async (customer: CustomerProfile) => {
    if (!onToggleBlockCustomer) return;
    setBusyCustomerActionId(customer.customerId);
    try {
      const nextBlocked = !customer.blocked;
      await onToggleBlockCustomer(customer.customerId, nextBlocked);
      setCustomerActionBanner(
        nextBlocked
          ? `ບລັອກບັນຊີ "${customer.fullName}" (${customer.phone}) ແລ້ວ — ບໍ່ສາມາດເຂົ້າສູ່ລະບົບ ຫຼື ສະໝັກໃໝ່ໄດ້`
          : `ປົດບລັອກບັນຊີ "${customer.fullName}" (${customer.phone}) ແລ້ວ`
      );
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } catch (err) {
      setCustomerActionBanner(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດອັບເດດສະຖານະບລັອກໄດ້'
      );
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } finally {
      setBusyCustomerActionId(null);
    }
  };

  const handleConfirmDelete = async (customer: CustomerProfile) => {
    if (!onDeleteCustomer) return;
    setBusyCustomerActionId(customer.customerId);
    setDeleteError(null);
    try {
      await onDeleteCustomer(customer.customerId);
      setDeleteModalCustomer(null);
      if (inspectedCustomerId === customer.customerId) {
        setInspectedCustomerId(null);
      }
      if (editingCustomer?.customerId === customer.customerId) {
        setEditingCustomer(null);
      }
      setCustomerActionBanner(
        `ລຶບບັນຊີ "${customer.fullName}" ອອກຈາກລະບົບແລ້ວ — ເບີ ${customer.phone} ສາມາດສະໝັກສະມາຊິກໃໝ່ໄດ້ປົກກະຕິ`
      );
      window.setTimeout(() => setCustomerActionBanner(null), 4500);
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດລຶບບັນຊີລູກຄ້າໄດ້ ກະລຸນາລອງໃໝ່'
      );
    } finally {
      setBusyCustomerActionId(null);
    }
  };

  const openCreateCustomerModal = () => {
    setCreateFullName('');
    setCreatePhone('');
    setCreatePassword('');
    setCreateAvatarUrl('');
    setCreateProvince('');
    setCreateDistrict('');
    setCreateVillage('');
    setCreateShippingBranch('');
    setCreateBankId('bcel_one');
    setCreateBankAccName('');
    setCreateBankAccNumber('');
    setCreateCustomerError('');
    setShowCreateCustomerModal(true);
  };

  const handleSubmitCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAdminCreateCustomer) return;
    setCreateCustomerError('');
    const cleanName = createFullName.trim();
    const cleanPhone = createPhone.trim();
    const cleanPass = createPassword.trim();
    if (!cleanName) {
      setCreateCustomerError('ກະລຸນາປ້ອນຊື່-ນາມສະກຸນລູກຄ້າ');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 6) {
      setCreateCustomerError('ກະລຸນາປ້ອນເບີໂທລະສັບທີ່ຖືກຕ້ອງຢ່າງໜ້ອຍ 6 ຫຼັກ');
      return;
    }
    if (cleanPass.length < 4) {
      setCreateCustomerError('ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ');
      return;
    }

    const addresses: SavedAddress[] = [];
    if (createProvince.trim() || createShippingBranch.trim() || createVillage.trim()) {
      addresses.push({
        id: `addr-${Date.now()}`,
        label: 'ທີ່ຢູ່ຫຼັກ',
        province: createProvince.trim() || 'Vientiane',
        district: createDistrict.trim() || undefined,
        village: createVillage.trim() || undefined,
        shippingBranch:
          createShippingBranch.trim() ||
          [createVillage.trim(), createDistrict.trim(), createProvince.trim()]
            .filter(Boolean)
            .join(', ') ||
          'ສາຂາຫຼັກ',
      });
    }

    const bankAccounts: SavedBankAccount[] = [];
    if (createBankAccName.trim() && createBankAccNumber.replace(/\D/g, '').length >= 6) {
      const bankOpt =
        CUSTOMER_BANK_OPTIONS.find((b) => b.id === createBankId) ||
        CUSTOMER_BANK_OPTIONS[0];
      bankAccounts.push({
        id: `bank-${Date.now()}`,
        bankId: bankOpt.id,
        bankName: bankOpt.shortName,
        accountName: createBankAccName.trim(),
        accountNumber: createBankAccNumber.replace(/\D/g, ''),
        createdAt: new Date().toLocaleString('lo-LA'),
      });
    }

    setCreateCustomerBusy(true);
    try {
      await onAdminCreateCustomer({
        fullName: cleanName,
        phone: cleanPhone,
        password: cleanPass,
        avatarUrl: createAvatarUrl || undefined,
        addresses,
        bankAccounts,
      });
      setShowCreateCustomerModal(false);
      setCustomerActionBanner(`ລົງທະບຽນລູກຄ້າ "${cleanName}" ສຳເລັດແລ້ວ`);
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } catch (err) {
      setCreateCustomerError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດລົງທະບຽນລູກຄ້າໃໝ່ໄດ້'
      );
    } finally {
      setCreateCustomerBusy(false);
    }
  };

  const openEditCustomerModal = (customer: CustomerProfile) => {
    setEditingCustomer(customer);
    setEditFullName(customer.fullName || '');
    setEditPhone(customer.phone || '');
    setEditAvatarUrl(customer.avatarUrl || null);
    setEditNewPassword('');
    setEditAddresses(
      Array.isArray(customer.addresses)
        ? customer.addresses.map((a) => ({ ...a }))
        : []
    );
    const primaryBank = customer.bankAccounts?.[0];
    if (primaryBank) {
      setEditHasBank(true);
      setEditBankId(primaryBank.bankId || 'bcel_one');
      setEditBankAccName(primaryBank.accountName || '');
      setEditBankAccNumber(primaryBank.accountNumber || '');
    } else {
      setEditHasBank(false);
      setEditBankId('bcel_one');
      setEditBankAccName('');
      setEditBankAccNumber('');
    }
    setEditCustomerError('');
  };

  const handleSubmitEditCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer || !onAdminUpdateCustomer) return;
    setEditCustomerError('');

    // Bypass required fields for Admin edits: fall back cleanly to existing values if left untouched/blank
    const cleanName = editFullName.trim() || editingCustomer.fullName || 'ລູກຄ້າ';
    const cleanPhone = editPhone.trim() || editingCustomer.phone || '';
    const cleanPass = editNewPassword.trim();

    const sanitizedAddresses: SavedAddress[] = editAddresses
      .filter(
        (a) =>
          (a.province || '').trim() ||
          (a.district || '').trim() ||
          (a.village || '').trim() ||
          (a.shippingBranch || '').trim()
      )
      .slice(0, 3)
      .map((a, idx) => ({
        ...a,
        id: a.id || `addr-${Date.now()}-${idx}`,
        label: a.label?.trim() || `ທີ່ຢູ່ ${idx + 1}`,
        province: a.province?.trim() || '',
        shippingBranch: a.shippingBranch?.trim() || a.province?.trim() || '-',
      }));

    let nextBanks: SavedBankAccount[] = [];
    if (editHasBank) {
      const cleanAccName = editBankAccName.trim();
      const cleanAccNum = editBankAccNumber.replace(/\D/g, '');
      if (cleanAccName || cleanAccNum) {
        const bankOpt =
          CUSTOMER_BANK_OPTIONS.find((b) => b.id === editBankId) ||
          CUSTOMER_BANK_OPTIONS[0];
        nextBanks = [
          {
            id:
              editingCustomer.bankAccounts?.[0]?.id ||
              `bank-${editingCustomer.customerId}`,
            bankId: bankOpt.id,
            bankName: bankOpt.shortName,
            accountName: cleanAccName || cleanName,
            accountNumber: cleanAccNum || '-',
            createdAt:
              editingCustomer.bankAccounts?.[0]?.createdAt ||
              new Date().toLocaleString('lo-LA'),
            lockedByKyc: editingCustomer.bankAccounts?.[0]?.lockedByKyc,
          },
        ];
      }
    }

    setEditCustomerBusy(true);
    try {
      await onAdminUpdateCustomer(editingCustomer.customerId, {
        fullName: cleanName,
        phone: cleanPhone,
        avatarUrl: editAvatarUrl,
        addresses: sanitizedAddresses,
        bankAccounts: nextBanks,
        newPassword: cleanPass || undefined,
      });
      setEditingCustomer(null);
      setCustomerActionBanner(`ບັນທຶກການແກ້ໄຂຂໍ້ມູນລູກຄ້າ "${cleanName}" ສຳເລັດແລ້ວ`);
      window.setTimeout(() => setCustomerActionBanner(null), 4000);
    } catch (err) {
      setEditCustomerError(
        err instanceof Error ? err.message : 'ບໍ່ສາມາດບັນທຶກການແກ້ໄຂຂໍ້ມູນລູກຄ້າໄດ້'
      );
    } finally {
      setEditCustomerBusy(false);
    }
  };

  const kycUi = useMemo(() => {
    if (language === 'th') {
      return {
        queueTitle: 'รายการคำขอยืนยันตัวตน (KYC) รออนุมัติ',
        queueSubtitle: 'ตรวจสอบเอกสารและรูปใบหน้าให้ครบถ้วนก่อนกดอนุมัติ หรือกดปฏิเสธพร้อมระบุเหตุผลส่งไปยังกล่องแจ้งเตือนลูกค้า',
        pendingBadge: 'รอตรวจสอบอนุมัติ',
        verifiedBadge: 'KYC อนุมัติแล้ว',
        rejectedBadge: 'ถูกปฏิเสธ KYC',
        unverifiedBadge: 'ยังไม่ยืนยัน KYC',
        approveBtn: 'อนุมัติ KYC',
        rejectBtn: 'ปฏิเสธ (ระบุเหตุผล)',
        submittedLabel: 'ส่งคำขอเมื่อ',
        docSelfieLabel: 'รูปถ่ายคู่เอกสาร',
        liveFaceLabel: 'รูปสแกนใบหน้าสด',
        rejectModalTitle: 'ปฏิเสธคำขอยืนยันตัวตน (KYC)',
        rejectModalSubtitle: 'กรุณาระบุเหตุผลหรือสิ่งที่ลูกค้าต้องแก้ไข ข้อความนี้จะส่งเข้ากล่องแจ้งเตือนของลูกค้าทันที',
        quickReasonsLabel: 'เลือกเหตุผลด่วน:',
        quickReasons: [
          'รูปถ่ายเอกสารไม่ชัดเจน กรุณาถ่ายใหม่ในที่สว่าง',
          'ชื่อ-นามสกุลหรือเลขเอกสารไม่ตรงกับข้อมูลที่กรอก',
          'รูปสแกนใบหน้าไม่ตรงกับรูปบนเอกสารยืนยันตัวตน',
          'ชื่อบัญชีหรือเลขบัญชีธนาคารไม่ตรงกับชื่อผู้ยืนยันตัวตน',
        ],
        commentLabel: 'เหตุผล / คำแนะนำสำหรับลูกค้า *',
        commentPlaceholder: 'พิมพ์เหตุผลที่ปฏิเสธ เช่น เอกสารเบลอไม่เห็นเลขบัตร หรือ ข้อมูลไม่ตรงกัน...',
        commentRequiredErr: 'กรุณากรอกเหตุผลที่ปฏิเสธเพื่อให้ลูกค้าทราบและนำไปแก้ไขได้ถูกต้อง',
        confirmRejectBtn: 'ยืนยันปฏิเสธและส่งแจ้งเตือนลูกค้า',
        cancelBtn: 'ยกเลิก',
        lastRejectReason: 'เหตุผลที่ปฏิเสธล่าสุด:',
      };
    }
    if (language === 'en') {
      return {
        queueTitle: 'Pending KYC Verification Requests',
        queueSubtitle: 'Review identity documents and live face photos before approving, or reject with a reason sent directly to customer notifications.',
        pendingBadge: 'Pending Approval',
        verifiedBadge: 'KYC Verified',
        rejectedBadge: 'KYC Rejected',
        unverifiedBadge: 'Unverified KYC',
        approveBtn: 'Approve KYC',
        rejectBtn: 'Reject with Reason',
        submittedLabel: 'Submitted',
        docSelfieLabel: 'Document Selfie',
        liveFaceLabel: 'Live Face Scan',
        rejectModalTitle: 'Reject KYC Request',
        rejectModalSubtitle: 'Enter a clear rejection reason. This comment will be delivered directly to the customer notification inbox.',
        quickReasonsLabel: 'Quick reasons:',
        quickReasons: [
          'Document photo is blurry or unreadable — please retake in bright lighting',
          'Full name or document number does not match the ID card',
          'Live face scan does not match the identity document',
          'Bank account name/number does not match the applicant',
        ],
        commentLabel: 'Rejection Reason / Comment for Customer *',
        commentPlaceholder: 'Enter reason for rejection (e.g., blurry document, mismatched name)...',
        commentRequiredErr: 'Please enter a rejection reason so the customer knows what to fix.',
        confirmRejectBtn: 'Confirm Reject & Notify Customer',
        cancelBtn: 'Cancel',
        lastRejectReason: 'Last rejection reason:',
      };
    }
    if (language === 'zh') {
      return {
        queueTitle: '待审核实名认证 (KYC) 列表',
        queueSubtitle: '请核对证件照与人脸识别照片后批准，或拒绝并填写原因发送至客户通知箱。',
        pendingBadge: '待审核',
        verifiedBadge: 'KYC 已通过',
        rejectedBadge: 'KYC 已拒绝',
        unverifiedBadge: '未认证 KYC',
        approveBtn: '批准 KYC',
        rejectBtn: '拒绝并填写原因',
        submittedLabel: '提交时间',
        docSelfieLabel: '手持证件照',
        liveFaceLabel: '实时人脸照片',
        rejectModalTitle: '拒绝实名认证 (KYC)',
        rejectModalSubtitle: '请填写拒绝原因，系统将立即发送至客户通知箱以便其修改重交。',
        quickReasonsLabel: '快捷原因：',
        quickReasons: [
          '证件照片模糊不清，请在光线充足处重新拍摄',
          '填写的姓名或证件号码与证件不一致',
          '人脸照片与身份证件照片不匹配',
          '银行账户姓名或账号与申请人信息不一致',
        ],
        commentLabel: '拒绝原因 / 给客户的修改说明 *',
        commentPlaceholder: '请输入拒绝原因...',
        commentRequiredErr: '请填写拒绝原因以便客户修改。',
        confirmRejectBtn: '确认拒绝并通知客户',
        cancelBtn: '取消',
        lastRejectReason: '上次拒绝原因：',
      };
    }
    return {
      queueTitle: 'ລາຍການຄຳຂໍຢືນຢັນຕົວຕົນ (KYC) ລໍຖ້າອະນຸມັດ',
      queueSubtitle: 'ກວດສອບເອກະສານ ແລະ ຮູບໃບໜ້າໃຫ້ຄົບຖ້ວນກ່ອນກົດອະນຸມັດ ຫຼື ກົດປະຕິເສດພ້ອມລະບຸເຫດຜົນສົ່ງໄປຍັງກ່ອງແຈ້ງເຕືອນລູກຄ້າ',
      pendingBadge: 'ລໍຖ້າກວດສອບອະນຸມັດ',
      verifiedBadge: 'KYC ອະນຸມັດແລ້ວ',
      rejectedBadge: 'ຖືກປະຕິເສດ KYC',
      unverifiedBadge: 'ຍັງບໍ່ຢືນຢັນ KYC',
      approveBtn: 'ອະນຸມັດ KYC',
      rejectBtn: 'ປະຕິເສດ (ລະບຸເຫດຜົນ)',
      submittedLabel: 'ສົ່ງຄຳຂໍເມື່ອ',
      docSelfieLabel: 'ຮູບຖືເອກະສານ',
      liveFaceLabel: 'ຮູບສະແກນໃບໜ້າສົດ',
      rejectModalTitle: 'ປະຕິເສດຄຳຂໍຢືນຢັນຕົວຕົນ (KYC)',
      rejectModalSubtitle: 'ກະລຸນາລະບຸເຫດຜົນ ຫຼື ສິ່ງທີ່ລູກຄ້າຕ້ອງແກ້ໄຂ ຂໍ້ຄວາມນີ້ຈະສົ່ງເຂົ້າກ່ອງແຈ້ງເຕືອນຂອງລູກຄ້າທັນທີ',
      quickReasonsLabel: 'ເລືອກເຫດຜົນດ່ວນ:',
      quickReasons: [
        'ເອກະສານບໍ່ຊັດເຈນ ກະລຸນາຖ່າຍໃໝ່ໃນບ່ອນທີ່ມີແສງສະຫວ່າງພຽງພໍ',
        'ຊື່-ນາມສະກຸນ ຫຼື ເລກເອກະສານບໍ່ກົງກັບຂໍ້ມູນທີ່ປ້ອນ',
        'ຮູບສະແກນໃບໜ້າບໍ່ກົງກັບຮູບເທິງເອກະສານຢືນຢັນຕົວຕົນ',
        'ຂໍ້ມູນບັນຊີທະນາຄານບໍ່ກົງກັບຊື່ຜູ້ຢືນຢັນຕົວຕົນ',
      ],
      commentLabel: 'ເຫດຜົນ / ຄຳແນະນຳສຳລັບລູກຄ້າ *',
      commentPlaceholder: 'ພິມເຫດຜົນທີ່ປະຕິເສດ ເຊັ່ນ ເອກະສານບໍ່ຊັດເຈນ ຫຼື ຂໍ້ມູນບໍ່ກົງກັນ...',
      commentRequiredErr: 'ກະລຸນາປ້ອນເຫດຜົນທີ່ປະຕິເສດ ເພື່ອໃຫ້ລູກຄ້າຮັບຊາບ ແລະ ນຳໄປແກ້ໄຂໄດ້ຖືກຕ້ອງ',
      confirmRejectBtn: 'ຢືນຢັນປະຕິເສດ ແລະ ສົ່ງແຈ້ງເຕືອນລູກຄ້າ',
      cancelBtn: 'ຍົກເລີກ',
      lastRejectReason: 'ເຫດຜົນທີ່ປະຕິເສດຫຼ້າສຸດ:',
    };
  }, [language]);

  const pendingKycCustomers = useMemo(
    () => customers.filter((c) => c.kyc?.status === 'pending'),
    [customers]
  );

  const mergedCustomers = useMemo(() => {
    const normalizePhoneKey = (raw: string): string => {
      const digits = (raw || '').replace(/\D/g, '');
      if (!digits) return '';
      if (/^008560?[23]0\d{7,8}$/.test(digits)) return digits.replace(/^008560?/, '0');
      if (/^8560?[23]0\d{7,8}$/.test(digits)) return digits.replace(/^8560?/, '0');
      if (/^20\d{8}$/.test(digits)) return `0${digits}`;
      if (/^30\d{7}$/.test(digits)) return `0${digits}`;
      return digits;
    };

    const result: CustomerProfile[] = [];
    const indexById = new Map<string, number>();
    const indexByPhone = new Map<string, number>();

    const upsert = (entry: CustomerProfile, preferIncoming: boolean) => {
      const idKey = (entry.customerId || '').trim();
      const phoneKey = normalizePhoneKey(entry.phone || '');
      const existingIdx =
        (idKey && indexById.has(idKey) ? indexById.get(idKey) : undefined) ??
        (phoneKey && indexByPhone.has(phoneKey) ? indexByPhone.get(phoneKey) : undefined);

      if (existingIdx !== undefined) {
        if (preferIncoming) {
          const prev = result[existingIdx];
          result[existingIdx] = {
            ...prev,
            ...entry,
            firebaseUid: entry.firebaseUid || prev.firebaseUid,
            kyc: entry.kyc || prev.kyc,
            addresses: entry.addresses?.length ? entry.addresses : prev.addresses,
            bankAccounts: entry.bankAccounts?.length ? entry.bankAccounts : prev.bankAccounts,
          };
          if (idKey) indexById.set(idKey, existingIdx);
          if (phoneKey) indexByPhone.set(phoneKey, existingIdx);
        }
        return;
      }

      const nextIdx = result.length;
      result.push(entry);
      if (idKey) indexById.set(idKey, nextIdx);
      if (phoneKey) indexByPhone.set(phoneKey, nextIdx);
    };

    customers.forEach((c) => upsert(c, true));

    sheetCustomers.forEach((sc) => {
      upsert(
        {
          customerId: sc.customerId,
          fullName: sc.fullName,
          phone: sc.phone,
          password: '',
          otpVerified: true,
          registeredAt: sc.registeredAt,
          addresses: [],
          bankAccounts: [],
        },
        false
      );
    });

    return result;
  }, [customers, sheetCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mergedCustomers;
    return mergedCustomers.filter((c) => {
      const bankMatch = (c.bankAccounts || []).some(
        (b) =>
          b.accountName.toLowerCase().includes(q) ||
          b.accountNumber.toLowerCase().includes(q) ||
          b.bankName.toLowerCase().includes(q)
      );
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.customerId.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        bankMatch
      );
    });
  }, [mergedCustomers, query]);

  const orderStatsByCustomer = useMemo(() => {
    const stats: Record<string, { count: number; totalSpent: number }> = {};
    orders.forEach((o) => {
      const key = o.customerId;
      if (!stats[key]) stats[key] = { count: 0, totalSpent: 0 };
      stats[key].count += 1;
      if (o.paymentStatus === 'ຈ່າຍແລ້ວ') {
        stats[key].totalSpent += o.total;
      }
    });
    return stats;
  }, [orders]);

  const handleConfirmResetPassword = (customerId: string) => {
    const trimmed = newPassDraft.trim();
    if (trimmed.length < 4) return;
    onResetCustomerPassword(customerId, trimmed);
    setResetTargetId(null);
    setNewPassDraft('');
    setResetSuccessId(customerId);
    window.setTimeout(() => setResetSuccessId(null), 2500);
  };

  const handleConfirmRejectKyc = () => {
    if (!rejectTargetCustomer || !onRejectCustomerKyc) return;
    const trimmed = rejectReasonDraft.trim();
    if (!trimmed) {
      setRejectReasonError(kycUi.commentRequiredErr);
      return;
    }
    onRejectCustomerKyc(rejectTargetCustomer.customerId, trimmed);
    setRejectTargetCustomer(null);
    setRejectReasonDraft('');
    setRejectReasonError('');
  };

  return (
    <div className="space-y-5">
      {/* Pending KYC Approval Queue */}
      {pendingKycCustomers.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFDF5] to-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-amber-200/80">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs animate-pulse">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-amber-950 flex flex-wrap items-center gap-2">
                  <span>{kycUi.queueTitle}</span>
                  <span className="font-mono-tabular text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-500 text-white">
                    {pendingKycCustomers.length}
                  </span>
                </h3>
                <p className="text-xs text-amber-900/85 mt-0.5">
                  {kycUi.queueSubtitle}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {pendingKycCustomers.map((customer) => {
              const kyc = customer.kyc!;
              return (
                <div
                  key={`pending-kyc-${customer.customerId}`}
                  className="bg-white rounded-2xl border border-amber-200 p-4 space-y-3.5 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">
                          {kyc.fullName || customer.fullName}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200">
                          {customer.customerId}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>{kycUi.pendingBadge}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-mono-tabular mt-1">
                        {customer.phone} · {kyc.countryLabel} · {kyc.docType.toUpperCase()} {kyc.docNumber}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {kyc.bankName}: <strong>{kyc.bankAccountName}</strong> ({kyc.bankAccountNumber})
                      </p>
                      {(kyc.submittedAt || kyc.verifiedAt) && (
                        <p className="text-[11px] text-amber-800 mt-0.5 font-mono-tabular">
                          {kycUi.submittedLabel}: {kyc.submittedAt || kyc.verifiedAt}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Document & Live Face Scan Preview */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {kyc.docSelfiePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomPhotoUrl(kyc.docSelfiePhotoUrl)}
                        className="group relative rounded-xl overflow-hidden border border-sky-200 text-left cursor-pointer"
                      >
                        <img
                          src={kyc.docSelfiePhotoUrl}
                          alt={kycUi.docSelfieLabel}
                          className="w-full h-32 object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                          {kycUi.docSelfieLabel}
                        </span>
                      </button>
                    )}
                    {kyc.liveFacePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setZoomPhotoUrl(kyc.liveFacePhotoUrl)}
                        className="group relative rounded-xl overflow-hidden border border-sky-200 text-left cursor-pointer"
                      >
                        <img
                          src={kyc.liveFacePhotoUrl}
                          alt={kycUi.liveFaceLabel}
                          className="w-full h-32 object-cover group-hover:scale-105 transition-transform"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold">
                          {kycUi.liveFaceLabel}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Approve / Reject Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {onApproveCustomerKyc && (
                      <button
                        type="button"
                        onClick={() => onApproveCustomerKyc(customer.customerId)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{kycUi.approveBtn}</span>
                      </button>
                    )}
                    {onRejectCustomerKyc && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectTargetCustomer(customer);
                          setRejectReasonDraft('');
                          setRejectReasonError('');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border-2 border-rose-300 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{kycUi.rejectBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Header & Search */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              {t.customersTitle(mergedCustomers.length)}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.customersSubtitle}
            </p>
          </div>
          {onAdminCreateCustomer && (
            <button
              type="button"
              onClick={openCreateCustomerModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>ລົງທະບຽນລູກຄ້າໃໝ່</span>
            </button>
          )}
        </div>

        {customerActionBanner && (
          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{customerActionBanner}</span>
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.customersSearchPlaceholder}
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#F8FCFF] border border-sky-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t.clearSearchAria}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Customer Directory List */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-white border border-sky-100 rounded-2xl p-10 text-center space-y-2">
          <User className="w-8 h-8 text-sky-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            {mergedCustomers.length === 0 ? t.noCustomersYet : t.noCustomersMatched}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
          {/* Bulk Action Toolbar */}
          {selectedCustomerIds.length > 0 && (
            <div className="px-4 py-3 bg-sky-900 text-white flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold">
                <CheckCircle2 className="w-4 h-4 text-cyan-300" />
                <span>ເລືອກແລ້ວ {selectedCustomerIds.length} ບັນຊີລູກຄ້າ</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={async () => {
                    setBulkBusy(true);
                    try {
                      await adminBulkCustomersActionOnServer({
                        action: 'block',
                        customerIds: selectedCustomerIds,
                      });
                      await Promise.allSettled(
                        selectedCustomerIds.map((cid) => {
                          const target = customers.find((c) => c.customerId === cid);
                          return adminSetCustomerBlockedInCloud(
                            target?.firebaseUid,
                            cid,
                            true,
                            target?.kyc
                          );
                        })
                      );
                      setCustomerActionBanner(`ບລັອກບັນຊີລູກຄ້າ ${selectedCustomerIds.length} ລາຍການແລ້ວ`);
                      setSelectedCustomerIds([]);
                      onCustomersBulkUpdated?.();
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>ບລັອກທັງໝົດ</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={async () => {
                    setBulkBusy(true);
                    try {
                      await adminBulkCustomersActionOnServer({
                        action: 'unblock',
                        customerIds: selectedCustomerIds,
                      });
                      await Promise.allSettled(
                        selectedCustomerIds.map((cid) => {
                          const target = customers.find((c) => c.customerId === cid);
                          return adminSetCustomerBlockedInCloud(
                            target?.firebaseUid,
                            cid,
                            false,
                            target?.kyc
                          );
                        })
                      );
                      setCustomerActionBanner(`ປົດບລັອກບັນຊີລູກຄ້າ ${selectedCustomerIds.length} ລາຍການແລ້ວ`);
                      setSelectedCustomerIds([]);
                      onCustomersBulkUpdated?.();
                    } finally {
                      setBulkBusy(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>ປົດບລັອກທັງໝົດ</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => setBulkDeleteConfirmOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ລຶບຫຼາຍລາຍການ ({selectedCustomerIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerIds([])}
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
                >
                  ຍົກເລີກເລືອກ
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-xs border-collapse">
              <thead className="bg-[#F2F9FE] text-sky-950 border-b border-sky-200">
                <tr>
                  <th className="px-3 py-3 w-10">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={
                          filteredCustomers.length > 0 &&
                          filteredCustomers.every((c) => selectedCustomerIds.includes(c.customerId))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCustomerIds(filteredCustomers.map((c) => c.customerId));
                          } else {
                            setSelectedCustomerIds([]);
                          }
                        }}
                        aria-label="ເລືອກທັງໝົດ"
                        className="w-4 h-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                      />
                    </label>
                  </th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ລູກຄ້າ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ສະຖານະອອນລາຍ / ອຸປະກອນ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ລະຫັດ ID</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ເບີໂທ</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ສະຖານະ KYC</th>
                  <th className="px-3.5 py-3 font-bold whitespace-nowrap">ທະນາຄານ</th>
                  <th className="px-3.5 py-3 font-bold text-right whitespace-nowrap">ອໍເດີ້ / ຍອດຊື້</th>
                  <th className="px-3.5 py-3 font-bold text-right whitespace-nowrap">ຈັດການ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => {
                  const stats = orderStatsByCustomer[customer.customerId] || {
                    count: 0,
                    totalSpent: 0,
                  };
                  const banks = customer.bankAccounts || [];
                  const isChecked = selectedCustomerIds.includes(customer.customerId);
                  const isCustomerOnline = Boolean(
                    customer.isOnline ||
                      (customer.lastActiveAt && nowTs - customer.lastActiveAt < 90_000)
                  );
                  return (
                    <tr
                      key={customer.customerId}
                      onClick={() => setInspectedCustomerId(customer.customerId)}
                      className={`transition-colors cursor-pointer ${
                        isChecked ? 'bg-sky-50/90' : 'hover:bg-sky-50/70'
                      }`}
                    >
                      <td
                        className="px-3 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            setSelectedCustomerIds((prev) =>
                              e.target.checked
                                ? Array.from(new Set([...prev, customer.customerId]))
                                : prev.filter((id) => id !== customer.customerId)
                            );
                          }}
                          className="w-4 h-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl border border-sky-200 bg-sky-50 overflow-hidden flex items-center justify-center shrink-0">
                            {customer.avatarUrl ? (
                              <img
                                src={customer.avatarUrl}
                                alt={customer.fullName}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-4 h-4 text-sky-600" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  customer.kyc?.status === 'verified'
                                    ? 'bg-emerald-500'
                                    : customer.kyc?.status === 'pending'
                                    ? 'bg-amber-500 animate-pulse'
                                    : 'bg-rose-500'
                                }`}
                              />
                              <span className="font-bold text-slate-900 max-w-[150px] truncate">
                                {customer.fullName}
                              </span>
                              {customer.blocked && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold">
                                  <Ban className="w-2.5 h-2.5" />
                                  <span>ບລັອກ</span>
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400 font-mono-tabular">
                              {customer.registeredAt || '-'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Real-time Online / Offline Status + Device */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="space-y-1">
                          {isCustomerOnline ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                              <span>ອອນລາຍ</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-semibold">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              <span>{formatOfflineDurationLao(customer.lastActiveAt, nowTs)}</span>
                            </span>
                          )}
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                            {renderDeviceIcon(customer.lastDevice)}
                            <span>{customer.lastDevice || 'PC / ມືຖື'}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-tabular font-bold text-sky-900">
                        {customer.customerId}
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-tabular font-semibold text-slate-800">
                        {customer.phone}
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                            customer.kyc?.status === 'verified'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : customer.kyc?.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : customer.kyc?.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {customer.kyc?.status === 'verified'
                            ? kycUi.verifiedBadge
                            : customer.kyc?.status === 'pending'
                            ? kycUi.pendingBadge
                            : customer.kyc?.status === 'rejected'
                            ? kycUi.rejectedBadge
                            : kycUi.unverifiedBadge}
                        </span>
                      </td>

                      <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600 max-w-[160px] truncate">
                        {banks.length > 0
                          ? `${banks[0].bankName} · ${banks[0].accountNumber}`
                          : '-'}
                      </td>

                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <span className="font-mono-tabular font-bold text-slate-900">
                          {stats.count} {t.ordersUnit}
                        </span>
                        <span className="block text-[10px] font-mono-tabular text-sky-800">
                          {formatPrice(stats.totalSpent)}
                        </span>
                      </td>

                      <td
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-2.5 text-right whitespace-nowrap"
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setInspectedCustomerId(customer.customerId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-bold cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>ລາຍລະອຽດ</span>
                          </button>
                          {onAdminUpdateCustomer && (
                            <button
                              type="button"
                              onClick={() => openEditCustomerModal(customer)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-bold cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>ແກ້ໄຂ</span>
                            </button>
                          )}
                          {customer.kyc && onAdminUpdateCustomerKyc && (
                            <button
                              type="button"
                              onClick={() => {
                                setKycModalCustomer(customer);
                                setKycDraft({ ...customer.kyc! });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold cursor-pointer"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>KYC</span>
                            </button>
                          )}
                          {onDeleteCustomer && (
                            <button
                              type="button"
                              disabled={busyCustomerActionId === customer.customerId}
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteModalCustomer(customer);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>ລຶບ</span>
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

      {/* Full Customer Detail & Historical Document Inspection Modal (opened by clicking any compact row) */}
      {inspectedCustomerId &&
        (() => {
          const customer = mergedCustomers.find((c) => c.customerId === inspectedCustomerId);
          if (!customer) return null;
          const stats = orderStatsByCustomer[customer.customerId] || {
            count: 0,
            totalSpent: 0,
          };
          const banks = customer.bankAccounts || [];
          const isResetting = resetTargetId === customer.customerId;
          const wasReset = resetSuccessId === customer.customerId;

          return (
            <div
              className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
              onClick={() => setInspectedCustomerId(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-3xl border border-sky-200 max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
              >
                <div className="px-5 py-4 bg-gradient-to-r from-[#0C4A6E] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/30 overflow-hidden flex items-center justify-center shrink-0">
                      {customer.avatarUrl ? (
                        <img
                          src={customer.avatarUrl}
                          alt={customer.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-white" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-display text-base sm:text-lg font-extrabold truncate">
                        {customer.fullName}
                      </h4>
                      <p className="text-xs text-sky-100 font-mono-tabular truncate">
                        {customer.customerId} · {customer.phone} · ສະໝັກເມື່ອ {customer.registeredAt || '-'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedCustomerId(null)}
                    className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-4 text-xs">
                  {/* Quick Action Toolbar */}
                  <div className="flex flex-wrap items-center gap-2">
                    {onAdminUpdateCustomer && (
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedCustomerId(null);
                          openEditCustomerModal(customer);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>ແກ້ໄຂຂໍ້ມູນໂປຣໄຟລ໌ລູກຄ້າ</span>
                      </button>
                    )}
                    {onAdminUpdateCustomerKyc && customer.kyc && (
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedCustomerId(null);
                          setKycModalCustomer(customer);
                          setKycDraft({ ...customer.kyc! });
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>ເບິ່ງ / ແກ້ໄຂເອກະສານ KYC ຍ້ອນຫຼັງ</span>
                      </button>
                    )}
                    {stats.count > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedCustomerId(null);
                          onInspectCustomerOrders(customer.customerId);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>ປະຫວັດຄຳສັ່ງຊື້ ({stats.count})</span>
                      </button>
                    )}
                    {onToggleBlockCustomer && (
                      <button
                        type="button"
                        disabled={busyCustomerActionId === customer.customerId}
                        onClick={() => void handleToggleBlock(customer)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold border cursor-pointer disabled:opacity-50 ${
                          customer.blocked
                            ? 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border-emerald-300'
                            : 'text-amber-900 bg-amber-50 hover:bg-amber-100 border-amber-300'
                        }`}
                      >
                        {customer.blocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>ປົດບລັອກ</span>
                          </>
                        ) : (
                          <>
                            <Ban className="w-3.5 h-3.5" />
                            <span>ບລັອກບັນຊີ</span>
                          </>
                        )}
                      </button>
                    )}
                    {onDeleteCustomer && (
                      <button
                        type="button"
                        disabled={busyCustomerActionId === customer.customerId}
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteModalCustomer(customer);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ລຶບບັນຊີ</span>
                      </button>
                    )}
                  </div>

                  {/* Summary Metrics */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-xl bg-[#F8FCFF] border border-sky-100">
                      <p className="text-slate-500">ຄຳສັ່ງຊື້ / ຍອດຊື້ສະສົມ</p>
                      <p className="font-mono-tabular text-sm font-extrabold text-sky-900 mt-0.5">
                        {stats.count} {t.ordersUnit} · {formatPrice(stats.totalSpent)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FCFF] border border-sky-100">
                      <p className="text-slate-500">ຍອດເງິນສະສົມ (Store Credit)</p>
                      <p className="font-mono-tabular text-sm font-extrabold text-emerald-700 mt-0.5 flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5" />
                        {formatPrice(customer.storeCreditBalance || 0)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F8FCFF] border border-sky-100 space-y-1">
                      <p className="text-slate-500">ລະຫັດຜ່ານບັນຊີ</p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetTargetId(isResetting ? null : customer.customerId);
                            setNewPassDraft('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-sky-800 font-bold cursor-pointer"
                        >
                          <KeyRound className="w-3 h-3" />
                          <span>ຕັ້ງລະຫັດຜ່ານໃໝ່</span>
                        </button>
                        {wasReset && (
                          <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                            <Check className="w-3 h-3" />
                            ສຳເລັດ
                          </span>
                        )}
                      </div>
                      {isResetting && (
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="password"
                            value={newPassDraft}
                            onChange={(e) => setNewPassDraft(e.target.value)}
                            placeholder={t.newPasswordPlaceholder}
                            className="flex-1 min-w-0 px-2 py-1 text-xs bg-white border border-sky-300 rounded-lg"
                          />
                          <button
                            type="button"
                            disabled={newPassDraft.trim().length < 4}
                            onClick={() => handleConfirmResetPassword(customer.customerId)}
                            className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold disabled:bg-slate-300 cursor-pointer"
                          >
                            {t.saveBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Addresses & Banks */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="font-bold text-slate-800 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-sky-600" />
                        <span>ທີ່ຢູ່ຈັດສົ່ງ ({customer.addresses?.length || 0})</span>
                      </p>
                      {(customer.addresses || []).length === 0 ? (
                        <p className="text-slate-400">ຍັງບໍ່ມີທີ່ຢູ່ຈັດສົ່ງ</p>
                      ) : (
                        customer.addresses.map((a) => (
                          <div key={a.id} className="p-2 rounded-xl bg-white border border-slate-200">
                            <p className="font-bold text-slate-800">{a.label || 'ທີ່ຢູ່'}</p>
                            <p className="text-slate-600">
                              {[a.province, a.district, a.village, a.shippingBranch]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>ບັນຊີທະນາຄານ ({banks.length})</span>
                      </p>
                      {banks.length === 0 ? (
                        <p className="text-slate-400">{t.noLinkedBank}</p>
                      ) : (
                        banks.map((b) => (
                          <div key={b.id} className="p-2 rounded-xl bg-white border border-slate-200">
                            <p className="font-bold text-slate-800">{b.bankName}</p>
                            <p className="text-slate-700">{b.accountName}</p>
                            <p className="font-mono-tabular text-slate-500">{b.accountNumber}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Historical KYC Documents Section */}
                  {customer.kyc && (
                    <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-indigo-950 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-indigo-600" />
                          <span>ເອກະສານຢືນຢັນຕົວຕົນ (KYC ຍ້ອນຫຼັງ)</span>
                        </p>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-800 text-[11px] font-bold">
                          {customer.kyc.status === 'verified'
                            ? kycUi.verifiedBadge
                            : customer.kyc.status === 'pending'
                            ? kycUi.pendingBadge
                            : kycUi.rejectedBadge}
                        </span>
                      </div>
                      <p className="text-slate-700">
                        <strong>{customer.kyc.fullName}</strong> · {customer.kyc.countryLabel} ·{' '}
                        {customer.kyc.docType.toUpperCase()} ({customer.kyc.docNumber})
                      </p>
                      <div className="grid grid-cols-2 gap-3">
                        {customer.kyc.docSelfiePhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setZoomPhotoUrl(customer.kyc!.docSelfiePhotoUrl)}
                            className="rounded-xl overflow-hidden border border-indigo-200 bg-white cursor-zoom-in text-left"
                          >
                            <img
                              src={customer.kyc.docSelfiePhotoUrl}
                              alt="KYC Document Selfie"
                              className="w-full h-36 object-cover"
                            />
                            <p className="px-2.5 py-1 text-[11px] font-bold text-slate-700">
                              {kycUi.docSelfieLabel} (ກົດເພື່ອຊູມ)
                            </p>
                          </button>
                        )}
                        {customer.kyc.liveFacePhotoUrl && (
                          <button
                            type="button"
                            onClick={() => setZoomPhotoUrl(customer.kyc!.liveFacePhotoUrl)}
                            className="rounded-xl overflow-hidden border border-indigo-200 bg-white cursor-zoom-in text-left"
                          >
                            <img
                              src={customer.kyc.liveFacePhotoUrl}
                              alt="KYC Live Face"
                              className="w-full h-36 object-cover"
                            />
                            <p className="px-2.5 py-1 text-[11px] font-bold text-slate-700">
                              {kycUi.liveFaceLabel} (ກົດເພື່ອຊູມ)
                            </p>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      {/* Admin KYC Inspection & Edit Modal */}
      {kycModalCustomer && kycDraft && onAdminUpdateCustomerKyc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setKycModalCustomer(null);
            setKycDraft(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-sky-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={LOGO_KYC_URL}
                    alt="KYC"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display text-lg font-bold text-sky-950 truncate">
                    ຂໍ້ມູນຢືນຢັນຕົວຕົນ (KYC) · {kycModalCustomer.customerId}
                  </h4>
                  <p className="text-xs text-slate-500">
                    ສະເພາະແອັດມິນເທົ່ານັ້ນທີ່ສາມາດແກ້ໄຂຂໍ້ມູນຢືນຢັນຕົວຕົນ ແລະ ບັນຊີທະນາຄານທີ່ຜູກໄວ້ໄດ້
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-2.5 rounded-2xl bg-[#F8FCFF] border border-sky-200 space-y-2">
                <p className="text-[11px] font-bold text-slate-700">
                  ຮູບຖືເອກະສານຢືນຢັນຕົວຕົນ (ກົດເພື່ອຊູມ)
                </p>
                {kycDraft.docSelfiePhotoUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomPhotoUrl(kycDraft.docSelfiePhotoUrl)}
                    className="w-full h-36 rounded-xl overflow-hidden border border-sky-200 cursor-zoom-in block"
                  >
                    <img
                      src={kycDraft.docSelfiePhotoUrl}
                      alt="Document selfie"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="w-full h-36 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400">
                    ຍັງບໍ່ມີຮູບ
                  </div>
                )}
                <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-sky-900 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>ປ່ຽນຮູບຈາກເຄື່ອງ (ແອັດມິນ)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFileToDataUrl(file, 960, 0.85);
                        setKycDraft({ ...kycDraft, docSelfiePhotoUrl: dataUrl });
                      } catch {
                        // ignore invalid file
                      }
                    }}
                  />
                </label>
              </div>

              <div className="p-2.5 rounded-2xl bg-[#F8FCFF] border border-sky-200 space-y-2">
                <p className="text-[11px] font-bold text-slate-700">
                  ຮູບສະແກນໃບໜ້າສົດ (ກົດເພື່ອຊູມ)
                </p>
                {kycDraft.liveFacePhotoUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomPhotoUrl(kycDraft.liveFacePhotoUrl)}
                    className="w-full h-36 rounded-xl overflow-hidden border border-sky-200 cursor-zoom-in block"
                  >
                    <img
                      src={kycDraft.liveFacePhotoUrl}
                      alt="Live face scan"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ) : (
                  <div className="w-full h-36 rounded-xl border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400">
                    ຍັງບໍ່ມີຮູບ
                  </div>
                )}
                <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-sky-900 text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>ປ່ຽນຮູບຈາກເຄື່ອງ (ແອັດມິນ)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        const dataUrl = await compressImageFileToDataUrl(file, 960, 0.85);
                        setKycDraft({ ...kycDraft, liveFacePhotoUrl: dataUrl });
                      } catch {
                        // ignore invalid file
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ຊື່ ແລະ ນາມສະກຸນ</label>
                <input
                  type="text"
                  value={kycDraft.fullName}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, fullName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ເລກເອກະສານ</label>
                <input
                  type="text"
                  value={kycDraft.docNumber}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, docNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ທະນາຄານທີ່ຜູກ</label>
                <select
                  value={kycDraft.bankId}
                  onChange={(e) => {
                    const bankId = e.target.value as CustomerBankId;
                    const names: Record<CustomerBankId, string> = {
                      bcel_one: 'BCEL One',
                      ldb: 'LDB Bank',
                      jdb: 'JDB Bank',
                      indochina: 'Indochina Bank',
                    };
                    setKycDraft({
                      ...kycDraft,
                      bankId,
                      bankName: names[bankId],
                    });
                  }}
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl bg-white"
                >
                  <option value="bcel_one">BCEL One</option>
                  <option value="ldb">LDB Bank</option>
                  <option value="jdb">JDB Bank</option>
                  <option value="indochina">Indochina Bank</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ຊື່ບັນຊີທະນາຄານ</label>
                <input
                  type="text"
                  value={kycDraft.bankAccountName}
                  onChange={(e) =>
                    setKycDraft({ ...kycDraft, bankAccountName: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ເລກບັນຊີທະນາຄານ</label>
                <input
                  type="text"
                  value={kycDraft.bankAccountNumber}
                  onChange={(e) =>
                    setKycDraft({
                      ...kycDraft,
                      bankAccountNumber: e.target.value.replace(/\D/g, ''),
                    })
                  }
                  className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">ປະເທດ / ສາສະໜາ</label>
                <input
                  type="text"
                  value={`${kycDraft.countryLabel} · ${kycDraft.religion}`}
                  readOnly
                  className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-xl text-slate-600"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              {kycDraft.status === 'pending' && onRejectCustomerKyc && (
                <button
                  type="button"
                  onClick={() => {
                    const target = kycModalCustomer;
                    setKycModalCustomer(null);
                    setKycDraft(null);
                    setRejectTargetCustomer(target);
                    setRejectReasonDraft('');
                    setRejectReasonError('');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-bold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{kycUi.rejectBtn}</span>
                </button>
              )}
              {kycDraft.status === 'pending' && onApproveCustomerKyc && (
                <button
                  type="button"
                  onClick={() => {
                    onApproveCustomerKyc(kycModalCustomer.customerId);
                    setKycModalCustomer(null);
                    setKycDraft(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{kycUi.approveBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                {kycUi.cancelBtn}
              </button>
              <button
                type="button"
                data-save-guard="true"
                disabled={
                  !kycDraft ||
                  JSON.stringify(kycDraft) === JSON.stringify(kycModalCustomer.kyc)
                }
                onClick={() => {
                  const lockedBank: SavedBankAccount = {
                    id: `kyc-bank-${kycModalCustomer.customerId}`,
                    bankId: kycDraft.bankId,
                    bankName: kycDraft.bankName,
                    accountName: kycDraft.bankAccountName,
                    accountNumber: kycDraft.bankAccountNumber,
                    createdAt: kycDraft.verifiedAt || new Date().toLocaleString('lo-LA'),
                    lockedByKyc: kycDraft.status === 'verified',
                  };
                  onAdminUpdateCustomerKyc(
                    kycModalCustomer.customerId,
                    kycDraft,
                    [lockedBank]
                  );
                  setKycModalCustomer(null);
                  setKycDraft(null);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>ບັນທຶກການແກ້ໄຂໂດຍແອັດມິນ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Reject KYC Reason Pop-up Modal */}
      {rejectTargetCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setRejectTargetCustomer(null);
            setRejectReasonDraft('');
            setRejectReasonError('');
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border-2 border-rose-200 max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-rose-100">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-base sm:text-lg font-bold text-rose-950">
                    {kycUi.rejectModalTitle}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {rejectTargetCustomer.kyc?.fullName || rejectTargetCustomer.fullName} ·{' '}
                    <span className="font-mono-tabular font-semibold">
                      {rejectTargetCustomer.customerId}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRejectTargetCustomer(null);
                  setRejectReasonDraft('');
                  setRejectReasonError('');
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {kycUi.rejectModalSubtitle}
            </p>

            {/* Quick-fill Reason Chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-700">
                {kycUi.quickReasonsLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {kycUi.quickReasons.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setRejectReasonDraft(chip);
                      setRejectReasonError('');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors text-left cursor-pointer ${
                      rejectReasonDraft === chip
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-rose-50/70 text-rose-900 border-rose-200 hover:bg-rose-100'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Required Comment Textarea */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800">
                {kycUi.commentLabel}
              </label>
              <textarea
                rows={3}
                value={rejectReasonDraft}
                onChange={(e) => {
                  setRejectReasonDraft(e.target.value);
                  if (rejectReasonError) setRejectReasonError('');
                }}
                placeholder={kycUi.commentPlaceholder}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-[#FFF9FA] border border-rose-200 rounded-xl focus:outline-none focus:bg-white focus:border-rose-500 resize-none"
              />
              {rejectReasonError && (
                <p className="text-xs font-semibold text-rose-700">
                  {rejectReasonError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRejectTargetCustomer(null);
                  setRejectReasonDraft('');
                  setRejectReasonError('');
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                {kycUi.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectKyc}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>{kycUi.confirmRejectBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Register New Customer Modal */}
      {showCreateCustomerModal && onAdminCreateCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowCreateCustomerModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-sky-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sky-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    ລົງທະບຽນລູກຄ້າໃໝ່ (Admin)
                  </h4>
                  <p className="text-xs text-slate-500">
                    ສ້າງບັນຊີລູກຄ້າໃໝ່ພ້ອມຮູບໂປຣໄຟລ໌ ທີ່ຢູ່ຈັດສົ່ງ ແລະ ບັນຊີທະນາຄານເລີ່ມຕົ້ນ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateCustomerModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreateCustomer} className="space-y-4 text-xs">
              {/* Profile Photo Upload */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-[#F8FCFF] border border-sky-100">
                <div className="w-16 h-16 rounded-2xl border border-sky-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {createAvatarUrl ? (
                    <img
                      src={createAvatarUrl}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-sky-400" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-800">ຮູບໂປຣໄຟລ໌ລູກຄ້າ (ບໍ່ບັງຄັບ)</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={createAvatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFileToDataUrl(file, 480, 0.85);
                          setCreateAvatarUrl(dataUrl);
                        } catch {
                          setCreateCustomerError('ບໍ່ສາມາດອັບໂຫຼດຮູບພາບໄດ້');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => createAvatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-sky-300 text-sky-800 font-bold hover:bg-sky-50 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>ອັບໂຫຼດຮູບ</span>
                    </button>
                    {createAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setCreateAvatarUrl('')}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                      >
                        ລົບຮູບ
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Basic Account Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່-ນາມສະກຸນລູກຄ້າ *</label>
                  <input
                    type="text"
                    required
                    value={createFullName}
                    onChange={(e) => setCreateFullName(e.target.value)}
                    placeholder="ເຊັ່ນ ບຸນມີ ໄຊຍະວົງ"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເບີໂທລະສັບ *</label>
                  <input
                    type="tel"
                    required
                    value={createPhone}
                    onChange={(e) => setCreatePhone(e.target.value)}
                    placeholder="ເຊັ່ນ 020XXXXXXXX"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">ລະຫັດຜ່ານເລີ່ມຕົ້ນ (ຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ) *</label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="ຕັ້ງລະຫັດຜ່ານສຳລັບໃຫ້ລູກຄ້າໃຊ້ເຂົ້າສູ່ລະບົບ"
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {/* Initial Shipping Address */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-sky-600" />
                  <span>ທີ່ຢູ່ຈັດສົ່ງເລີ່ມຕົ້ນ (ບໍ່ບັງຄັບ)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={createProvince}
                    onChange={(e) => setCreateProvince(e.target.value)}
                    placeholder="ແຂວງ / ນະຄອນຫຼວງ"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createDistrict}
                    onChange={(e) => setCreateDistrict(e.target.value)}
                    placeholder="ເມືອງ"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createVillage}
                    onChange={(e) => setCreateVillage(e.target.value)}
                    placeholder="ບ້ານ"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createShippingBranch}
                    onChange={(e) => setCreateShippingBranch(e.target.value)}
                    placeholder="ສາຂາຂົນສົ່ງ (ເຊັ່ນ ອານຸສິດ / ມີໄຊ)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Initial Bank Account */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-sky-600" />
                  <span>ບັນຊີທະນາຄານທີ່ຜູກ (ບໍ່ບັງຄັບ)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={createBankId}
                    onChange={(e) => setCreateBankId(e.target.value as CustomerBankId)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  >
                    {CUSTOMER_BANK_OPTIONS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.shortName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={createBankAccName}
                    onChange={(e) => setCreateBankAccName(e.target.value)}
                    placeholder="ຊື່ບັນຊີ"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={createBankAccNumber}
                    onChange={(e) =>
                      setCreateBankAccNumber(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="ເລກບັນຊີ (ຕົວເລກ)"
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              {createCustomerError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {createCustomerError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateCustomerModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  {kycUi.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={createCustomerBusy}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{createCustomerBusy ? 'ກຳລັງບັນທຶກ...' : 'ລົງທະບຽນລູກຄ້າ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Full Customer Profile Modal */}
      {editingCustomer && onAdminUpdateCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingCustomer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl border border-indigo-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-indigo-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    ແກ້ໄຂຂໍ້ມູນລູກຄ້າ · {editingCustomer.customerId}
                  </h4>
                  <p className="text-xs text-slate-500">
                    ແກ້ໄຂຮູບໂປຣໄຟລ໌ ຊື່ ເບີໂທ ລະຫັດຜ່ານໃໝ່ ທີ່ຢູ່ຈັດສົ່ງ ແລະ ບັນຊີທະນາຄານທີ່ຜູກໄວ້
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              noValidate
              onSubmit={handleSubmitEditCustomer}
              className="space-y-4 text-xs"
            >
              <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-semibold text-sky-900">
                ແອັດມິນສາມາດແກ້ໄຂສະເພາະຊ່ອງທີ່ຕ້ອງການແລ້ວກົດບັນທຶກໄດ້ທັນທີ (ບໍ່ບັງຄັບຕື່ມຄົບທຸກຊ່ອງ)
              </div>
              {/* Avatar Upload / Remove */}
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                <div className="w-16 h-16 rounded-2xl border border-indigo-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                  {editAvatarUrl ? (
                    <img
                      src={editAvatarUrl}
                      alt={editFullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-indigo-400" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-slate-800">ຮູບໂປຣໄຟລ໌ລູກຄ້າ</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={editAvatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const dataUrl = await compressImageFileToDataUrl(file, 480, 0.85);
                          setEditAvatarUrl(dataUrl);
                        } catch {
                          setEditCustomerError('ບໍ່ສາມາດອັບໂຫຼດຮູບພາບໄດ້');
                        } finally {
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => editAvatarInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-indigo-300 text-indigo-800 font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>ປ່ຽນຮູບໂປຣໄຟລ໌</span>
                    </button>
                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                      >
                        ລົບຮູບ
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Name, Phone, Optional New Password (No required blocking for Admin edits) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່-ນາມສະກຸນ</label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເບີໂທລະສັບ</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl font-mono-tabular focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="font-bold text-slate-700">
                    ຕັ້ງລະຫັດຜ່ານໃໝ່ (ປະວ່າງໄວ້ຫາກບໍ່ຕ້ອງການປ່ຽນລະຫັດຜ່ານ)
                  </label>
                  <input
                    type="password"
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="ປ້ອນລະຫັດຜ່ານໃໝ່..."
                    className="w-full px-3 py-2 border border-sky-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Shipping Addresses (Up to 3) */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-sky-600" />
                    <span>ທີ່ຢູ່ຈັດສົ່ງ ({editAddresses.length}/3)</span>
                  </p>
                  {editAddresses.length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditAddresses((prev) => [
                          ...prev,
                          {
                            id: `addr-${Date.now()}`,
                            label: `ທີ່ຢູ່ ${prev.length + 1}`,
                            province: '',
                            district: '',
                            village: '',
                            shippingBranch: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>ເພີ່ມທີ່ຢູ່</span>
                    </button>
                  )}
                </div>

                {editAddresses.length === 0 ? (
                  <p className="text-slate-400 text-center py-2">ຍັງບໍ່ມີທີ່ຢູ່ຈັດສົ່ງ</p>
                ) : (
                  <div className="space-y-2.5">
                    {editAddresses.map((addr, idx) => (
                      <div
                        key={addr.id || idx}
                        className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-700">
                            ທີ່ຢູ່ #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditAddresses((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>ລົບ</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={addr.province || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, province: e.target.value } : item
                                )
                              )
                            }
                            placeholder="ແຂວງ / ນະຄອນຫຼວງ"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.district || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, district: e.target.value } : item
                                )
                              )
                            }
                            placeholder="ເມືອງ"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.village || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, village: e.target.value } : item
                                )
                              )
                            }
                            placeholder="ບ້ານ"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={addr.shippingBranch || ''}
                            onChange={(e) =>
                              setEditAddresses((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, shippingBranch: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="ສາຂາຂົນສົ່ງ"
                            className="px-2.5 py-1.5 border border-slate-200 rounded-lg"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Bank Account */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-sky-600" />
                    <span>ບັນຊີທະນາຄານທີ່ຜູກກັບລູກຄ້າ</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditHasBank((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg font-bold border cursor-pointer ${
                      editHasBank
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-sky-50 text-sky-800 border-sky-200'
                    }`}
                  >
                    {editHasBank ? 'ລົບບັນຊີທະນາຄານທີ່ຜູກ' : '+ ຜູກບັນຊີທະນາຄານ'}
                  </button>
                </div>

                {editHasBank ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <select
                      value={editBankId}
                      onChange={(e) => setEditBankId(e.target.value as CustomerBankId)}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    >
                      {CUSTOMER_BANK_OPTIONS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.shortName}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={editBankAccName}
                      onChange={(e) => setEditBankAccName(e.target.value)}
                      placeholder="ຊື່ບັນຊີ"
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl"
                    />
                    <input
                      type="text"
                      value={editBankAccNumber}
                      onChange={(e) =>
                        setEditBankAccNumber(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="ເລກບັນຊີ (ຕົວເລກ)"
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono-tabular"
                    />
                  </div>
                ) : (
                  <p className="text-slate-400">ບໍ່ໄດ້ຜູກບັນຊີທະນາຄານ</p>
                )}
              </div>

              {editCustomerError && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {editCustomerError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold cursor-pointer"
                >
                  {kycUi.cancelBtn}
                </button>
                {(() => {
                  const origBank = editingCustomer.bankAccounts?.[0];
                  const origHasBank = Boolean(origBank);
                  const isCustomerDirty =
                    editFullName.trim() !== (editingCustomer.fullName || '').trim() ||
                    editPhone.trim() !== (editingCustomer.phone || '').trim() ||
                    (editAvatarUrl || null) !== (editingCustomer.avatarUrl || null) ||
                    Boolean(editNewPassword.trim()) ||
                    JSON.stringify(editAddresses) !==
                      JSON.stringify(
                        Array.isArray(editingCustomer.addresses)
                          ? editingCustomer.addresses
                          : []
                      ) ||
                    editHasBank !== origHasBank ||
                    (editHasBank &&
                      (editBankId !== (origBank?.bankId || 'bcel_one') ||
                        editBankAccName.trim() !==
                          (origBank?.accountName || '').trim() ||
                        editBankAccNumber.trim() !==
                          (origBank?.accountNumber || '').trim()));
                  return (
                    <button
                      type="submit"
                      data-save-guard="true"
                      disabled={editCustomerBusy || !isCustomerDirty}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {editCustomerBusy ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກຂໍ້ມູນລູກຄ້າ'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Password Confirmation Before Single Customer Delete */}
      <AdminPasswordConfirmModal
        isOpen={deleteModalCustomer !== null}
        title="ຢືນຢັນລະຫັດຜ່ານແອັດມິນກ່ອນລຶບບັນຊີລູກຄ້າ"
        description={
          deleteModalCustomer
            ? `ທ່ານກຳລັງຈະລຶບບັນຊີ "${deleteModalCustomer.fullName}" (${deleteModalCustomer.customerId} · ${deleteModalCustomer.phone}) ອອກຈາກລະບົບ. ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນ.`
            : ''
        }
        confirmLabel="ຢືນຢັນລຶບບັນຊີລູກຄ້າ"
        onVerified={async () => {
          if (deleteModalCustomer) {
            await handleConfirmDelete(deleteModalCustomer);
          }
        }}
        onClose={() => {
          setDeleteModalCustomer(null);
          setDeleteError(null);
        }}
      />

      {/* Admin Password Confirmation Before Bulk Delete Customers */}
      <AdminPasswordConfirmModal
        isOpen={bulkDeleteConfirmOpen}
        title={`ຢືນຢັນລຶບບັນຊີລູກຄ້າ ${selectedCustomerIds.length} ລາຍການ`}
        description={`ທ່ານກຳລັງຈະລຶບບັນຊີລູກຄ້າທີ່ເລືອກທັງໝົດ ${selectedCustomerIds.length} ລາຍການ. ກະລຸນາປ້ອນລະຫັດຜ່ານແອັດມິນເພື່ອຢືນຢັນຄວາມປອດໄພ.`}
        confirmLabel={`ຢືນຢັນລຶບ ${selectedCustomerIds.length} ລາຍການ`}
        customSubmitWithPassword={async (password) => {
          const res = await adminBulkCustomersActionOnServer({
            action: 'delete',
            customerIds: selectedCustomerIds,
            password,
          });
          setCustomerActionBanner(`ລຶບບັນຊີລູກຄ້າ ${res.affected} ລາຍການສຳເລັດແລ້ວ`);
          setSelectedCustomerIds([]);
          onCustomersBulkUpdated?.();
        }}
        onClose={() => setBulkDeleteConfirmOpen(false)}
      />

      {/* Full-Screen Zoomable Photo Lightbox */}
      <ImageLightboxModal
        isOpen={Boolean(zoomPhotoUrl)}
        images={zoomPhotoUrl ? [{ url: zoomPhotoUrl, caption: 'KYC Preview' }] : []}
        onClose={() => setZoomPhotoUrl(null)}
      />
    </div>
  );
};
