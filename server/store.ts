import crypto from 'crypto';
import type {
  BankDetailField,
  BankRecord,
  BankTransferRequest,
  DashboardSummary,
  PaymentQueryAgentItem,
  PaymentQueryProcessingItem,
  ReceiptAttachment,
  RequestStatus,
} from '../src/types.ts';
import { getPool, initSchema } from './db.ts';

export interface AdminCredentialRecord {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

const DEFAULT_BOT_ADMIN: AdminCredentialRecord = {
  username: 'admin',
  salt: 'f812ff21d0813ef469016ae2077116d3',
  hash: '1075fc4533853898dd997d4b16551e45bb4ca0e7d1a513e05aeb91421c35001f1d523fdde0c3db75c6dbed0d7c533b6d9a23dfb2c1ee8a0dca1d5ff2e31a501b',
  createdAt: '2026-11-27T00:00:00.000Z',
};

const DEFAULT_AGENT_DETAILS: Record<string, string> = {
  ሲቢኢ_ብር_ሂሳብ_ቁጥር: '0958885555',
  የተቀባይ_ስም: 'Alpha tsegay',
};

const SARAHEL_AGENT_DETAILS: Record<string, string> = {
  AAA_TEL_NAME_NO: '0937501138',
  bank_id: '222141',
  name: 'Sarahel Tsegay',
};

const INITIAL_BANKS: BankRecord[] = [
  {
    id: '222141',
    bankName: 'CBEBirr',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    dateOfCreation: '2026-09-22 12:40:47',
    active: true,
    details: [
      { name: 'ሲቢኢ_ብር_ሂሳብ_ቁጥር', value: '0958885555' },
      { name: 'የተቀባይ_ስም', value: 'Alpha tsegay' },
    ],
  },
  {
    id: '222142',
    bankName: 'Telebirr',
    provider: 'KuluTsu Ethiopia Telebirr Wallet',
    dateOfCreation: '2026-10-04 09:15:22',
    active: true,
    details: [
      { name: 'AAA_TEL_NAME_NO', value: '0937501138' },
      { name: 'name', value: 'Sarahel Tsegay' },
    ],
  },
];

const INITIAL_DEPOSITS: BankTransferRequest[] = [
  {
    transactionId: '24928577197',
    type: 'deposit',
    amount: 45,
    currency: 'ETB',
    status: 'Pending',
    userId: '1538912579',
    fullName: 'Ayana Getachew',
    userPhone: '0952149188',
    userComment: 'CBEBirr deposit with 2 screenshots',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 19:08:33',
    dateOfChange: '2026-11-27 19:08:33',
    timeOfDeposit: '2026-11-27 19:07:00',
    processingMinutes: 0,
    receipts: [
      {
        id: 'rcpt-24928577197-1',
        kind: 'cbe_sms',
        title: 'CBEBirr SMS Notification',
        fileName: 'd46a0f1e15fafab1fe0a0d4e8a35eaa5.jpg',
        fileUrl: '/api/receipts/d46a0f1e15fafab1fe0a0d4e8a35eaa5.jpg',
        senderName: 'Ayana',
        recipientName: 'ALPHA TSEGAY',
        amount: 45,
        currency: 'ETB',
        bankTxnId: 'DKR41WTM6UE',
        timestampLabel: '27/11/26 19:07',
        balanceLabel: '3.00Br.',
        phoneNumber: '0952149188',
      },
      {
        id: 'rcpt-24928577197-2',
        kind: 'cbe_app',
        title: 'CBEBirr Mobile App Receipt',
        fileName: 'd1ba2086919048e2a415af996fd7ab12.jpg',
        fileUrl: '/api/receipts/d1ba2086919048e2a415af996fd7ab12.jpg',
        senderName: 'Ayana Getachew Taminu',
        recipientName: 'Alpha Tsegay Abrha',
        amount: 45,
        currency: 'ETB',
        bankTxnId: 'DKR41WTM6UE',
        timestampLabel: '27 Nov 2026 7:07 PM',
        phoneNumber: '0952149188',
        note: 'Send Money (1)',
      },
    ],
  },
  {
    transactionId: '24928276573',
    type: 'deposit',
    amount: 4000,
    currency: 'ETB',
    status: 'Pending',
    userId: '1890348817',
    fullName: 'Hilina Habtam',
    userPhone: '0983184639',
    userComment: '4000 ETB CBEBirr transfer',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 18:52:27',
    dateOfChange: '2026-11-27 18:52:27',
    timeOfDeposit: '2026-11-27 18:50:00',
    processingMinutes: 16,
    receipts: [
      {
        id: 'rcpt-24928276573-1',
        kind: 'cbe_app',
        title: 'CBEBirr Mobile App Receipt',
        fileName: '34fd057e1ba8ed51f46de70e1b5779e3.jpg',
        fileUrl: '/api/receipts/34fd057e1ba8ed51f46de70e1b5779e3.jpg',
        senderName: 'Melkamu Gaza Duwe',
        recipientName: 'Alpha Tsegay Abrha',
        amount: 4000,
        currency: 'ETB',
        bankTxnId: 'DKR01WTJ6NA',
        timestampLabel: '27 Nov 2026 6:50 PM',
        phoneNumber: '0983184639',
        note: 'Send Money (4000)',
      },
    ],
  },
  {
    transactionId: '24926806317',
    type: 'deposit',
    amount: 400,
    currency: 'ETB',
    status: 'Pending',
    userId: '1889289775',
    fullName: 'Miko Mikiyas M',
    userPhone: '0989876045',
    userComment: 'CBEBirr transfer',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 17:31:41',
    dateOfChange: '2026-11-27 17:31:41',
    timeOfDeposit: '2026-11-27 17:30:10',
    processingMinutes: 97,
    receipts: [
      {
        id: 'rcpt-24926806317-1',
        kind: 'cbe_app',
        title: 'CBEBirr Mobile App Receipt',
        fileName: '0be558c8d50e2729377b94c0f8910880.jpg',
        fileUrl: '/api/receipts/0be558c8d50e2729377b94c0f8910880.jpg',
        senderName: 'William Kiros Redahegn',
        recipientName: 'Alpha Tsegay Abrha',
        amount: 400,
        currency: 'ETB',
        bankTxnId: 'DKR01WQYFLG',
        timestampLabel: '27 Nov 2026 5:30 PM',
        phoneNumber: '0989876045',
        note: 'Send Money (400)',
      },
    ],
  },
  {
    transactionId: '24926589159',
    type: 'deposit',
    amount: 50,
    currency: 'ETB',
    status: 'Pending',
    userId: '1621304799',
    fullName: 'Menshu Ebrahim Sultan',
    userPhone: '0976681621',
    userComment: 'Amharic SMS confirmation',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 17:19:14',
    dateOfChange: '2026-11-27 17:19:14',
    timeOfDeposit: '2026-11-27 17:17:00',
    processingMinutes: 109,
    receipts: [
      {
        id: 'rcpt-24926589159-1',
        kind: 'amharic_sms',
        title: 'Amharic CBEBirr SMS Receipt',
        fileName: '3952f615fa0fc23478751724d2461195.jpg',
        fileUrl: '/api/receipts/3952f615fa0fc23478751724d2461195.jpg',
        senderName: 'Menshu Ebrahim Sultan',
        recipientName: 'Alpha tsegay',
        amount: 50,
        currency: 'ETB',
        bankTxnId: 'DKR21WSY3HM',
        timestampLabel: '27/11/26 17:17',
        balanceLabel: '0.97Br.',
        phoneNumber: '0976681621',
      },
    ],
  },
  {
    transactionId: '24921571471',
    type: 'deposit',
    amount: 200,
    currency: 'ETB',
    status: 'OK',
    userId: '882920389',
    fullName: 'Hailaymana Girma Kassa',
    userPhone: '0913847261',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 21:58:02',
    dateOfChange: '2026-11-27 21:58:40',
    timeOfDeposit: '2026-11-27 21:57:30',
    processingMinutes: 0,
    admin: 'admin',
    receipts: [
      {
        id: 'rcpt-24921571471-1',
        kind: 'cbe_app',
        title: 'CBEBirr Mobile App Receipt',
        fileName: '5e1a01bfff860fcbdddf925b5562ad1f.png',
        fileUrl: '/api/receipts/5e1a01bfff860fcbdddf925b5562ad1f.png',
        senderName: 'Hailaymana Girma Kassa',
        recipientName: 'Alpha tsegay',
        amount: 200,
        currency: 'ETB',
        bankTxnId: 'DKR11WQA8LP',
        timestampLabel: '27 Nov 2026 9:57 PM',
        note: 'Send Money (200)',
      },
    ],
  },
  {
    transactionId: '24921131355',
    type: 'deposit',
    amount: 200,
    currency: 'ETB',
    status: 'Rejected',
    userId: '1603662165',
    fullName: 'Behaymenen Alemu',
    userPhone: '0933817263',
    adminComment: 'BankTransferComment: Incomplete transaction',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 21:35:05',
    dateOfChange: '2026-11-27 21:37:20',
    timeOfDeposit: '2026-11-27 21:34:40',
    processingMinutes: 2,
    admin: 'admin',
    receipts: [],
  },
  {
    transactionId: '24921080587',
    type: 'deposit',
    amount: 1000,
    currency: 'ETB',
    status: 'Rejected',
    userId: '1497576311',
    fullName: 'Ammarhs Mohammed',
    userPhone: '0911728391',
    adminComment: 'BankTransferComment: False receipt',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 21:17:40',
    dateOfChange: '2026-11-27 22:55:12',
    timeOfDeposit: '2026-11-27 21:17:00',
    processingMinutes: 98,
    admin: 'admin',
    receipts: [],
  },
];

const INITIAL_WITHDRAWALS: BankTransferRequest[] = [
  {
    transactionId: '5584548651',
    type: 'withdrawal',
    amount: 1000,
    currency: 'ETB',
    status: 'Pending',
    userId: '1502224079',
    fullName: 'Ayza Eyasu Eyasu',
    userPhone: '0912865764',
    userComment: 'Eyasu Ayza Ayele',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: '2026-11-26 12:33:25',
    dateOfChange: '2026-11-26 12:33:25',
    timeOfDeposit: '2026-11-26 12:33:25',
    processingMinutes: 0,
    receipts: [],
  },
  {
    transactionId: '34921750091',
    type: 'withdrawal',
    amount: 850,
    currency: 'ETB',
    status: 'OK',
    userId: '988078671',
    fullName: 'Hildanu Girmay',
    userPhone: '0944182736',
    userComment: 'Hildanu Girmay',
    provider: 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: '222141',
    bankName: 'CBEbirr #222141',
    country: 'Ethiopia',
    official: 'Sarahel Tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: { ...SARAHEL_AGENT_DETAILS },
    dateOfCreation: '2026-11-27 18:15:30',
    dateOfChange: '2026-11-27 18:18:12',
    timeOfDeposit: '2026-11-27 18:15:30',
    processingMinutes: 3,
    admin: 'admin',
    receipts: [],
  },
];

const INITIAL_PROCESSING_QUERIES: PaymentQueryProcessingItem[] = [
  {
    id: 'pq-101',
    transactionId: '24926589159',
    userId: '1621304799',
    queryType: 'Deposit',
    subagent: 'Alpha Tsegay',
    country: 'Ethiopia',
    amount: 50,
    currency: 'ETB',
    status: 'New',
    comment: 'Customer provided CBEBirr SMS Txn DKR21WSY3HM, awaiting balance verification',
    agentFiles: ['agent_ledger_2711.png'],
    supportFiles: [],
    userFiles: ['3952f615fa0fc23478751724d2461195.jpg'],
    dateOfCreation: '2026-11-27 19:22:14',
    timeOfDeposit: '2026-11-27 17:17:00',
    timeOfWithdraw: '-',
    dateOfChange: '2026-11-27 19:22:14',
    validNumber: '0976681621',
    uniqueTransferNumber: 'DKR21WSY3HM',
    querySubtype: 'Deposit not credited',
    additionalParameters: 'CBEbirr #222141',
  },
];

const INITIAL_AGENT_QUERIES: PaymentQueryAgentItem[] = [
  {
    id: 'aq-201',
    withdrawDeposit: 'Deposit',
    dateOfCreation: '2026-11-27 20:12:44',
    resolutionStatus: 'Open',
    transactionId: '24926806317',
    amount: 400,
    currency: 'ETB',
    subagentId: '222141',
    subagent: 'Alpha Tsegay',
    status: 'Checking',
    agentWallet: '0958885555',
    agentFiles: ['statement_27nov.pdf'],
    supportFiles: ['ticket_note.txt'],
    userFiles: ['0be558c8d50e2729377b94c0f8910880.jpg'],
    timeOfDeposit: '2026-11-27 17:30:10',
    walletNumber: '0989876045',
    uniqueTransferNumber: 'DKR01WQYFLG',
    comment: 'Verify sender name William Kiros Redahegn vs user profile',
    autogeneratedRequest: false,
    querySubtype: 'Third-party sender mismatch',
    responseToCustomer: '',
    accountHolderName: 'William Kiros Redahegn',
    playersTicketId: 'TKT-99812',
    processingTime: '1 hour, 37 min',
    country: 'Ethiopia',
  },
];

function mapTransferRow(row: Record<string, unknown>): BankTransferRequest {
  return {
    transactionId: String(row.transaction_id),
    type: row.type === 'withdrawal' ? 'withdrawal' : 'deposit',
    amount: Number(row.amount),
    currency: String(row.currency || 'ETB'),
    status: row.status as RequestStatus,
    userId: String(row.user_id),
    fullName: String(row.full_name),
    userPhone: String(row.user_phone),
    userComment: row.user_comment ? String(row.user_comment) : undefined,
    adminComment: row.admin_comment ? String(row.admin_comment) : undefined,
    provider: String(row.provider),
    bankId: String(row.bank_id),
    bankName: String(row.bank_name),
    country: String(row.country || 'Ethiopia'),
    official: String(row.official),
    partner: String(row.partner || 'Melbet ET'),
    agentPaymentDetails: (row.agent_payment_details as Record<string, string>) || {},
    dateOfCreation: String(row.date_of_creation),
    dateOfChange: String(row.date_of_change),
    timeOfDeposit: String(row.time_of_deposit),
    processingMinutes: Number(row.processing_minutes || 0),
    createdAtMs: row.created_at_ms != null ? Number(row.created_at_ms) : undefined,
    admin: row.admin ? String(row.admin) : undefined,
    receipts: Array.isArray(row.receipts) ? (row.receipts as ReceiptAttachment[]) : [],
  };
}

function mapBankRow(row: Record<string, unknown>): BankRecord {
  return {
    id: String(row.id),
    bankName: String(row.bank_name),
    provider: String(row.provider),
    dateOfCreation: String(row.date_of_creation),
    active: Boolean(row.active),
    details: Array.isArray(row.details) ? (row.details as BankDetailField[]) : [],
  };
}

function mapProcessingQueryRow(row: Record<string, unknown>): PaymentQueryProcessingItem {
  return {
    id: String(row.id),
    transactionId: String(row.transaction_id),
    userId: String(row.user_id),
    queryType: row.query_type === 'Withdrawal' ? 'Withdrawal' : 'Deposit',
    subagent: String(row.subagent),
    country: String(row.country),
    amount: Number(row.amount),
    currency: String(row.currency),
    status: row.status as PaymentQueryProcessingItem['status'],
    comment: String(row.comment),
    agentFiles: Array.isArray(row.agent_files) ? (row.agent_files as string[]) : [],
    supportFiles: Array.isArray(row.support_files) ? (row.support_files as string[]) : [],
    userFiles: Array.isArray(row.user_files) ? (row.user_files as string[]) : [],
    dateOfCreation: String(row.date_of_creation),
    timeOfDeposit: String(row.time_of_deposit),
    timeOfWithdraw: String(row.time_of_withdraw),
    dateOfChange: String(row.date_of_change),
    validNumber: String(row.valid_number),
    uniqueTransferNumber: String(row.unique_transfer_number),
    querySubtype: String(row.query_subtype),
    additionalParameters: String(row.additional_parameters),
  };
}

function mapAgentQueryRow(row: Record<string, unknown>): PaymentQueryAgentItem {
  return {
    id: String(row.id),
    withdrawDeposit: row.withdraw_deposit === 'Withdrawal' ? 'Withdrawal' : 'Deposit',
    dateOfCreation: String(row.date_of_creation),
    resolutionStatus: row.resolution_status as PaymentQueryAgentItem['resolutionStatus'],
    transactionId: String(row.transaction_id),
    amount: Number(row.amount),
    currency: String(row.currency),
    subagentId: String(row.subagent_id),
    subagent: String(row.subagent),
    status: row.status as PaymentQueryAgentItem['status'],
    agentWallet: String(row.agent_wallet),
    agentFiles: Array.isArray(row.agent_files) ? (row.agent_files as string[]) : [],
    supportFiles: Array.isArray(row.support_files) ? (row.support_files as string[]) : [],
    userFiles: Array.isArray(row.user_files) ? (row.user_files as string[]) : [],
    timeOfDeposit: String(row.time_of_deposit),
    walletNumber: String(row.wallet_number),
    uniqueTransferNumber: String(row.unique_transfer_number),
    comment: String(row.comment),
    autogeneratedRequest: Boolean(row.autogenerated_request),
    querySubtype: String(row.query_subtype),
    responseToCustomer: String(row.response_to_customer),
    accountHolderName: String(row.account_holder_name),
    playersTicketId: String(row.players_ticket_id),
    processingTime: String(row.processing_time),
    country: String(row.country),
  };
}

export async function initStore(): Promise<void> {
  await initSchema();
  const pool = getPool();

  // Seed default admin credential if none exists
  await pool.query(
    `INSERT INTO admin_credentials (username, salt, hash, created_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (username) DO NOTHING`,
    [DEFAULT_BOT_ADMIN.username, DEFAULT_BOT_ADMIN.salt, DEFAULT_BOT_ADMIN.hash, DEFAULT_BOT_ADMIN.createdAt]
  );

  // Seed banks if empty
  const banksCountRes = await pool.query<{ cnt: string }>('SELECT COUNT(*)::text AS cnt FROM banks');
  if (Number(banksCountRes.rows[0]?.cnt || 0) === 0) {
    for (const b of INITIAL_BANKS) {
      await pool.query(
        `INSERT INTO banks (id, bank_name, provider, date_of_creation, active, details)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)
         ON CONFLICT (id) DO NOTHING`,
        [b.id, b.bankName, b.provider, b.dateOfCreation, b.active, JSON.stringify(b.details)]
      );
    }
  }

  // Seed initial deposit & withdrawal requests if table is empty
  const reqCountRes = await pool.query<{ cnt: string }>(
    'SELECT COUNT(*)::text AS cnt FROM transfer_requests'
  );
  if (Number(reqCountRes.rows[0]?.cnt || 0) === 0) {
    for (const r of [...INITIAL_DEPOSITS, ...INITIAL_WITHDRAWALS]) {
      await insertTransferRequest(r);
    }
  }

  // Seed processing queries if empty
  const pqCountRes = await pool.query<{ cnt: string }>(
    'SELECT COUNT(*)::text AS cnt FROM payment_queries_processing'
  );
  if (Number(pqCountRes.rows[0]?.cnt || 0) === 0) {
    for (const q of INITIAL_PROCESSING_QUERIES) {
      await pool.query(
        `INSERT INTO payment_queries_processing (
          id, transaction_id, user_id, query_type, subagent, country, amount, currency,
          status, comment, agent_files, support_files, user_files, date_of_creation,
          time_of_deposit, time_of_withdraw, date_of_change, valid_number,
          unique_transfer_number, query_subtype, additional_parameters
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14,$15,$16,$17,$18,$19,$20,$21)
        ON CONFLICT (id) DO NOTHING`,
        [
          q.id,
          q.transactionId,
          q.userId,
          q.queryType,
          q.subagent,
          q.country,
          q.amount,
          q.currency,
          q.status,
          q.comment,
          JSON.stringify(q.agentFiles),
          JSON.stringify(q.supportFiles),
          JSON.stringify(q.userFiles),
          q.dateOfCreation,
          q.timeOfDeposit,
          q.timeOfWithdraw,
          q.dateOfChange,
          q.validNumber,
          q.uniqueTransferNumber,
          q.querySubtype,
          q.additionalParameters,
        ]
      );
    }
  }

  // Seed agent queries if empty
  const aqCountRes = await pool.query<{ cnt: string }>(
    'SELECT COUNT(*)::text AS cnt FROM payment_queries_agent'
  );
  if (Number(aqCountRes.rows[0]?.cnt || 0) === 0) {
    for (const q of INITIAL_AGENT_QUERIES) {
      await pool.query(
        `INSERT INTO payment_queries_agent (
          id, withdraw_deposit, date_of_creation, resolution_status, transaction_id, amount,
          currency, subagent_id, subagent, status, agent_wallet, agent_files, support_files,
          user_files, time_of_deposit, wallet_number, unique_transfer_number, comment,
          autogenerated_request, query_subtype, response_to_customer, account_holder_name,
          players_ticket_id, processing_time, country
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13::jsonb,$14::jsonb,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25)
        ON CONFLICT (id) DO NOTHING`,
        [
          q.id,
          q.withdrawDeposit,
          q.dateOfCreation,
          q.resolutionStatus,
          q.transactionId,
          q.amount,
          q.currency,
          q.subagentId,
          q.subagent,
          q.status,
          q.agentWallet,
          JSON.stringify(q.agentFiles),
          JSON.stringify(q.supportFiles),
          JSON.stringify(q.userFiles),
          q.timeOfDeposit,
          q.walletNumber,
          q.uniqueTransferNumber,
          q.comment,
          q.autogeneratedRequest,
          q.querySubtype,
          q.responseToCustomer,
          q.accountHolderName,
          q.playersTicketId,
          q.processingTime,
          q.country,
        ]
      );
    }
  }
}

async function insertTransferRequest(r: BankTransferRequest): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO transfer_requests (
      transaction_id, type, amount, currency, status, user_id, full_name, user_phone,
      user_comment, admin_comment, provider, bank_id, bank_name, country, official, partner,
      agent_payment_details, date_of_creation, date_of_change, time_of_deposit,
      processing_minutes, created_at_ms, admin, receipts
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::jsonb,$18,$19,$20,$21,$22,$23,$24::jsonb
    ) ON CONFLICT (transaction_id) DO NOTHING`,
    [
      r.transactionId,
      r.type,
      r.amount,
      r.currency,
      r.status,
      r.userId,
      r.fullName,
      r.userPhone,
      r.userComment ?? null,
      r.adminComment ?? null,
      r.provider,
      r.bankId,
      r.bankName,
      r.country,
      r.official,
      r.partner,
      JSON.stringify(r.agentPaymentDetails),
      r.dateOfCreation,
      r.dateOfChange,
      r.timeOfDeposit,
      r.processingMinutes,
      r.createdAtMs ?? null,
      r.admin ?? null,
      JSON.stringify(r.receipts),
    ]
  );
}

export async function getAdminCredentialByUsername(
  username: string
): Promise<AdminCredentialRecord | null> {
  const pool = getPool();
  const res = await pool.query(
    'SELECT username, salt, hash, created_at FROM admin_credentials WHERE username = $1 LIMIT 1',
    [username]
  );
  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  return {
    username: String(row.username),
    salt: String(row.salt),
    hash: String(row.hash),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function getFirstAdminUsername(): Promise<string> {
  const pool = getPool();
  const res = await pool.query('SELECT username FROM admin_credentials ORDER BY created_at ASC LIMIT 1');
  return res.rows[0]?.username ? String(res.rows[0].username) : 'admin';
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const pool = getPool();
  const [reqStats, bankStats, pqStats, aqStats] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE type = 'deposit')::int AS deposits_total,
        COUNT(*) FILTER (WHERE type = 'deposit' AND status = 'Pending')::int AS pending_deposits_count,
        COALESCE(SUM(amount) FILTER (WHERE type = 'deposit' AND status = 'Pending'), 0)::float AS pending_deposits_amount,
        COUNT(*) FILTER (WHERE type = 'withdrawal')::int AS withdrawals_total,
        COUNT(*) FILTER (WHERE type = 'withdrawal' AND status = 'Pending')::int AS pending_withdrawals_count,
        COALESCE(SUM(amount) FILTER (WHERE type = 'withdrawal' AND status = 'Pending'), 0)::float AS pending_withdrawals_amount
      FROM transfer_requests
    `),
    pool.query('SELECT COUNT(*)::int AS cnt FROM banks'),
    pool.query('SELECT COUNT(*)::int AS cnt FROM payment_queries_processing'),
    pool.query('SELECT COUNT(*)::int AS cnt FROM payment_queries_agent'),
  ]);

  const r = reqStats.rows[0];
  return {
    depositRequestsTotal: Number(r?.deposits_total || 0),
    pendingDepositsCount: Number(r?.pending_deposits_count || 0),
    pendingDepositsAmount: Number(r?.pending_deposits_amount || 0),
    banksCount: Number(bankStats.rows[0]?.cnt || 0),
    withdrawalRequestsTotal: Number(r?.withdrawals_total || 0),
    pendingWithdrawalsCount: Number(r?.pending_withdrawals_count || 0),
    pendingWithdrawalsAmount: Number(r?.pending_withdrawals_amount || 0),
    processingQueriesCount: Number(pqStats.rows[0]?.cnt || 0),
    agentQueriesCount: Number(aqStats.rows[0]?.cnt || 0),
  };
}

