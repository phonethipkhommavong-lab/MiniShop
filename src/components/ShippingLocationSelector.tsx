import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  ChevronRight,
  MapPin,
  RotateCcw,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { AppLanguage } from '../types/shop';
import {
  getCarrierDistrictsForProvince,
  searchCarrierDistricts,
  searchCarrierProvinces,
  SHIPPING_CARRIERS,
  ShippingCarrierId,
} from '../data/laoShipping';
import { TRANSLATIONS } from '../i18n/translations';

export interface ConfirmedShippingSelection {
  carrierId: ShippingCarrierId;
  shippingBranch: string;
  province: string;
  district: string;
  branchName: string;
}

interface ShippingLocationSelectorProps {
  language: AppLanguage;
  initialSelection?: Partial<ConfirmedShippingSelection>;
  onConfirm: (selection: ConfirmedShippingSelection) => void;
  onCancel?: () => void;
  confirmButtonLabel?: string;
}

export const ShippingLocationSelector: React.FC<ShippingLocationSelectorProps> = ({
  language,
  initialSelection,
  onConfirm,
  onCancel,
  confirmButtonLabel,
}) => {
  const t = TRANSLATIONS[language];

  const [carrierId, setCarrierId] = useState<ShippingCarrierId | null>(
    initialSelection?.carrierId || null
  );
  const [province, setProvince] = useState<string>(
    initialSelection?.province || ''
  );
  const [provinceQuery, setProvinceQuery] = useState<string>(
    initialSelection?.province || ''
  );
  const [provinceFocused, setProvinceFocused] = useState<boolean>(false);

  const [district, setDistrict] = useState<string>(
    initialSelection?.district || ''
  );
  const [districtQuery, setDistrictQuery] = useState<string>(
    initialSelection?.district || ''
  );
  const [districtFocused, setDistrictFocused] = useState<boolean>(false);

  const [branchName, setBranchName] = useState<string>(
    initialSelection?.branchName || ''
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const labels = useMemo(() => {
    if (language === 'th') {
      return {
        changeCarrier: 'เปลี่ยนขนส่ง',
        changeBtn: 'เปลี่ยน',
        provinceSearchPlaceholder: 'พิมพ์ค้นหาแขวง เช่น นคร..., หลวงพระบาง...',
        districtSearchPlaceholder: 'พิมพ์ค้นหาเมืองที่มีสาขาของขนส่งนี้...',
        selectFromListOnly: 'กรุณาเลือกจากรายการที่ระบบแนะนำเท่านั้น (ป้องกันพิมพ์ผิด)',
        noMatches: 'ไม่พบข้อมูลที่ตรงกัน กรุณาลองพิมพ์คำอื่น',
        branchStepTitle: '3. ระบุชื่อสาขาขนส่งที่สะดวกรับสินค้า',
        branchInputPlaceholder: 'พิมพ์ชื่อสาขา เช่น สาขาตลาดเช้า, สาขาโพนต้อง...',
        branchInputHint: 'พิมพ์ชื่อสาขาที่สะดวกเข้ารับสินค้าได้อย่างอิสระ แล้วกดบันทึกที่อยู่',
        branchRequiredError: 'กรุณาพิมพ์ชื่อสาขาขนส่งก่อนบันทึกที่อยู่',
        districtsCount: (count: number) => `${count} เมืองที่มีสาขา`,
        saveBtn: 'บันทึกที่อยู่',
      };
    }
    if (language === 'en') {
      return {
        changeCarrier: 'Change Carrier',
        changeBtn: 'Change',
        provinceSearchPlaceholder: 'Type to search province e.g. Vientiane...',
        districtSearchPlaceholder: 'Type to search district with carrier branches...',
        selectFromListOnly: 'Please select from suggested system items only',
        noMatches: 'No matching results found',
        branchStepTitle: '3. Enter Pickup Branch Name',
        branchInputPlaceholder: 'Type branch name e.g. Talat Sao Branch, Phontong...',
        branchInputHint: 'Freely enter your preferred pickup branch name, then click Save Address',
        branchRequiredError: 'Please enter the pickup branch name before saving',
        districtsCount: (count: number) => `${count} districts with branches`,
        saveBtn: 'Save Address',
      };
    }
    if (language === 'zh') {
      return {
        changeCarrier: '更换物流',
        changeBtn: '更换',
        provinceSearchPlaceholder: '输入搜索省份，例如 万象...',
        districtSearchPlaceholder: '输入搜索该物流网点所在区域...',
        selectFromListOnly: '请务必从系统推荐列表中选择（防止输入错误）',
        noMatches: '未找到匹配项',
        branchStepTitle: '3. 输入自提网点名称并保存',
        branchInputPlaceholder: '请输入自提网点名称，例如 早市网点...',
        branchInputHint: '自由填写方便取货的物流网点名称，填写后即可保存地址',
        branchRequiredError: '请先输入物流网点名称再保存地址',
        districtsCount: (count: number) => `${count} 个有网点的区域`,
        saveBtn: '保存地址',
      };
    }
    return {
      changeCarrier: 'ປ່ຽນຂົນສົ່ງ',
      changeBtn: 'ປ່ຽນ',
      provinceSearchPlaceholder: 'ພິມຄົ້ນຫາແຂວງ ເຊັ່ນ: ນະຄອນ..., ຫຼວງພະບາງ...',
      districtSearchPlaceholder: 'ພິມຄົ້ນຫາເມືອງທີ່ມີສາຂາຂອງຂົນສົ່ງນີ້...',
      selectFromListOnly: 'ກະລຸນາກົດເລືອກຈາກລາຍການທີ່ລະບົບແນະນຳເທົ່ານັ້ນ (ປ້ອງກັນພິມຜິດ)',
      noMatches: 'ບໍ່ພົບລາຍການທີ່ຕົງກັນ ກະລຸນາລອງພິມໃໝ່',
      branchStepTitle: '3. ພິມຊື່ສາຂາຂົນສົ່ງ ແລະ ກົດບັນທຶກ',
      branchInputPlaceholder: 'ພິມຊື່ສາຂາທີ່ສະດວກຮັບເຄື່ອງ ເຊັ່ນ: ສາຂາຕະຫຼາດເຊົ້າ, ສາຂາໂພນຕ້ອງ...',
      branchInputHint: 'ສາມາດພິມຊື່ສາຂາດ້ວຍຕົນເອງໄດ້ຢ່າງອິດສະຫຼະ ແລ້ວກົດບັນທຶກທີ່ຢູ່',
      branchRequiredError: 'ກະລຸນາພິມຊື່ສາຂາຂົນສົ່ງກ່ອນກົດບັນທຶກ',
      districtsCount: (count: number) => `${count} ເມືອງທີ່ມີສາຂາ`,
      saveBtn: 'ບັນທຶກທີ່ຢູ່',
    };
  }, [language]);

  const selectedCarrier = useMemo(
    () => SHIPPING_CARRIERS.find((c) => c.id === carrierId) || null,
    [carrierId]
  );

  const provinceSuggestions = useMemo(() => {
    if (!carrierId) return [];
    return searchCarrierProvinces(carrierId, provinceQuery);
  }, [carrierId, provinceQuery]);

  const districtSuggestions = useMemo(() => {
    if (!carrierId || !province) return [];
    return searchCarrierDistricts(carrierId, province, districtQuery);
  }, [carrierId, province, districtQuery]);

  const handleSelectCarrier = (id: ShippingCarrierId) => {
    setCarrierId(id);
    setProvince('');
    setProvinceQuery('');
    setProvinceFocused(true);
    setDistrict('');
    setDistrictQuery('');
    setDistrictFocused(false);
    setBranchName('');
    setErrorMsg(null);
  };

  const handleResetCarrier = () => {
    setCarrierId(null);
    setProvince('');
    setProvinceQuery('');
    setProvinceFocused(false);
    setDistrict('');
    setDistrictQuery('');
    setDistrictFocused(false);
    setBranchName('');
    setErrorMsg(null);
  };

  const handlePickProvince = (prov: string) => {
    setProvince(prov);
    setProvinceQuery(prov);
    setProvinceFocused(false);
    setDistrict('');
    setDistrictQuery('');
    setDistrictFocused(true);
    setBranchName('');
    setErrorMsg(null);
  };

  const handleClearProvince = () => {
    setProvince('');
    setProvinceQuery('');
    setProvinceFocused(true);
    setDistrict('');
    setDistrictQuery('');
    setDistrictFocused(false);
    setBranchName('');
    setErrorMsg(null);
  };

  const handlePickDistrict = (dist: string) => {
    setDistrict(dist);
    setDistrictQuery(dist);
    setDistrictFocused(false);
    setBranchName('');
    setErrorMsg(null);
  };

  const handleClearDistrict = () => {
    setDistrict('');
    setDistrictQuery('');
    setDistrictFocused(true);
    setBranchName('');
    setErrorMsg(null);
  };

  const handleConfirmClick = () => {
    const cleanBranch = branchName.trim();
    if (!selectedCarrier || !province || !district) {
      setErrorMsg(labels.selectFromListOnly);
      return;
    }
    if (!cleanBranch) {
      setErrorMsg(labels.branchRequiredError);
      return;
    }
    setErrorMsg(null);
    onConfirm({
      carrierId: selectedCarrier.id,
      shippingBranch: selectedCarrier.value,
      province,
      district,
      branchName: cleanBranch,
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-red-50/90 to-white border-2 border-red-200 space-y-4 shadow-xs">
      {/* Header + Compact 3-Step Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-red-100">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </span>
          <p className="text-sm font-bold text-red-950">{t.shippingFlowTitle}</p>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-bold">
          <span
            className={`px-2 py-0.5 rounded-full ${
              carrierId ? 'bg-red-600 text-white' : 'bg-red-100 text-red-700'
            }`}
          >
            1
          </span>
          <ChevronRight className="w-3 h-3 text-red-300" />
          <span
            className={`px-2 py-0.5 rounded-full ${
              province && district
                ? 'bg-red-600 text-white'
                : 'bg-red-100 text-red-700'
            }`}
          >
            2
          </span>
          <ChevronRight className="w-3 h-3 text-red-300" />
          <span
            className={`px-2 py-0.5 rounded-full ${
              branchName ? 'bg-red-600 text-white' : 'bg-red-100 text-red-700'
            }`}
          >
            3
          </span>
        </div>
      </div>

      {/* STEP 1: Carrier Selection — Once selected, HIDE other carriers cleanly */}
      {!selectedCarrier ? (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-red-900">{t.stepSelectCarrier}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SHIPPING_CARRIERS.map((carrier) => (
              <button
                key={carrier.id}
                type="button"
                onClick={() => handleSelectCarrier(carrier.id)}
                className="p-3.5 rounded-2xl border-2 border-red-200 bg-white text-slate-900 hover:border-red-500 hover:bg-red-50/50 text-left transition-all flex items-center gap-3 cursor-pointer"
              >
                <div className="ms-logo-box ms-logo-box-carrier w-12 h-12 rounded-xl p-1 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src={carrier.logoUrl}
                    alt={carrier.labels[language]}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold leading-snug">
                    {carrier.labels[language]}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {carrier.subtitle[language]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* Compact Selected Carrier Summary (Other carriers hidden) */
        <div className="p-3 rounded-2xl bg-red-600 text-white flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src={selectedCarrier.logoUrl}
                alt={selectedCarrier.labels[language]}
                className="w-full h-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold truncate">
                {selectedCarrier.labels[language]}
              </p>
              <p className="text-[10.5px] text-red-100 truncate">
                {selectedCarrier.subtitle[language]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetCarrier}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-[11px] font-bold text-white shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{labels.changeCarrier}</span>
          </button>
        </div>
      )}

      {/* STEP 2A: Strict Autocomplete Province Input (Appears once Carrier is chosen) */}
      {selectedCarrier && (
        <div className="space-y-2 pt-2 border-t border-red-100">
          <label className="block text-xs font-bold text-red-900">
            {t.stepSelectProvince}
          </label>

          {province ? (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="text-xs sm:text-sm font-extrabold truncate">
                  {province}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearProvince}
                className="text-[11px] font-bold text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                {labels.changeBtn}
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={provinceQuery}
                onFocus={() => setProvinceFocused(true)}
                onChange={(e) => {
                  setProvinceQuery(e.target.value);
                  setProvince('');
                  setDistrict('');
                  setDistrictQuery('');
                  setBranchName('');
                  setProvinceFocused(true);
                  setErrorMsg(null);
                }}
                placeholder={labels.provinceSearchPlaceholder}
                autoComplete="off"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-red-200 focus:border-red-500 rounded-xl focus:outline-none"
              />
              {provinceQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setProvinceQuery('');
                    setProvinceFocused(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Autocomplete Suggestions Dropdown */}
              {(provinceFocused || provinceQuery.trim().length > 0) && (
                <div className="mt-1.5 rounded-xl bg-white border border-red-200 shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100">
                  {provinceSuggestions.length > 0 ? (
                    provinceSuggestions.map((prov) => {
                      const distCount = getCarrierDistrictsForProvince(
                        selectedCarrier.id,
                        prov
                      ).length;
                      return (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => handlePickProvince(prov)}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-red-50 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                        >
                          <span className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-2 min-w-0">
                            <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                            <span className="truncate">{prov}</span>
                          </span>
                          <span className="text-[10.5px] font-semibold text-slate-500 shrink-0">
                            {labels.districtsCount(distCount)}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-3.5 py-3 text-xs text-slate-500 text-center">
                      {labels.noMatches}
                    </p>
                  )}
                </div>
              )}

              {provinceQuery.trim().length > 0 && !province && (
                <p className="text-[11px] font-semibold text-amber-700 mt-1">
                  {labels.selectFromListOnly}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 2B: Strict Autocomplete District Input (Only Districts with Selected Carrier's Branches) */}
      {selectedCarrier && province && (
        <div className="space-y-2 pt-2 border-t border-red-100">
          <label className="block text-xs font-bold text-red-900">
            {t.stepSelectDistrict} ({province})
          </label>

          {district ? (
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border-2 border-emerald-400 text-emerald-950">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 stroke-[3]" />
                </span>
                <span className="text-xs sm:text-sm font-extrabold truncate">
                  {district}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearDistrict}
                className="text-[11px] font-bold text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                {labels.changeBtn}
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={districtQuery}
                onFocus={() => setDistrictFocused(true)}
                onChange={(e) => {
                  setDistrictQuery(e.target.value);
                  setDistrict('');
                  setBranchName('');
                  setDistrictFocused(true);
                  setErrorMsg(null);
                }}
                placeholder={labels.districtSearchPlaceholder}
                autoComplete="off"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-red-200 focus:border-red-500 rounded-xl focus:outline-none"
              />
              {districtQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setDistrictQuery('');
                    setDistrictFocused(true);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Autocomplete Suggestions Dropdown (Strictly Carrier-Available Districts Only) */}
              {(districtFocused || districtQuery.trim().length > 0) && (
                <div className="mt-1.5 rounded-xl bg-white border border-red-200 shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                  {districtSuggestions.length > 0 ? (
                    districtSuggestions.map((dist) => (
                      <button
                        key={dist}
                        type="button"
                        onClick={() => handlePickDistrict(dist)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-red-50 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {dist}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      </button>
                    ))
                  ) : (
                    <p className="px-3.5 py-3 text-xs text-slate-500 text-center">
                      {labels.noMatches}
                    </p>
                  )}
                </div>
              )}

              {districtQuery.trim().length > 0 && !district && (
                <p className="text-[11px] font-semibold text-amber-700 mt-1">
                  {labels.selectFromListOnly}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* STEP 3: Free-Text Branch Name Input & Save (Replaces fixed dropdown list) */}
      {selectedCarrier && province && district && (
        <div className="space-y-3 pt-2 border-t border-red-100">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-red-900 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>{labels.branchStepTitle}</span>
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-red-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={branchName}
                onChange={(e) => {
                  setBranchName(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmClick();
                  }
                }}
                placeholder={labels.branchInputPlaceholder}
                autoComplete="off"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border-2 border-red-200 focus:border-red-500 rounded-xl focus:outline-none"
              />
              {branchName && (
                <button
                  type="button"
                  onClick={() => setBranchName('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear branch"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              {labels.branchInputHint}
            </p>
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-1">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
              >
                {t.cancelBtn}
              </button>
            )}
            <button
              type="button"
              data-save-guard="true"
              onClick={handleConfirmClick}
              disabled={!branchName.trim()}
              className="px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{confirmButtonLabel || labels.saveBtn}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
