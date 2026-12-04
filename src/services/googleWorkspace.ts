import { CustomerProfile, OrderRecord, OrderTrackingStatus, Product, ProductCategory, SavedAddress } from '../types/shop';
import {
  DEFAULT_PRODUCTS,
  STORE_LOGO_URL,
  getDefaultSizesForCategory,
  getDefaultVariants,
} from '../data/products';

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

const CUSTOMERS_TAB = 'Customers';
const ORDERS_TAB = 'Orders';
const PRODUCTS_TAB = 'Products';
const ADDRESSES_TAB = 'Addresses';
const ADMINS_TAB = 'Admins';

const ADMIN_HEADERS = [
  'ເລກໄອດີແອັດມິນ (Admin ID)',
  'ເບີໂທລະສັບ',
  'ອີເມວເຈົ້າຂອງເວັບຜູ້ອະນຸມັດ',
  'ສະຖານະອະນຸມັດ',
  'ວັນ-ເວລາອະນຸມັດ',
  'ຄວາມປອດໄພລະຫັດຜ່ານ',
];

const CUSTOMER_HEADERS = [
  'ລະຫັດລູກຄ້າ (ID)',
  'ວັນທີລົງທະບຽນ',
  'ຊື່ລູກຄ້າ',
  'ເບີໂທລະສັບ',
  'ສະຖານະ OTP',
];

const ADDRESS_HEADERS = [
  'ລະຫັດທີ່ຢູ່',
  'ລະຫັດລູກຄ້າ',
  'ເບີໂທ',
  'ຊື່ປ້າຍທີ່ຢູ່',
  'ແຂວງ',
  'ບ້ານ',
  'ເມືອງ',
  'ລາຍລະອຽດທີ່ຢູ່',
  'ສາຂາຂົນສົ່ງ',
];

const PRODUCT_HEADERS = [
  'SKU',
  'ID',
  'ຊື່ສິນຄ້າ (ລາວ)',
  'ຊື່ສິນຄ້າ (ອັງກິດ)',
  'ລະຫັດໝວດໝູ່',
  'ຊື່ໝວດໝູ່',
  'ລາຄາ (ກີບ)',
  'ຈຳນວນຄົງເຫຼືອ',
  'ໂປຣໂມຊັນ',
  'ລິ້ງຮູບສິນຄ້າ',
  'ລາຍລະອຽດ',
  'ສະເປັກ',
];

const ORDER_HEADERS = [
  'ເລກອໍເດີ້',
  'ວັນ-ເວລາທີ່ສັ່ງ',
  'ຊື່ລູກຄ້າ',
  'ເບີໂທ',
  'ແຂວງ',
  'ບ້ານ / ເມືອງ / ທີ່ຢູ່',
  'ສາຂາຂົນສົ່ງ',
  'ລາຍການສິນຄ້າ',
  'ຍອດລວມ',
  'ຊ່ອງທາງຊຳລະເງິນ',
  'ສະຖານະຊຳລະ',
  'ສະຖານະຈັດສົ່ງ',
];

export function parseSpreadsheetId(rawInput: string): string {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

async function handleApiResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const errObj = data as { error?: { message?: string } } | null;
    const message = errObj?.error?.message || `Google API Error (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  sheetNames: string[];
}

export async function inspectSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleApiResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(res);

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl,
    title: data.properties?.title || 'Mini Shop Spreadsheet',
    sheetNames: (data.sheets || [])
      .map((s) => s.properties?.title || '')
      .filter(Boolean),
  };
}

async function ensureHeaderRow(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  headers: string[]
): Promise<boolean> {
  const range = `${sheetName}!A1:L1`;
  const checkRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const checkData = await handleApiResponse<{ values?: string[][] }>(checkRes);
  if (checkData.values && checkData.values.length > 0 && checkData.values[0].length > 0) {
    return false;
  }

  const updateRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${sheetName}!A1`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [headers],
      }),
    }
  );
  await handleApiResponse(updateRes);
  return true;
}

