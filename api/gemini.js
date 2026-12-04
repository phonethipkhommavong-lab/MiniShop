import { GoogleGenAI, Type } from '@google/genai';

const ALLOWED_SCAN_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const FALLBACK_MODELS = [
  process.env.GEMINI_MODEL?.trim(),
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-4-hydrogen',
].filter(Boolean);

function sanitizeShortString(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeLanguage(lang) {
  if (lang === 'en' || lang === 'th' || lang === 'zh' || lang === 'lo') {
    return lang;
  }
  return 'lo';
}

function getGeminiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('ບໍ່ພົບ GEMINI_API_KEY ໃນການຕັ້ງຄ່າເຊີບເວີ');
  }
  return new GoogleGenAI({ apiKey });
}

async function generateWithFallback(ai, requestOptions, preferredModel) {
  const candidates = Array.from(
    new Set([preferredModel, ...FALLBACK_MODELS].filter(Boolean))
  );
  let lastError;
  for (const model of candidates) {
    try {
      return await ai.models.generateContent({
        ...requestOptions,
        model,
      });
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isModelIssue =
        /not found|unsupported|invalid model|404|model/i.test(msg);
      if (!isModelIssue) {
        throw err;
      }
    }
  }
  throw lastError || new Error('Gemini API request failed');
}

function parseRequestBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

async function handleScanProduct(body, res) {
  const { imageBase64, mimeType, products } = body;

  const cleanMime =
    typeof mimeType === 'string' ? mimeType.trim().toLowerCase() : '';
  const cleanBase64 =
    typeof imageBase64 === 'string' ? imageBase64.trim() : '';

  if (!cleanBase64 || !ALLOWED_SCAN_IMAGE_MIMES.has(cleanMime)) {
    return res.status(400).json({
      error: 'ກະລຸນາອັບໂຫຼດ ຫຼື ຖ່າຍຮູບສິນຄ້າທີ່ຮອງຮັບ (JPG, PNG, WebP)',
    });
  }
  if (cleanBase64.length > 6_000_000) {
    return res.status(413).json({ error: 'ຂະໜາດຮູບພາບໃຫຍ່ເກີນກຳນົດ' });
  }
  if (!Array.isArray(products) || products.length === 0) {
    return res
      .status(400)
      .json({ error: 'ບໍ່ພົບຂໍ້ມູນສິນຄ້າໃນຮ້ານສຳລັບປຽບທຽບ' });
  }

  const ai = getGeminiClient();
  const boundedProducts = products.slice(0, 120);

  const catalogSummary = boundedProducts.map((p) => ({
    id: sanitizeShortString(p?.id, 80),
    name: sanitizeShortString(p?.name, 160),
    nameEn: sanitizeShortString(p?.nameEn, 160),
    category: sanitizeShortString(p?.categoryLabel, 80),
    description: sanitizeShortString(p?.description, 400),
    specs: sanitizeShortString(p?.specs, 240),
    price: Number.isFinite(Number(p?.price))
      ? Math.max(0, Number(p?.price))
      : 0,
  }));

  const prompt = [
    'You are a visual product matching assistant for the Mini Shop online store.',
    'Inspect the uploaded image carefully and identify what product/object it shows (type, shape, material, color, purpose).',
    'Then compare it against this store product catalog and rank up to 4 closest matching products from the catalog:',
    JSON.stringify(catalogSummary),
    'Rules:',
    '- Respond ONLY with valid JSON matching the schema.',
    '- detectedItem: A concise description in Lao language of the item visible in the uploaded photo.',
    '- keywords: 3 to 5 short keywords describing the visual object.',
    '- matches: Array of up to 4 closest product matches from the catalog, ordered from highest similarityScore (0-100) to lowest. Each productId MUST exactly match one of the catalog ids above. reasonLao must explain briefly in Lao why this product is similar or suitable.',
  ].join('\n');

  const response = await generateWithFallback(
    ai,
    {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: cleanMime,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedItem: {
              type: Type.STRING,
              description:
                'Brief Lao description of what is in the uploaded image',
            },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Visual search keywords',
            },
            matches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  productId: { type: Type.STRING },
                  similarityScore: { type: Type.INTEGER },
                  reasonLao: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    },
    sanitizeShortString(body.model, 80) || undefined
  );

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText);
  const validIds = new Set(catalogSummary.map((p) => p.id).filter(Boolean));
  const cleanMatches = (Array.isArray(parsed.matches) ? parsed.matches : [])
    .filter((m) => m && validIds.has(m.productId))
    .sort((a, b) => (b.similarityScore || 0) - (a.similarityScore || 0))
    .slice(0, 4);

  return res.status(200).json({
    detectedItem: parsed.detectedItem || 'ກວດພົບສິນຄ້າໃນຮູບພາບ',
    keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
    matches: cleanMatches,
  });
}

