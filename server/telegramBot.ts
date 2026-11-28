import {
  createTestRequest,
  deleteTelegramSession,
  getDashboardSummary,
  getTelegramSession,
  isTelegramChatOtpEnabled,
  listBanks,
  listTelegramOtpChatIds,
  purgeExpiredTelegramSessions,
  saveTelegramSession,
  saveUploadedReceiptFile,
  setTelegramChatOtpEnabled,
  upsertTelegramChat,
  type StoredReceiptReference,
} from './store.ts';
import type { BankRecord } from '../src/types.ts';

type WizardStep =
  | 'choose_type'
  | 'amount'
  | 'full_name'
  | 'phone'
  | 'bank'
  | 'note'
  | 'screenshots';

interface WizardSession {
  chatId: number;
  step: WizardStep;
  type: 'deposit' | 'withdrawal';
  amount?: number;
  fullName?: string;
  userPhone?: string;
  userId?: string;
  bankId?: string;
  provider?: string;
  userComment?: string;
  uploadedRefs: StoredReceiptReference[];
  updatedAt: number;
}

interface TelegramPhotoSize {
  file_id: string;
  file_unique_id: string;
  width: number;
  height: number;
  file_size?: number;
}

interface TelegramDocument {
  file_id: string;
  file_name?: string;
  mime_type?: string;
  file_size?: number;
}

interface TelegramMessage {
  message_id: number;
  from?: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  };
  chat: {
    id: number;
    type: string;
  };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  document?: TelegramDocument;
}