export async function ensureMiniShopStructure(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  let meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  const requests: Array<{ addSheet: { properties: { title: string } } }> = [];

  for (const tabName of [CUSTOMERS_TAB, ORDERS_TAB, PRODUCTS_TAB, ADDRESSES_TAB]) {
    if (!meta.sheetNames.includes(tabName)) {
      requests.push({ addSheet: { properties: { title: tabName } } });
    }
  }

  if (requests.length > 0) {
    const batchRes = await fetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requests }),
      }
    );
    await handleApiResponse(batchRes);
    meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  }

  await ensureHeaderRow(accessToken, spreadsheetId, CUSTOMERS_TAB, CUSTOMER_HEADERS);
  await ensureHeaderRow(accessToken, spreadsheetId, ORDERS_TAB, ORDER_HEADERS);
  await ensureHeaderRow(accessToken, spreadsheetId, ADDRESSES_TAB, ADDRESS_HEADERS);
  const seededProductsHeader = await ensureHeaderRow(
    accessToken,
    spreadsheetId,
    PRODUCTS_TAB,
    PRODUCT_HEADERS
  );

  if (seededProductsHeader) {
    await writeProductsToSheet(accessToken, spreadsheetId, DEFAULT_PRODUCTS);
  }

  return meta;
}

export async function createMiniShopSpreadsheet(
  accessToken: string,
  title = 'Mini Shop - ລູກຄ້າ ສິນຄ້າ ແລະ ຄຳສັ່ງຊື້'
): Promise<SpreadsheetMetadata> {
  const res = await fetch(SHEETS_BASE, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: CUSTOMERS_TAB } },
        { properties: { title: ORDERS_TAB } },
        { properties: { title: PRODUCTS_TAB } },
        { properties: { title: ADDRESSES_TAB } },
      ],
    }),
  });

  const created = await handleApiResponse<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
  }>(res);

  await ensureHeaderRow(accessToken, created.spreadsheetId, CUSTOMERS_TAB, CUSTOMER_HEADERS);
  await ensureHeaderRow(accessToken, created.spreadsheetId, ORDERS_TAB, ORDER_HEADERS);
  await ensureHeaderRow(accessToken, created.spreadsheetId, ADDRESSES_TAB, ADDRESS_HEADERS);
  await ensureHeaderRow(accessToken, created.spreadsheetId, PRODUCTS_TAB, PRODUCT_HEADERS);
  await writeProductsToSheet(accessToken, created.spreadsheetId, DEFAULT_PRODUCTS);

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
    title: created.properties?.title || title,
    sheetNames: [CUSTOMERS_TAB, ORDERS_TAB, PRODUCTS_TAB, ADDRESSES_TAB],
  };
}

