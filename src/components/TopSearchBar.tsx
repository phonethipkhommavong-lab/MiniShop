import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  Camera,
  X,
  ArrowRight,
  Package,
  Clock,
  Sparkles,
  Store,
  Tag,
} from 'lucide-react';
import { AppLanguage, Product, StoreProfile } from '../types/shop';
import {
  TRANSLATIONS,
  getLocalizedCategoryLabel,
  getLocalizedProductName,
} from '../i18n/translations';
import { RedDiscountBadge } from './RedDiscountBadge';
import { getProductStoreMeta } from '../data/storeReviews';
import { useCurrency } from '../context/CurrencyContext';
import { StoreLogoAvatar } from './StoreLogoAvatar';

const SEARCH_HISTORY_KEY = 'minishop_search_history_v1';
const MAX_HISTORY_ITEMS = 10;

// Popular Lao phrases for instant inline ghost auto-complete
const AUTOCOMPLETE_PHRASES: string[] = [
  'ເສື້ອຜ້າ ເສື້ອແຟຊັ່ນ',
  'ເສື້ອຢືດໂອເວີໄຊສ໌ ຜ້າຄອດຕອນ',
  'ເສື້ອເຊີດ ໃສ່ເຮັດວຽກ ລຳລອງ',
  'ໂສ້ງຢີນສ໌ ໂສ້ງແຟຊັ່ນ',
  'ເກີບຜ້າໃບ ເກີບແລ່ນ',
  'ກະເປົາສະພາຍ ກະເປົາເດີນທາງ',
  'iPhone 16 Pro Max ໄທເທນຽມ',
  'iPhone 15 Plus ລຸ້ນໃໝ່',
  'Samsung Galaxy S25 Ultra',
  'ໂທລະພາບ Smart TV 4K QLED',
  'ຄອມພິວເຕີ ໂນດບຸກ MacBook',
  'ໂນດບຸກເກມມິ່ງ RTX',
  'ໂມງອັດສະລິຍະ Smart Watch',
  'ຫູຟັງໄຮ້ສາຍ AirPods Pro',
  'ໝໍ້ທອດໄຮ້ນ້ຳມັນ ອັດສະລິຍະ',
  'ເຄື່ອງຊົງກາເຟ ເອສເປຣສໂຊ',
  'ເຄື່ອງດູດຝຸ່ນໄຮ້ສາຍ Dyson',
  'ຕູ້ເຢັນ ເຄື່ອງຊັກຜ້າ ເຄື່ອງໃຊ້ໄຟຟ້າ',
  'ຈອກເກັບຄວາມເຢັນ ສະແຕນເລດ',
  'ຊຸດເຄື່ອງນອນ ຜ້າຫົ່ມ ໝອນ',
];

function readSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .slice(0, MAX_HISTORY_ITEMS);
    }
    return [];
  } catch {
    return [];
  }
}

function saveSearchHistory(list: string[]) {
  try {
    localStorage.setItem(
      SEARCH_HISTORY_KEY,
      JSON.stringify(list.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // ignore storage quota
  }
}

function normalizeText(text: string): string {
  return text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();
}

function levenshteinDistance(a: string, b: string, maxLimit = 3): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > maxLimit) return maxLimit + 1;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxLimit) return maxLimit + 1;
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function isOrderedSubsequence(query: string, target: string): boolean {
  let qi = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti += 1) {
    if (target[ti] === query[qi]) qi += 1;
  }
  return qi === query.length;
}

/**
 * Computes a fuzzy relevance score (0 = no match, higher = better match).
 * Supports exact prefix, substring, multi-token, ordered subsequence (missing chars),
 * and Levenshtein typo tolerance for Lao & Latin search terms.
 */