interface TelegramCallbackQuery {
  id: string;
  from: {
    id: number;
    first_name?: string;
    username?: string;
  };
  message?: TelegramMessage;
  data?: string;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

const TELEGRAM_API_ORIGIN = 'https://api.telegram.org';

const RANDOM_ETHIOPIAN_NAMES = [
  'Miko Mikiyas M',
  'Ayana Getachew',
  'Hilina Habtam',
  'Menshu Ebrahim Sultan',
  'Eyasu Ayza Ayele',
  'Dawit Kebede Tadesse',
  'Selamawit Tesfaye',
  'Abebe Bikila',
];

let botStatus: {
  enabled: boolean;
  running: boolean;
  botUsername: string | null;
  lastError: string | null;
} = {
  enabled: false,
  running: false,
  botUsername: null,
  lastError: null,
};

export function getTelegramBotStatus() {
  return { ...botStatus };
}

function getBotToken(): string | null {
  const token = (process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '').trim();
  return token || null;
}

async function tgCall<T = unknown>(
  token: string,
  method: string,
  body?: Record<string, unknown>,
  timeoutMs = 35000
): Promise<{ ok: boolean; result?: T; description?: string; error_code?: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${TELEGRAM_API_ORIGIN}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = (await res.json()) as {
      ok: boolean;
      result?: T;
      description?: string;
      error_code?: number;
    };
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function sendMessage(
  token: string,
  chatId: number,
  text: string,
  inlineKeyboard?: { text: string; callback_data: string }[][],
  parseMode?: 'HTML'
) {
  return tgCall(token, 'sendMessage', {
    chat_id: chatId,
    text,
    ...(parseMode ? { parse_mode: parseMode } : {}),
    ...(inlineKeyboard
      ? {
          reply_markup: {
            inline_keyboard: inlineKeyboard,
          },
        }
      : {}),
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendOtpViaTelegram(
  username: string,
  code: string
): Promise<{ sent: boolean; recipientCount: number; botUsername: string | null; error?: string }> {
  const token = getBotToken();
  if (!token) {
    return {
      sent: false,
      recipientCount: 0,
      botUsername: null,
      error: 'Telegram bot token is not configured.',
    };
  }

  let botUsername = botStatus.botUsername;
  if (!botUsername) {
    const me = await tgCall<{ username?: string }>(token, 'getMe', undefined, 8000).catch(() => null);
    if (me?.ok && me.result?.username) {
      botUsername = me.result.username;
      botStatus.botUsername = botUsername;
    }
  }

  const targetIds = new Set<number>();
  const envChatIds = (process.env.TELEGRAM_OTP_CHAT_ID || '')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n !== 0);
  for (const id of envChatIds) {
    targetIds.add(id);
  }

  const dbChatIds = await listTelegramOtpChatIds().catch(() => []);
  for (const id of dbChatIds) {
    targetIds.add(id);
  }

  if (targetIds.size === 0) {
    const handle = botUsername ? `@${botUsername}` : 'the Telegram bot';
    return {
      sent: false,
      recipientCount: 0,
      botUsername,
      error: `No Telegram chat linked yet. Open ${handle} on Telegram and send /start, then click LOG IN again.`,
    };
  }

  const messageText = [
    '🔐 <b>WEB MANAGEMENT Login OTP</b>',
    '',
    `• Operator: <code>${escapeHtml(username)}</code>`,
    `• Confirmation Code: <code>${escapeHtml(code)}</code>`,
    '• Expires in: 5 minutes',
    '',
    'Enter this code on the login page and click <b>SEND</b>.',
  ].join('\n');

  let successCount = 0;
  let lastErr: string | undefined;

  for (const chatId of targetIds) {
    try {
      const res = await sendMessage(token, chatId, messageText, undefined, 'HTML');
      if (res.ok) {
        successCount += 1;
      } else {
        lastErr = res.description || `Telegram API error (${res.error_code || 'unknown'})`;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : 'Telegram request failed.';
    }
  }

  if (successCount === 0) {
    return {
      sent: false,
      recipientCount: 0,
      botUsername,
      error: lastErr || 'Failed to send OTP via Telegram.',
    };
  }

  return {
    sent: true,
    recipientCount: successCount,
    botUsername,
  };
}

async function answerCallback(token: string, callbackQueryId: string, text?: string) {
  return tgCall(token, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  }).catch(() => {});
}

async function downloadAndPersistTelegramFile(
  token: string,
  fileId: string,
  fallbackName = 'screenshot.jpg',
  fallbackMime = 'image/jpeg'
): Promise<StoredReceiptReference> {
  const fileInfo = await tgCall<{ file_path?: string; file_size?: number }>(token, 'getFile', {
    file_id: fileId,
  });
  if (!fileInfo.ok || !fileInfo.result?.file_path) {
    throw new Error(fileInfo.description || 'Unable to locate file on Telegram.');
  }
  const filePath = fileInfo.result.file_path;
  if (!/^[a-zA-Z0-9_/.:-]+$/.test(filePath) || filePath.includes('..')) {
    throw new Error('Invalid Telegram file path.');
  }
  if (fileInfo.result.file_size && fileInfo.result.file_size > 10 * 1024 * 1024) {
    throw new Error('Screenshot exceeds the 10MB limit.');
  }

  const downloadUrl = `${TELEGRAM_API_ORIGIN}/file/bot${token}/${filePath}`;
  const res = await fetch(downloadUrl);
  if (!res.ok) {
    throw new Error(`Telegram file download failed (${res.status}).`);
  }
  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
    throw new Error('Downloaded screenshot is empty or too large.');
  }

  const lowerPath = filePath.toLowerCase();
  const mimeType = lowerPath.endsWith('.png')
    ? 'image/png'
    : lowerPath.endsWith('.webp')
    ? 'image/webp'
    : fallbackMime;

  const originalName = filePath.split('/').pop() || fallbackName;
  const saved = await saveUploadedReceiptFile(buffer, originalName, mimeType);
  return {
    fileName: saved.fileName,
    fileUrl: saved.fileUrl,
    mimeType,
  };
}

async function getBanksList(): Promise<BankRecord[]> {
  const banks = await listBanks();
  return banks.filter((b) => b.active);
}

async function startSession(chatId: number, type: 'deposit' | 'withdrawal'): Promise<WizardSession> {
  const banks = await getBanksList();
  const defaultBank = banks[0];
  const session: WizardSession = {
    chatId,
    step: 'amount',
    type,
    bankId: defaultBank?.id,
    provider: defaultBank?.provider,
    uploadedRefs: [],
    updatedAt: Date.now(),
  };
  await saveTelegramSession(chatId, session, session.updatedAt);
  return session;
}

async function persistSession(session: WizardSession): Promise<void> {
  session.updatedAt = Date.now();
  await saveTelegramSession(session.chatId, session, session.updatedAt);
}

async function sendWelcomeMenu(token: string, chatId: number) {
  await deleteTelegramSession(chatId);
  const otpEnabled = await isTelegramChatOtpEnabled(chatId).catch(() => true);
  await sendMessage(
    token,
    chatId,
    [
      'WEB MANAGEMENT — Request & OTP Bot (Supabase)',
      '',
      '• Send realistic deposit or withdrawal requests with payment screenshots directly to Supabase.',
      `• Login OTP delivery to this chat is ${otpEnabled ? 'ON 🔐' : 'OFF'} (codes are hidden from the website UI).`,
      '',
      'Tip: Send a payment receipt screenshot photo anytime to start a request immediately.',
    ].join('\n'),
    [
      [
        { text: '📥 New Deposit Request', callback_data: 'start:deposit' },
        { text: '📤 New Withdrawal Request', callback_data: 'start:withdrawal' },
      ],
      [
        { text: '📊 Queue Status', callback_data: 'cmd:status' },
        { text: otpEnabled ? '🔐 OTP Alerts: ON' : '🔕 OTP Alerts: OFF', callback_data: 'cmd:otp_toggle' },
      ],
      [{ text: '❓ Help', callback_data: 'cmd:help' }],
    ]
  );
}

async function sendOtpSettingsMessage(token: string, chatId: number) {
  const otpEnabled = await isTelegramChatOtpEnabled(chatId).catch(() => true);
  await sendMessage(
    token,
    chatId,
    [
      '🔐 Login OTP Delivery',
      '',
      `Chat ID: ${chatId}`,
      `Status: ${otpEnabled ? 'ACTIVE — You will receive 6-digit login confirmation codes here.' : 'PAUSED — Tap below to re-enable OTP delivery.'}`,
    ].join('\n'),
    [
      [
        {
          text: otpEnabled ? '🔕 Disable OTP for this chat' : '🔐 Enable OTP for this chat',
          callback_data: 'cmd:otp_toggle',
        },
      ],
      [{ text: '🏠 Main Menu', callback_data: 'cmd:menu' }],
    ]
  );
}

async function askAmount(token: string, session: WizardSession) {
  session.step = 'amount';
  await persistSession(session);
  const label = session.type === 'deposit' ? 'DEPOSIT' : 'WITHDRAWAL';
  await sendMessage(
    token,
    session.chatId,
    `[${label} • Step 1/5]\nHow much ETB is this ${session.type} request?\nType any amount (e.g. 250) or pick a preset below:`,
    [
      [
        { text: '45 ETB', callback_data: 'amt:45' },
        { text: '100 ETB', callback_data: 'amt:100' },
        { text: '200 ETB', callback_data: 'amt:200' },
      ],
      [
        { text: '400 ETB', callback_data: 'amt:400' },
        { text: '1,000 ETB', callback_data: 'amt:1000' },
        { text: '4,000 ETB', callback_data: 'amt:4000' },
      ],
      [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
    ]
  );
}

async function askFullName(token: string, session: WizardSession) {
  session.step = 'full_name';
  await persistSession(session);
  await sendMessage(
    token,
    session.chatId,
    [
      `[Step 2/5 • Amount: ${session.amount} ETB]`,
      `What is the customer's full name? (FIRST NAME, SURNAME, PATRONYMIC)`,
      `Type a name (e.g. Miko Mikiyas M) or choose an option:`,
    ].join('\n'),
    [
      [
        { text: '🎲 Random Name', callback_data: 'name:random' },
        { text: 'Miko Mikiyas M', callback_data: 'name:Miko Mikiyas M' },
      ],
      [
        { text: 'Ayana Getachew', callback_data: 'name:Ayana Getachew' },
        { text: 'Eyasu Ayza Ayele', callback_data: 'name:Eyasu Ayza Ayele' },
      ],
      [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
    ]
  );
}

async function askPhone(token: string, session: WizardSession) {
  session.step = 'phone';
  await persistSession(session);
  await sendMessage(
    token,
    session.chatId,
    [
      `[Step 3/5 • Name: ${session.fullName}]`,
      `What is the customer's CBEBirr / Wallet phone number?`,
      `Example: 0989752989`,
    ].join('\n'),
    [
      [
        { text: '🎲 Random 09XXXXXXXX', callback_data: 'phone:random' },
        { text: '0989752989', callback_data: 'phone:0989752989' },
      ],
      [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
    ]
  );
}

async function askBank(token: string, session: WizardSession) {
  session.step = 'bank';
  await persistSession(session);
  const banks = await getBanksList();
  const rows = banks.map((b) => [
    {
      text: `${b.bankName} #${b.id} (${b.provider.split(' ')[0]})`,
      callback_data: `bank:${b.id}`,
    },
  ]);
  rows.push([{ text: '❌ Cancel', callback_data: 'cmd:cancel' }]);

  await sendMessage(
    token,
    session.chatId,
    `[Step 4/5 • Phone: ${session.userPhone}]\nWhich bank / agent channel should receive this request?`,
    rows
  );
}

async function askNoteOrUserId(token: string, session: WizardSession) {
  session.step = 'note';
  await persistSession(session);
  await sendMessage(
    token,
    session.chatId,
    [
      `[Step 5/5 • Optional Details]`,
      `You can type a custom User ID or comment (for example: "1496112891" or "Urgent CBE transfer"),`,
      `or tap Skip to auto-generate the User ID and continue.`,
    ].join('\n'),
    [
      [{ text: '⏭️ Skip (Auto-generate User ID)', callback_data: 'note:skip' }],
      [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
    ]
  );
}

async function askScreenshots(token: string, session: WizardSession) {
  session.step = 'screenshots';
  await persistSession(session);

  if (session.type === 'withdrawal') {
    await sendMessage(
      token,
      session.chatId,
      [
        `Ready to submit WITHDRAWAL request:`,
        `• Amount: ${session.amount} ETB`,
        `• Name: ${session.fullName}`,
        `• Phone: ${session.userPhone}`,
        `• Bank: #${session.bankId || '222141'}`,
        '',
        `Send an optional screenshot photo now, or tap Submit Withdrawal below.`,
      ].join('\n'),
      [
        [{ text: '✅ Submit Withdrawal Request', callback_data: 'submit:now' }],
        [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
      ]
    );
    return;
  }

  const count = session.uploadedRefs.length;
  if (count > 0) {
    await sendMessage(
      token,
      session.chatId,
      [
        `📸 ${count} screenshot(s) saved to Supabase!`,
        `Send another payment receipt screenshot if you want multiple attachments, or tap Submit Deposit Request now.`,
      ].join('\n'),
      [
        [
          {
            text: `✅ Submit Deposit Request (${count} screenshot${count > 1 ? 's' : ''})`,
            callback_data: 'submit:now',
          },
        ],
        [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
      ]
    );
  } else {
    await sendMessage(
      token,
      session.chatId,
      [
        `📸 Send your payment receipt screenshot(s) now (as a Photo or Image file).`,
        `You can send 1 or multiple screenshots, or tap the button below to generate a demo CBEBirr receipt.`,
      ].join('\n'),
      [
        [{ text: '🧾 Submit with Generated CBEBirr Receipt', callback_data: 'submit:now' }],
        [{ text: '❌ Cancel', callback_data: 'cmd:cancel' }],
      ]
    );
  }
}

async function finalizeAndSubmit(token: string, session: WizardSession) {
  const created = await createTestRequest({
    type: session.type,
    amount: session.amount || 200,
    fullName: session.fullName || 'Miko Mikiyas M',
    userPhone: session.userPhone || '0989752989',
    userId: session.userId,
    bankId: session.bankId,
    provider: session.provider,
    userComment: session.userComment || `Submitted via Telegram bot`,
    processingMinutes: 0,
    storedReceiptRefs: session.uploadedRefs,
  });

  await deleteTelegramSession(session.chatId);

  const pageLabel =
    created.type === 'deposit' ? 'Pending Deposit Requests' : 'Pending Withdrawal Requests';

  await sendMessage(
    token,
    session.chatId,
    [
      `✅ ${created.type === 'deposit' ? 'Deposit' : 'Withdrawal'} Request Saved to Supabase!`,
      '',
      `• Transaction ID: ${created.transactionId}`,
      `• User ID: ${created.userId}`,
      `• Amount: ${created.amount} ${created.currency}`,
      `• Name: ${created.fullName}`,
      `• Phone: ${created.userPhone}`,
      `• Bank: ${created.bankName}`,
      `• Screenshots: ${created.receipts.length}`,
      '',
      `Open "${pageLabel}" on the website and refresh or click APPLY to see it.`,
    ].join('\n'),
    [
      [
        { text: '📥 Another Deposit', callback_data: 'start:deposit' },
        { text: '📤 Another Withdrawal', callback_data: 'start:withdrawal' },
      ],
      [{ text: '📊 Queue Status', callback_data: 'cmd:status' }],
    ]
  );
}

async function sendQueueStatus(token: string, chatId: number) {
  const s = await getDashboardSummary();
  await sendMessage(
    token,
    chatId,
    [
      '📊 Live Queue Status (Supabase)',
      '',
      `• Pending Deposits: ${s.pendingDepositsCount} (${s.pendingDepositsAmount} ETB)`,
      `• Total Deposits: ${s.depositRequestsTotal}`,
      `• Pending Withdrawals: ${s.pendingWithdrawalsCount} (${s.pendingWithdrawalsAmount} ETB)`,
      `• Total Withdrawals: ${s.withdrawalRequestsTotal}`,
      `• Active Banks: ${s.banksCount}`,
    ].join('\n'),
    [
      [
        { text: '📥 New Deposit', callback_data: 'start:deposit' },
        { text: '📤 New Withdrawal', callback_data: 'start:withdrawal' },
      ],
    ]
  );
}

function parseCaptionShortcuts(caption: string, session: WizardSession) {
  const nums = caption.match(/\b\d+(?:\.\d+)?\b/g) || [];
  for (const n of nums) {
    if (/^09\d{8}$/.test(n)) {
      session.userPhone = n;
    } else if (!session.amount && Number(n) > 0 && Number(n) <= 10000000) {
      session.amount = Number(n);
    }
  }
  const textOnly = caption
    .replace(/\b09\d{8}\b/g, '')
    .replace(/\b\d+(?:\.\d+)?\b/g, '')
    .trim();
  if (textOnly.length >= 3 && textOnly.length <= 60) {
    session.fullName = textOnly;
  }
}

async function handleMessage(token: string, msg: TelegramMessage) {
  const chatId = msg.chat.id;
  await upsertTelegramChat(chatId, msg.from?.username, msg.from?.first_name).catch(() => {});
  const text = (msg.text || '').trim();

  if (text === '/start' || text === '/menu') {
    await sendWelcomeMenu(token, chatId);
    return;
  }
  if (text === '/otp') {
    await sendOtpSettingsMessage(token, chatId);
    return;
  }
  if (text === '/help') {
    await sendMessage(
      token,
      chatId,
      [
        'Commands:',
        '/new or /deposit — Start a new Deposit request',
        '/withdraw — Start a new Withdrawal request',
        '/otp — Check or toggle login OTP delivery to this chat',
        '/status — Check pending deposit & withdrawal counts',
        '/cancel — Cancel current request wizard',
        '',
        'Shortcut: Send any payment receipt screenshot photo directly to attach it and start the guided questions.',
      ].join('\n')
    );
    return;
  }
  if (text === '/cancel') {
    await deleteTelegramSession(chatId);
    await sendMessage(token, chatId, 'Cancelled. Send /start anytime to create a new request.');
    return;
  }
  if (text === '/status') {
    await sendQueueStatus(token, chatId);
    return;
  }
  if (text === '/new' || text === '/deposit') {
    const s = await startSession(chatId, 'deposit');
    await askAmount(token, s);
    return;
  }
  if (text === '/withdraw' || text === '/withdrawal') {
    const s = await startSession(chatId, 'withdrawal');
    await askAmount(token, s);
    return;
  }

  let incomingRef: StoredReceiptReference | null = null;
  if (msg.photo && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    try {
      incomingRef = await downloadAndPersistTelegramFile(
        token,
        largest.file_id,
        'receipt.jpg',
        'image/jpeg'
      );
    } catch (err) {
      await sendMessage(
        token,
        chatId,
        `Could not download screenshot: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
      return;
    }
  } else if (msg.document) {
    const mime = msg.document.mime_type || '';
    if (!['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(mime)) {
      await sendMessage(token, chatId, 'Please send the receipt as a Photo or a PNG/JPG/WEBP image file.');
      return;
    }
    try {
      incomingRef = await downloadAndPersistTelegramFile(
        token,
        msg.document.file_id,
        msg.document.file_name || 'receipt.png',
        mime
      );
    } catch (err) {
      await sendMessage(
        token,
        chatId,
        `Could not download image document: ${err instanceof Error ? err.message : 'Unknown error'}`
      );
      return;
    }
  }

  if (incomingRef) {
    let session = await getTelegramSession<WizardSession>(chatId);
    if (!session) {
      session = await startSession(chatId, 'deposit');
      session.uploadedRefs.push(incomingRef);
      if (msg.caption) {
        parseCaptionShortcuts(msg.caption, session);
      }
      await persistSession(session);

      if (!session.amount) {
        await sendMessage(
          token,
          chatId,
          `📸 Screenshot saved to Supabase! Let's fill in the request details so it displays accurately on the portal.`
        );
        await askAmount(token, session);
      } else if (!session.fullName) {
        await askFullName(token, session);
      } else if (!session.userPhone) {
        await askPhone(token, session);
      } else {
        await askScreenshots(token, session);
      }
      return;
    }

    session.uploadedRefs.push(incomingRef);
    await persistSession(session);
    if (session.step === 'screenshots') {
      await askScreenshots(token, session);
    } else {
      await sendMessage(
        token,
        chatId,
        `📸 Screenshot #${session.uploadedRefs.length} saved! Please finish the current question above.`
      );
    }
    return;
  }

  const session = await getTelegramSession<WizardSession>(chatId);
  if (!session) {
    await sendWelcomeMenu(token, chatId);
    return;
  }

  if (session.step === 'amount') {
    const parsed = Number(text.replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 10000000) {
      await sendMessage(token, chatId, 'Please enter a valid positive number for the amount in ETB (e.g. 200).');
      return;
    }
    session.amount = parsed;
    await askFullName(token, session);
    return;
  }

  if (session.step === 'full_name') {
    if (text.length < 2 || text.length > 80) {
      await sendMessage(token, chatId, 'Please enter a customer name between 2 and 80 characters.');
      return;
    }
    session.fullName = text;
    await askPhone(token, session);
    return;
  }

  if (session.step === 'phone') {
    const cleaned = text.replace(/\s+/g, '');
    if (cleaned.length < 7 || cleaned.length > 20) {
      await sendMessage(token, chatId, 'Please enter a valid phone number (e.g. 0989752989).');
      return;
    }
    session.userPhone = cleaned;
    await askBank(token, session);
    return;
  }

  if (session.step === 'note') {
    if (/^\d{6,14}$/.test(text)) {
      session.userId = text;
    } else if (text.length > 0) {
      session.userComment = text.slice(0, 140);
    }
    await askScreenshots(token, session);
    return;
  }

  if (session.step === 'screenshots') {
    await askScreenshots(token, session);
  }
}

async function handleCallbackQuery(token: string, cq: TelegramCallbackQuery) {
  const chatId = cq.message?.chat.id || cq.from.id;
  await upsertTelegramChat(chatId, cq.from?.username, cq.from?.first_name).catch(() => {});
  const data = cq.data || '';
  await answerCallback(token, cq.id);

  if (data === 'cmd:cancel') {
    await deleteTelegramSession(chatId);
    await sendMessage(token, chatId, 'Request cancelled. Send /start to begin again.');
    return;
  }
  if (data === 'cmd:status') {
    await sendQueueStatus(token, chatId);
    return;
  }
  if (data === 'cmd:otp_toggle') {
    const current = await isTelegramChatOtpEnabled(chatId).catch(() => true);
    await setTelegramChatOtpEnabled(chatId, !current);
    await sendOtpSettingsMessage(token, chatId);
    return;
  }
  if (data === 'cmd:menu' || data === 'cmd:help') {
    await sendWelcomeMenu(token, chatId);
    return;
  }
  if (data === 'start:deposit') {
    const s = await startSession(chatId, 'deposit');
    await askAmount(token, s);
    return;
  }
  if (data === 'start:withdrawal') {
    const s = await startSession(chatId, 'withdrawal');
    await askAmount(token, s);
    return;
  }

  const session = await getTelegramSession<WizardSession>(chatId);
  if (!session) {
    await sendWelcomeMenu(token, chatId);
    return;
  }

  if (data.startsWith('amt:')) {
    const val = Number(data.slice(4));
    if (Number.isFinite(val) && val > 0) {
      session.amount = val;
      await askFullName(token, session);
    }
    return;
  }

  if (data.startsWith('name:')) {
    const picked = data.slice(5);
    session.fullName =
      picked === 'random'
        ? RANDOM_ETHIOPIAN_NAMES[Math.floor(Math.random() * RANDOM_ETHIOPIAN_NAMES.length)]
        : picked;
    await askPhone(token, session);
    return;
  }

  if (data.startsWith('phone:')) {
    const picked = data.slice(6);
    session.userPhone =
      picked === 'random'
        ? `09${Math.floor(10000000 + Math.random() * 89999999)}`
        : picked;
    await askBank(token, session);
    return;
  }

  if (data.startsWith('bank:')) {
    const bankId = data.slice(5);
    const banks = await getBanksList();
    const bank = banks.find((b) => b.id === bankId);
    if (bank) {
      session.bankId = bank.id;
      session.provider = bank.provider;
    }
    await askNoteOrUserId(token, session);
    return;
  }

  if (data === 'note:skip') {
    await askScreenshots(token, session);
    return;
  }

  if (data === 'submit:now') {
    await finalizeAndSubmit(token, session);
  }
}

function isTelegramPollingEnabled(): boolean {
  const raw = (process.env.TELEGRAM_BOT_ENABLED ?? process.env.TELEGRAM_POLLING_ENABLED ?? 'true')
    .trim()
    .toLowerCase();
  return !['false', '0', 'off', 'no'].includes(raw);
}

export function startTelegramBot(): void {
  if (!isTelegramPollingEnabled()) {
    botStatus = {
      enabled: false,
      running: false,
      botUsername: null,
      lastError: null,
    };
    console.info('[Telegram Bot] Polling disabled (TELEGRAM_BOT_ENABLED=false).');
    return;
  }

  const token = getBotToken();
  if (!token) {
    botStatus = {
      enabled: false,
      running: false,
      botUsername: null,
      lastError: null,
    };
    console.info('[Telegram Bot] Not started (TELEGRAM_BOT_TOKEN / BOT_TOKEN not set).');
    return;
  }

  botStatus.enabled = true;
  let offset = 0;
  let stopped = false;

  const loop = async () => {
    try {
      const me = await tgCall<{ username?: string }>(token, 'getMe', undefined, 10000);
      if (!me.ok) {
        botStatus = {
          enabled: true,
          running: false,
          botUsername: null,
          lastError: me.description || 'Failed to authenticate Telegram bot token.',
        };
        console.error('[Telegram Bot] getMe failed:', botStatus.lastError);
        return;
      }

      await tgCall(token, 'deleteWebhook', { drop_pending_updates: false }, 10000).catch(() => {});

      await tgCall(
        token,
        'setMyCommands',
        {
          commands: [
            { command: 'start', description: 'Open Request & OTP menu' },
            { command: 'deposit', description: 'Send a new Deposit request' },
            { command: 'withdraw', description: 'Send a new Withdrawal request' },
            { command: 'otp', description: 'Check or toggle login OTP delivery' },
            { command: 'status', description: 'Check live pending counts' },
            { command: 'cancel', description: 'Cancel current request' },
          ],
        },
        10000
      ).catch(() => {});

      botStatus = {
        enabled: true,
        running: true,
        botUsername: me.result?.username || null,
        lastError: null,
      };
      console.info(`[Telegram Bot] Polling started for @${botStatus.botUsername || 'bot'}`);
    } catch (err) {
      botStatus.lastError = err instanceof Error ? err.message : 'Bot initialization failed.';
      console.error('[Telegram Bot] Initialization error:', botStatus.lastError);
      return;
    }

    while (!stopped) {
      try {
        await purgeExpiredTelegramSessions(Date.now() - 30 * 60 * 1000).catch(() => {});

        const res = await tgCall<TelegramUpdate[]>(
          token,
          'getUpdates',
          {
            offset,
            timeout: 25,
            allowed_updates: ['message', 'callback_query'],
          },
          35000
        );

        if (!res.ok) {
          botStatus.lastError = res.description || `Error ${res.error_code || ''}`;
          if (res.error_code === 409) {
            await new Promise((r) => setTimeout(r, 4000));
          } else {
            await new Promise((r) => setTimeout(r, 2000));
          }
          continue;
        }

        botStatus.lastError = null;
        botStatus.running = true;

        for (const update of res.result || []) {
          offset = Math.max(offset, update.update_id + 1);
          if (update.message) {
            await handleMessage(token, update.message).catch((e) => {
              console.error('[Telegram Bot] Message handling error:', e);
            });
          } else if (update.callback_query) {
            await handleCallbackQuery(token, update.callback_query).catch((e) => {
              console.error('[Telegram Bot] Callback handling error:', e);
            });
          }
        }
      } catch (err) {
        botStatus.lastError = err instanceof Error ? err.message : 'Polling interrupted';
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  };

  void loop();

  process.once('SIGTERM', () => {
    stopped = true;
  });
  process.once('SIGINT', () => {
    stopped = true;
  });
}