export function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function withLiveProcessingTime(items: BankTransferRequest[]): BankTransferRequest[] {
  const now = Date.now();
  return items.map((item) => {
    if (item.status !== 'Pending' || !item.createdAtMs) return item;
    const elapsed = Math.max(0, Math.floor((now - item.createdAtMs) / 60000));
    return {
      ...item,
      processingMinutes: Math.max(item.processingMinutes, elapsed),
    };
  });
}

export async function listTransferRequests(type: 'deposit' | 'withdrawal'): Promise<BankTransferRequest[]> {
  const pool = getPool();
  const res = await pool.query(
    `SELECT * FROM transfer_requests
     WHERE type = $1
     ORDER BY inserted_at DESC, date_of_creation DESC`,
    [type]
  );
  return withLiveProcessingTime(res.rows.map(mapTransferRow));
}

export async function getTransferRequestById(
  type: 'deposit' | 'withdrawal',
  transactionId: string
): Promise<BankTransferRequest | null> {
  const pool = getPool();
  const res = await pool.query(
    `SELECT * FROM transfer_requests
     WHERE transaction_id = $1 AND type = $2
     LIMIT 1`,
    [transactionId, type]
  );
  if (res.rows.length === 0) return null;
  return withLiveProcessingTime([mapTransferRow(res.rows[0])])[0];
}

