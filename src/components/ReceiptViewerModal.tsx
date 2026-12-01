import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { BankTransferRequest, ReceiptAttachment } from '../types';

interface ReceiptViewerModalProps {
  request: BankTransferRequest | null;
  initialIndex?: number;
  onClose: () => void;
}

const DeterministicQrSvg: React.FC<{ seed: string }> = ({ seed }) => {
  const cells = useMemo(() => {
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
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12;
        if (inTopLeft || inTopRight || inBottomLeft || inCenterLogo) continue;
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 2 === 0;
      }
    }
    return grid;
  }, [seed]);

  return (
    <div className="relative inline-block p-2 bg-white">
      <svg width="180" height="180" viewBox="0 0 21 21" className="block">
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#000000" /> : null
          )
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="bg-gradient-to-br from-[#7e1b78] to-[#b8209d] rounded-md px-1.5 py-1 shadow text-center leading-none">
          <div className="text-[7px] font-bold text-white/90 tracking-tight">CBE</div>
          <div className="text-[10px] font-extrabold italic text-white">Birr</div>
        </div>
      </div>
    </div>
  );
};

const ReceiptCard: React.FC<{ receipt: ReceiptAttachment }> = ({ receipt }) => {
  if (receipt.kind === 'uploaded_image' && receipt.fileUrl) {
    return (
      <img
        src={receipt.fileUrl}
        alt={receipt.fileName}
        referrerPolicy="no-referrer"
        className="max-h-[95vh] max-w-[92vw] w-auto object-contain select-none"
      />
    );
  }

  if (receipt.kind === 'amharic_sms') {
    return (
      <div className="w-[460px] max-w-full bg-[#f5f6f8] text-[#1f2933] rounded-md shadow-xl p-6 border border-[#d9e2ec]">
        <p className="text-[20px] leading-[1.65] font-medium tracking-normal text-[#102a43]">
          ዉድ ደንበኛ {receipt.amount.toFixed(2)}Br. ለ {receipt.recipientName} በቀን{' '}
          {receipt.timestampLabel} በደረሰኝ ቁጥር{' '}
          <span className="font-mono font-semibold text-[#0b4f6c]">{receipt.bankTxnId}</span> ልከዋል።
          {receipt.balanceLabel
            ? ` አሁን ያሎት ቀሪ ሂሳብ ${receipt.balanceLabel} ነዉ። እናመሰግናለን!`
            : ' እናመሰግናለን!'}
        </p>
      </div>
    );
  }

  if (receipt.kind === 'cbe_sms') {
    return (
      <div className="w-[380px] max-w-full bg-[#121316] text-[#e5e7eb] rounded-2xl shadow-2xl overflow-hidden border border-[#2d3139]">
        <div className="px-4 py-2.5 flex items-center justify-between text-[11px] text-[#9ca3af] bg-[#18191d]">
          <span>Ethio telecom</span>
          <span className="font-mono tabular-nums">{receipt.timestampLabel.split(' ')[1] || '19:07'}</span>
        </div>
        <div className="p-4">
          <div className="bg-[#23252b] rounded-xl p-4 border border-[#343741]">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-7 h-7 rounded-full bg-[#7e22ce] flex items-center justify-center text-xs font-bold text-white">
                B
              </div>
              <div className="text-xs">
                <span className="font-semibold text-white">CBEBirr</span>
                <span className="text-[#9ca3af]"> · Messages · now</span>
              </div>
            </div>
            <p className="text-[13px] leading-relaxed text-[#d1d5db]">
              Dear {receipt.senderName}, you have sent {receipt.amount.toFixed(2)}Br. to{' '}
              <span className="font-semibold text-white">{receipt.recipientName}</span> on{' '}
              {receipt.timestampLabel}, Txn ID{' '}
              <span className="font-mono text-[#c084fc] font-semibold">{receipt.bankTxnId}</span>.
              {receipt.balanceLabel
                ? ` Your CBE Birr account balance is ${receipt.balanceLabel}`
                : ''}
            </p>
            <div className="mt-3 pt-2.5 border-t border-[#343741] text-[11px] font-semibold text-[#c084fc] tracking-wide">
              MARK AS READ
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[430px] max-w-[92vw] bg-[#f5f6f7] text-[#1f2937] rounded-3xl shadow-2xl overflow-hidden px-7 py-7">
      <div className="text-sm text-[#8a939e] mb-3.5 font-normal">Transaction Summary</div>
      <p className="text-[16px] leading-[1.6] text-[#1f2937]">
        ETB <span className="font-semibold">{receipt.amount.toFixed(2)}</span> has been debited from{' '}
        <span className="font-semibold">{receipt.senderName}</span> for{' '}
        <span className="font-semibold">{receipt.recipientName}</span> on{' '}
        <span className="font-semibold">{receipt.timestampLabel}</span> with transaction ID:{' '}
        <span className="font-semibold">{receipt.bankTxnId}</span> via CBEBirr mobile app&apos;s{' '}
        <span className="font-semibold">{receipt.note || 'Send Money'}</span>.
      </p>

      <div className="mt-7 flex justify-center">
        <DeterministicQrSvg seed={receipt.bankTxnId} />
      </div>

      <div className="mt-7 pt-3 flex items-center justify-center gap-4">
        <div className="leading-none text-left">
          <div className="text-[11px] font-bold text-[#111827] tracking-wide">CBE</div>
          <div className="text-[24px] font-extrabold italic text-[#111827] -mt-1">Birr</div>
        </div>
        <div className="text-left leading-tight">
          <div className="text-[15px] text-[#7a828c] font-normal">Commercial Bank of Ethiopia</div>
          <div className="text-[11px] text-[#9aa1aa]">The Bank You Can Always Rely On!</div>
        </div>
      </div>
    </div>
  );
};

export const ReceiptViewerModal: React.FC<ReceiptViewerModalProps> = ({
  request,
  initialIndex = 0,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    setActiveIndex(initialIndex);
  }, [request, initialIndex]);

  useEffect(() => {
    if (!request) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && request.receipts.length > 1) {
        setActiveIndex((idx) => (idx + 1) % request.receipts.length);
      } else if (e.key === 'ArrowLeft' && request.receipts.length > 1) {
        setActiveIndex((idx) => (idx - 1 + request.receipts.length) % request.receipts.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [request, onClose]);

  if (!request) return null;

  const receipts = request.receipts;
  const activeReceipt = receipts[activeIndex] || receipts[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0e0e0e] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt image for transaction ${request.transactionId}`}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="fixed top-4 right-4 z-10 p-2 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        aria-label="Close receipt viewer"
      >
        <X className="w-5 h-5" />
      </button>

      {receipts.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((idx) => (idx - 1 + receipts.length) % receipts.length);
            }}
            className="fixed left-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Previous receipt"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((idx) => (idx + 1) % receipts.length);
            }}
            className="fixed right-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Next receipt"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center">
        {activeReceipt ? (
          <ReceiptCard receipt={activeReceipt} />
        ) : (
          <div className="text-sm text-[#9cb0c2]">No receipt image attached to this request.</div>
        )}
      </div>
    </div>
  );
};
