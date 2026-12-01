import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import {
  getAuthStatus,
  requireAuth,
  revokeSessionToken,
  verifyChallengeCode,
  verifyCredentialsAndCreateChallenge,
  verifyToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { getPool } from './server/db.ts';
import {
  createBankRecord,
  createTestRequest,
  findReceiptByFilename,
  getBankById,
  getDashboardSummary,
  getUploadedReceiptFile,
  initStore,
  listAgentQueries,
  listBanks,
  listProcessingQueries,
  listTransferRequests,
  renderSyntheticReceiptSvg,
  updateAgentQueryResponse,
  updateBankRecord,
  updateProcessingQueryStatus,
  updateTransferRequestStatus,
} from './server/store.ts';
import { getTelegramBotStatus, startTelegramBot } from './server/telegramBot.ts';
import type { BankTransferRequest } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 8,
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, and WEBP screenshot images are allowed.'));
    }
  },
});

const asyncHandler =
  (fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };

function filterTransferRequests(
  items: BankTransferRequest[],
  query: Record<string, unknown>,
  pendingOnly: boolean
): BankTransferRequest[] {
  const id = String(query.id || '').trim().toLowerCase();
  const userId = String(query.userId || '').trim().toLowerCase();
  const admin = String(query.admin || '').trim().toLowerCase();
  const amount = String(query.amount || '').trim();
  const userInfo = String(query.userInfo || '').trim().toLowerCase();
  const status = String(query.status || '').trim();
  const country = String(query.country || '').trim();
  const currency = String(query.currency || '').trim();
  const provider = String(query.provider || '').trim();
  const official = String(query.official || '').trim();
  const bankId = String(query.bankId || '').trim();
  const partner = String(query.partner || '').trim();
  const month = String(query.month || '').trim();
  const dateFrom = String(query.dateFrom || '').trim();
  const dateTo = String(query.dateTo || '').trim();
  const dateFilterField = String(query.dateFilterField || 'created').trim();

  return items.filter((item) => {
    if (pendingOnly && item.status !== 'Pending') return false;
    if (!pendingOnly && status && status !== 'All' && item.status !== status) return false;
    if (id && !item.transactionId.toLowerCase().includes(id)) return false;
    if (userId && !item.userId.toLowerCase().includes(userId)) return false;
    if (admin && !(item.admin || '').toLowerCase().includes(admin)) return false;
    if (amount && String(item.amount) !== amount) return false;
    if (userInfo) {
      const hay = `${item.fullName} ${item.userPhone} ${item.userComment || ''} ${item.adminComment || ''}`.toLowerCase();
      if (!hay.includes(userInfo)) return false;
    }
    if (country && country !== 'All' && item.country !== country) return false;
    if (currency && currency !== 'All' && item.currency !== currency) return false;
    if (provider && provider !== 'All' && item.provider !== provider) return false;
    if (official && official !== 'All' && item.official !== official) return false;
    if (bankId && bankId !== 'All' && item.bankId !== bankId) return false;
    if (partner && partner !== 'All' && item.partner !== partner) return false;
    if (month && !item.dateOfCreation.startsWith(month)) return false;

    if (dateFrom || dateTo) {
      const targetDate =
        dateFilterField === 'changed'
          ? item.dateOfChange
          : dateFilterField === 'deposit'
          ? item.timeOfDeposit
          : item.dateOfCreation;
      const comparable = targetDate.slice(0, 16);
      if (dateFrom && comparable < dateFrom) return false;
      if (dateTo && comparable > dateTo) return false;
    }

    return true;
  });
}