export async function updateTransferRequestStatus(
  type: 'deposit' | 'withdrawal',
  transactionId: string,
  status: RequestStatus,
  adminUsername: string,
  comment?: string,
  updatedAmount?: number
): Promise<{
  ok: boolean;
  statusCode?: number;
  error?: string;
  item?: BankTransferRequest;
}> {
  const existing = await getTransferRequestById(type, transactionId);
  if (!existing) {
    return {
      ok: false,
      statusCode: 404,
      error: `${type === 'withdrawal' ? 'Withdrawal' : 'Deposit'} request not found.`,
    };
  }

  if (existing.status !== 'Pending') {
    return {
      ok: false,
      statusCode: 400,
      error: 'Only pending orders can be confirmed or rejected.',
    };
  }

  if (status === 'Rejected' && existing.processingMinutes <= 120) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Order cannot be rejected yet. Processing time must be more than 2 hours.',
    };
  }

  let nextAmount = existing.amount;
  if (status === 'OK' && updatedAmount !== undefined) {
    if (!Number.isFinite(updatedAmount) || updatedAmount <= 0 || updatedAmount > 10000000) {
      return {
        ok: false,
        statusCode: 400,
        error: 'Amount must be a positive number.',
      };
    }
    nextAmount = Number(updatedAmount);
  }

  const pool = getPool();
  const cleanComment =
    comment && comment.trim()
      ? comment.trim().startsWith('BankTransferComment:')
        ? comment.trim()
        : `BankTransferComment: ${comment.trim()}`
      : null;

  const res = await pool.query(
    `UPDATE transfer_requests
     SET status = $1,
         amount = $2,
         date_of_change = $3,
         admin = $4,
         admin_comment = COALESCE($5, admin_comment),
         processing_minutes = $6
     WHERE transaction_id = $7 AND type = $8
     RETURNING *`,
    [
      status,
      nextAmount,
      formatNow(),
      adminUsername,
      cleanComment,
      existing.processingMinutes,
      transactionId,
      type,
    ]
  );
  if (res.rows.length === 0) {
    return {
      ok: false,
      statusCode: 404,
      error: `${type === 'withdrawal' ? 'Withdrawal' : 'Deposit'} request not found.`,
    };
  }
  return { ok: true, item: mapTransferRow(res.rows[0]) };
}