export function computeFuzzyMatchScore(rawQuery: string, rawTarget: string): number {
  const q = normalizeText(rawQuery);
  const target = normalizeText(rawTarget);
  if (!q || !target) return 0;

  if (target === q) return 120;
  if (target.startsWith(q)) return 100;
  if (target.includes(q)) return 85;

  const qCompact = q.replace(/\s+/g, '');
  const tCompact = target.replace(/\s+/g, '');
  if (tCompact.includes(qCompact)) return 80;

  // Token-level matching
  const qTokens = q.split(/\s+/).filter(Boolean);
  const tWords = target.split(/[\s\-_·/(),]+/).filter(Boolean);
  if (qTokens.length > 0) {
    let matchedTokens = 0;
    let tokenScore = 0;
    for (const qt of qTokens) {
      if (target.includes(qt)) {
        matchedTokens += 1;
        tokenScore += 28;
        continue;
      }
      let bestWordBonus = 0;
      for (const tw of tWords) {
        if (tw.startsWith(qt)) {
          bestWordBonus = Math.max(bestWordBonus, 26);
        } else if (qt.length >= 2) {
          const maxDist = qt.length >= 5 ? 2 : 1;
          const slice = tw.slice(0, Math.min(tw.length, qt.length + maxDist));
          const dist = Math.min(
            levenshteinDistance(qt, tw, maxDist),
            levenshteinDistance(qt, slice, maxDist)
          );
          if (dist <= maxDist) {
            bestWordBonus = Math.max(bestWordBonus, 22 - dist * 5);
          }
        }
      }
      if (bestWordBonus > 0) {
        matchedTokens += 1;
        tokenScore += bestWordBonus;
      }
    }
    if (matchedTokens === qTokens.length && tokenScore > 0) {
      return Math.min(78, 35 + tokenScore);
    }
  }

  // Sliding window typo tolerance & subsequence match for short/partial Lao & Latin strings
  if (qCompact.length >= 2) {
    if (qCompact.length >= 3 && isOrderedSubsequence(qCompact, tCompact)) {
      const density = qCompact.length / Math.max(tCompact.length, 1);
      if (density >= 0.35 || qCompact.length >= 4) {
        return Math.round(45 + density * 25);
      }
    }

    const maxDist = qCompact.length >= 6 ? 2 : 1;
    const winLen = qCompact.length;
    if (tCompact.length >= winLen - 1 && tCompact.length <= 80) {
      for (let i = 0; i <= Math.max(0, tCompact.length - winLen + 1); i += 1) {
        const sub = tCompact.slice(i, i + winLen);
        const dist = levenshteinDistance(qCompact, sub, maxDist);
        if (dist <= maxDist) {
          return 52 - dist * 12;
        }
      }
    }
  }

  return 0;
}

