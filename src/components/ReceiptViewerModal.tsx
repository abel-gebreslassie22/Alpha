import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Receipt,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BankTransferRequest, ReceiptAttachment } from '../types';
import { formatAmount } from '../lib/i18n';

interface ReceiptViewerModalProps {
  request: BankTransferRequest | null;
  onClose: () => void;
  onConfirmClick?: (req: BankTransferRequest) => void;
  onRejectClick?: (req: BankTransferRequest) => void;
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
      <svg width="164" height="164" viewBox="0 0 21 21" className="block">
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#111827" /> : null
          )
        )}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="bg-white border border-[#e5e7eb] rounded px-1.5 py-0.5 shadow-sm text-[9px] font-bold text-[#7c1d6f]">
          Birr
        </div>
      </div>
    </div>
  );
};

const ReceiptCard: React.FC<{ receipt: ReceiptAttachment; zoom: number }> = ({ receipt, zoom }) => {
  const scaleStyle = { transform: `scale(${zoom})`, transformOrigin: 'top center' };

  if (receipt.kind === 'uploaded_image' && receipt.fileUrl) {
    return (
      <div style={scaleStyle} className="max-w-[560px] bg-[#18212b] border border-[#3a4b5c] rounded shadow-2xl p-2">
        <img
          src={receipt.fileUrl}
          alt={receipt.fileName}
          referrerPolicy="no-referrer"
          className="max-h-[75vh] w-auto object-contain rounded"
        />
      </div>
    );
  }

  if (receipt.kind === 'amharic_sms') {
    return (
      <div style={scaleStyle} className="w-[460px] max-w-full bg-[#f5f6f8] text-[#1f2933] rounded-md shadow-xl p-6 border border-[#d9e2ec]">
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
      <div style={scaleStyle} className="w-[380px] max-w-full bg-[#121316] text-[#e5e7eb] rounded-2xl shadow-2xl overflow-hidden border border-[#2d3139]">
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
    <div style={scaleStyle} className="w-[370px] max-w-full bg-white text-[#1f2937] rounded-xl shadow-2xl overflow-hidden border border-[#e5e7eb]">
      <div className="bg-[#7b1e7a] text-white px-5 pt-4 pb-8 relative">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-base font-semibold leading-tight">Thank you</div>
            <div className="text-xs text-white/85">Success</div>
          </div>
          <div className="w-7 h-7 rounded-full border border-white/40 flex items-center justify-center text-xs font-bold">
            X
          </div>
        </div>
        <div className="absolute left-1/2 -bottom-6 -translate-x-1/2 w-12 h-12 rounded-full bg-[#7b1e7a] border-4 border-white flex items-center justify-center shadow">
          <Check className="w-6 h-6 text-white" strokeWidth={3} />
        </div>
      </div>

      <div className="pt-9 px-5 pb-5">
        <div className="border border-[#e5e7eb] rounded-lg p-4 bg-[#fafafa]">
          <div className="text-[11px] text-[#6b7280] mb-1.5">Transaction Summary</div>
          <p className="text-[13px] leading-relaxed text-[#111827]">
            ETB {formatAmount(receipt.amount)}.00 has been debited from{' '}
            <span className="font-semibold">{receipt.senderName}</span> for{' '}
            <span className="font-semibold">{receipt.recipientName}</span> on{' '}
            {receipt.timestampLabel} with transaction ID:{' '}
            <span className="font-mono font-semibold">{receipt.bankTxnId}</span> via CBEBirr mobile
            app&apos;s {receipt.note || 'Send Money'}.
          </p>
        </div>

        <div className="mt-4 flex justify-center">
          <DeterministicQrSvg seed={receipt.bankTxnId} />
        </div>

        <div className="mt-4 pt-3 border-t border-[#e5e7eb] flex items-center justify-center gap-3">
          <div className="text-left leading-tight">
            <div className="text-sm font-bold text-[#7b1e7a]">CBE Birr</div>
            <div className="text-[10px] text-[#4b5563]">Commercial Bank of Ethiopia</div>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#f3f4f6] grid grid-cols-3 text-center text-[11px] text-[#4b5563]">
          <div className="flex flex-col items-center gap-1">
            <Receipt className="w-4 h-4 text-[#7b1e7a]" />
            <span>Receipt</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Download className="w-4 h-4 text-[#7b1e7a]" />
            <span>Download</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Share2 className="w-4 h-4 text-[#7b1e7a]" />
            <span>Share</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ReceiptViewerModal: React.FC<ReceiptViewerModalProps> = ({
  request,
  onClose,
  onConfirmClick,
  onRejectClick,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoom, setZoom] = useState(1);

  if (!request) return null;

  const receipts = request.receipts;
  const activeReceipt = receipts[activeIndex] || receipts[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt viewer for transaction ${request.transactionId}`}
    >
      <div className="flex items-center justify-between px-5 py-3 bg-[#1d2732] border-b border-[#344656]">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap">
            <FileText className="w-4 h-4 text-[#17a2b8]" />
            <span>Payment Receipt</span>
          </div>
          <span className="text-xs text-[#9cb0c2] font-mono tabular-nums truncate">
            ID: {request.transactionId} · {request.fullName} · {formatAmount(request.amount)}{' '}
            {request.currency}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeReceipt?.fileUrl && (
            <a
              href={activeReceipt.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1.5 text-xs bg-[#2c3a47] hover:bg-[#384959] text-[#d9e2ec] rounded inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open file</span>
            </a>
          )}

          {request.status === 'Pending' && onConfirmClick && onRejectClick && (
            <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConfirmClick(request);
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#17a2b8] hover:bg-[#138a9d] text-white rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirm</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRejectClick(request);
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#9e333c] hover:bg-[#b83b46] text-white rounded transition-colors cursor-pointer"
              >
                Reject
              </button>
            </>
          )}

          <div className="flex items-center border border-[#3a4d5f] rounded overflow-hidden ml-2">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
              className="p-1.5 text-[#c9d6e2] hover:bg-[#2c3b49] cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-[#c9d6e2]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              className="p-1.5 text-[#c9d6e2] hover:bg-[#2c3b49] cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#c9d6e2] hover:text-white hover:bg-[#2c3b49] rounded ml-1 cursor-pointer"
            aria-label="Close receipt viewer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {receipts.length > 1 && (
        <div className="flex items-center gap-2 px-5 py-2 bg-[#161e27] border-b border-[#2b3a48]">
          {receipts.map((rcpt, idx) => (
            <button
              key={rcpt.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-3 py-1.5 text-xs rounded transition-colors cursor-pointer ${
                idx === activeIndex
                  ? 'bg-[#17a2b8] text-white font-medium'
                  : 'bg-[#253340] text-[#9cb0c2] hover:text-white'
              }`}
            >
              {rcpt.title} ({rcpt.fileName})
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-auto flex items-start justify-center p-8">
        {activeReceipt ? (
          <ReceiptCard receipt={activeReceipt} zoom={zoom} />
        ) : (
          <div className="text-sm text-[#9cb0c2] py-16">
            No receipt image attached to this request.
          </div>
        )}
      </div>
    </div>
  );
};