async function startServer() {
  await initStore();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'supabase' });
  });

  // Auth routes
  app.get(
    '/api/auth/status',
    asyncHandler(async (req, res) => {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const user = token ? verifyToken(token) : null;
      const status = await getAuthStatus();
      res.json({
        ...status,
        authenticated: Boolean(user),
        user: user ? { username: user.username, role: user.role } : null,
      });
    })
  );

  app.post(
    '/api/auth/login',
    asyncHandler(async (req, res) => {
      const { username, password } = req.body ?? {};
      if (typeof username !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Username and password are required.' });
        return;
      }
      const result = await verifyCredentialsAndCreateChallenge(username, password);
      if (!result.ok) {
        res.status(result.statusCode || 401).json({ error: result.error });
        return;
      }
      res.json({
        ok: true,
        challengeId: result.challengeId,
      });
    })
  );

  app.post('/api/auth/verify', (req, res) => {
    const { challengeId, code } = req.body ?? {};
    if (typeof challengeId !== 'string' || typeof code !== 'string') {
      res.status(400).json({ error: 'Challenge ID and confirmation code are required.' });
      return;
    }
    const result = verifyChallengeCode(challengeId, code);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({
      ok: true,
      token: result.token,
      user: result.user,
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.token) revokeSessionToken(req.token);
    res.json({ ok: true });
  });

  // Serve uploaded screenshot files from Supabase BYTEA or synthetic receipt previews
  app.get(
    '/api/receipts/:filename',
    asyncHandler(async (req, res) => {
      const filename = String(req.params.filename || '').trim();
      if (!/^[a-zA-Z0-9_-]{8,80}\.(png|jpg|jpeg|webp)$/i.test(filename)) {
        res.status(400).json({ error: 'Invalid receipt filename.' });
        return;
      }

      const uploaded = await getUploadedReceiptFile(filename);
      if (uploaded) {
        res.setHeader('Content-Type', uploaded.mimeType);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(uploaded.buffer);
        return;
      }

      const synthetic = await findReceiptByFilename(filename);
      if (synthetic) {
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        res.send(renderSyntheticReceiptSvg(synthetic));
        return;
      }

      res.status(404).json({ error: 'Receipt image not found.' });
    })
  );

  // Backend Test Request Injector (supports multipart/form-data screenshots or JSON)
  app.post(
    '/api/test/submit-request',
    requireAuth,
    upload.array('screenshots', 8),
    asyncHandler(async (req, res) => {
      const body = req.body ?? {};
      const type: 'deposit' | 'withdrawal' =
        body.type === 'withdrawal' ? 'withdrawal' : 'deposit';
      const amount = Number(body.amount);
      if (!Number.isFinite(amount) || amount <= 0 || amount > 10000000) {
        res.status(400).json({ error: 'Amount must be a positive number.' });
        return;
      }
      const fullName =
        typeof body.fullName === 'string' && body.fullName.trim()
          ? body.fullName.trim()
          : 'Miko Mikiyas M';
      const userPhone =
        typeof body.userPhone === 'string' && body.userPhone.trim()
          ? body.userPhone.trim()
          : '0989752989';
      const userId = typeof body.userId === 'string' ? body.userId.trim() : undefined;
      const bankId = typeof body.bankId === 'string' ? body.bankId.trim() : undefined;
      const provider = typeof body.provider === 'string' ? body.provider.trim() : undefined;
      const userComment = typeof body.userComment === 'string' ? body.userComment.trim() : undefined;
      const processingMinutes = Number.isFinite(Number(body.processingMinutes))
        ? Math.max(0, Math.min(1440, Number(body.processingMinutes)))
        : 0;
      const delaySeconds = Number.isFinite(Number(body.delaySeconds))
        ? Math.max(0, Math.min(120, Math.floor(Number(body.delaySeconds))))
        : 0;

      const files = Array.isArray(req.files) ? req.files : [];
      const uploadedFiles: { buffer: Buffer; originalName: string; mimeType: string }[] = files.map(
        (f) => ({
          buffer: f.buffer,
          originalName: f.originalname,
          mimeType: f.mimetype,
        })
      );

      if (Array.isArray(body.screenshots)) {
        for (const item of body.screenshots) {
          if (item && typeof item.base64 === 'string') {
            const cleaned = item.base64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
            const buf = Buffer.from(cleaned, 'base64');
            if (buf.length > 0 && buf.length <= 10 * 1024 * 1024) {
              uploadedFiles.push({
                buffer: buf,
                originalName: typeof item.filename === 'string' ? item.filename : 'receipt.png',
                mimeType: typeof item.mimeType === 'string' ? item.mimeType : 'image/png',
              });
            }
          }
        }
      }

      const payload = {
        type,
        amount,
        fullName,
        userId,
        userPhone,
        bankId,
        provider,
        processingMinutes,
        userComment,
        uploadedFiles,
      };

      if (delaySeconds > 0) {
        setTimeout(() => {
          void createTestRequest(payload).catch((err) => {
            console.error('Delayed test request failed:', err);
          });
        }, delaySeconds * 1000);
        res.status(202).json({
          scheduled: true,
          delaySeconds,
          message: `Test ${type} request scheduled to appear in ${delaySeconds}s.`,
        });
        return;
      }

      const created = await createTestRequest(payload);
      res.status(201).json({ item: created });
    })
  );

  // Dashboard summary
  app.get(
    '/api/dashboard/summary',
    requireAuth,
    asyncHandler(async (_req, res) => {
      res.json(await getDashboardSummary());
    })
  );

  // Telegram bot status (no secrets returned)
  app.get('/api/telegram/status', requireAuth, (_req, res) => {
    res.json(getTelegramBotStatus());
  });

  // Deposit requests & pending deposit requests
  app.get(
    '/api/deposits',
    requireAuth,
    asyncHandler(async (req, res) => {
      const pendingOnly = req.query.pendingOnly === 'true';
      const items = await listTransferRequests('deposit');
      const filtered = filterTransferRequests(
        items,
        req.query as Record<string, unknown>,
        pendingOnly
      );
      res.json({
        items: filtered,
        total: filtered.length,
      });
    })
  );

  app.post(
    '/api/deposits/simulate',
    requireAuth,
    asyncHandler(async (_req, res) => {
      const names = ['Miko Mikiyas M', 'Ayana Getachew', 'Hilina Habtam', 'Menshu Ebrahim Sultan', 'Dawit Kebede'];
      const amounts = [45, 50, 100, 200, 400, 1000, 4000];
      const created = await createTestRequest({
        type: 'deposit',
        amount: amounts[Math.floor(Math.random() * amounts.length)],
        fullName: names[Math.floor(Math.random() * names.length)],
        userPhone: `09${Math.floor(10000000 + Math.random() * 89999999)}`,
        processingMinutes: 0,
      });
      res.json({ item: created });
    })
  );

  app.post(
    '/api/deposits/:transactionId/confirm',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { transactionId } = req.params;
      const comment = typeof req.body?.comment === 'string' ? req.body.comment : undefined;
      let parsedAmount: number | undefined;
      if (req.body?.amount !== undefined && req.body?.amount !== null && String(req.body.amount).trim() !== '') {
        const cleaned = Number(String(req.body.amount).replace(/\s+/g, ''));
        if (!Number.isFinite(cleaned) || cleaned <= 0 || cleaned > 10000000) {
          res.status(400).json({ error: 'Amount must be a positive number.' });
          return;
        }
        parsedAmount = cleaned;
      }
      const result = await updateTransferRequestStatus(
        'deposit',
        transactionId,
        'OK',
        req.user?.username || 'admin',
        comment,
        parsedAmount
      );
      if (!result.ok || !result.item) {
        res.status(result.statusCode || 400).json({ error: result.error || 'Deposit request update failed.' });
        return;
      }
      res.json({ item: result.item });
    })
  );

  app.post(
    '/api/deposits/:transactionId/reject',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { transactionId } = req.params;
      const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
      if (!comment) {
        res.status(400).json({ error: 'Rejection comment is required.' });
        return;
      }
      const result = await updateTransferRequestStatus(
        'deposit',
        transactionId,
        'Rejected',
        req.user?.username || 'admin',
        comment
      );
      if (!result.ok || !result.item) {
        res.status(result.statusCode || 400).json({ error: result.error || 'Deposit request reject failed.' });
        return;
      }
      res.json({ item: result.item });
    })
  );

  // Withdrawal requests & pending withdrawal requests
  app.get(
    '/api/withdrawals',
    requireAuth,
    asyncHandler(async (req, res) => {
      const pendingOnly = req.query.pendingOnly === 'true';
      const items = await listTransferRequests('withdrawal');
      const filtered = filterTransferRequests(
        items,
        req.query as Record<string, unknown>,
        pendingOnly
      );
      res.json({
        items: filtered,
        total: filtered.length,
      });
    })
  );

  app.post(
    '/api/withdrawals/:transactionId/confirm',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { transactionId } = req.params;
      const comment = typeof req.body?.comment === 'string' ? req.body.comment : undefined;
      let parsedAmount: number | undefined;
      if (req.body?.amount !== undefined && req.body?.amount !== null && String(req.body.amount).trim() !== '') {
        const cleaned = Number(String(req.body.amount).replace(/\s+/g, ''));
        if (!Number.isFinite(cleaned) || cleaned <= 0 || cleaned > 10000000) {
          res.status(400).json({ error: 'Amount must be a positive number.' });
          return;
        }
        parsedAmount = cleaned;
      }
      const result = await updateTransferRequestStatus(
        'withdrawal',
        transactionId,
        'OK',
        req.user?.username || 'admin',
        comment,
        parsedAmount
      );
      if (!result.ok || !result.item) {
        res.status(result.statusCode || 400).json({ error: result.error || 'Withdrawal request update failed.' });
        return;
      }
      res.json({ item: result.item });
    })
  );

  app.post(
    '/api/withdrawals/:transactionId/reject',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { transactionId } = req.params;
      const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
      if (!comment) {
        res.status(400).json({ error: 'Rejection comment is required.' });
        return;
      }
      const result = await updateTransferRequestStatus(
        'withdrawal',
        transactionId,
        'Rejected',
        req.user?.username || 'admin',
        comment
      );
      if (!result.ok || !result.item) {
        res.status(result.statusCode || 400).json({ error: result.error || 'Withdrawal request reject failed.' });
        return;
      }
      res.json({ item: result.item });
    })
  );

  // Banks CRUD
  app.get(
    '/api/banks',
    requireAuth,
    asyncHandler(async (_req, res) => {
      res.json({ items: await listBanks() });
    })
  );

  app.get(
    '/api/banks/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const bank = await getBankById(req.params.id);
      if (!bank) {
        res.status(404).json({ error: 'Bank not found.' });
        return;
      }
      res.json({ item: bank });
    })
  );

  app.put(
    '/api/banks/:id',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { bankName, provider, active, details } = req.body ?? {};
      if (typeof bankName !== 'string' || !bankName.trim()) {
        res.status(400).json({ error: 'Bank name is required.' });
        return;
      }
      const parsedDetails = Array.isArray(details)
        ? details
            .filter(
              (d): d is { name: string; value: string } =>
                Boolean(d) && typeof d.name === 'string' && typeof d.value === 'string' && d.name.trim().length > 0
            )
            .map((d) => ({ name: d.name.trim(), value: d.value.trim() }))
        : undefined;

      const updatedBank = await updateBankRecord(req.params.id, {
        bankName: bankName.trim(),
        provider: typeof provider === 'string' && provider.trim() ? provider.trim() : undefined,
        active: typeof active === 'boolean' ? active : undefined,
        details: parsedDetails,
      });
      if (!updatedBank) {
        res.status(404).json({ error: 'Bank not found.' });
        return;
      }
      res.json({ item: updatedBank });
    })
  );

  app.post(
    '/api/banks',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { bankName, provider, active, details } = req.body ?? {};
      if (typeof bankName !== 'string' || !bankName.trim()) {
        res.status(400).json({ error: 'Bank name is required.' });
        return;
      }
      const parsedDetails = Array.isArray(details)
        ? details
            .filter((d) => d && typeof d.name === 'string' && typeof d.value === 'string' && d.name.trim())
            .map((d) => ({ name: d.name.trim(), value: d.value.trim() }))
        : [{ name: 'ሲቢኢ_ብር_ሂሳብ_ቁጥር', value: '' }];

      const newBank = await createBankRecord({
        bankName: bankName.trim(),
        provider:
          typeof provider === 'string' && provider.trim()
            ? provider.trim()
            : 'RishiTea Ethiopia CBEbirr Melbet',
        active: typeof active === 'boolean' ? active : true,
        details: parsedDetails,
      });
      res.status(201).json({ item: newBank });
    })
  );

  // Payment queries processing NEW
  app.get(
    '/api/payment-queries/processing',
    requireAuth,
    asyncHandler(async (req, res) => {
      const items = await listProcessingQueries();
      const depositsOn = req.query.deposits !== 'false';
      const withdrawalsOn = req.query.withdrawals !== 'false';
      const subagent = String(req.query.subagent || '').trim();
      const country = String(req.query.country || '').trim();

      const filtered = items.filter((q) => {
        if (q.queryType === 'Deposit' && !depositsOn) return false;
        if (q.queryType === 'Withdrawal' && !withdrawalsOn) return false;
        if (subagent && subagent !== 'All' && q.subagent !== subagent) return false;
        if (country && country !== 'All' && q.country !== country) return false;
        return true;
      });
      res.json({ items: filtered });
    })
  );

  app.post(
    '/api/payment-queries/processing/:id/action',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { status, comment } = req.body ?? {};
      const allowedStatuses = ['New', 'In progress', 'Resolved', 'Rejected'];
      if (typeof status !== 'string' || !allowedStatuses.includes(status)) {
        res.status(400).json({ error: 'Invalid status.' });
        return;
      }
      const updated = await updateProcessingQueryStatus(
        req.params.id,
        status as 'New' | 'In progress' | 'Resolved' | 'Rejected',
        typeof comment === 'string' ? comment : undefined
      );
      if (!updated) {
        res.status(404).json({ error: 'Payment query not found.' });
        return;
      }
      res.json({ item: updated });
    })
  );

  // List of payment queries Agent NEW
  app.get(
    '/api/payment-queries/agent',
    requireAuth,
    asyncHandler(async (req, res) => {
      const items = await listAgentQueries();
      const status = String(req.query.status || '').trim();
      const subtype = String(req.query.subtype || '').trim();
      const subagent = String(req.query.subagent || '').trim();
      const userId = String(req.query.userId || '').trim().toLowerCase();
      const transactionId = String(req.query.transactionId || '').trim().toLowerCase();
      const withdrawDeposit = String(req.query.withdrawDeposit || '').trim();
      const accountHolder = String(req.query.accountHolder || '').trim().toLowerCase();
      const uniqueTransfer = String(req.query.uniqueTransfer || '').trim().toLowerCase();
      const userWallet = String(req.query.userWallet || '').trim().toLowerCase();
      const playersTicketId = String(req.query.playersTicketId || '').trim().toLowerCase();
      const comment = String(req.query.comment || '').trim().toLowerCase();
      const country = String(req.query.country || '').trim();
      const exactMatch = req.query.exactMatch === 'true';

      const matchStr = (source: string, needle: string) =>
        exactMatch ? source.toLowerCase() === needle : source.toLowerCase().includes(needle);

      const filtered = items.filter((q) => {
        if (status && status !== 'All' && q.status !== status) return false;
        if (subtype && subtype !== 'All' && q.querySubtype !== subtype) return false;
        if (subagent && subagent !== 'All' && q.subagent !== subagent) return false;
        if (withdrawDeposit && withdrawDeposit !== 'All' && q.withdrawDeposit !== withdrawDeposit) return false;
        if (country && country !== 'All' && q.country !== country) return false;
        if (userId && !matchStr(q.subagentId, userId) && !matchStr(q.transactionId, userId)) return false;
        if (transactionId && !matchStr(q.transactionId, transactionId)) return false;
        if (accountHolder && !matchStr(q.accountHolderName, accountHolder)) return false;
        if (uniqueTransfer && !matchStr(q.uniqueTransferNumber, uniqueTransfer)) return false;
        if (userWallet && !matchStr(q.walletNumber, userWallet)) return false;
        if (playersTicketId && !matchStr(q.playersTicketId, playersTicketId)) return false;
        if (comment && !matchStr(q.comment, comment)) return false;
        return true;
      });

      res.json({ items: filtered });
    })
  );

  app.post(
    '/api/payment-queries/agent/:id/respond',
    requireAuth,
    asyncHandler(async (req, res) => {
      const { resolutionStatus, status, responseToCustomer } = req.body ?? {};
      const updated = await updateAgentQueryResponse(req.params.id, {
        resolutionStatus: typeof resolutionStatus === 'string' ? (resolutionStatus as 'Open' | 'Resolved' | 'Escalated' | 'Declined') : undefined,
        status: typeof status === 'string' ? (status as 'Pending' | 'OK' | 'Rejected' | 'Checking') : undefined,
        responseToCustomer: typeof responseToCustomer === 'string' ? responseToCustomer : undefined,
      });
      if (!updated) {
        res.status(404).json({ error: 'Agent query not found.' });
        return;
      }
      res.json({ item: updated });
    })
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    res.status(400).json({ error: message });
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`WEB MANAGEMENT server listening on port ${PORT}`);
    startTelegramBot();
  });

  const shutdown = () => {
    server.close(() => {
      void getPool()
        .end()
        .catch(() => {})
        .finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
