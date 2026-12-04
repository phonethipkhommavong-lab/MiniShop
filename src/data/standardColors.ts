import { ProductVariant } from '../types/shop';

export interface StandardColorPreset {
  id: string;
  labelLo: string;
  labelEn: string;
  colorHex: string;
}

// 12 Standard International Product Colors (with Lao labels)
export const STANDARD_PRODUCT_COLORS: StandardColorPreset[] = [
  { id: 'std-black', labelLo: 'ສີດຳ', labelEn: 'Black', colorHex: '#111827' },
  { id: 'std-white', labelLo: 'ສີຂາວ', labelEn: 'White', colorHex: '#FFFFFF' },
  { id: 'std-gray', labelLo: 'ສີເທົາ', labelEn: 'Gray', colorHex: '#6B7280' },
  { id: 'std-silver', labelLo: 'ສີເງິນ', labelEn: 'Silver', colorHex: '#CBD5E1' },
  { id: 'std-red', labelLo: 'ສີແດງ', labelEn: 'Red', colorHex: '#DC2626' },
  { id: 'std-blue', labelLo: 'ສີຟ້າ', labelEn: 'Blue', colorHex: '#2563EB' },
  { id: 'std-navy', labelLo: 'ສີກົມທ່າ', labelEn: 'Navy', colorHex: '#1E3A8A' },
  { id: 'std-green', labelLo: 'ສີຂຽວ', labelEn: 'Green', colorHex: '#16A34A' },
  { id: 'std-yellow', labelLo: 'ສີເຫຼືອງ', labelEn: 'Yellow', colorHex: '#EAB308' },
  { id: 'std-orange', labelLo: 'ສີສົ້ມ', labelEn: 'Orange', colorHex: '#F97316' },
  { id: 'std-pink', labelLo: 'ສີບົວ', labelEn: 'Pink', colorHex: '#EC4899' },
  { id: 'std-purple', labelLo: 'ສີມ່ວງ', labelEn: 'Purple', colorHex: '#7C3AED' },
];

export function standardColorToVariant(preset: StandardColorPreset): ProductVariant {
  return {
    id: preset.id,
    label: preset.labelLo,
    colorHex: preset.colorHex,
  };
}
