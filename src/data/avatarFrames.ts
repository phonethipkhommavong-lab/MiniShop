import type { CSSProperties } from 'react';
import { AppLanguage } from '../types/shop';

export interface AvatarFrameOption {
  id: string;
  hex: string;
  labels: Record<AppLanguage, string>;
}

export const AVATAR_FRAME_OPTIONS: AvatarFrameOption[] = [
  {
    id: 'none',
    hex: 'none',
    labels: {
      lo: 'ບໍ່ໃສ່ກອບ',
      th: 'ไม่มีกรอบ',
      en: 'No Frame',
      zh: '无边框',
    },
  },
  {
    id: 'red',
    hex: '#DC2626',
    labels: {
      lo: 'ສີແດງ',
      th: 'สีแดง',
      en: 'Red',
      zh: '红色',
    },
  },
  {
    id: 'orange',
    hex: '#EA580C',
    labels: {
      lo: 'ສີສົ້ມ',
      th: 'สีส้ม',
      en: 'Orange',
      zh: '橙色',
    },
  },
  {
    id: 'yellow',
    hex: '#EAB308',
    labels: {
      lo: 'ສີເຫຼືອງ',
      th: 'สีเหลือง',
      en: 'Yellow',
      zh: '黄色',
    },
  },
  {
    id: 'green',
    hex: '#16A34A',
    labels: {
      lo: 'ສີຂຽວ',
      th: 'สีเขียว',
      en: 'Green',
      zh: '绿色',
    },
  },
  {
    id: 'teal',
    hex: '#0D9488',
    labels: {
      lo: 'ສີຂຽວນ້ຳທະເລ',
      th: 'สีเขียวน้ำทะเล',
      en: 'Teal',
      zh: '青绿色',
    },
  },
  {
    id: 'sky',
    hex: '#0284C7',
    labels: {
      lo: 'ສີຟ້າ',
      th: 'สีฟ้า',
      en: 'Sky Blue',
      zh: '天蓝色',
    },
  },
  {
    id: 'blue',
    hex: '#2563EB',
    labels: {
      lo: 'ສີນ້ຳເງິນ',
      th: 'สีน้ำเงิน',
      en: 'Blue',
      zh: '蓝色',
    },
  },
  {
    id: 'indigo',
    hex: '#4F46E5',
    labels: {
      lo: 'ສີຄາມ',
      th: 'สีคราม',
      en: 'Indigo',
      zh: '靛蓝色',
    },
  },
  {
    id: 'purple',
    hex: '#9333EA',
    labels: {
      lo: 'ສີມ່ວງ',
      th: 'สีม่วง',
      en: 'Purple',
      zh: '紫色',
    },
  },
  {
    id: 'pink',
    hex: '#EC4899',
    labels: {
      lo: 'ສີບົວ',
      th: 'สีชมพู',
      en: 'Pink',
      zh: '粉色',
    },
  },
  {
    id: 'brown',
    hex: '#92400E',
    labels: {
      lo: 'ສີນ້ຳຕານ',
      th: 'สีน้ำตาล',
      en: 'Brown',
      zh: '棕色',
    },
  },
  {
    id: 'white',
    hex: '#FFFFFF',
    labels: {
      lo: 'ສີຂາວ',
      th: 'สีขาว',
      en: 'White',
      zh: '白色',
    },
  },
  {
    id: 'gray',
    hex: '#64748B',
    labels: {
      lo: 'ສີເທົາ',
      th: 'สีเทา',
      en: 'Gray',
      zh: '灰色',
    },
  },
  {
    id: 'black',
    hex: '#0F172A',
    labels: {
      lo: 'ສີດຳ',
      th: 'สีดำ',
      en: 'Black',
      zh: '黑色',
    },
  },
  {
    id: 'gold',
    hex: '#CA8A04',
    labels: {
      lo: 'ສີທອງ',
      th: 'สีทอง',
      en: 'Gold',
      zh: '金色',
    },
  },
];

export function getFrameWrapperStyle(
  frameColor?: string
): CSSProperties | undefined {
  if (!frameColor || frameColor === 'none') return undefined;
  return {
    borderColor: frameColor,
  };
}