export async function saveUploadedReceiptFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<{ fileName: string; fileUrl: string }> {
  const pool = getPool();
  const extFromMime =
    mimeType === 'image/png'
      ? '.png'
      : mimeType === 'image/webp'
      ? '.webp'
      : '.jpg';
  const safeExt = originalName.toLowerCase().endsWith('.png')
    ? '.png'
    : originalName.toLowerCase().endsWith('.webp')
    ? '.webp'
    : extFromMime;

  const hash = crypto.createHash('md5').update(buffer).update(String(Date.now())).digest('hex');
  const fileName = `${hash}${safeExt}`;
  const cleanMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(mimeType)
    ? mimeType
    : 'image/png';

  await pool.query(
    `INSERT INTO receipt_files (file_name, mime_type, data)
     VALUES ($1, $2, $3)
     ON CONFLICT (file_name) DO UPDATE SET mime_type = EXCLUDED.mime_type, data = EXCLUDED.data`,
    [fileName, cleanMime, buffer]
  );

  return {
    fileName,
    fileUrl: `/api/receipts/${fileName}`,
  };
}

export async function getUploadedReceiptFile(
  fileName: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const pool = getPool();
  const res = await pool.query<{ data: Buffer; mime_type: string }>(
    'SELECT data, mime_type FROM receipt_files WHERE file_name = $1 LIMIT 1',
    [fileName]
  );
  if (res.rows.length === 0) return null;
  return {
    buffer: res.rows[0].data,
    mimeType: res.rows[0].mime_type,
  };
}

