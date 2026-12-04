import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Gamepad2,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import {
  AdminRole,
  AppLanguage,
  CustomerBankId,
  KycDocumentType,
  ManagedAdminAccount,
  ShopApplicationRecord,
  ShopType,
  StoreProfile,
} from '../../types/shop';
import { CUSTOMER_BANK_OPTIONS } from '../BankLogos';
import { LAO_PROVINCE_DISTRICTS } from '../../data/laoShipping';
import {
  compressImageFileToDataUrl,
  processLogoFileToTransparentDataUrl,
  processStoreBannerFileToDataUrl,
} from '../../utils/safeImage';
import { ImageLightboxModal } from '../ImageLightboxModal';
import {
  approveManagedAdminAccount,
  createManagedAdminAccount,
  deleteManagedAdminAccount,
  fetchGeneratedShopCode,
  fetchManagedAdminAccounts,
  updateManagedAdminAccount,
} from '../../services/adminAuthService';
import { adminCreateFullShopOwnerOnServer } from '../../services/accountSyncService';

const MANAGED_ADMINS_CACHE_KEY = 'minishop_managed_admins_cache_v1';

interface AdminRolesManagerTabProps {
  language: AppLanguage;
  currentRole: AdminRole;
  stores: StoreProfile[];
  shopApplications?: ShopApplicationRecord[];
  onImpersonateShopOwner: (
    owner: ManagedAdminAccount,
    initialTab?: 'orders' | 'stores' | 'game_topup' | 'payments' | 'chats'
  ) => void;
  onFullShopOwnerCreated?: (payload: {
    account: ManagedAdminAccount;
    store: StoreProfile;
    application: ShopApplicationRecord;
  }) => void;
}