async function handleSupportChat(body, res) {
  const cleanMessage = sanitizeShortString(body.message, 1500);
  if (!cleanMessage) {
    return res.status(400).json({ error: 'ກະລຸນາພິມຂໍ້ຄວາມ' });
  }

  const fallbackReply =
    'ໄດ້ຮັບຂໍ້ຄວາມຂອງທ່ານແລ້ວ ທ່ານສາມາດກວດສອບລາຍລະອຽດເພີ່ມເຕີມຜ່ານຫົວຂໍ້ຊ່ວຍເຫຼືອດ້ານເທິງ ຫຼື ກົດ "ຂ້ອຍຕ້ອງການຕິດຕໍ່ກັບພະນັກງານບໍລິການ" ເພື່ອໃຫ້ແອັດມິນຊ່ວຍດູແລໂດຍກົງໄດ້ເລີຍ';

  try {
    const ai = getGeminiClient();
    const lang = sanitizeLanguage(body.language);
    const langInstruction =
      lang === 'en'
        ? 'Reply politely and concisely in English.'
        : lang === 'zh'
        ? 'Reply politely and concisely in Simplified Chinese.'
        : lang === 'th'
        ? 'Reply politely and concisely in Thai.'
        : 'Reply politely, naturally, and concisely in Lao language (ພາສາລາວ).';

    const orderSummary = Array.isArray(body.recentOrders)
      ? JSON.stringify(body.recentOrders.slice(0, 5))
      : '[]';

    const historyLines = Array.isArray(body.history)
      ? body.history
          .slice(-10)
          .map((item) => {
            const role = item?.role === 'model' || item?.role === 'assistant' ? 'Assistant' : 'Customer';
            const text = sanitizeShortString(item?.text || item?.content, 500);
            return text ? `${role}: ${text}` : '';
          })
          .filter(Boolean)
      : [];

    const prompt = [
      'You are the helpful, polite AI Customer Support Assistant for Mini Shop E-Commerce.',
      langInstruction,
      'Store facts you know:',
      '- Official receiving bank account: PHONETHIP KHAMMAVONG MR, Account Number: 0191213197000.',
      '- Shipping carriers: HAL and Anousith.',
      '- Store Credit ("ຍອດສະສົມ"): refunded automatically when an item is out of stock; used on next orders and cannot be withdrawn.',
      '- Discount Vouchers ("ບັດສ່ວນຫຼຸດ"): code format #minishopXXXXXXX, claimable in the Vouchers menu and selectable at checkout.',
      '- Refunds policy: paid orders are not refundable in cash; out-of-stock refunds go to Store Credit.',
      '- If the user asks for a live human agent, remind them they can tap "ຂ້ອຍຕ້ອງການຕິດຕໍ່ກັບພະນັກງານບໍລິການ" at the top.',
      `Customer Name: ${sanitizeShortString(body.customerName, 80) || 'ລູກຄ້າ'}`,
      `Recent Orders JSON: ${orderSummary}`,
      ...(historyLines.length > 0
        ? ['Conversation History:', ...historyLines]
        : []),
      `Customer Message: ${cleanMessage}`,
      'Keep your answer under 4 short sentences. Do not invent order statuses not in Recent Orders JSON.',
    ].join('\n');

    const response = await generateWithFallback(
      ai,
      { contents: prompt },
      sanitizeShortString(body.model, 80) || undefined
    );

    const reply = (response.text || '').trim();
    return res.status(200).json({
      reply:
        reply ||
        'ຂອບໃຈທີ່ຕິດຕໍ່ Mini Shop ທ່ານສາມາດເລືອກຫົວຂໍ້ຊ່ວຍເຫຼືອດ້ານເທິງ ຫຼື ພິມລາຍລະອຽດເພີ່ມເຕີມໄດ້ເລີຍ',
    });
  } catch {
    return res.status(200).json({ reply: fallbackReply });
  }
}

async function handleGeneralGemini(body, res) {
  const ai = getGeminiClient();
  const preferredModel = sanitizeShortString(body.model, 80) || undefined;
  const systemInstruction = sanitizeShortString(body.systemInstruction, 2000);

  let contents;
  if (Array.isArray(body.contents) && body.contents.length > 0) {
    contents = body.contents;
  } else if (Array.isArray(body.history) && body.history.length > 0) {
    contents = body.history.map((m) => ({
      role: m?.role === 'model' || m?.role === 'assistant' ? 'model' : 'user',
      parts: Array.isArray(m?.parts)
        ? m.parts
        : [{ text: sanitizeShortString(m?.text || m?.content, 4000) }],
    }));
    const latestText = sanitizeShortString(body.prompt || body.message, 4000);
    if (latestText) {
      contents.push({ role: 'user', parts: [{ text: latestText }] });
    }
  } else {
    const parts = [];
    const cleanMime = sanitizeShortString(body.mimeType, 60).toLowerCase();
    const cleanBase64 =
      typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    if (cleanBase64 && ALLOWED_SCAN_IMAGE_MIMES.has(cleanMime)) {
      parts.push({
        inlineData: { mimeType: cleanMime, data: cleanBase64 },
      });
    }
    const text = sanitizeShortString(body.prompt || body.message, 8000);
    if (text) {
      parts.push({ text });
    }
    if (parts.length === 0) {
      return res.status(400).json({ error: 'ກະລຸນາລະບຸຂໍ້ຄວາມ ຫຼື ຮູບພາບ' });
    }
    contents = { parts };
  }

  const requestOptions = { contents };
  if (systemInstruction) {
    requestOptions.config = { systemInstruction };
  }

  const response = await generateWithFallback(ai, requestOptions, preferredModel);
  const text = (response.text || '').trim();
  return res.status(200).json({ text, reply: text });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = parseRequestBody(req);
    const action = sanitizeShortString(body.action, 40);

    if (
      action === 'scan-product' ||
      (body.imageBase64 && Array.isArray(body.products))
    ) {
      return await handleScanProduct(body, res);
    }

    if (action === 'support-chat') {
      return await handleSupportChat(body, res);
    }

    return await handleGeneralGemini(body, res);
  } catch (err) {
    console.error(
      '[api/gemini] Error:',
      err instanceof Error ? err.message : 'unknown'
    );
    return res.status(500).json({
      error: 'ບໍ່ສາມາດເຊື່ອມຕໍ່ Gemini AI ໄດ້ໃນຂະນະນີ້ ກະລຸນາລອງໃໝ່',
    });
  }
}