export interface StoredReceiptReference {
  fileName: string;
  fileUrl: string;
  mimeType: string;
}

export interface SubmitTestRequestInput {
  type: 'deposit' | 'withdrawal';
  amount: number;
  fullName: string;
  userId?: string;
  userPhone: string;
  bankId?: string;
  provider?: string;
  processingMinutes?: number;
  userComment?: string;
  uploadedFiles?: { buffer: Buffer; originalName: string; mimeType: string }[];
  storedReceiptRefs?: StoredReceiptReference[];
}

export async function createTestRequest(input: SubmitTestRequestInput): Promise<BankTransferRequest> {
  const banks = await listBanks();
  const bank = banks.find((b) => b.id === input.bankId) || banks[0];
  const detailMap: Record<string, string> = {};
  if (bank) {
    for (const d of bank.details) {
      detailMap[d.name] = d.value;
    }
  }

  const txnPrefix = input.type === 'withdrawal' ? 5584500000 : 24929000000;
  const transactionId = String(txnPrefix + Math.floor(Math.random() * 900000));
  const userId = input.userId?.trim() || String(1496100000 + Math.floor(Math.random() * 9000000));
  const nowStr = formatNow();
  const bankCode = `DKR${Math.floor(10 + Math.random() * 89)}W${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

  const receipts: ReceiptAttachment[] = [];

  if (input.storedReceiptRefs && input.storedReceiptRefs.length > 0) {
    input.storedReceiptRefs.forEach((ref, idx) => {
      receipts.push({
        id: `rcpt-${transactionId}-${idx + 1}`,
        kind: 'uploaded_image',
        title: `Uploaded Receipt #${idx + 1}`,
        fileName: ref.fileName,
        fileUrl: ref.fileUrl,
        senderName: input.fullName,
        recipientName: detailMap.የተቀባይ_ስም || detailMap.name || 'Alpha tsegay',
        amount: input.amount,
        currency: 'ETB',
        bankTxnId: bankCode,
        timestampLabel: nowStr,
        phoneNumber: input.userPhone,
      });
    });
  }

  if (input.uploadedFiles && input.uploadedFiles.length > 0) {
    for (let idx = 0; idx < input.uploadedFiles.length; idx++) {
      const file = input.uploadedFiles[idx];
      const saved = await saveUploadedReceiptFile(file.buffer, file.originalName, file.mimeType);
      receipts.push({
        id: `rcpt-${transactionId}-${receipts.length + 1}`,
        kind: 'uploaded_image',
        title: `Uploaded Receipt #${receipts.length + 1}`,
        fileName: saved.fileName,
        fileUrl: saved.fileUrl,
        senderName: input.fullName,
        recipientName: detailMap.የተቀባይ_ስም || detailMap.name || 'Alpha tsegay',
        amount: input.amount,
        currency: 'ETB',
        bankTxnId: bankCode,
        timestampLabel: nowStr,
        phoneNumber: input.userPhone,
      });
    }
  } else if (receipts.length === 0 && input.type === 'deposit') {
    const hash = crypto.createHash('md5').update(transactionId).digest('hex');
    const fileName = `${hash}.png`;
    receipts.push({
      id: `rcpt-${transactionId}-1`,
      kind: 'cbe_app',
      title: 'CBEBirr Mobile App Receipt',
      fileName,
      fileUrl: `/api/receipts/${fileName}`,
      senderName: input.fullName,
      recipientName: detailMap.የተቀባይ_ስም || detailMap.name || 'Alpha tsegay',
      amount: input.amount,
      currency: 'ETB',
      bankTxnId: bankCode,
      timestampLabel: '27 Nov 2026 9:58 PM',
      phoneNumber: input.userPhone,
      note: `Send Money (${input.amount})`,
    });
  }

  const created: BankTransferRequest = {
    transactionId,
    type: input.type,
    amount: input.amount,
    currency: 'ETB',
    status: 'Pending',
    userId,
    fullName: input.fullName,
    userPhone: input.userPhone,
    userComment: input.userComment || (input.type === 'withdrawal' ? input.fullName : 'Submitted test request'),
    provider: input.provider || bank?.provider || 'RishiTea Ethiopia CBEbirr Melbet',
    bankId: bank?.id || '222141',
    bankName: `${bank?.bankName || 'CBEbirr'} #${bank?.id || '222141'}`,
    country: 'Ethiopia',
    official: detailMap.የተቀባይ_ስም || detailMap.name || 'Alpha tsegay',
    partner: 'Melbet ET',
    agentPaymentDetails: Object.keys(detailMap).length ? detailMap : { ...DEFAULT_AGENT_DETAILS },
    dateOfCreation: nowStr,
    dateOfChange: nowStr,
    timeOfDeposit: nowStr,
    processingMinutes: Math.max(0, Number(input.processingMinutes ?? 0)),
    createdAtMs: Date.now() - Math.max(0, Number(input.processingMinutes ?? 0)) * 60000,
    receipts,
  };

  await insertTransferRequest(created);
  return created;
}

