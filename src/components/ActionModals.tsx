import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { BankTransferRequest } from '../types';
import { formatProcessingDuration } from '../lib/i18n';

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
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[460px] bg-[#2c3a47] border border-[#415364] rounded shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#3b4d5e]">
          <h3 className="text-sm font-semibold tracking-wide text-white uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9cb0c2] hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-[#e1e8f0]">
            Reject request ID <span className="font-mono tabular-nums font-semibold">{request.transactionId}</span> ?
          </p>

          <div>
            <label htmlFor="reject-comment" className="block text-xs text-[#9cb0c2] mb-1.5">
              Comment
            </label>
            <input
              id="reject-comment"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="False receipt"
              autoFocus
              className="w-full px-3 py-2 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
            />
            {/* Quick reason presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {REJECTION_SUGGESTIONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setComment(reason)}
                  className={`px-2 py-1 text-[11px] rounded border transition-colors cursor-pointer ${
                    comment === reason
                      ? 'bg-[#17a2b8] border-[#17a2b8] text-white'
                      : 'bg-[#222e3a] border-[#3c4e60] text-[#b8c7d4] hover:border-[#17a2b8]'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          {!canReject && (
            <div className="text-xs text-[#fde68a] bg-[#4a3712] border border-[#8c6419] rounded px-3 py-2">
              Orders can only be rejected after more than 2 hours of processing (currently{' '}
              <span className="font-semibold">{formatProcessingDuration(request.processingMinutes)}</span>).
            </div>
          )}

          {error && (
            <div className="text-xs text-[#ffd7db] bg-[#5c2329] border border-[#8e363f] rounded px-3 py-2">
              {error}
            </div>
          )}

          {submitting && (
            <div className="flex justify-center py-1">
              <span className="w-6 h-6 border-2 border-[#17a2b8]/30 border-t-[#17a2b8] rounded-full animate-spin" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting || !canReject}
              className="h-9 bg-[#17a2b8] hover:bg-[#138a9d] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              OK
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-9 bg-[#46596b] hover:bg-[#52677b] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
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
  onSubmit: (transactionId: string, comment?: string) => Promise<void>;
}

export const ConfirmRequestModal: React.FC<ConfirmModalProps> = ({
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(request.transactionId, comment.trim() || undefined);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to confirm request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[460px] bg-[#2c3a47] border border-[#415364] rounded shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#3b4d5e]">
          <h3 className="text-sm font-semibold tracking-wide text-white uppercase">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9cb0c2] hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-sm text-[#e1e8f0]">
            Confirm request ID{' '}
            <span className="font-mono tabular-nums font-semibold">{request.transactionId}</span> for{' '}
            <span className="font-mono tabular-nums font-semibold text-[#22d3ee]">
              {request.amount} {request.currency}
            </span>{' '}
            ({request.fullName})?
          </p>

          <div>
            <label htmlFor="confirm-comment" className="block text-xs text-[#9cb0c2] mb-1.5">
              Optional comment
            </label>
            <input
              id="confirm-comment"
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Verified on CBEBirr ledger"
              className="w-full px-3 py-2 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
            />
          </div>

          {error && (
            <div className="text-xs text-[#ffd7db] bg-[#5c2329] border border-[#8e363f] rounded px-3 py-2">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="h-9 bg-[#17a2b8] hover:bg-[#138a9d] disabled:opacity-60 text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              {submitting ? 'CONFIRMING...' : 'OK'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-9 bg-[#46596b] hover:bg-[#52677b] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