export async function writeProductsToSheet(
  accessToken: string,
  spreadsheetId: string,
  products: Product[]
): Promise<void> {
  const rows = products.map((p) => [
    p.sku,
    p.id,
    p.name,
    p.nameEn,
    p.category,
    p.categoryLabel,
    p.price,
    p.stock,
    p.promotion,
    p.image,
    p.description,
    p.specs,
  ]);

  // Clear existing rows A2:L500 first, then write fresh rows
  await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${PRODUCTS_TAB}!A2:L500`)}:clear`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (rows.length === 0) return;

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${PRODUCTS_TAB}!A2`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: rows }),
    }
  );
  await handleApiResponse(res);
}


export async function fetchProductsFromSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<Product[]> {
  const meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  if (!meta.sheetNames.includes(PRODUCTS_TAB)) {
    return [];
  }

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${PRODUCTS_TAB}!A2:L500`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleApiResponse<{ values?: string[][] }>(res);
  const rows = data.values || [];

  return rows
    .filter((r) => r.length >= 3 && r[2])
    .map((r, index) => {
      const rawCategory = (r[4] || '').trim();
      const category: Exclude<ProductCategory, 'all'> =
        rawCategory && rawCategory !== 'all'
          ? (rawCategory as Exclude<ProductCategory, 'all'>)
          : 'home-living';

      const id = (r[1] || `sheet-prod-${index + 1}`).trim();
      const defaultMatch = DEFAULT_PRODUCTS.find((dp) => dp.id === id || dp.sku === r[0]);

      return {
        sku: r[0] || `MS-NEW-${index + 1}`,
        id,
        name: r[2] || 'ສິນຄ້າໃໝ່',
        nameTh: defaultMatch?.nameTh,
        nameEn: r[3] || defaultMatch?.nameEn || 'Mini Shop Item',
        nameZh: defaultMatch?.nameZh,
        category,
        categoryLabel: r[5] || defaultMatch?.categoryLabel || 'ສິນຄ້າທົ່ວໄປ',
        price: Number(String(r[6] || '0').replace(/[^\d.]/g, '')) || 0,
        originalPrice: defaultMatch?.originalPrice,
        discountPercent: defaultMatch?.discountPercent,
        isBuyOneGetOne: defaultMatch?.isBuyOneGetOne,
        soldCount: defaultMatch?.soldCount,
        collectionTags: defaultMatch?.collectionTags,
        stock: Math.max(0, Number(String(r[7] || '0').replace(/[^\d]/g, '')) || 0),
        promotion: r[8] || 'ລາຄາພິເສດ',
        image: r[9] || defaultMatch?.image || DEFAULT_PRODUCTS[0]?.image || STORE_LOGO_URL,
        description: r[10] || 'ສິນຄ້າຄຸນນະພາບຈາກ Mini Shop',
        specs: r[11] || 'ສິນຄ້າພ້ອມຈັດສົ່ງ',
        variants: defaultMatch?.variants || getDefaultVariants(),
        sizes: defaultMatch?.sizes || getDefaultSizesForCategory(category),
      };
    });
}

export async function appendCustomerToSheet(
  accessToken: string,
  spreadsheetId: string,
  customer: CustomerProfile
): Promise<void> {
  await ensureMiniShopStructure(accessToken, spreadsheetId);

  const row = [
    customer.customerId,
    customer.registeredAt,
    customer.fullName,
    customer.phone,
    customer.otpVerified ? 'ຢືນຢັນ OTP ແລ້ວ' : 'ຍັງບໍ່ຢືນຢັນ',
  ];

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${CUSTOMERS_TAB}!A:E`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [row],
      }),
    }
  );

  await handleApiResponse(res);
}

export async function appendAddressToSheet(
  accessToken: string,
  spreadsheetId: string,
  customerId: string,
  phone: string,
  address: SavedAddress
): Promise<void> {
  await ensureMiniShopStructure(accessToken, spreadsheetId);

  const row = [
    address.id,
    customerId,
    phone,
    address.label,
    address.province,
    address.village,
    address.district,
    address.addressDetail,
    address.shippingBranch,
  ];

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ADDRESSES_TAB}!A:I`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [row],
      }),
    }
  );

  await handleApiResponse(res);
}

export async function fetchCustomersFromSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<Array<{ customerId: string; registeredAt: string; fullName: string; phone: string; otpStatus: string }>> {
  const meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  if (!meta.sheetNames.includes(CUSTOMERS_TAB)) {
    return [];
  }

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${CUSTOMERS_TAB}!A2:E200`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleApiResponse<{ values?: string[][] }>(res);
  const rows = data.values || [];

  return rows
    .filter((r) => r.length >= 3 && r[2])
    .map((r) => ({
      customerId: r[0] || '',
      registeredAt: r[1] || '',
      fullName: r[2] || '',
      phone: r[3] || '',
      otpStatus: r[4] || '',
    }))
    .reverse();
}

export async function appendOrderToSheet(
  accessToken: string,
  spreadsheetId: string,
  order: OrderRecord
): Promise<void> {
  await ensureMiniShopStructure(accessToken, spreadsheetId);

  const addressParts = [order.village, order.district, order.addressDetail]
    .map((s) => (s || '').trim())
    .filter(Boolean);
  const fullAddress =
    addressParts.length > 0
      ? addressParts.join(', ')
      : `${order.province} (${order.shippingBranch})`;

  const row = [
    order.orderId,
    order.orderDate,
    order.customerName,
    order.customerPhone,
    order.province,
    fullAddress,
    order.shippingBranch,
    order.itemsSummary,
    order.total,
    order.paymentMethodLabel,
    order.paymentStatus,
    order.trackingStatus,
  ];

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ORDERS_TAB}!A:L`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [row],
      }),
    }
  );

  await handleApiResponse(res);
}