export async function findReceiptByFilename(filename: string): Promise<ReceiptAttachment | null> {
  const pool = getPool();
  const res = await pool.query<{ receipts: ReceiptAttachment[] }>(
    `SELECT receipts FROM transfer_requests
     WHERE receipts @> $1::jsonb
     LIMIT 1`,
    [JSON.stringify([{ fileName: filename }])]
  );
  if (res.rows.length === 0) return null;
  const list = res.rows[0].receipts || [];
  return list.find((r) => r.fileName === filename) || null;
}

export async function listBanks(): Promise<BankRecord[]> {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM banks ORDER BY id ASC');
  return res.rows.map(mapBankRow);
}

export async function getBankById(id: string): Promise<BankRecord | null> {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM banks WHERE id = $1 LIMIT 1', [id]);
  if (res.rows.length === 0) return null;
  return mapBankRow(res.rows[0]);
}

export async function createBankRecord(input: {
  bankName: string;
  provider: string;
  active: boolean;
  details: BankDetailField[];
}): Promise<BankRecord> {
  const pool = getPool();
  const id = String(222140 + Math.floor(Math.random() * 900));
  const dateOfCreation = formatNow();
  const res = await pool.query(
    `INSERT INTO banks (id, bank_name, provider, date_of_creation, active, details)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)
     RETURNING *`,
    [id, input.bankName, input.provider, dateOfCreation, input.active, JSON.stringify(input.details)]
  );
  return mapBankRow(res.rows[0]);
}

