import React, { useState } from 'react';
import { ArrowRight, UserCheck, Package } from 'lucide-react';
import { HERO_BANNER_URL, STORE_LOGO_URL } from '../data/products';
import { useCurrency } from '../context/CurrencyContext';

interface HeroSectionProps {
  onBrowseProducts: () => void;
  onOpenAccount: () => void;
  isCustomerLoggedIn: boolean;
  customerName?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onBrowseProducts,
  onOpenAccount,
  isCustomerLoggedIn,
  customerName,
}) => {
  const [imgError, setImgError] = useState(false);
  const { formatPrice } = useCurrency();

  return (
    <section id="hero" className="w-full pt-8 pb-12 sm:pt-12 sm:pb-16">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10">
        <div className="rounded-3xl bg-gradient-to-br from-[#EAF6FD] via-[#F4FAFE] to-white border border-sky-100 overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="ms-logo-box ms-logo-box-sky w-11 h-11 rounded-2xl p-1 flex items-center justify-center shrink-0">
                    <img
                      src={STORE_LOGO_URL}
                      alt="Mini Shop"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain ms-transparent-logo"
                    />
                  </div>
                  <div className="text-sm text-sky-800 font-medium">
                    <span>Mini Shop Lifestyle Store</span>
                    <span className="mx-2 text-sky-300" aria-hidden="true">·</span>
                    <span className="text-slate-500">ຄອລເລັກຊັນສີຟ້າອ່ອນ</span>
                  </div>
                </div>

                <h1
                  className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-sky-950 leading-[1.25] tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  ເຄື່ອງໃຊ້ໄລຟ໌ສະໄຕລ໌ດີໄຊນ໌ມິນິມອລ ໂທນສີຟ້າອ່ອນສະບາຍຕາ
                </h1>

                <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                  ເລືອກຊົມສິນຄ້າຄຸນນະພາບທີ່ຄັດສັນມາເພື່ອທຸກໆວັນຂອງທ່ານ ສະໝັກສະມາຊິກເພື່ອບັນທຶກທີ່ຢູ່ຈັດສົ່ງ ເລືອກຊ່ອງທາງຊຳລະເງິນໄດ້ສະດວກ ພ້ອມບັນທຶກຂໍ້ມູນລົງ Google Sheets ແລະ ສົ່ງແຈ້ງເຕືອນຄຳສັ່ງຊື້ເຂົ້າ Gmail ທັນທີ
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={onBrowseProducts}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2"
                >
                  <span>ເລືອກເບິ່ງສິນຄ້າ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-sky-900 bg-white hover:bg-sky-50 border border-sky-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <UserCheck className="w-4 h-4 text-sky-600" />
                  <span>
                    {isCustomerLoggedIn && customerName
                      ? `ບັນຊີ: ${customerName}`
                      : 'ສະໝັກສະມາຊິກ / ເຂົ້າສູ່ລະບົບ'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Visual Column */}
            <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] bg-sky-50">
              {!imgError ? (
                <img
                  src={HERO_BANNER_URL}
                  alt="ຄອລເລັກຊັນສິນຄ້າໄລຟ໌ສະໄຕລ໌ໂທນສີຟ້າອ່ອນ Mini Shop"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-sky-100 to-sky-50 text-sky-800">
                  <Package className="w-12 h-12 mb-3 text-sky-500" />
                  <p className="font-display font-semibold text-lg">Mini Shop Collection</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Trust & Capabilities Strip below Hero Split */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-sky-100 rounded-2xl px-5 py-4">
            <p className="text-xs font-medium text-sky-700 font-mono-tabular">01.</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">ຈັດສົ່ງຟຣີເມື່ອຄົບ {formatPrice(900000)}</p>
            <p className="text-xs text-slate-500 mt-0.5">ຫຸ້ມຫໍ່ກັນກະແທກຢ່າງດີ ສົ່ງໄວທົ່ວປະເທດ</p>
          </div>
          <div className="bg-white border border-sky-100 rounded-2xl px-5 py-4">
            <p className="text-xs font-medium text-sky-700 font-mono-tabular">02.</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">ຊຳລະຜ່ານທະນາຄານ BCEL One & LDB</p>
            <p className="text-xs text-slate-500 mt-0.5">ສ້າງ QR ຕາມຍອດສິນຄ້າ ກວດສອບຍອດອັດຕະໂນມັດ</p>
          </div>
          <div className="bg-white border border-sky-100 rounded-2xl px-5 py-4">
            <p className="text-xs font-medium text-sky-700 font-mono-tabular">03.</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">ບັນທຶກຂໍ້ມູນລົງ Google Sheets</p>
            <p className="text-xs text-slate-500 mt-0.5">ຈັດເກັບລາຍຊື່ລູກຄ້າ ແລະ ອໍເດີ້ເປັນລະບົບ</p>
          </div>
          <div className="bg-white border border-sky-100 rounded-2xl px-5 py-4">
            <p className="text-xs font-medium text-sky-700 font-mono-tabular">04.</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">ແຈ້ງເຕືອນຄຳສັ່ງຊື້ເຂົ້າ Gmail</p>
            <p className="text-xs text-slate-500 mt-0.5">ສົ່ງອີເມວສະຫຼຸບລາຍການທັນທີເມື່ອລູກຄ້າກົດສັ່ງ</p>
          </div>
        </div>
      </div>
    </section>
  );
};