interface TopSearchBarProps {
  products: Product[];
  stores?: StoreProfile[];
  language: AppLanguage;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSubmitSearch: (overrideQuery?: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectStore?: (store: StoreProfile) => void;
  onOpenImageScan: () => void;
}

export const TopSearchBar: React.FC<TopSearchBarProps> = ({
  products,
  stores = [],
  language,
  searchQuery,
  onSearchChange,
  onSubmitSearch,
  onSelectProduct,
  onSelectStore,
  onOpenImageScan,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [history, setHistory] = useState<string[]>(() => readSearchHistory());
  const containerRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const recordHistory = (term: string) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setHistory((prev) => {
      const deduped = prev.filter(
        (item) => item.toLowerCase() !== cleaned.toLowerCase()
      );
      const next = [cleaned, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      saveSearchHistory(next);
      return next;
    });
  };

  const removeHistoryItem = (term: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item !== term);
      saveSearchHistory(next);
      return next;
    });
  };

  // Fuzzy store matches
  const matchedStores = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return stores
      .map((store) => {
        const cityStr = store.city?.[language] || store.city?.lo || '';
        const score = Math.max(
          computeFuzzyMatchScore(q, store.name),
          computeFuzzyMatchScore(q, cityStr) * 0.75
        );
        return { store, score };
      })
      .filter((entry) => entry.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [stores, searchQuery, language]);

  // Fuzzy matching product categories (supports both built-in and custom free-text categories)
  const matchedCategories = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    const categoryCounts = new Map<string, { label: string; count: number; rawKeys: Set<string> }>();
    products.forEach((p) => {
      const displayLabel = getLocalizedCategoryLabel(p.category, language, p.categoryLabel).trim();
      if (!displayLabel) return;
      const mapKey = displayLabel.toLowerCase();
      const existing = categoryCounts.get(mapKey);
      if (existing) {
        existing.count += 1;
        if (p.categoryLabel) existing.rawKeys.add(p.categoryLabel.trim());
        if (p.category) existing.rawKeys.add(p.category.trim());
      } else {
        const rawKeys = new Set<string>([displayLabel]);
        if (p.categoryLabel) rawKeys.add(p.categoryLabel.trim());
        if (p.category) rawKeys.add(p.category.trim());
        categoryCounts.set(mapKey, { label: displayLabel, count: 1, rawKeys });
      }
    });

    return Array.from(categoryCounts.values())
      .map((entry) => {
        let bestScore = 0;
        entry.rawKeys.forEach((key) => {
          bestScore = Math.max(bestScore, computeFuzzyMatchScore(q, key));
        });
        return { label: entry.label, count: entry.count, score: bestScore };
      })
      .filter((entry) => entry.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [products, searchQuery, language]);

  // Fuzzy product matches (matches product name, English/Thai/Chinese name, SKU, store name, custom category)
  const quickMatches = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return products
      .map((p) => {
        const meta = getProductStoreMeta(p, language, stores);
        const localized = getLocalizedProductName(p, language);
        const localizedCategory = getLocalizedCategoryLabel(
          p.category,
          language,
          p.categoryLabel
        );
        const score = Math.max(
          computeFuzzyMatchScore(q, localized),
          computeFuzzyMatchScore(q, p.name),
          computeFuzzyMatchScore(q, p.nameEn || ''),
          computeFuzzyMatchScore(q, p.nameTh || ''),
          computeFuzzyMatchScore(q, p.nameZh || ''),
          computeFuzzyMatchScore(q, p.sku || '') * 0.95,
          computeFuzzyMatchScore(q, p.categoryLabel || '') * 0.98,
          computeFuzzyMatchScore(q, localizedCategory) * 0.98,
          computeFuzzyMatchScore(q, p.category || '') * 0.92,
          computeFuzzyMatchScore(q, meta.storeName) * 0.96
        );
        return { product: p, score };
      })
      .filter((entry) => entry.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((entry) => entry.product);
  }, [products, stores, searchQuery, language]);

  // Smart autocomplete suggestion (prefix ghost text OR best fuzzy completion)
  const { inlineSuggestion, autocompleteChips } = useMemo(() => {
    const raw = searchQuery;
    const trimmed = raw.trim();
    const trimmedLower = raw.trimStart().toLowerCase();
    if (!trimmedLower) {
      return { inlineSuggestion: '', autocompleteChips: [] as string[] };
    }

    const candidateNames: string[] = [];
    const seenCatCandidates = new Set<string>();
    stores.forEach((s) => {
      if (s.name) candidateNames.push(s.name);
    });
    products.forEach((p) => {
      const catLabel = getLocalizedCategoryLabel(p.category, language, p.categoryLabel).trim();
      if (catLabel && !seenCatCandidates.has(catLabel.toLowerCase())) {
        seenCatCandidates.add(catLabel.toLowerCase());
        candidateNames.push(catLabel);
      }
      if (p.categoryLabel && !seenCatCandidates.has(p.categoryLabel.trim().toLowerCase())) {
        seenCatCandidates.add(p.categoryLabel.trim().toLowerCase());
        candidateNames.push(p.categoryLabel.trim());
      }
      const loc = getLocalizedProductName(p, language);
      if (loc) candidateNames.push(loc);
      if (p.nameEn) candidateNames.push(p.nameEn);
    });
    AUTOCOMPLETE_PHRASES.forEach((ph) => candidateNames.push(ph));

    // 1. Exact prefix match for inline ghost text
    let prefixHit = '';
    for (const cand of candidateNames) {
      if (cand.toLowerCase().startsWith(trimmedLower) && cand.length > raw.length) {
        prefixHit = raw + cand.slice(raw.length);
        break;
      }
    }

    // 2. Fuzzy top autocomplete suggestions (fills missing words even when user types partial/misspelled terms)
    const seen = new Set<string>();
    const ranked = candidateNames
      .map((cand) => ({ cand, score: computeFuzzyMatchScore(trimmed, cand) }))
      .filter((x) => x.score >= 42 && x.cand.toLowerCase() !== trimmed.toLowerCase())
      .sort((a, b) => b.score - a.score)
      .filter((x) => {
        const key = x.cand.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 4)
      .map((x) => x.cand);

    return {
      inlineSuggestion: prefixHit,
      autocompleteChips: ranked,
    };
  }, [searchQuery, stores, products, language]);

  const ghostRemainder =
    inlineSuggestion && inlineSuggestion.length > searchQuery.length
      ? inlineSuggestion.slice(searchQuery.length)
      : '';

  const executeSearch = (term?: string) => {
    const chosen = (term ?? (ghostRemainder ? inlineSuggestion : searchQuery)).trim();
    if (chosen) {
      onSearchChange(chosen);
      recordHistory(chosen);
    }
    setIsFocused(false);
    onSubmitSearch(chosen);
  };

  const showDropdown =
    isFocused && (searchQuery.trim().length > 0 || history.length > 0);

  return (
    <div className="w-full bg-white/62 backdrop-blur-xl border-b border-white/80 shadow-[0_6px_22px_-12px_rgba(10,52,99,0.18)] relative z-20">
      <div
        ref={containerRef}
        className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 py-2.5 relative"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeSearch();
          }}
          className="flex items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#0284C7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />

            {/* Inline Ghost Auto-Complete Overlay inside Input */}
            {ghostRemainder && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-10 pl-10 pr-9 flex items-center text-xs sm:text-sm overflow-hidden whitespace-pre rounded-2xl"
              >
                <span className="invisible">{searchQuery}</span>
                <span className="text-slate-400/90 truncate">{ghostRemainder}</span>
              </div>
            )}

            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setIsFocused(true);
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Tab' || e.key === 'ArrowRight') && ghostRemainder) {
                  e.preventDefault();
                  onSearchChange(inlineSuggestion);
                }
              }}
              placeholder="ຄົ້ນຫາຊື່ສິນຄ້າ, ປະເພດສິນຄ້າ ຫຼື ຊື່ຮ້ານຄ້າ..."
              aria-label={t.searchBtn}
              className="relative w-full h-10 pl-10 pr-9 text-xs sm:text-sm bg-white/80 backdrop-blur-md border border-white ring-1 ring-sky-200/80 shadow-[inset_0_1px_2px_rgba(12,74,110,0.06),0_4px_12px_-6px_rgba(2,132,199,0.2)] rounded-2xl text-[#0A2540] placeholder:text-slate-400 focus:outline-none focus:bg-white/95 focus:ring-2 focus:ring-sky-300 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg z-10"
                aria-label="ລ້າງຄຳຄົ້ນຫາ"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="btn-3d-blue hidden sm:inline-flex h-10 items-center gap-1.5 px-4 text-xs font-extrabold rounded-2xl transition-all active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span>{t.searchBtn}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImageScan}
            className="glass-capsule h-10 inline-flex items-center gap-1.5 px-3.5 text-xs font-extrabold text-[#0B3B68] rounded-2xl transition-all active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={t.scanBtn}
          >
            <Camera className="w-4 h-4 text-[#0284C7] shrink-0" />
            <span>{t.scanBtn}</span>
          </button>
        </form>

        {showDropdown && (
          <div className="glass-panel absolute inset-x-3 sm:inset-x-6 top-full mt-2 rounded-3xl shadow-[0_22px_50px_-14px_rgba(7,37,79,0.32)] z-40 max-h-[min(68dvh,calc(100dvh-9rem))] overflow-y-auto overscroll-contain touch-pan-y">
            {/* Inline Auto-Complete Quick Accept Bar */}
            {ghostRemainder && (
              <button
                type="button"
                onClick={() => executeSearch(inlineSuggestion)}
                className="w-full px-3.5 py-2.5 bg-sky-50/90 hover:bg-sky-100/80 border-b border-sky-100 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs sm:text-sm min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="font-bold text-slate-900">{searchQuery}</span>
                  <span className="text-sky-700 font-semibold truncate">
                    {ghostRemainder}
                  </span>
                </span>
                <span className="text-[11px] font-bold text-sky-700 shrink-0">
                  ຕື່ມຄຳອັດຕະໂນມັດ
                </span>
              </button>
            )}

            {/* Fuzzy Autocomplete Word Suggestions */}
            {searchQuery.trim().length > 0 && autocompleteChips.length > 0 && (
              <div className="px-3.5 py-2.5 bg-[#F8FCFF] border-b border-sky-100 space-y-1.5">
                <p className="text-[11px] font-bold text-sky-700 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>ຄຳແນະນຳການຄົ້ນຫາໃກ້ຄຽງ</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {autocompleteChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => executeSearch(chip)}
                      className="px-2.5 py-1 rounded-xl bg-white hover:bg-sky-100 border border-sky-200 text-xs font-semibold text-sky-900 transition-colors cursor-pointer max-w-[240px] truncate"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search History */}
            {searchQuery.trim().length === 0 && history.length > 0 && (
              <div className="p-3 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-sky-500" />
                    <span>
                      ປະຫວັດການຄົ້ນຫາຫຼ້າສຸດ ({history.length}/{MAX_HISTORY_ITEMS})
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {history.map((term) => (
                    <div
                      key={term}
                      className="inline-flex items-center gap-1 rounded-xl bg-sky-50/80 hover:bg-sky-100/80 border border-sky-100 pl-3 pr-1.5 py-1.5 text-xs text-slate-800 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => executeSearch(term)}
                        className="font-medium hover:text-sky-700 truncate max-w-[180px]"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeHistoryItem(term);
                        }}
                        aria-label={`ລຶບປະຫວັດ ${term}`}
                        className="p-0.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-white transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Matching Stores Section */}
            {searchQuery.trim().length > 0 && matchedStores.length > 0 && (
              <div className="border-b border-sky-100">
                <div className="px-3.5 py-2 bg-sky-50/60 flex items-center gap-1.5 text-[11px] font-extrabold text-sky-900">
                  <Store className="w-3.5 h-3.5 text-sky-600" />
                  <span>ຮ້ານຄ້າທີ່ກົງກັນ ({matchedStores.length})</span>
                </div>
                <div className="divide-y divide-sky-50">
                  {matchedStores.map(({ store }) => (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => {
                        recordHistory(store.name);
                        setIsFocused(false);
                        if (onSelectStore) {
                          onSelectStore(store);
                        } else {
                          executeSearch(store.name);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-sky-50/80 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StoreLogoAvatar store={store} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {store.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {store.city?.[language] || store.city?.lo || 'ຮ້ານຄ້າໃນລະບົບ'}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 shrink-0">
                        <span>ເຂົ້າຊົມຮ້ານ</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Matching Product Categories Section */}
            {searchQuery.trim().length > 0 && matchedCategories.length > 0 && (
              <div className="border-b border-sky-100">
                <div className="px-3.5 py-2 bg-cyan-50/70 flex items-center gap-1.5 text-[11px] font-extrabold text-sky-900">
                  <Tag className="w-3.5 h-3.5 text-cyan-600" />
                  <span>ປະເພດສິນຄ້າທີ່ກົງກັນ ({matchedCategories.length})</span>
                </div>
                <div className="px-3.5 py-2.5 flex flex-wrap gap-1.5">
                  {matchedCategories.map((cat) => (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => executeSearch(cat.label)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-sky-50 border border-sky-200 text-xs font-bold text-[#0A2540] transition-colors cursor-pointer"
                    >
                      <Tag className="w-3 h-3 text-[#0284C7] shrink-0" />
                      <span>{cat.label}</span>
                      <span className="text-[11px] font-mono-tabular font-semibold text-sky-700">
                        ({cat.count})
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Live Fuzzy Product Matches */}
            {searchQuery.trim().length > 0 &&
              (quickMatches.length === 0 &&
              matchedStores.length === 0 &&
              matchedCategories.length === 0 ? (
                <div className="p-4 text-center space-y-2">
                  <p className="text-xs sm:text-sm text-slate-600">
                    {t.noSearchMatch} &quot;{searchQuery}&quot;
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFocused(false);
                      onOpenImageScan();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{t.tryImageScan}</span>
                  </button>
                </div>
              ) : quickMatches.length > 0 ? (
                <div className="divide-y divide-sky-50">
                  <div className="px-3.5 py-2 bg-slate-50/70 flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                    <Package className="w-3.5 h-3.5 text-sky-600" />
                    <span>ສິນຄ້າທີ່ແນະນຳ ({quickMatches.length})</span>
                  </div>
                  {quickMatches.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        recordHistory(searchQuery);
                        setIsFocused(false);
                        onSelectProduct(product);
                      }}
                      className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-sky-50/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-[#EEF2F6] overflow-hidden shrink-0">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={getLocalizedProductName(product, language)}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                            {getLocalizedProductName(product, language)}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {getProductStoreMeta(product, language).storeName} ·{' '}
                            {getLocalizedCategoryLabel(
                              product.category,
                              language,
                              product.categoryLabel
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <RedDiscountBadge discountPercent={product.discountPercent} />
                        <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#0891B2]">
                          {formatPrice(product.price)}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => executeSearch(searchQuery)}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-sky-700 bg-[#F6FBFE] hover:bg-sky-50 text-center transition-colors cursor-pointer"
                  >
                    {t.seeAllSearchResults}
                  </button>
                </div>
              ) : null)}
          </div>
        )}
      </div>
    </div>
  );
};