export async function updateBankRecord(
  id: string,
  input: {
    bankName: string;
    provider?: string;
    active?: boolean;
    details?: BankDetailField[];
  }
): Promise<BankRecord | null> {
  const existing = await getBankById(id);
  if (!existing) return null;
  const pool = getPool();
  const res = await pool.query(
    `UPDATE banks
     SET bank_name = $1,
         provider = $2,
         active = $3,
         details = $4::jsonb
     WHERE id = $5
     RETURNING *`,
    [
      input.bankName,
      input.provider ?? existing.provider,
      input.active ?? existing.active,
      JSON.stringify(input.details ?? existing.details),
      id,
    ]
  );
  return res.rows[0] ? mapBankRow(res.rows[0]) : null;
}

export async function listProcessingQueries(): Promise<PaymentQueryProcessingItem[]> {
  const pool = getPool();
  const res = await pool.query(
    'SELECT * FROM payment_queries_processing ORDER BY date_of_creation DESC'
  );
  return res.rows.map(mapProcessingQueryRow);
}

export async function updateProcessingQueryStatus(
  id: string,
  status: PaymentQueryProcessingItem['status'],
  comment?: string
): Promise<PaymentQueryProcessingItem | null> {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE payment_queries_processing
     SET status = $1,
         comment = COALESCE(NULLIF($2, ''), comment),
         date_of_change = $3
     WHERE id = $4
     RETURNING *`,
    [status, comment?.trim() || '', formatNow(), id]
  );
  if (res.rows.length === 0) return null;
  return mapProcessingQueryRow(res.rows[0]);
}

export async function listAgentQueries(): Promise<PaymentQueryAgentItem[]> {
  const pool = getPool();
  const res = await pool.query('SELECT * FROM payment_queries_agent ORDER BY date_of_creation DESC');
  return res.rows.map(mapAgentQueryRow);
}

export async function updateAgentQueryResponse(
  id: string,
  input: {
    resolutionStatus?: PaymentQueryAgentItem['resolutionStatus'];
    status?: PaymentQueryAgentItem['status'];
    responseToCustomer?: string;
  }
): Promise<PaymentQueryAgentItem | null> {
  const pool = getPool();
  const res = await pool.query(
    `UPDATE payment_queries_agent
     SET resolution_status = COALESCE($1, resolution_status),
         status = COALESCE($2, status),
         response_to_customer = COALESCE($3, response_to_customer)
     WHERE id = $4
     RETURNING *`,
    [
      input.resolutionStatus ?? null,
      input.status ?? null,
      input.responseToCustomer !== undefined ? input.responseToCustomer.trim() : null,
      id,
    ]
  );
  if (res.rows.length === 0) return null;
  return mapAgentQueryRow(res.rows[0]);
}

// Persistent Telegram Wizard Sessions in Supabase
export async function getTelegramSession<T>(chatId: number): Promise<T | null> {
  const pool = getPool();
  const res = await pool.query<{ state: T }>(
    'SELECT state FROM telegram_sessions WHERE chat_id = $1 LIMIT 1',
    [chatId]
  );
  return res.rows[0]?.state ?? null;
}

export async function saveTelegramSession<T>(chatId: number, state: T, updatedAt: number): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO telegram_sessions (chat_id, state, updated_at)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (chat_id) DO UPDATE SET state = EXCLUDED.state, updated_at = EXCLUDED.updated_at`,
    [chatId, JSON.stringify(state), updatedAt]
  );
}

export async function deleteTelegramSession(chatId: number): Promise<void> {
  const pool = getPool();
  await pool.query('DELETE FROM telegram_sessions WHERE chat_id = $1', [chatId]);
}

export async function purgeExpiredTelegramSessions(cutoffMs: number): Promise<void> {
  const pool = getPool();
  await pool.query('DELETE FROM telegram_sessions WHERE updated_at < $1', [cutoffMs]);
}

export async function upsertTelegramChat(
  chatId: number,
  username?: string,
  firstName?: string
): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO telegram_chats (chat_id, username, first_name, receive_otp, last_seen_at)
     VALUES ($1, $2, $3, TRUE, NOW())
     ON CONFLICT (chat_id) DO UPDATE SET
       username = COALESCE(EXCLUDED.username, telegram_chats.username),
       first_name = COALESCE(EXCLUDED.first_name, telegram_chats.first_name),
       last_seen_at = NOW()`,
    [chatId, username || null, firstName || null]
  );
}

export async function setTelegramChatOtpEnabled(chatId: number, receiveOtp: boolean): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO telegram_chats (chat_id, receive_otp, last_seen_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (chat_id) DO UPDATE SET receive_otp = EXCLUDED.receive_otp, last_seen_at = NOW()`,
    [chatId, receiveOtp]
  );
}

export async function isTelegramChatOtpEnabled(chatId: number): Promise<boolean> {
  const pool = getPool();
  const res = await pool.query<{ receive_otp: boolean }>(
    'SELECT receive_otp FROM telegram_chats WHERE chat_id = $1 LIMIT 1',
    [chatId]
  );
  return res.rows[0]?.receive_otp ?? true;
}

export async function listTelegramOtpChatIds(): Promise<number[]> {
  const pool = getPool();
  const res = await pool.query<{ chat_id: string | number }>(
    'SELECT chat_id FROM telegram_chats WHERE receive_otp = TRUE ORDER BY last_seen_at DESC'
  );
  return res.rows
    .map((r) => Number(r.chat_id))
    .filter((id) => Number.isFinite(id) && id !== 0);
}

