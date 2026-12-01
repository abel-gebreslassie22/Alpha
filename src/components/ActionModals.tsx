import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { BankTransferRequest } from '../types';
import { formatAmount, formatProcessingDuration } from '../lib/i18n';

const REJECTION_SUGGESTIONS = [
  'False receipt',
  'Incomplete transaction',
  'Transferred to wrong number',
  'Duplicate receipt',
  'Amount mismatch',
];

interface RejectModalProps {
  request: BankTransferRequest | null;
  onClose: () => void;
  onSubmit: (transactionId: string, comment: string) => Promise<void>;
}

export const RejectRequestModal: React.FC<RejectModalProps> = ({
  request,
  onClose,
  onSubmit,
}) => {
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (request) {
      setComment('');
      setError(null);
      setSubmitting(false);
    }
  }, [request]);

  if (!request) return null;

  const title = request.type === 'withdrawal' ? 'WITHDRAWAL REQUEST' : 'DEPOSIT REQUEST';
  const canReject = request.processingMinutes > 120;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReject) {
      setError('Order cannot be rejected yet. Processing time must be more than 2 hours.');
      return;
    }
    if (!comment.trim()) {
      setError('Please enter a rejection comment.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(request.transactionId, comment.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[540px] bg-[#47586b] rounded-[2px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[13px] font-semibold tracking-wide text-white uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9fb1c4] hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" strokeWidth={2.8} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-3.5">
          <div className="bg-[#3e4c5b] px-3 py-2.5 text-xs text-white rounded-[2px]">
            Reject request № <span className="font-mono tabular-nums">{request.transactionId}</span> ?
          </div>

          <div>
            <input
              id="reject-comment"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Comment"
              aria-label="Rejection comment"
              autoFocus
              className="w-full h-10 px-3 text-xs bg-[#68798b] text-white placeholder-[#dce4ec] border border-[#738496]/60 rounded-[2px] focus:outline-none focus:border-[#00a6b8]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {REJECTION_SUGGESTIONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setComment(reason)}
                  className={`px-2 py-1 text-[11px] rounded-[2px] border transition-colors cursor-pointer ${
                    comment === reason
                      ? 'bg-[#00a6b8] border-[#00a6b8] text-white'
                      : 'bg-[#3e4c5b] border-[#56687c] text-[#dce4ec] hover:border-[#00a6b8]'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          {!canReject && (
            <div className="text-xs text-[#fde68a] bg-[#4a3712] border border-[#8c6419] rounded-[2px] px-3 py-2">
              Orders can only be rejected after more than 2 hours of processing (currently{' '}
              <span className="font-semibold">{formatProcessingDuration(request.processingMinutes)}</span>).
            </div>
          )}

          {error && (
            <div className="text-xs text-[#ffd7db] bg-[#5c2329] border border-[#8e363f] rounded-[2px] px-3 py-2">
              {error}
            </div>
          )}

          {submitting && (
            <div className="flex justify-center py-1">
              <span className="w-6 h-6 border-2 border-[#00a6b8]/30 border-t-[#00a6b8] rounded-full animate-spin" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting || !canReject}
              className="h-10 bg-[#00a6b8] hover:bg-[#0093a6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              OK
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 bg-white hover:bg-[#e8edf2] text-[#2c3a47] text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmModalProps {
  request: BankTransferRequest | null;
  onClose: () => void;
  onSubmit: (transactionId: string, comment?: string, amount?: number) => Promise<void>;
}

export const ConfirmRequestModal: React.FC<ConfirmModalProps> = ({
  request,
  onClose,
  onSubmit,
}) => {
  const [amountInput, setAmountInput] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (request) {
      setAmountInput(formatAmount(request.amount));
      setComment('');
      setError(null);
      setSubmitting(false);
    }
  }, [request]);

  if (!request) return null;

  const title = request.type === 'withdrawal' ? 'WITHDRAWAL REQUEST' : 'DEPOSIT REQUEST';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedAmount = Number(amountInput.replace(/\s+/g, '').replace(/,/g, ''));
    if (!Number.isFinite(cleanedAmount) || cleanedAmount <= 0 || cleanedAmount > 10000000) {
      setError('Please enter a valid positive amount.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(request.transactionId, comment.trim() || undefined, cleanedAmount);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[540px] bg-[#47586b] rounded-[2px] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h3 className="text-[13px] font-semibold tracking-wide text-white uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9fb1c4] hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" strokeWidth={2.8} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 pb-5 space-y-3.5">
          <div className="bg-[#3e4c5b] px-3 py-2.5 text-xs text-white rounded-[2px]">
            Confirm request № <span className="font-mono tabular-nums">{request.transactionId}</span> ?
          </div>

          <div>
            <input
              id="confirm-amount"
              type="text"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="Amount"
              aria-label="Confirmed amount"
              className="w-full h-10 px-3 text-xs bg-[#68798b] text-white placeholder-[#dce4ec] border border-[#738496]/60 rounded-[2px] focus:outline-none focus:border-[#00a6b8] tabular-nums"
            />
          </div>

          <div>
            <input
              id="confirm-comment"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Comment"
              aria-label="Comment"
              className="w-full h-10 px-3 text-xs bg-[#68798b] text-white placeholder-[#dce4ec] border border-[#738496]/60 rounded-[2px] focus:outline-none focus:border-[#00a6b8]"
            />
          </div>

          {error && (
            <div className="text-xs text-[#ffd7db] bg-[#5c2329] border border-[#8e363f] rounded-[2px] px-3 py-2">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="h-10 bg-[#00a6b8] hover:bg-[#0093a6] disabled:opacity-60 text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              {submitting ? 'CONFIRMING...' : 'CONFIRM'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 bg-white hover:bg-[#e8edf2] text-[#2c3a47] text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
