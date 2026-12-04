export const GMAIL_WEBHOOK_ENDPOINT = '/api/notifications/gmail-webhook';

export interface StoreEmailTarget {
  storeId?: string;
  storeName?: string;
  ownerEmail?: string;
  shopCode?: string;
  shopType?: 'general' | 'game_topup';
}

export interface GmailWebhookPayload {
  subject: string;
  message: string;
  eventType?: string;
  orderId?: string;
  applicationId?: string;
  sessionId?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  itemsSummary?: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  paymentAccountUsed?: string;
  storeId?: string;
  storeName?: string;
  storeOwnerEmail?: string;
  shopCode?: string;
  shopType?: 'general' | 'game_topup';
  storeTargets?: StoreEmailTarget[];
  total?: number;
  paymentStatus?: string;
  timestamp?: string;
}

/**
 * Sends a fire-and-forget notification via the server-side Gmail Webhook relay.
 * Prevents browser-side 403/CORS console errors when Apps Script rejects direct client requests.
 */
export async function sendGmailWebhookNotification(
  subject: string,
  message: string,
  meta?: Omit<GmailWebhookPayload, 'subject' | 'message'>
): Promise<boolean> {
  const cleanSubject = subject.trim();
  const cleanMessage = message.trim();
  if (!cleanSubject || !cleanMessage) return false;

  try {
    const res = await fetch(GMAIL_WEBHOOK_ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: JSON.stringify({
        subject: cleanSubject,
        message: cleanMessage,
        ...meta,
      }),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { forwarded?: boolean } | null;
    return Boolean(data?.forwarded);
  } catch {
    // Non-blocking: webhook errors must never disrupt customer UX
    return false;
  }
}

export function notifySupportContactWebhook(params: {
  customerName?: string;
  customerId?: string;
  phone?: string;
  topic?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    `🔔 ລູກຄ້າຕິດຕໍ່ສູນບໍລິການ: ${params.customerName || 'ລູກຄ້າທົ່ວໄປ'} (${params.phone || '-'})`,
    `ລະຫັດສະມາຊິກ: ${params.customerId || '-'}`,
    `ຫົວຂໍ້: ${params.topic || 'ເປີດໜ້າຕິດຕໍ່ສູນບໍລິການ'}`,
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🔔 [Mini Shop] ລູກຄ້າຕິດຕໍ່ສູນບໍລິການ — ${params.customerName || 'ລູກຄ້າ'}`,
    lines.join('\n'),
    {
      eventType: 'support_contact',
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.phone,
      timestamp: timeStr,
    }
  );
}

export function notifyStoreChatWebhook(params: {
  storeId: string;
  storeName: string;
  storeOwnerEmail?: string;
  shopCode?: string;
  shopType?: 'general' | 'game_topup';
  sessionId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  messageText?: string;
  productName?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const shopTypeLabel =
    params.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານຄ້າ';
  const lines = [
    `💬 ລູກຄ້າເປີດແຊັດຕິດຕໍ່${shopTypeLabel}: ${params.storeName}`,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId || '-'}) · ໂທ ${params.customerPhone}`,
    ...(params.productName ? [`ສິນຄ້າທີ່ສົນໃຈ: ${params.productName}`] : []),
    `ຂໍ້ຄວາມ: ${params.messageText || 'ລູກຄ້າເປີດຫ້ອງແຊັດເພື່ອສອບຖາມຮ້ານຂອງທ່ານ'}`,
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `💬 [${params.storeName}] ລູກຄ້າແຊັດຫາຮ້ານຂອງທ່ານ — ${params.customerName}`,
    lines.join('\n'),
    {
      eventType: 'store_chat_opened',
      sessionId: params.sessionId,
      orderId: params.sessionId,
      storeId: params.storeId,
      storeName: params.storeName,
      storeOwnerEmail: params.storeOwnerEmail,
      shopCode: params.shopCode,
      shopType: params.shopType,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.messageText || params.productName || 'ເປີດແຊັດສອບຖາມຮ້ານຄ້າ',
      timestamp: timeStr,
    }
  );
}

export function notifyQrPaymentOpenedWebhook(params: {
  orderId: string;
  itemsSummary: string;
  total: number;
  customerName: string;
  customerId?: string;
  customerPhone: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  paymentAccountUsed?: string;
  mode?: 'store' | 'game_topup';
  storeId?: string;
  storeName?: string;
  storeOwnerEmail?: string;
  shopCode?: string;
  shopType?: 'general' | 'game_topup';
  storeTargets?: StoreEmailTarget[];
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const isGame = params.mode === 'game_topup';
  const modeLabel = isGame ? 'ເຕີມເກມ (Game Top-Up)' : 'ຮ້ານຄ້າທົ່ວໄປ';
  const formattedTotal = `₭${Math.round(params.total || 0).toLocaleString('en-US')}`;
  const lines = [
    `💳 ລູກຄ້າເປີດໜ້າ QR ຊຳລະເງິນ (${modeLabel}) — ${formattedTotal}`,
    `1. ຂໍ້ມູນລູກຄ້າ: ${params.customerName} (${params.customerId || '-'}) · ໂທ ${params.customerPhone}`,
    `2. ລາຍການອໍເດີ້ #${params.orderId}${params.storeName ? ` (${params.storeName})` : ''}: ${params.itemsSummary}`,
    `3. ຍອດເງິນ & ຊ່ອງທາງ: ${formattedTotal} · ${params.paymentMethodLabel || 'QR ໂອນເງິນ'}${params.paymentAccountUsed ? ` (${params.paymentAccountUsed})` : ''}`,
    `4. ການຈັດສົ່ງ & ເວລາ: ${params.shippingBranch || (isGame ? 'ເຕີມເກມອອນລາຍ' : '-')} · ${timeStr}`,
  ];
  return sendGmailWebhookNotification(
    isGame
      ? `💳 [Mini Shop] ລູກຄ້າເປີດ QR ເຕີມເກມ ${formattedTotal} (${params.customerName})`
      : `💳 [Mini Shop] ລູກຄ້າເປີດ QR ຊຳລະເງິນ ${formattedTotal} #${params.orderId}`,
    lines.join('\n'),
    {
      eventType: isGame ? 'qr_payment_game_topup' : 'qr_payment_opened',
      orderId: params.orderId,
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.customerPhone,
      itemsSummary: params.itemsSummary,
      shippingBranch: params.shippingBranch,
      paymentMethodLabel: params.paymentMethodLabel,
      paymentAccountUsed: params.paymentAccountUsed,
      storeId: params.storeId,
      storeName: params.storeName,
      storeOwnerEmail: params.storeOwnerEmail,
      shopCode: params.shopCode,
      shopType: isGame ? 'game_topup' : 'general',
      storeTargets: params.storeTargets,
      total: params.total,
      paymentStatus: 'ລໍຖ້າກວດສອບການຊຳລະເງິນ',
      timestamp: timeStr,
    }
  );
}

export function notifyShopApplicationWebhook(params: {
  applicationId?: string;
  storeName: string;
  ownerFullName: string;
  phone: string;
  province: string;
  district: string;
  village: string;
  email?: string;
  productCategoryText?: string;
  shopType?: 'general' | 'game_topup';
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const shopTypeLabel =
    params.shopType === 'game_topup' ? 'ຮ້ານເຕີມເກມ' : 'ຮ້ານຄ້າທົ່ວໄປ';
  const lines = [
    `🏪 ຄຳຂໍສະໝັກເປີດ${shopTypeLabel}ໃໝ່: ${params.storeName} (${params.ownerFullName})`,
    ...(params.applicationId ? [`ລະຫັດຄຳຂໍ: ${params.applicationId}`] : []),
    `ເບີໂທ: ${params.phone}`,
    `ປະເພດສິນຄ້າ: ${params.productCategoryText || '-'}`,
    `ອີເມວຮ້ານ: ${params.email || '-'}`,
    `ທີ່ຕັ້ງຮ້ານ: ບ້ານ ${params.village}, ${params.district}, ${params.province}`,
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🏪 [Mini Shop] ຄຳຂໍສະໝັກເປີດ${shopTypeLabel}ໃໝ່ — ${params.storeName}`,
    lines.join('\n'),
    {
      eventType: 'shop_application',
      applicationId: params.applicationId,
      orderId: params.applicationId,
      storeName: params.storeName,
      customerName: params.ownerFullName,
      customerPhone: params.phone,
      shippingBranch: `${params.village}, ${params.district}, ${params.province}`,
      timestamp: timeStr,
    }
  );
}

export function notifyKycSubmittedWebhook(params: {
  customerName: string;
  customerId: string;
  phone: string;
  docType?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const lines = [
    `🪪 ຄຳຂໍຢືນຢັນຕົວຕົນ KYC ໃໝ່: ${params.customerName} (${params.customerId})`,
    `ເບີໂທ: ${params.phone}`,
    ...(params.docType ? [`ປະເພດເອກະສານ: ${params.docType}`] : []),
    `ເວລາ: ${timeStr}`,
    `ເປີດເວັບ: https://www.minishoplaos.net`,
  ];
  return sendGmailWebhookNotification(
    `🪪 [Mini Shop] ຄຳຂໍຢືນຢັນຕົວຕົນ KYC ໃໝ່ — ${params.customerName} (${params.customerId})`,
    lines.join('\n'),
    {
      eventType: 'kyc_submitted',
      customerId: params.customerId,
      customerName: params.customerName,
      customerPhone: params.phone,
      timestamp: timeStr,
    }
  );
}

export function notifyOrderStatusChangedWebhook(params: {
  eventType:
    | 'payment_approved'
    | 'payment_rejected'
    | 'order_stage_updated'
    | 'order_received';
  orderId: string;
  customerName: string;
  customerId?: string;
  customerPhone: string;
  itemsSummary: string;
  total: number;
  statusLabelLao: string;
  shippingBranch?: string;
  paymentMethodLabel?: string;
  note?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const formattedTotal = `₭${Math.round(params.total || 0).toLocaleString('en-US')}`;
  const icon =
    params.eventType === 'payment_approved' || params.eventType === 'order_received'
      ? '✅'
      : params.eventType === 'payment_rejected'
      ? '❌'
      : '📦';
  const subjectPrefix =
    params.eventType === 'payment_approved'
      ? `${icon} [Mini Shop] ອະນຸມັດການຊຳລະເງິນແລ້ວ #${params.orderId}`
      : params.eventType === 'payment_rejected'
      ? `${icon} [Mini Shop] ປະຕິເສດການຊຳລະເງິນ #${params.orderId}`
      : params.eventType === 'order_received'
      ? `${icon} [Mini Shop] ລູກຄ້າຢືນຢັນໄດ້ຮັບສິນຄ້າແລ້ວ #${params.orderId}`
      : `${icon} [Mini Shop] ອັບເດດສະຖານະອໍເດີ້ #${params.orderId} — ${params.statusLabelLao}`;

  const lines = [
    `${subjectPrefix}`,
    `ສະຖານະໃໝ່: ${params.statusLabelLao}`,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId || '-'}) · ໂທ ${params.customerPhone}`,
    `ລາຍການສິນຄ້າ: ${params.itemsSummary}`,
    `ຍອດເງິນ: ${formattedTotal}${params.paymentMethodLabel ? ` · ${params.paymentMethodLabel}` : ''}`,
    ...(params.shippingBranch ? [`ການຈັດສົ່ງ: ${params.shippingBranch}`] : []),
    ...(params.note ? [`ໝາຍເຫດ: ${params.note}`] : []),
    `ເວລາ: ${timeStr}`,
  ];

  return sendGmailWebhookNotification(subjectPrefix, lines.join('\n'), {
    eventType: params.eventType,
    orderId: params.orderId,
    customerId: params.customerId,
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    itemsSummary: params.itemsSummary,
    shippingBranch: params.shippingBranch,
    paymentMethodLabel: params.paymentMethodLabel,
    total: params.total,
    paymentStatus: params.statusLabelLao,
    timestamp: timeStr,
  });
}

export function notifyKycStatusChangedWebhook(params: {
  status: 'approved' | 'rejected';
  customerId: string;
  customerName: string;
  phone: string;
  reason?: string;
}): Promise<boolean> {
  const timeStr = new Date().toLocaleString('lo-LA');
  const isApproved = params.status === 'approved';
  const subject = isApproved
    ? `✅ [Mini Shop] ອະນຸມັດເອກະສານ KYC ສຳເລັດ — ${params.customerName} (${params.customerId})`
    : `❌ [Mini Shop] ປະຕິເສດເອກະສານ KYC — ${params.customerName} (${params.customerId})`;
  const lines = [
    subject,
    `ລູກຄ້າ: ${params.customerName} (${params.customerId})`,
    `ເບີໂທ: ${params.phone}`,
    `ສະຖານະໃໝ່: ${isApproved ? 'ຢືນຢັນຕົວຕົນສຳເລັດແລ້ວ' : 'ປະຕິເສດ — ໃຫ້ລູກຄ້າແກ້ໄຂໃໝ່'}`,
    ...(params.reason ? [`ເຫດຜົນ: ${params.reason}`] : []),
    `ເວລາ: ${timeStr}`,
  ];
  return sendGmailWebhookNotification(subject, lines.join('\n'), {
    eventType: isApproved ? 'kyc_approved' : 'kyc_rejected',
    customerId: params.customerId,
    customerName: params.customerName,
    customerPhone: params.phone,
    paymentStatus: isApproved ? 'ຢືນຢັນສຳເລັດ' : 'ຖືກປະຕິເສດ',
    timestamp: timeStr,
  });
}