export function renderSyntheticReceiptSvg(receipt: ReceiptAttachment): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  if (receipt.kind === 'amharic_sms') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="220" viewBox="0 0 560 220">
      <rect width="560" height="220" rx="10" fill="#f5f6f8"/>
      <text x="28" y="56" font-family="sans-serif" font-size="19" fill="#102a43">ዉድ ደንበኛ ${esc(receipt.amount.toFixed(2))}Br. ለ ${esc(receipt.recipientName)}</text>
      <text x="28" y="94" font-family="sans-serif" font-size="19" fill="#102a43">በቀን ${esc(receipt.timestampLabel)} በደረሰኝ ቁጥር</text>
      <text x="28" y="132" font-family="monospace" font-size="19" font-weight="bold" fill="#0b4f6c">${esc(receipt.bankTxnId)} ልከዋል።</text>
      <text x="28" y="170" font-family="sans-serif" font-size="18" fill="#102a43">ቀሪ ሂሳብ ${esc(receipt.balanceLabel || '0.97Br.')} ነዉ። እናመሰግናለን!</text>
    </svg>`;
  }

  if (receipt.kind === 'cbe_sms') {
    const timePart = esc(receipt.timestampLabel.split(' ')[1] || '19:07');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="310" viewBox="0 0 380 310">
      <rect width="380" height="310" rx="16" fill="#121316" stroke="#2d3139"/>
      <rect width="380" height="36" rx="16" fill="#18191d"/>
      <text x="18" y="23" font-family="sans-serif" font-size="11" fill="#9ca3af">Ethio telecom</text>
      <text x="362" y="23" text-anchor="end" font-family="monospace" font-size="11" fill="#9ca3af">${timePart}</text>
      <rect x="16" y="48" width="348" height="244" rx="12" fill="#23252b" stroke="#343741"/>
      <circle cx="44" cy="76" r="14" fill="#7e22ce"/>
      <text x="44" y="81" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">B</text>
      <text x="68" y="80" font-family="sans-serif" font-size="12" font-weight="bold" fill="#ffffff">CBEBirr <tspan font-weight="normal" fill="#9ca3af">· Messages · now</tspan></text>
      <text x="32" y="114" font-family="sans-serif" font-size="13" fill="#d1d5db">Dear ${esc(receipt.senderName)}, you have sent ${esc(receipt.amount.toFixed(2))}Br.</text>
      <text x="32" y="136" font-family="sans-serif" font-size="13" fill="#d1d5db">to <tspan font-weight="bold" fill="#ffffff">${esc(receipt.recipientName)}</tspan> on ${esc(receipt.timestampLabel)},</text>
      <text x="32" y="158" font-family="sans-serif" font-size="13" fill="#d1d5db">Txn ID <tspan font-family="monospace" font-weight="bold" fill="#c084fc">${esc(receipt.bankTxnId)}</tspan>.</text>
      <text x="32" y="182" font-family="sans-serif" font-size="12" fill="#d1d5db">${receipt.balanceLabel ? `Your CBE Birr account balance is ${esc(receipt.balanceLabel)}` : ''}</text>
      <line x1="32" y1="248" x2="348" y2="248" stroke="#343741"/>
      <text x="32" y="272" font-family="sans-serif" font-size="11" font-weight="bold" fill="#c084fc">MARK AS READ</text>
    </svg>`;
  }

  // Deterministic 21x21 QR modules matching receipt card
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = border || center;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < receipt.bankTxnId.length; i++) {
    hash ^= receipt.bankTxnId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const qrRects: string[] = [];
  const qrOriginX = 128;
  const qrOriginY = 212;
  const cellPx = 8.5;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inFinder =
        (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
      const inCenter = r >= 8 && r <= 12 && c >= 8 && c <= 12;
      if (!inFinder && !inCenter) {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 2 === 0;
      }
      if (grid[r][c]) {
        qrRects.push(
          `<rect x="${(qrOriginX + c * cellPx).toFixed(1)}" y="${(qrOriginY + r * cellPx).toFixed(1)}" width="${cellPx}" height="${cellPx}" fill="#000000"/>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="435" height="545" viewBox="0 0 435 545">
    <defs>
      <linearGradient id="cbeBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#7e1b78"/>
        <stop offset="100%" stop-color="#b8209d"/>
      </linearGradient>
    </defs>
    <rect width="435" height="545" rx="22" fill="#f5f6f7"/>
    <text x="28" y="42" font-family="sans-serif" font-size="15" fill="#8a939e">Transaction Summary</text>
    <text x="28" y="80" font-family="sans-serif" font-size="16" fill="#1f2937">ETB <tspan font-weight="bold">${esc(receipt.amount.toFixed(2))}</tspan> has been debited from <tspan font-weight="bold">${esc(receipt.senderName)}</tspan></text>
    <text x="28" y="106" font-family="sans-serif" font-size="16" fill="#1f2937">for <tspan font-weight="bold">${esc(receipt.recipientName)}</tspan> on <tspan font-weight="bold">${esc(receipt.timestampLabel)}</tspan></text>
    <text x="28" y="132" font-family="sans-serif" font-size="16" fill="#1f2937">with transaction ID: <tspan font-weight="bold">${esc(receipt.bankTxnId)}</tspan> via CBEBirr mobile</text>
    <text x="28" y="158" font-family="sans-serif" font-size="16" fill="#1f2937">app's <tspan font-weight="bold">${esc(receipt.note || 'Send Money')}</tspan>.</text>
    <rect x="120" y="204" width="195" height="195" fill="#ffffff"/>
    ${qrRects.join('')}
    <rect x="197" y="284" width="40" height="34" rx="6" fill="url(#cbeBadgeGrad)"/>
    <text x="202" y="297" font-family="sans-serif" font-size="7" font-weight="bold" fill="#ffffff">CBE</text>
    <text x="217" y="311" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" font-style="italic" fill="#ffffff">Birr</text>
    <text x="64" y="468" font-family="sans-serif" font-size="11" font-weight="bold" fill="#111827">CBE</text>
    <text x="62" y="492" font-family="sans-serif" font-size="24" font-weight="bold" font-style="italic" fill="#111827">Birr</text>
    <text x="126" y="476" font-family="sans-serif" font-size="16" fill="#7a828c">Commercial Bank of Ethiopia</text>
    <text x="126" y="495" font-family="sans-serif" font-size="12" fill="#9aa1aa">The Bank You Can Always Rely On!</text>
  </svg>`;
}
