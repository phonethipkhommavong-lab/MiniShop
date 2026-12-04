import React from 'react';
import { ArrowLeft, Clock, FileText, Headphones } from 'lucide-react';
import { AppLanguage } from '../types/shop';
import { TRANSLATIONS } from '../i18n/translations';
import {
  getClauseVisualStyle,
  STORE_POLICY_CONTENT,
} from './PostLoginTermsModal';

interface TermsOfServiceViewProps {
  language: AppLanguage;
  onBack: () => void;
}

export const TermsOfServiceView: React.FC<TermsOfServiceViewProps> = ({
  language,
  onBack,
}) => {
  const t = TRANSLATIONS[language];
  const content = STORE_POLICY_CONTENT[language];

  return (
    <section className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 py-6 sm:py-8 space-y-6">
      <div className="space-y-4">
        {/* Single Back Button Only (Read-Only Mode) */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={onBack}
            className="glass-capsule inline-flex items-center gap-2 px-4 py-2 rounded-full text-[#0B3B68] hover:text-[#0284C7] text-xs sm:text-sm font-bold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#0284C7] shrink-0" />
            <span>{content.backBtn}</span>
          </button>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl btn-3d-blue flex items-center justify-center text-white shrink-0">
            <FileText className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0369A1]">{t.termsKicker}</p>
            <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#0A2540] tracking-tight leading-snug">
              {content.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Read-Only Terms Content (No Checkbox, No Accept Action) */}
      <div className="bg-white border border-sky-100 rounded-3xl p-5 sm:p-7 shadow-xs space-y-4">
        <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/80">
          <p className="text-sm text-slate-700 leading-relaxed">
            {content.intro}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {content.clauses.map((clause) => {
          const style = getClauseVisualStyle(clause.tone);
          const ClauseIcon = style.icon;
          return (
            <div
              key={clause.number}
              className={`p-4 sm:p-5 rounded-2xl border space-y-2.5 ${style.card}`}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-extrabold shrink-0 mt-0.5 ${style.badge}`}
                >
                  <ClauseIcon className={`w-3.5 h-3.5 ${style.iconColor}`} />
                  <span>{clause.number}</span>
                </span>
                <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                  {clause.heading}
                </h2>
              </div>
              <div className="space-y-2 pl-0.5">
                {clause.paragraphs.map((paragraph, pIdx) => (
                  <div key={pIdx} className="flex items-start gap-2.5">
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${style.bullet}`}
                    />
                    <p
                      className={`text-sm leading-relaxed ${
                        clause.tone === 'warning' && pIdx === 0
                          ? 'text-rose-800 font-semibold'
                          : style.text
                      }`}
                    >
                      {paragraph}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        </div>

        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-sky-950">
              {content.supportHeading}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {content.supportBody}
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 bg-white border border-sky-200 px-3 py-1.5 rounded-xl">
              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
              <span>{content.supportHours}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