export async function updateOrderTrackingInSheet(
  accessToken: string,
  spreadsheetId: string,
  orderId: string,
  newStatus: OrderTrackingStatus
): Promise<void> {
  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ORDERS_TAB}!A2:L200`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleApiResponse<{ values?: string[][] }>(res);
  const rows = data.values || [];
  const rowIndex = rows.findIndex((r) => r[0] === orderId);
  if (rowIndex === -1) return;

  const sheetRowNumber = rowIndex + 2;
  const updateRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ORDERS_TAB}!L${sheetRowNumber}`)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [[newStatus]] }),
    }
  );
  await handleApiResponse(updateRes);
}

export async function fetchOrdersFromSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<Array<{
  orderId: string;
  orderDate: string;
  customerName: string;
  phone: string;
  itemsSummary: string;
  total: string;
  paymentMethod: string;
  paymentStatus: string;
  trackingStatus: string;
}>> {
  const meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  if (!meta.sheetNames.includes(ORDERS_TAB)) {
    return [];
  }

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ORDERS_TAB}!A2:L200`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await handleApiResponse<{ values?: string[][] }>(res);
  const rows = data.values || [];

  return rows
    .filter((r) => r.length >= 3 && r[0])
    .map((r) => ({
      orderId: r[0] || '',
      orderDate: r[1] || '',
      customerName: r[2] || '',
      phone: r[3] || '',
      itemsSummary: r[7] || '',
      total: r[8] || '0',
      paymentMethod: r[9] || '',
      paymentStatus: r[10] || '',
      trackingStatus: r[11] || 'ຮ້ານຄ້າຮັບອໍເດີ້ແລ້ວ',
    }))
    .reverse();
}

function encodeUtf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function encodeUtf8ToBase64Url(text: string): string {
  return encodeUtf8ToBase64(text)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export type OrderGmailAlertStage =
  | 'checkout_pending'
  | 'slip_submitted'
  | 'payment_approved';

export async function sendOrderGmailAlert(
  accessToken: string,
  recipientEmail: string,
  order: OrderRecord,
  alertStage: OrderGmailAlertStage = 'checkout_pending'
): Promise<void> {
  const stageHeader =
    alertStage === 'payment_approved'
      ? 'ຢືນຢັນຊຳລະເງິນສຳເລັດແລ້ວ'
      : alertStage === 'slip_submitted'
      ? 'ລູກຄ້າແນບສະລິບໂອນເງິນແລ້ວ — ລໍຖ້າແອັດມິນກົດອະນຸມັດ'
      : 'ລູກຄ້າກຳລັງຈະຊຳລະເງິນ (ເປີດ QR Code) — ກະລຸນາກວດສອບຍອດໂອນ';

  const subjectText =
    alertStage === 'payment_approved'
      ? `[Mini Shop] ອະນຸມັດຊຳລະເງິນແລ້ວ #${order.orderId} — ₭${order.total.toLocaleString('en-US')}`
      : alertStage === 'slip_submitted'
      ? `[Mini Shop] ລູກຄ້າສົ່ງສະລິບ #${order.orderId} — ₭${order.total.toLocaleString('en-US')}`
      : `[Mini Shop] ລູກຄ້າກຳລັງຊຳລະເງິນ #${order.orderId} — ₭${order.total.toLocaleString('en-US')}`;

  const encodedSubject = `=?UTF-8?B?${encodeUtf8ToBase64(subjectText)}?=`;

  const itemsLines = order.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.variant}) × ${item.quantity} = ₭${(item.unitPrice * item.quantity).toLocaleString('en-US')}`
    )
    .join('\n');

  const body = [
    `[Mini Shop] ${stageHeader}`,
    `========================================`,
    `ເລກອໍເດີ້: ${order.orderId}`,
    `ວັນ-ເວລາທີ່ສັ່ງ: ${order.orderDate}`,
    ``,
    `ຂໍ້ມູນລູກຄ້າ ແລະ ການຈັດສົ່ງ:`,
    `- ຊື່ຜູ້ຮັບ: ${order.customerName}`,
    `- ເບີໂທລະສັບ: ${order.customerPhone}`,
    `- ແຂວງ: ${order.province}`,
    order.village || order.district || order.addressDetail
      ? `- ທີ່ຢູ່: ${[order.village, order.district, order.addressDetail]
          .filter(Boolean)
          .join(', ')}`
      : undefined,
    `- ສາຂາຂົນສົ່ງ: ${order.shippingBranch}`,
    order.note ? `- ໝາຍເຫດ: ${order.note}` : '',
    order.paymentSlipNote ? `- ເລກອ້າງອີງສະລິບ: ${order.paymentSlipNote}` : '',
    ``,
    `ລາຍການສິນຄ້າ:`,
    itemsLines,
    ``,
    `ຍອດຄ່າສິນຄ້າ: ₭${order.subtotal.toLocaleString('en-US')}`,
    order.systemFee
      ? `ຄ່າບໍລິການລະບົບ: ₭${order.systemFee.toLocaleString('en-US')}`
      : undefined,
    `ຄ່າຈັດສົ່ງ: ${order.shippingFee === 0 ? 'ຟຣີ' : `₭${order.shippingFee.toLocaleString('en-US')}`}`,
    `ຍອດສຸດທິທີ່ຕ້ອງໂອນ: ₭${order.total.toLocaleString('en-US')}`,
    ``,
    `ການຊຳລະເງິນ:`,
    `- ຊ່ອງທາງ: ${order.paymentMethodLabel}`,
    `- ບັນຊີຮັບເງິນຂອງຮ້ານ: ${order.paymentAccountUsed}`,
    `- ສະຖານະການຊຳລະ: ${order.paymentStatus}`,
    `- ສະຖານະອໍເດີ້: ${order.trackingStatus}`,
    `========================================`,
    alertStage !== 'payment_approved'
      ? `ກະລຸນາເຂົ້າໄປທີ່ ໂໝດແອັດມິນ > ທະນາຄານ & ຍອດໂອນ ເພື່ອກົດ "ຢືນຢັນໄດ້ຮັບຍອດເງິນແລ້ວ" ຫຼັງຈາກກວດສອບຍອດເງິນເຂົ້າບັນຊີ`
      : `ລະບົບໄດ້ອອກໃບເສັດໃຫ້ລູກຄ້າອັດຕະໂນມັດແລ້ວ`,
    `ສົ່ງອັດຕະໂນມັດຈາກລະບົບຮ້ານຄ້າ Mini Shop`,
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\r\n');

  const rawMime = [
    `To: ${recipientEmail}`,
    `Subject: ${encodedSubject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    encodeUtf8ToBase64(body),
  ].join('\r\n');

  const raw = encodeUtf8ToBase64Url(rawMime);

  const res = await fetch(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  await handleApiResponse(res);
}