export const AdminRolesManagerTab: React.FC<AdminRolesManagerTabProps> = ({
  currentRole,
  stores,
  shopApplications = [],
  onImpersonateShopOwner,
  onFullShopOwnerCreated,
}) => {
  const isSuperAdmin = currentRole === 'super_admin';
  const [accounts, setAccounts] = useState<ManagedAdminAccount[]>([]);
  const [listSearch, setListSearch] = useState('');
  const [listFilter, setListFilter] = useState<'all' | 'admins' | 'stores'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create new account modal/form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAdminId, setNewAdminId] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [newRole, setNewRole] = useState<'admin' | 'shop_owner'>('shop_owner');
  const [newStoreId, setNewStoreId] = useState<string>(stores[0]?.id || '');
  const [newBankId, setNewBankId] = useState<CustomerBankId>('bcel_one');
  const [newBankAccountName, setNewBankAccountName] = useState('');
  const [newBankAccountNumber, setNewBankAccountNumber] = useState('');
  // Unified full Shop Owner dataset (supports General & Game Top-Up shops)
  const [shopType, setShopType] = useState<ShopType>('general');
  const [shopStoreName, setShopStoreName] = useState('');
  const [shopCategoryText, setShopCategoryText] = useState('');
  const [shopProvince, setShopProvince] = useState(
    LAO_PROVINCE_DISTRICTS[0]?.province || ''
  );
  const [shopDistrict, setShopDistrict] = useState(
    LAO_PROVINCE_DISTRICTS[0]?.districts[0] || ''
  );
  const [shopVillage, setShopVillage] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [shopDocType, setShopDocType] = useState<KycDocumentType>('id_card');
  const [shopDocNumber, setShopDocNumber] = useState('');
  const [shopLogoUrl, setShopLogoUrl] = useState('');
  const [shopBannerUrl, setShopBannerUrl] = useState('');
  const [shopDocFrontUrl, setShopDocFrontUrl] = useState('');
  const [shopDocBackUrl, setShopDocBackUrl] = useState('');
  const [shopDocSelfieUrl, setShopDocSelfieUrl] = useState('');
  const [shopOwnerFaceUrl, setShopOwnerFaceUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Compact row detail/document inspection modal + lightbox
  const [inspectedAccount, setInspectedAccount] = useState<ManagedAdminAccount | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; caption: string } | null>(null);

  // Super Admin approval modal state
  const [approvingAccount, setApprovingAccount] = useState<ManagedAdminAccount | null>(null);
  const [superAdminPass, setSuperAdminPass] = useState('');
  const [approvingBusy, setApprovingBusy] = useState(false);
  const [approveError, setApproveError] = useState<string | null>(null);

  // Edit account modal state (Super Admin only)
  const [editingAccount, setEditingAccount] = useState<ManagedAdminAccount | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAdminId, setEditAdminId] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'shop_owner'>('shop_owner');
  const [editShopType, setEditShopType] = useState<ShopType>('general');
  const [editStoreId, setEditStoreId] = useState('');
  const [editBankId, setEditBankId] = useState<CustomerBankId>('bcel_one');
  const [editBankAccountName, setEditBankAccountName] = useState('');
  const [editBankAccountNumber, setEditBankAccountNumber] = useState('');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Confirm delete state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    let cached: ManagedAdminAccount[] = [];
    try {
      const raw = localStorage.getItem(MANAGED_ADMINS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) cached = parsed as ManagedAdminAccount[];
      }
    } catch {
      cached = [];
    }
    try {
      const remoteList = await fetchManagedAdminAccounts();
      const byKey = new Map<string, ManagedAdminAccount>();
      cached.forEach((a) => {
        if (a && a.id) byKey.set(a.id, a);
      });
      remoteList.forEach((a) => {
        if (a && a.id) byKey.set(a.id, a);
      });
      const merged = Array.from(byKey.values());
      setAccounts(merged);
      try {
        localStorage.setItem(MANAGED_ADMINS_CACHE_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage quota errors
      }
    } catch (err) {
      if (cached.length > 0) {
        setAccounts(cached);
      } else {
        setError(err instanceof Error ? err.message : 'ບໍ່ສາມາດໂຫຼດລາຍຊື່ຜູ້ດູແລລະບົບໄດ້');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const approvedShopAppsCount = useMemo(
    () => shopApplications.filter((a) => a.status === 'approved').length,
    [shopApplications]
  );

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts, stores.length, approvedShopAppsCount]);

  useEffect(() => {
    if (!newStoreId && stores[0]?.id) {
      setNewStoreId(stores[0].id);
    }
  }, [stores, newStoreId]);

  const regenerateAutoShopId = useCallback(async (targetType: ShopType) => {
    const code = await fetchGeneratedShopCode(targetType);
    setNewAdminId(code);
  }, []);

  useEffect(() => {
    if (!showCreateForm) return;
    if (newRole === 'shop_owner') {
      let cancelled = false;
      void fetchGeneratedShopCode(shopType).then((code) => {
        if (!cancelled) {
          setNewAdminId(code);
        }
      });
      return () => {
        cancelled = true;
      };
    }
    setNewAdminId((prev) =>
      /^(SHOP|GAMESHOP)-\d{4}$/i.test(prev.trim()) ? '' : prev
    );
  }, [showCreateForm, newRole, shopType]);

  const handlePickShopOwnerPhoto = async (
    setter: (val: string) => void,
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'logo' | 'banner' | 'doc' = 'doc'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      let dataUrl: string;
      if (kind === 'logo') {
        dataUrl = await processLogoFileToTransparentDataUrl(file);
      } else if (kind === 'banner') {
        const processed = await processStoreBannerFileToDataUrl(file);
        dataUrl = processed.dataUrl;
      } else {
        dataUrl = await compressImageFileToDataUrl(file, 960, 0.85);
      }
      setter(dataUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'ບໍ່ສາມາດອັບໂຫຼດຮູບພາບນີ້ໄດ້ ກະລຸນາລອງໃໝ່'
      );
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const nextErrors: Record<string, string> = {};
    if (!newDisplayName.trim()) {
      nextErrors.newDisplayName = 'ກະລຸນາປ້ອນຊື່ຜູ້ໃຊ້ງານ';
    }
    if (newPhone.replace(/\D/g, '').length < 6) {
      nextErrors.newPhone = 'ກະລຸນາປ້ອນເບີໂທລະສັບໃຫ້ຖືກຕ້ອງ';
    }
    if (!newAdminId.trim()) {
      nextErrors.newAdminId =
        newRole === 'shop_owner' ? 'ກະລຸນາສຸ່ມລະຫັດຮ້ານຄ້າ' : 'ກະລຸນາປ້ອນ Admin ID';
    }
    if (newPassword.trim().length < 4) {
      nextErrors.newPassword = 'ກະລຸນາປ້ອນລະຫັດຜ່ານຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ';
    }
    if (newRole === 'shop_owner') {
      if (!shopStoreName.trim()) {
        nextErrors.shopStoreName = 'ກະລຸນາປ້ອນຊື່ຮ້ານຄ້າ';
      }
      if (shopEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shopEmail.trim())) {
        nextErrors.shopEmail = 'ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ';
      }
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setError('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບຖ້ວນ ແລະ ຖືກຕ້ອງໃນຊ່ອງທີ່ຂຶ້ນຂອບສີແດງ');
      return;
    }

    setCreating(true);
    try {
      const selectedBank = CUSTOMER_BANK_OPTIONS.find((b) => b.id === newBankId);

      if (newRole === 'shop_owner') {
        const res = await adminCreateFullShopOwnerOnServer({
          shopType,
          storeName: shopStoreName.trim(),
          ownerFullName: newDisplayName.trim(),
          productCategoryText:
            shopCategoryText.trim() ||
            (shopType === 'game_topup' ? 'ເຕີມເກມ & ແພັກເກັດເກມ' : 'ສິນຄ້າທົ່ວໄປ'),
          phone: newPhone.trim(),
          logoUrl: shopLogoUrl || undefined,
          bannerUrl: shopBannerUrl || undefined,
          province: shopProvince,
          district: shopDistrict,
          village: shopVillage.trim(),
          docType: shopDocType,
          docNumber: shopDocNumber.trim(),
          docFrontImageUrl: shopDocFrontUrl,
          docBackImageUrl: shopDocBackUrl || undefined,
          docSelfieImageUrl: shopDocSelfieUrl,
          ownerFaceImageUrl: shopOwnerFaceUrl,
          bankId: newBankId,
          bankName: selectedBank?.shortName || newBankId,
          bankAccountName: newBankAccountName.trim(),
          bankAccountNumber: newBankAccountNumber.replace(/\D/g, ''),
          email: shopEmail.trim(),
          shopCode: newAdminId.trim(),
          password: newPassword.trim(),
        });
        setAccounts((prev) => {
          const superAcc = prev.find((a) => a.isSuperAdmin);
          const others = prev.filter((a) => !a.isSuperAdmin);
          return superAcc ? [superAcc, res.account, ...others] : [res.account, ...others];
        });
        onFullShopOwnerCreated?.(res);
        setShowCreateForm(false);
        setNewDisplayName('');
        setNewPhone('');
        setNewAdminId('');
        setNewPassword('');
        setNewBankId('bcel_one');
        setNewBankAccountName('');
        setNewBankAccountNumber('');
        setShopType('general');
        setShopStoreName('');
        setShopCategoryText('');
        setShopVillage('');
        setShopEmail('');
        setShopDocNumber('');
        setShopLogoUrl('');
        setShopBannerUrl('');
        setShopDocFrontUrl('');
        setShopDocBackUrl('');
        setShopDocSelfieUrl('');
        setShopOwnerFaceUrl('');
        setFeedback(
          `ເພີ່ມ${shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ເຈົ້າຂອງຮ້ານ'} "${res.store.name}" ສຳເລັດແລ້ວ · ລະຫັດຮ້ານຄ້າ: ${res.account.shopCode || res.account.adminId}`
        );
        return;
      }

      const created = await createManagedAdminAccount({
        displayName: newDisplayName.trim(),
        phone: newPhone.trim(),
        adminId: newAdminId.trim(),
        password: newPassword.trim(),
        role: 'admin',
      });
      setAccounts((prev) => {
        const superAcc = prev.find((a) => a.isSuperAdmin);
        const others = prev.filter((a) => !a.isSuperAdmin);
        return superAcc ? [superAcc, created, ...others] : [created, ...others];
      });
      setShowCreateForm(false);
      setNewDisplayName('');
      setNewPhone('');
      setNewAdminId('');
      setNewPassword('');
      setFeedback(
        `ເພີ່ມບັນຊີ "${created.displayName}" ແລ້ວ — ສະຖານະ: ລໍຖ້າແອັດມິນຫຼັກ (Super Admin) ກົດຢືນຢັນອະນຸມັດສິດກ່ອນເຂົ້າໃຊ້ງານ`
      );
      if (isSuperAdmin) {
        setApprovingAccount(created);
        setSuperAdminPass('');
        setApproveError(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ບໍ່ສາມາດສ້າງບັນຊີໄດ້');
    } finally {
      setCreating(false);
    }
  };

  const handleApproveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingAccount) return;
    setApproveError(null);
    setApprovingBusy(true);
    try {
      const updated = await approveManagedAdminAccount(
        approvingAccount.id,
        superAdminPass.trim()
      );
      setAccounts((prev) =>
        prev.map((acc) => (acc.id === updated.id ? updated : acc))
      );
      setApprovingAccount(null);
      setSuperAdminPass('');
      setFeedback(
        `ແອັດມິນຫຼັກອະນຸມັດສິດໃຫ້ "${updated.displayName}" ຮຽບຮ້ອຍແລ້ວ ສາມາດເຂົ້າສູ່ລະບົບໄດ້ທັນທີ`
      );
    } catch (err) {
      setApproveError(err instanceof Error ? err.message : 'ລະຫັດຜ່ານແອັດມິນຫຼັກບໍ່ຖືກຕ້ອງ');
    } finally {
      setApprovingBusy(false);
    }
  };

  const openEditModal = (acc: ManagedAdminAccount) => {
    setEditingAccount(acc);
    setEditDisplayName(acc.displayName);
    setEditPhone(acc.phone);
    setEditAdminId(acc.adminId);
    setEditRole(acc.role === 'shop_owner' ? 'shop_owner' : 'admin');
    const matchedStore = stores.find((s) => s.id === acc.storeId);
    setEditShopType(
      acc.shopType === 'game_topup' || matchedStore?.shopType === 'game_topup'
        ? 'game_topup'
        : 'general'
    );
    setEditStoreId(acc.storeId || stores[0]?.id || '');
    setEditBankId((acc.bankId as CustomerBankId) || 'bcel_one');
    setEditBankAccountName(acc.bankAccountName || '');
    setEditBankAccountNumber(acc.bankAccountNumber || '');
    setEditStatus(acc.status === 'suspended' ? 'suspended' : 'active');
    setEditNewPassword('');
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setEditError(null);
    setSavingEdit(true);
    try {
      const selectedStore = stores.find((s) => s.id === editStoreId);
      const selectedBank = CUSTOMER_BANK_OPTIONS.find((b) => b.id === editBankId);
      const updated = await updateManagedAdminAccount(editingAccount.id, {
        displayName: editDisplayName.trim(),
        phone: editPhone.trim(),
        adminId: editAdminId.trim(),
        role: editRole,
        shopType: editRole === 'shop_owner' ? editShopType : undefined,
        storeId: editRole === 'shop_owner' ? editStoreId : undefined,
        storeName: editRole === 'shop_owner' ? selectedStore?.name : undefined,
        bankId: editRole === 'shop_owner' ? editBankId : undefined,
        bankName:
          editRole === 'shop_owner' ? selectedBank?.shortName : undefined,
        bankAccountName:
          editRole === 'shop_owner' ? editBankAccountName.trim() : undefined,
        bankAccountNumber:
          editRole === 'shop_owner' ? editBankAccountNumber.trim() : undefined,
        status: editingAccount.status === 'pending_approval' ? undefined : editStatus,
        newPassword: editNewPassword.trim() || undefined,
      });
      setAccounts((prev) => {
        const next = prev.map((acc) => (acc.id === updated.id ? updated : acc));
        try {
          localStorage.setItem(MANAGED_ADMINS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setEditingAccount(null);
      setFeedback(`ອັບເດດຂໍ້ມູນບັນຊີ "${updated.displayName}" ຮຽບຮ້ອຍແລ້ວ`);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'ບໍ່ສາມາດບັນທຶກການແກ້ໄຂໄດ້');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    setError(null);
    try {
      await deleteManagedAdminAccount(id);
      setAccounts((prev) => {
        const next = prev.filter((a) => a.id !== id);
        try {
          localStorage.setItem(MANAGED_ADMINS_CACHE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      setConfirmDeleteId(null);
      setFeedback('ລົບບັນຊີອອກຈາກລະບົບຮຽບຮ້ອຍແລ້ວ');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ບໍ່ສາມາດລົບບັນຊີໄດ້');
    }
  };

  const pendingAccounts = accounts.filter((a) => a.status === 'pending_approval');
  const activeOrSuspendedAccounts = accounts.filter((a) => a.status !== 'pending_approval');

  const handleEnterStoreBackend = useCallback(
    (targetAccount: ManagedAdminAccount) => {
      const targetTab =
        targetAccount.shopType === 'game_topup' ? 'game_topup' : 'stores';
      onImpersonateShopOwner(targetAccount, targetTab);
    },
    [onImpersonateShopOwner]
  );

  // Unified sequential list: Admins first, followed immediately by all Approved & Active Stores
  const unifiedDirectoryRows = useMemo(() => {
    const adminRows: Array<{
      rowKey: string;
      kind: 'admin' | 'store';
      account: ManagedAdminAccount;
      store?: StoreProfile;
      hasServerAccount: boolean;
    }> = [];
    const storeRows: Array<{
      rowKey: string;
      kind: 'admin' | 'store';
      account: ManagedAdminAccount;
      store?: StoreProfile;
      hasServerAccount: boolean;
    }> = [];

    const storeById = new Map(stores.map((s) => [s.id, s]));
    const matchedStoreIds = new Set<string>();

    // 1. Add all Admin accounts (Super Admin first, then Sub-Admins)
    activeOrSuspendedAccounts
      .filter((a) => a.role !== 'shop_owner')
      .sort((a, b) => Number(Boolean(b.isSuperAdmin)) - Number(Boolean(a.isSuperAdmin)))
      .forEach((acc) => {
        adminRows.push({
          rowKey: `admin-${acc.id}`,
          kind: 'admin',
          account: acc,
          hasServerAccount: true,
        });
      });

    // 2. Add all Shop Owner accounts (linked to their StoreProfile)
    activeOrSuspendedAccounts
      .filter((a) => a.role === 'shop_owner')
      .forEach((acc) => {
        const linkedStore = acc.storeId ? storeById.get(acc.storeId) : undefined;
        if (acc.storeId) matchedStoreIds.add(acc.storeId);
        storeRows.push({
          rowKey: `owner-${acc.id}`,
          kind: 'store',
          account: {
            ...acc,
            storeName: linkedStore?.name || acc.storeName || acc.displayName,
            logoUrl: linkedStore?.logoUrl || acc.logoUrl,
            shopType: linkedStore?.shopType || acc.shopType || 'general',
          },
          store: linkedStore,
          hasServerAccount: true,
        });
      });

    // 3. Append any approved / active StoreProfile from props.stores not yet in managedAccounts
    stores.forEach((store) => {
      if (matchedStoreIds.has(store.id)) return;
      const matchedApp = shopApplications.find(
        (app) => app.status === 'approved' && app.approvedStoreId === store.id
      );
      const syntheticOwner: ManagedAdminAccount = {
        id: `store-impersonate-${store.id}`,
        adminId: store.shopCode || matchedApp?.approvedShopCode || store.id,
        shopCode: store.shopCode || matchedApp?.approvedShopCode,
        phone: matchedApp?.phone || '',
        displayName: matchedApp?.ownerFullName || store.name,
        role: 'shop_owner',
        storeId: store.id,
        storeName: store.name,
        shopType: store.shopType || 'general',
        logoUrl: store.logoUrl,
        bannerUrl: store.bannerUrl,
        bankId: matchedApp?.bankId,
        bankName: matchedApp?.bankName,
        bankAccountName: matchedApp?.bankAccountName,
        bankAccountNumber: matchedApp?.bankAccountNumber,
        status: store.paused ? 'suspended' : 'active',
        createdAt: matchedApp?.createdTimestamp || Date.now(),
        updatedAt: Date.now(),
      };
      storeRows.push({
        rowKey: `store-${store.id}`,
        kind: 'store',
        account: syntheticOwner,
        store,
        hasServerAccount: false,
      });
    });

    const combined = [...adminRows, ...storeRows];
    const q = listSearch.trim().toLowerCase();
    return combined.filter((row) => {
      if (listFilter === 'admins' && row.kind !== 'admin') return false;
      if (listFilter === 'stores' && row.kind !== 'store') return false;
      if (!q) return true;
      const a = row.account;
      return (
        (a.displayName || '').toLowerCase().includes(q) ||
        (a.storeName || '').toLowerCase().includes(q) ||
        (a.shopCode || '').toLowerCase().includes(q) ||
        (a.adminId || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q) ||
        (a.storeId || '').toLowerCase().includes(q)
      );
    });
  }, [activeOrSuspendedAccounts, stores, shopApplications, listSearch, listFilter]);

  const totalAdminCount = activeOrSuspendedAccounts.filter((a) => a.role !== 'shop_owner').length;
  const totalStoreCount = useMemo(() => {
    const ids = new Set<string>(stores.map((s) => s.id));
    activeOrSuspendedAccounts
      .filter((a) => a.role === 'shop_owner' && a.storeId)
      .forEach((a) => ids.add(a.storeId!));
    return ids.size;
  }, [activeOrSuspendedAccounts, stores]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white border border-sky-200 rounded-2xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                ຈັດການແອັດມິນ ແລະ ສິດເຈົ້າຂອງຮ້ານ (RBAC)
              </h2>
              <p className="text-xs text-slate-500">
                ແບ່ງສິດຊັດເຈນລະຫວ່າງຕຳແໜ່ງແອັດມິນ (ສິດເຕັມ) ແລະ ເຈົ້າຂອງຮ້ານ (ຈັດການສະເພາະຮ້ານຕົນເອງ) · ທຸກບັນຊີໃໝ່ຕ້ອງໄດ້ຮັບອະນຸມັດຈາກແອັດມິນຫຼັກກ່ອນໃຊ້ງານ
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreateForm((prev) => !prev);
            setError(null);
            setFeedback(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showCreateForm ? 'ປິດຟອມເພີ່ມບັນຊີ' : 'ເພີ່ມແອັດມິນ / ເຈົ້າຂອງຮ້ານໃໝ່'}</span>
        </button>
      </div>

      {feedback && (
        <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Create New Account Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAccount}
          noValidate
          className="bg-[#F5FAFF] border border-sky-200 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-sky-950 flex items-center gap-2">
              <Plus className="w-4 h-4 text-sky-600" />
              <span>ເພີ່ມບັນຊີຜູ້ດູແລ / ເຈົ້າຂອງຮ້ານໃໝ່ (ຕ້ອງລໍຖ້າອະນຸມັດຈາກແອັດມິນຫຼັກ)</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setNewRole('admin')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                newRole === 'admin'
                  ? 'border-sky-600 bg-white shadow-xs'
                  : 'border-sky-100 bg-white/60 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-900">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                <span>ຕຳແໜ່ງແອັດມິນ (Admin)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                ສິດທຽບເທົ່າແອັດມິນຫຼັກ ຈັດການຮ້ານຄ້າ ອໍເດີ້ ລູກຄ້າ ແຊັດ ແລະ ລາຍຮັບ-ລາຍຈ່າຍໄດ້ທັງໝົດ
              </p>
            </button>

            <button
              type="button"
              onClick={() => setNewRole('shop_owner')}
              className={`p-3.5 rounded-xl border-2 text-left transition-all ${
                newRole === 'shop_owner'
                  ? 'border-amber-500 bg-white shadow-xs'
                  : 'border-sky-100 bg-white/60 hover:border-sky-300'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-900">
                <Store className="w-4 h-4 text-amber-600" />
                <span>ຕຳແໜ່ງເຈົ້າຂອງຮ້ານ (Shop Owner)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                ຈັດການສະເພາະຮ້ານຕົນເອງ: ຢືນຢັນ/ຍົກເລີກອໍເດີ້, ເພີ່ມ/ແກ້ໄຂ/ລົບສິນຄ້າ (ຫ້າມລົບຮ້ານຄ້າ), ເບິ່ງລາຍຮັບ-ລາຍຈ່າຍຮ້ານ ແລະ ແຊັດສະເພາະລູກຄ້າຂອງຮ້ານຕົນເອງ
              </p>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">ຊື່ຜູ້ໃຊ້ງານ *</label>
              <input
                type="text"
                value={newDisplayName}
                onChange={(e) => {
                  setNewDisplayName(e.target.value);
                  clearFieldError('newDisplayName');
                }}
                placeholder="ເຊັ່ນ ວຽງແກ້ວ ພົມມະຈັນ"
                className={`w-full px-3 py-2 text-xs sm:text-sm bg-white border rounded-xl focus:outline-none ${
                  fieldErrors.newDisplayName
                    ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                    : 'border-sky-200 focus:border-sky-500'
                }`}
              />
              {fieldErrors.newDisplayName && (
                <p className="text-[11px] font-bold text-rose-600">{fieldErrors.newDisplayName}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">ເບີໂທລະສັບ *</label>
              <input
                type="tel"
                value={newPhone}
                onChange={(e) => {
                  setNewPhone(e.target.value);
                  clearFieldError('newPhone');
                }}
                placeholder="020xxxxxxxx"
                className={`w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                  fieldErrors.newPhone
                    ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                    : 'border-sky-200 focus:border-sky-500'
                }`}
              />
              {fieldErrors.newPhone && (
                <p className="text-[11px] font-bold text-rose-600">{fieldErrors.newPhone}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                {newRole === 'shop_owner' ? (
                  <>
                    <Lock className="w-3 h-3 text-amber-600" />
                    <span>ລະຫັດຮ້ານອັດຕະໂນມັດ (ລັອກ)</span>
                  </>
                ) : (
                  <span>Admin ID *</span>
                )}
              </label>
              {newRole === 'shop_owner' ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    readOnly
                    value={newAdminId}
                    placeholder={shopType === 'game_topup' ? 'GAMESHOP-0001' : 'SHOP-0001'}
                    className={`flex-1 px-3 py-2 text-xs sm:text-sm font-mono-tabular font-extrabold bg-slate-100 text-sky-950 border rounded-xl cursor-not-allowed select-all ${
                      fieldErrors.newAdminId ? 'border-rose-500 ring-2 ring-rose-200' : 'border-sky-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => void regenerateAutoShopId(shopType)}
                    title="ສຸ່ມລະຫັດຮ້ານໃໝ່"
                    className="px-2.5 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-sky-700 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <input
                  type="text"
                  value={newAdminId}
                  onChange={(e) => {
                    setNewAdminId(e.target.value);
                    clearFieldError('newAdminId');
                  }}
                  placeholder="Admin-02"
                  className={`w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                    fieldErrors.newAdminId
                      ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                      : 'border-sky-200 focus:border-sky-500'
                  }`}
                />
              )}
              {fieldErrors.newAdminId && (
                <p className="text-[11px] font-bold text-rose-600">{fieldErrors.newAdminId}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">ລະຫັດຜ່ານເລີ່ມຕົ້ນ *</label>
              <div className="relative">
                <input
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    clearFieldError('newPassword');
                  }}
                  placeholder="ຢ່າງໜ້ອຍ 4 ຕົວອັກສອນ"
                  className={`w-full pl-3 pr-9 py-2 text-xs sm:text-sm font-mono-tabular bg-white border rounded-xl focus:outline-none ${
                    fieldErrors.newPassword
                      ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                      : 'border-sky-200 focus:border-sky-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.newPassword && (
                <p className="text-[11px] font-bold text-rose-600">{fieldErrors.newPassword}</p>
              )}
            </div>
          </div>

          {newRole === 'shop_owner' && (
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-amber-600" />
                  <span>ຂໍ້ມູນຮ້ານຄ້າ ແລະ ເອກະສານ (ຊ່ອງເສີມບໍ່ບັງຄັບ)</span>
                </p>
              </div>

              {/* Shop Type Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShopType('general')}
                  className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    shopType === 'general'
                      ? 'border-sky-600 bg-white shadow-xs'
                      : 'border-amber-200 bg-white/60 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-slate-900">
                    <Store className="w-4 h-4 text-sky-600" />
                    <span>ຮ້ານຄ້າທົ່ວໄປ</span>
                    <span className="ml-auto font-mono-tabular text-[10px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                      SHOP-XXXX
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ສິນຄ້າສະແດງໃນໝວດໝູ່ຮ້ານຄ້າທົ່ວໄປ
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setShopType('game_topup')}
                  className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    shopType === 'game_topup'
                      ? 'border-indigo-600 bg-white shadow-xs'
                      : 'border-amber-200 bg-white/60 hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center gap-2 font-extrabold text-slate-900">
                    <Gamepad2 className="w-4 h-4 text-indigo-600" />
                    <span>ຮ້ານເຕີມເກມ</span>
                    <span className="ml-auto font-mono-tabular text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      GAMESHOP-XXXX
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ແຍກສິດ & ສິນຄ້າສະເພາະໝວດເຕີມເກມເທົ່ານັ້ນ
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ຮ້ານຄ້າ *</label>
                  <input
                    type="text"
                    value={shopStoreName}
                    onChange={(e) => {
                      setShopStoreName(e.target.value);
                      clearFieldError('shopStoreName');
                    }}
                    placeholder={
                      shopType === 'game_topup' ? 'ຊື່ຮ້ານເຕີມເກມ...' : 'ຊື່ຮ້ານຄ້າ...'
                    }
                    className={`w-full px-3 py-2 bg-white border rounded-xl focus:outline-none ${
                      fieldErrors.shopStoreName
                        ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                        : 'border-amber-300'
                    }`}
                  />
                  {fieldErrors.shopStoreName && (
                    <p className="text-[11px] font-bold text-rose-600">{fieldErrors.shopStoreName}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ປະເພດສິນຄ້າ (ບໍ່ບັງຄັບ)</label>
                  <input
                    type="text"
                    value={shopCategoryText}
                    onChange={(e) => setShopCategoryText(e.target.value)}
                    placeholder={
                      shopType === 'game_topup'
                        ? 'ເຊັ່ນ PUBG, MLBB, Free Fire, RoV...'
                        : 'ເຊັ່ນ ເສື້ອຜ້າແຟຊັ່ນ, ອຸປະກອນມືຖື...'
                    }
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-amber-600" />
                    <span>ອີເມວ (ບໍ່ບັງຄັບ)</span>
                  </label>
                  <input
                    type="email"
                    value={shopEmail}
                    onChange={(e) => {
                      setShopEmail(e.target.value);
                      clearFieldError('shopEmail');
                    }}
                    placeholder="shop@example.com"
                    className={`w-full px-3 py-2 bg-white border rounded-xl focus:outline-none ${
                      fieldErrors.shopEmail
                        ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40'
                        : 'border-amber-300'
                    }`}
                  />
                  {fieldErrors.shopEmail && (
                    <p className="text-[11px] font-bold text-rose-600">{fieldErrors.shopEmail}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-amber-600" />
                    <span>ແຂວງ</span>
                  </label>
                  <select
                    value={shopProvince}
                    onChange={(e) => {
                      const nextProv = e.target.value;
                      setShopProvince(nextProv);
                      const entry = LAO_PROVINCE_DISTRICTS.find(
                        (p) => p.province === nextProv
                      );
                      setShopDistrict(entry?.districts[0] || '');
                    }}
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  >
                    {LAO_PROVINCE_DISTRICTS.map((entry) => (
                      <option key={entry.province} value={entry.province}>
                        {entry.province}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເມືອງ</label>
                  <select
                    value={shopDistrict}
                    onChange={(e) => setShopDistrict(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  >
                    {(
                      LAO_PROVINCE_DISTRICTS.find((p) => p.province === shopProvince)
                        ?.districts || []
                    ).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ບ້ານ (ບໍ່ບັງຄັບ)</label>
                  <input
                    type="text"
                    value={shopVillage}
                    onChange={(e) => setShopVillage(e.target.value)}
                    placeholder="ຊື່ບ້ານ..."
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ປະເພດເອກະສານ</label>
                  <select
                    value={shopDocType}
                    onChange={(e) => setShopDocType(e.target.value as KycDocumentType)}
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  >
                    <option value="id_card">ບັດປະຈຳຕົວ</option>
                    <option value="family_book">ປຶ້ມສຳມະໂນຄົວ</option>
                    <option value="passport">ພາສປອດ (Passport)</option>
                    <option value="driver_license">ໃບຂັບຂີ່</option>
                  </select>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="font-bold text-slate-700">ເລກເອກະສານ (ບໍ່ບັງຄັບ)</label>
                  <input
                    type="text"
                    value={shopDocNumber}
                    onChange={(e) => setShopDocNumber(e.target.value)}
                    placeholder="ເລກບັດປະຈຳຕົວ / ສຳມະໂນຄົວ / ພາສປອດ / ໃບຂັບຂີ່"
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              {/* Device Photo Uploads (Logo, Banner, Optional Docs) */}
              <div className="space-y-2 pt-2 border-t border-amber-200/70">
                <p className="font-bold text-amber-950 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-amber-600" />
                  <span>ອັບໂຫຼດໂລໂກ້, ແບນເນີ & ເອກະສານ (ບໍ່ຈຳກັດຮູບແບບ)</span>
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {(
                    [
                      { label: 'ໂລໂກ້ຮ້ານ', value: shopLogoUrl, setter: setShopLogoUrl, kind: 'logo' as const },
                      { label: 'ແບນເນີ (1700×400)', value: shopBannerUrl, setter: setShopBannerUrl, kind: 'banner' as const },
                      { label: 'ດ້ານໜ້າເອກະສານ', value: shopDocFrontUrl, setter: setShopDocFrontUrl, kind: 'doc' as const },
                      { label: 'ດ້ານຫຼັງເອກະສານ', value: shopDocBackUrl, setter: setShopDocBackUrl, kind: 'doc' as const },
                      { label: 'ຮູບຄູ່ເອກະສານ', value: shopDocSelfieUrl, setter: setShopDocSelfieUrl, kind: 'doc' as const },
                      { label: 'ໃບໜ້າເຈົ້າຂອງຮ້ານ', value: shopOwnerFaceUrl, setter: setShopOwnerFaceUrl, kind: 'doc' as const },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.label}
                      className="p-2 rounded-xl bg-white border border-amber-200 flex flex-col gap-1.5"
                    >
                      <span className="text-[10px] font-bold text-slate-700 truncate">
                        {item.label}
                      </span>
                      {item.value ? (
                        item.kind === 'logo' ? (
                          <div className="w-full h-20 rounded-lg ms-logo-box ms-logo-box-store p-1.5 flex items-center justify-center overflow-hidden">
                            <img
                              src={item.value}
                              alt={item.label}
                              className="max-w-full max-h-full object-contain ms-transparent-logo"
                            />
                          </div>
                        ) : (
                          <img
                            src={item.value}
                            alt={item.label}
                            className="w-full h-20 rounded-lg object-cover border border-amber-100"
                          />
                        )
                      ) : (
                        <div className="w-full h-20 rounded-lg bg-amber-50/50 border border-dashed border-amber-300 flex items-center justify-center text-[10px] text-slate-400">
                          ຍັງບໍ່ມີຮູບ
                        </div>
                      )}
                      <label className="w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[10px] font-bold cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>ເລືອກຮູບ</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handlePickShopOwnerPhoto(item.setter, e, item.kind)}
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-amber-200/70">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເລືອກທະນາຄານ (4 ທະນາຄານ)</label>
                  <select
                    value={newBankId}
                    onChange={(e) => setNewBankId(e.target.value as CustomerBankId)}
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  >
                    {CUSTOMER_BANK_OPTIONS.map((bank) => (
                      <option key={bank.id} value={bank.id}>
                        {bank.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ຊື່ບັນຊີ (ບໍ່ບັງຄັບຕົງຊື່ເຈົ້າຂອງ)</label>
                  <input
                    type="text"
                    value={newBankAccountName}
                    onChange={(e) => setNewBankAccountName(e.target.value)}
                    placeholder="ຊື່ບັນຊີຮັບເງິນ (ຖ້າມີ)"
                    className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ເລກບັນຊີ (ບໍ່ບັງຄັບ)</label>
                  <input
                    type="text"
                    value={newBankAccountNumber}
                    onChange={(e) =>
                      setNewBankAccountNumber(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="ເລກບັນຊີທະນາຄານ (ຖ້າມີ)"
                    className="w-full px-3 py-2 font-mono-tabular bg-white border border-amber-300 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-100">
            <p className="text-[11px] text-amber-800 font-medium flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                {newRole === 'shop_owner'
                  ? 'ລະບົບຈະສ້າງຮ້ານຄ້າໃໝ່ພ້ອມລະຫັດ Shop ID ແລະ ບັນທຶກເອກະສານເຂົ້າລະບົບທັນທີ'
                  : 'ບັນຊີແອັດມິນທີ່ເພີ່ມໃໝ່ຈະຕ້ອງໄດ້ຮັບອະນຸມັດຈາກແອັດມິນຫຼັກ (Super Admin)'}
              </span>
            </p>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-bold shrink-0 cursor-pointer"
            >
              {creating
                ? 'ກຳລັງບັນທຶກ...'
                : newRole === 'shop_owner'
                ? 'ບັນທຶກ & ເປີດບັນຊີເຈົ້າຂອງຮ້ານ'
                : 'ສ້າງບັນຊີ (ສົ່ງຂໍອະນຸມັດ)'}
            </button>
          </div>
        </form>
      )}

      {/* Pending Super Admin Approval Queue */}
      {pendingAccounts.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <Clock className="w-4 h-4 text-amber-600" />
            <span>ລາຍການລໍຖ້າຢືນຢັນອະນຸມັດສິດຈາກແອັດມິນຫຼັກ ({pendingAccounts.length})</span>
          </div>
          <div className="space-y-2.5">
            {pendingAccounts.map((acc) => (
              <div
                key={acc.id}
                className="bg-white border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-slate-900">{acc.displayName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        acc.role === 'shop_owner'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {acc.role === 'shop_owner' ? 'ເຈົ້າຂອງຮ້ານ' : 'ແອັດມິນ'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-bold">
                      ລໍຖ້າແອັດມິນຫຼັກອະນຸມັດ
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono-tabular">
                    ID: {acc.adminId} · ໂທ: {acc.phone}
                    {acc.storeName ? ` · ຮ້ານ: ${acc.storeName}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {isSuperAdmin ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setApprovingAccount(acc);
                          setSuperAdminPass('');
                          setApproveError(null);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>ຢືນຢັນອະນຸມັດສິດ (Super Admin)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAccount(acc.id)}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                      >
                        ປະຕິເສດ / ລົບ
                      </button>
                    </>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-800">
                      ລໍຖ້າແອັດມິນຫຼັກ (Super Admin) ເຂົ້າຢືນຢັນ
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Unified Admins & All Stores Sequential List */}
      <div className="bg-white border border-sky-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 bg-[#F4FAFF] border-b border-sky-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-sky-950">
                ລາຍຊື່ແອັດມິນ ແລະ ຮ້ານຄ້າທັງໝົດ ({totalAdminCount + totalStoreCount})
              </h3>
              <p className="text-[11px] text-slate-600">
                ຄລິກທີ່ຊື່ຮ້ານຄ້າ ເພື່ອເຂົ້າສູ່ລະບົບຫຼັງບ້ານຂອງຮ້ານນັ້ນທັນທີ (ບໍ່ຕ້ອງປ້ອນລະຫັດຜ່ານ)
              </p>
            </div>
            {loading && <span className="text-xs text-slate-400">ກຳລັງໂຫຼດ...</span>}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="ຄົ້ນຫາຊື່ແອັດມິນ, ຊື່ຮ້ານຄ້າ, ລະຫັດຮ້ານ ຫຼື ເບີໂທ..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
              {listSearch && (
                <button
                  type="button"
                  onClick={() => setListSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="ລ້າງການຄົ້ນຫາ"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <div className="inline-flex items-center gap-1 bg-white border border-sky-200 rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => setListFilter('all')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  listFilter === 'all'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                ທັງໝົດ ({totalAdminCount + totalStoreCount})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('admins')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  listFilter === 'admins'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                ແອັດມິນ ({totalAdminCount})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('stores')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  listFilter === 'stores'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-sky-50'
                }`}
              >
                ຮ້ານຄ້າ ({totalStoreCount})
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-xs border-collapse">
            <thead className="bg-[#F8FCFF] text-slate-600 border-b border-sky-100">
              <tr>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ຊື່ / ຕຳແໜ່ງ</th>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ID / ລະຫັດຮ້ານ</th>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ເບີໂທ</th>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ຮ້ານຄ້າ (ຄລິກເພື່ອເຂົ້າຫຼັງບ້ານ)</th>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ທະນາຄານ</th>
                <th className="px-3.5 py-2.5 font-bold whitespace-nowrap">ສະຖານະ</th>
                <th className="px-3.5 py-2.5 font-bold text-right whitespace-nowrap">ຈັດການ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {unifiedDirectoryRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-xs text-slate-500">
                    ບໍ່ພົບລາຍຊື່ແອັດມິນ ຫຼື ຮ້ານຄ້າທີ່ຄົ້ນຫາ
                  </td>
                </tr>
              ) : (
                unifiedDirectoryRows.map((row) => {
                  const acc = row.account;
                  const isOwnerRole = row.kind === 'store';
                  const canImpersonate = Boolean(isSuperAdmin && isOwnerRole && acc.storeId);
                  return (
                    <tr
                      key={row.rowKey}
                      onClick={() => {
                        if (canImpersonate) {
                          handleEnterStoreBackend(acc);
                        } else if (row.hasServerAccount) {
                          setInspectedAccount(acc);
                        }
                      }}
                      className="hover:bg-sky-50/70 transition-colors cursor-pointer"
                    >
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {acc.logoUrl ? (
                            <img
                              src={acc.logoUrl}
                              alt={acc.displayName}
                              className="w-8 h-8 rounded-lg object-cover border border-sky-200 shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                              {isOwnerRole ? (
                                <Store className="w-4 h-4 text-amber-600" />
                              ) : (
                                <ShieldCheck className="w-4 h-4 text-sky-600" />
                              )}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 max-w-[170px] truncate">
                              {acc.displayName}
                            </p>
                            <div className="flex items-center gap-1 flex-wrap mt-0.5">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  acc.isSuperAdmin
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : isOwnerRole
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-sky-100 text-sky-800'
                                }`}
                              >
                                {acc.isSuperAdmin
                                  ? 'ແອັດມິນຫຼັກ (Super Admin)'
                                  : isOwnerRole
                                  ? 'ຮ້ານຄ້າ'
                                  : 'ແອັດມິນ'}
                              </span>
                              {isOwnerRole && (
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    acc.shopType === 'game_topup'
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : 'bg-sky-50 text-sky-700'
                                  }`}
                                >
                                  {acc.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານທົ່ວໄປ'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-tabular font-bold text-sky-900">
                        {acc.shopCode || acc.adminId}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono-tabular text-slate-700">
                        {acc.phone || '-'}
                      </td>
                      <td
                        className="px-3.5 py-2.5 whitespace-nowrap max-w-[210px]"
                        onClick={(e) => {
                          if (canImpersonate) {
                            e.stopPropagation();
                            handleEnterStoreBackend(acc);
                          }
                        }}
                      >
                        {isOwnerRole ? (
                          <button
                            type="button"
                            disabled={!canImpersonate}
                            onClick={() => canImpersonate && handleEnterStoreBackend(acc)}
                            title="ຄລິກເພື່ອເຂົ້າຫຼັງບ້ານຮ້ານນີ້ທັນທີ (ບໍ່ຕ້ອງໃສ່ລະຫັດຜ່ານ)"
                            className="inline-flex items-center gap-1.5 font-extrabold text-indigo-700 hover:text-indigo-900 hover:underline max-w-[200px] truncate cursor-pointer disabled:text-slate-800 disabled:no-underline disabled:cursor-default"
                          >
                            <Store className="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                            <span className="truncate">{acc.storeName || acc.storeId || '-'}</span>
                          </button>
                        ) : (
                          <span className="text-slate-600 font-medium">ທັງລະບົບ</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap text-slate-600 max-w-[150px] truncate">
                        {acc.bankAccountNumber
                          ? `${acc.bankName || acc.bankId || ''} · ${acc.bankAccountNumber}`
                          : '-'}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {acc.status === 'suspended' ? (
                          <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                            ລະງັບຊົ່ວຄາວ
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            ໃຊ້ງານໄດ້
                          </span>
                        )}
                      </td>
                      <td
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-2.5 text-right whitespace-nowrap"
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {row.hasServerAccount && (
                            <button
                              type="button"
                              onClick={() => setInspectedAccount(acc)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-bold cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>ລາຍລະອຽດ</span>
                            </button>
                          )}
                          {canImpersonate && (
                            <button
                              type="button"
                              onClick={() => handleEnterStoreBackend(acc)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer shadow-xs"
                            >
                              <LogIn className="w-3 h-3" />
                              <span>ເຂົ້າຫຼັງບ້ານຮ້ານ</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inspected Account & Historical Documents Modal */}
      {inspectedAccount && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => setInspectedAccount(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white rounded-3xl border border-sky-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0C4A6E] to-[#0284C7] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h4 className="font-display text-base sm:text-lg font-extrabold truncate">
                  {inspectedAccount.displayName} ({inspectedAccount.shopCode || inspectedAccount.adminId})
                </h4>
                <p className="text-xs text-sky-100 font-mono-tabular truncate">
                  ໂທ: {inspectedAccount.phone}
                  {inspectedAccount.storeName ? ` · ຮ້ານ: ${inspectedAccount.storeName}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedAccount(null)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {!inspectedAccount.isSuperAdmin && isSuperAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  {inspectedAccount.role === 'shop_owner' && inspectedAccount.storeId && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectedAccount;
                          setInspectedAccount(null);
                          onImpersonateShopOwner(target, 'orders');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>ເຂົ້າຄວບຄຸມບັນຊີ (Login as)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectedAccount;
                          setInspectedAccount(null);
                          onImpersonateShopOwner(target, 'payments');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        <span>ລາຍຮັບ-ລາຍຈ່າຍຮ້ານ</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectedAccount;
                      setInspectedAccount(null);
                      openEditModal(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>ແກ້ໄຂຂໍ້ມູນ / ລະຫັດຜ່ານ</span>
                  </button>
                  {confirmDeleteId === inspectedAccount.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await handleDeleteAccount(inspectedAccount.id);
                          setInspectedAccount(null);
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        ຢືນຢັນລົບ
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
                      >
                        ຍົກເລີກ
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(inspectedAccount.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ລົບບັນຊີ</span>
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#F8FCFF] border border-sky-100">
                <p>
                  <span className="text-slate-500">ຊື່ຮ້ານຄ້າ:</span>{' '}
                  <strong className="text-slate-900">{inspectedAccount.storeName || '-'}</strong>
                </p>
                <p>
                  <span className="text-slate-500">ປະເພດສິນຄ້າ:</span>{' '}
                  <strong className="text-slate-900">{inspectedAccount.productCategoryText || '-'}</strong>
                </p>
                <p>
                  <span className="text-slate-500">ທີ່ຕັ້ງ:</span>{' '}
                  <strong className="text-slate-900">
                    {[inspectedAccount.province, inspectedAccount.district, inspectedAccount.village]
                      .filter(Boolean)
                      .join(' · ') || '-'}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">ອີເມວ:</span>{' '}
                  <strong className="text-slate-900">{inspectedAccount.email || '-'}</strong>
                </p>
                <p>
                  <span className="text-slate-500">ເອກະສານ:</span>{' '}
                  <strong className="font-mono-tabular text-slate-900">
                    {inspectedAccount.docType || '-'} · {inspectedAccount.docNumber || '-'}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">ບັນຊີທະນາຄານ:</span>{' '}
                  <strong className="text-emerald-800">
                    {inspectedAccount.bankName || '-'} · {inspectedAccount.bankAccountName || '-'} (
                    {inspectedAccount.bankAccountNumber || '-'})
                  </strong>
                </p>
              </div>

              {(inspectedAccount.logoUrl ||
                inspectedAccount.bannerUrl ||
                inspectedAccount.docFrontImageUrl ||
                inspectedAccount.docBackImageUrl ||
                inspectedAccount.docSelfieImageUrl ||
                inspectedAccount.ownerFaceImageUrl) && (
                <div className="space-y-2">
                  <p className="font-bold text-slate-800">
                    ເອກະສານ ແລະ ຮູບພາບຍ້ອນຫຼັງ (ກົດທີ່ຮູບເພື່ອຊູມ)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {(
                      [
                        { label: 'ໂລໂກ້ຮ້ານ', url: inspectedAccount.logoUrl },
                        { label: 'ແບນເນີ/ພື້ນຫຼັງ', url: inspectedAccount.bannerUrl },
                        { label: 'ດ້ານໜ້າເອກະສານ', url: inspectedAccount.docFrontImageUrl },
                        { label: 'ດ້ານຫຼັງເອກະສານ', url: inspectedAccount.docBackImageUrl },
                        { label: 'ຮູບຄູ່ເອກະສານ', url: inspectedAccount.docSelfieImageUrl },
                        { label: 'ໃບໜ້າເຈົ້າຂອງ', url: inspectedAccount.ownerFaceImageUrl },
                      ] as const
                    )
                      .filter((x) => Boolean(x.url))
                      .map((photo) => (
                        <button
                          key={photo.label}
                          type="button"
                          onClick={() =>
                            setLightboxImage({ url: photo.url!, caption: photo.label })
                          }
                          className="rounded-xl overflow-hidden border border-sky-200 bg-white cursor-zoom-in text-left"
                        >
                          <img
                            src={photo.url!}
                            alt={photo.label}
                            className="w-full h-24 object-cover"
                          />
                          <p className="px-2 py-1 text-[10px] font-bold text-slate-700 truncate">
                            {photo.label}
                          </p>
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Super Admin Explicit Approval Confirmation Modal */}
      {approvingAccount && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setApprovingAccount(null)}
        >
          <form
            onSubmit={handleApproveSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl border border-sky-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    ຢືນຢັນອະນຸມັດສິດໂດຍແອັດມິນຫຼັກ
                  </h4>
                  <p className="text-xs text-slate-500">
                    ອະນຸມັດບັນຊີ: {approvingAccount.displayName} ({approvingAccount.role === 'shop_owner' ? 'ເຈົ້າຂອງຮ້ານ' : 'ແອັດມິນ'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setApprovingAccount(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p>
                <span className="text-slate-500">ID:</span>{' '}
                <strong className="font-mono-tabular">{approvingAccount.adminId}</strong>
              </p>
              <p>
                <span className="text-slate-500">ເບີໂທ:</span>{' '}
                <strong className="font-mono-tabular">{approvingAccount.phone}</strong>
              </p>
              {approvingAccount.storeName && (
                <p>
                  <span className="text-slate-500">ຮ້ານທີ່ດູແລ:</span>{' '}
                  <strong className="text-amber-800">{approvingAccount.storeName}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-600" />
                <span>ປ້ອນລະຫັດຜ່ານແອັດມິນຫຼັກ (Super Admin) ເພື່ອຢືນຢັນອະນຸມັດ *</span>
              </label>
              <input
                type="password"
                required
                autoFocus
                value={superAdminPass}
                onChange={(e) => setSuperAdminPass(e.target.value)}
                placeholder="ລະຫັດຜ່ານແອັດມິນຫຼັກ"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-sky-200 rounded-xl focus:outline-none focus:border-sky-500"
              />
            </div>

            {approveError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {approveError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setApprovingAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                ຍົກເລີກ
              </button>
              <button
                type="submit"
                disabled={approvingBusy || !superAdminPass.trim()}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold"
              >
                {approvingBusy ? 'ກຳລັງກວດສອບ...' : 'ຢືນຢັນອະນຸມັດສິດ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Super Admin Edit Account Modal */}
      {editingAccount && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
          onClick={() => setEditingAccount(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-3xl border border-sky-200 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-sky-600" />
                <span>ແກ້ໄຂຂໍ້ມູນບັນຊີ: {editingAccount.displayName}</span>
              </h4>
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ຊື່ສະແດງຜົນ</label>
                <input
                  type="text"
                  required
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ເບີໂທລະສັບ</label>
                <input
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ລະຫັດ ID</label>
                <input
                  type="text"
                  required
                  value={editAdminId}
                  onChange={(e) => setEditAdminId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">ຕຳແໜ່ງ</label>
                <select
                  value={editRole}
                  onChange={(e) =>
                    setEditRole(e.target.value === 'shop_owner' ? 'shop_owner' : 'admin')
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl bg-white"
                >
                  <option value="admin">ຕຳແໜ່ງແອັດມິນ (Admin)</option>
                  <option value="shop_owner">ຕຳແໜ່ງເຈົ້າຂອງຮ້ານ (Shop Owner)</option>
                </select>
              </div>
            </div>

            {editRole === 'shop_owner' && (
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">ປະເພດຮ້ານຄ້າ</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditShopType('general')}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        editShopType === 'general'
                          ? 'bg-white border-sky-600 text-sky-900 shadow-xs'
                          : 'bg-white/60 border-amber-200 text-slate-600 hover:border-sky-300'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5 text-sky-600" />
                      <span>ຮ້ານຄ້າທົ່ວໄປ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditShopType('game_topup')}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        editShopType === 'game_topup'
                          ? 'bg-white border-indigo-600 text-indigo-900 shadow-xs'
                          : 'bg-white/60 border-amber-200 text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>ຮ້ານເຕີມເກມ</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">ຮ້ານຄ້າທີ່ດູແລ</label>
                  <select
                    value={editStoreId}
                    onChange={(e) => setEditStoreId(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-amber-300 rounded-xl bg-white"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 pt-2 border-t border-amber-200/70">
                  <p className="text-[11px] font-bold text-amber-900">
                    ບັນຊີທະນາຄານເຈົ້າຂອງຮ້ານ (ແກ້ໄຂໄດ້ສະເພາະແອັດມິນເທົ່ານັ້ນ)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">
                        ເລືອກທະນາຄານ
                      </label>
                      <select
                        value={editBankId}
                        onChange={(e) => setEditBankId(e.target.value as CustomerBankId)}
                        className="w-full px-2.5 py-2 text-xs border border-amber-300 rounded-xl bg-white"
                      >
                        {CUSTOMER_BANK_OPTIONS.map((bank) => (
                          <option key={bank.id} value={bank.id}>
                            {bank.shortName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">
                        ຊື່ບັນຊີ
                      </label>
                      <input
                        type="text"
                        value={editBankAccountName}
                        onChange={(e) => setEditBankAccountName(e.target.value)}
                        placeholder="ຊື່ບັນຊີ"
                        className="w-full px-2.5 py-2 text-xs border border-amber-300 rounded-xl bg-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-700">
                        ເລກບັນຊີ
                      </label>
                      <input
                        type="text"
                        value={editBankAccountNumber}
                        onChange={(e) => setEditBankAccountNumber(e.target.value)}
                        placeholder="ເລກບັນຊີ"
                        className="w-full px-2.5 py-2 text-xs font-mono-tabular border border-amber-300 rounded-xl bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {editingAccount.status !== 'pending_approval' && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">ສະຖານະບັນຊີ</label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value === 'suspended' ? 'suspended' : 'active')
                    }
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-sky-200 rounded-xl bg-white"
                  >
                    <option value="active">ໃຊ້ງານປົກກະຕິ (Active)</option>
                    <option value="suspended">ລະງັບການໃຊ້ງານ (Suspended)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  ຕັ້ງລະຫັດຜ່ານໃໝ່ (ປະວ່າງໄວ້ຫາກບໍ່ປ່ຽນ)
                </label>
                <input
                  type="password"
                  minLength={4}
                  value={editNewPassword}
                  onChange={(e) => setEditNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs sm:text-sm font-mono-tabular border border-sky-200 rounded-xl"
                />
              </div>
            </div>

            {editError && (
              <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {editError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                ຍົກເລີກ
              </button>
              <button
                type="submit"
                data-save-guard="true"
                disabled={
                  savingEdit ||
                  (editingAccount !== null &&
                    editDisplayName.trim() === editingAccount.displayName.trim() &&
                    editPhone.trim() === editingAccount.phone.trim() &&
                    editAdminId.trim() === editingAccount.adminId.trim() &&
                    editRole ===
                      (editingAccount.role === 'shop_owner' ? 'shop_owner' : 'admin') &&
                    editShopType ===
                      (editingAccount.shopType === 'game_topup' ||
                      stores.find((s) => s.id === editingAccount.storeId)?.shopType ===
                        'game_topup'
                        ? 'game_topup'
                        : 'general') &&
                    editStoreId === (editingAccount.storeId || stores[0]?.id || '') &&
                    editBankId === ((editingAccount.bankId as CustomerBankId) || 'bcel_one') &&
                    editBankAccountName.trim() ===
                      (editingAccount.bankAccountName || '').trim() &&
                    editBankAccountNumber.trim() ===
                      (editingAccount.bankAccountNumber || '').trim() &&
                    editStatus ===
                      (editingAccount.status === 'suspended' ? 'suspended' : 'active') &&
                    !editNewPassword.trim())
                }
                className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors"
              >
                {savingEdit ? 'ກຳລັງບັນທຶກ...' : 'ບັນທຶກການປ່ຽນແປງ'}
              </button>
            </div>
          </form>
        </div>
      )}
      <ImageLightboxModal
        isOpen={Boolean(lightboxImage)}
        images={lightboxImage ? [lightboxImage] : []}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
};