export async function appendApprovedAdminToSheet(
  accessToken: string,
  spreadsheetId: string,
  record: {
    adminId: string;
    phone: string;
    approvedByEmail: string;
    approvedAt: string;
  }
): Promise<void> {
  const meta = await inspectSpreadsheetTabs(accessToken, spreadsheetId);
  if (!meta.sheetNames.includes(ADMINS_TAB)) {
    const batchRes = await fetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: ADMINS_TAB } } }],
        }),
      }
    );
    await handleApiResponse(batchRes);
  }

  await ensureHeaderRow(accessToken, spreadsheetId, ADMINS_TAB, ADMIN_HEADERS);

  const row = [
    record.adminId,
    record.phone,
    record.approvedByEmail,
    'ອະນຸມັດແລ້ວ (Email Verified)',
    record.approvedAt,
    'ເຂົ້າລະຫັດປອດໄພເທິງເຊີບເວີແລ້ວ',
  ];

  const res = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${ADMINS_TAB}!A:F`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [row],
      }),
    }
  );
  await handleApiResponse(res);
}

export async function sendAdminApprovalRequestGmail(
  accessToken: string,
  recipientEmail: string,
  payload: {
    adminId: string;
    phone: string;
    approvalUrl: string;
    requestedAt: string;
    expiresAt: string;
  }
): Promise<void> {
  const subjectText = `[Mini Shop] ຄຳຂໍອະນຸມັດສິດແອັດມິນ — ${payload.adminId} (${payload.phone})`;
  const encodedSubject = `=?UTF-8?B?${encodeUtf8ToBase64(subjectText)}?=`;

  const body = [
    `[Mini Shop] ມີຄຳຂໍອະນຸມັດສິດເຂົ້າສູ່ລະບົບແອັດມິນ`,
    `========================================`,
    `ເລກໄອດີແອັດມິນ (Admin ID): ${payload.adminId}`,
    `ເບີໂທລະສັບ: ${payload.phone}`,
    `ເວລາທີ່ສົ່ງຄຳຂໍ: ${payload.requestedAt}`,
    `ລິ້ງໝົດອາຍຸເວລາ: ${payload.expiresAt}`,
    ``,
    `ກົດລິ້ງດ້ານລຸ່ມເພື່ອເຂົ້າໄປໜ້າຢືນຢັນອະນຸມັດ (ແລະ ບັນທຶກລົງ Gmail + Google Sheets ອັດຕະໂນມັດ):`,
    `${payload.approvalUrl}`,
    ``,
    `ໝາຍເຫດຄວາມປອດໄພ:`,
    `- ເພື່ອຄວາມປອດໄພ ອີເມວນີ້ຈະບໍ່ສະແດງລະຫັດຜ່ານແບບຂໍ້ຄວາມທຳມະດາ (ລະຫັດຜ່ານຖືກເຂົ້າລະຫັດໄວ້ເທິງເຊີບເວີຮຽບຮ້ອຍແລ້ວ)`,
    `- ເມື່ອທ່ານກົດຢືນຢັນໃນລິ້ງດ້ານເທິງແລ້ວ ຂໍ້ມູນແອັດມິນຈະຖືກບັນທຶກ ແລະ ສາມາດລັອກອິນເຂົ້າໃຊ້ງານໄດ້ຕະຫຼອດເວລາດ້ວຍເລກໄອດີ ຫຼື ເບີໂທລະສັບ + ລະຫັດຜ່ານ`,
    `- ຫາກທ່ານບໍ່ໄດ້ເປັນຜູ້ສົ່ງຄຳຂໍນີ້ ສາມາດກົດປະຕິເສດໄດ້ທັນທີ`,
    `========================================`,
    `ສົ່ງອັດຕະໂນມັດຈາກລະບົບ Mini Shop`,
  ].join('\r\n');

  const rawMime = [
    `To: ${recipientEmail}`,
    `Subject: ${encodedSubject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    encodeUtf8ToBase64(body),
  ].join('\r\n');

  const raw = encodeUtf8ToBase64Url(rawMime);
  const res = await fetch(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });
  await handleApiResponse(res);
}

export async function sendAdminApprovedConfirmationGmail(
  accessToken: string,
  recipientEmail: string,
  payload: {
    adminId: string;
    phone: string;
    approvedByEmail: string;
    approvedAt: string;
    spreadsheetUrl?: string;
  }
): Promise<void> {
  const subjectText = `[Mini Shop] ຢືນຢັນບັນທຶກສິດແອັດມິນສຳເລັດ — ${payload.adminId}`;
  const encodedSubject = `=?UTF-8?B?${encodeUtf8ToBase64(subjectText)}?=`;

  const body = [
    `[Mini Shop] ອະນຸມັດ ແລະ ບັນທຶກຂໍ້ມູນແອັດມິນຮຽບຮ້ອຍແລ້ວ`,
    `========================================`,
    `ເລກໄອດີແອັດມິນ (Admin ID): ${payload.adminId}`,
    `ເບີໂທລະສັບ: ${payload.phone}`,
    `ອະນຸມັດໂດຍອີເມວເຈົ້າຂອງເວັບ: ${payload.approvedByEmail}`,
    `ວັນ-ເວລາທີ່ອະນຸມັດ: ${payload.approvedAt}`,
    payload.spreadsheetUrl ? `ບັນທຶກໃນ Google Sheets: ${payload.spreadsheetUrl}` : '',
    ``,
    `ຕອນນີ້ທ່ານສາມາດເຂົ້າສູ່ລະບົບແອັດມິນໄດ້ທຸກຄັ້ງຈາກທຸກອຸປະກອນໂດຍໃຊ້:`,
    `- ເລກໄອດີແອັດມິນ (${payload.adminId}) ຫຼື ເບີໂທລະສັບ (${payload.phone})`,
    `- ພ້ອມລະຫັດຜ່ານທີ່ທ່ານຕັ້ງໄວ້`,
    `========================================`,
    `ລະບົບເກັບບັນທຶກຂໍ້ມູນຜ່ານ Gmail ແລະ Google Sheets ຮຽບຮ້ອຍແລ້ວ`,
  ]
    .filter(Boolean)
    .join('\r\n');

  const rawMime = [
    `To: ${recipientEmail}`,
    `Subject: ${encodedSubject}`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: base64`,
    ``,
    encodeUtf8ToBase64(body),
  ].join('\r\n');

  const raw = encodeUtf8ToBase64Url(rawMime);
  const res = await fetch(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });
  await handleApiResponse(res);
}

export async function exportFinanceReportToSheet(
  accessToken: string,
  spreadsheetId: string,
  payload: {
    reportTitle: string;
    dateRangeLabel: string;
    categoryLabel: string;
    headers: string[];
    rows: (string | number)[][];
    summaryRows: (string | number)[][];
  }
): Promise<{ tabName: string; spreadsheetUrl: string }> {
  const tabName = 'FinanceReport';
  const inspectRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const inspected = (await handleApiResponse(inspectRes)) as {
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  const titles = (inspected.sheets || []).map((s) => s.properties?.title || '');
  if (!titles.includes(tabName)) {
    const addTabRes = await fetch(
      `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [{ addSheet: { properties: { title: tabName } } }],
        }),
      }
    );
    await handleApiResponse(addTabRes);
  }

  // Clear existing contents in FinanceReport tab before writing fresh report
  await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${tabName}!A1:Z2000`
    )}:clear`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  ).catch(() => {});

  const values: (string | number)[][] = [
    [payload.reportTitle, '', '', '', '', '', '', '', ''],
    [`ຊ່ວງເວລາ: ${payload.dateRangeLabel}`, `ໝວດລາຍງານ: ${payload.categoryLabel}`, `ສົ່ງອອກເມື່ອ: ${new Date().toLocaleString('lo-LA')}`],
    [],
    payload.headers,
    ...payload.rows,
    [],
    ...payload.summaryRows,
  ];

  const writeRes = await fetch(
    `${SHEETS_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(
      `${tabName}!A1`
    )}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    }
  );
  await handleApiResponse(writeRes);

  return {
    tabName,
    spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

