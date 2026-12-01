import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
  Copy,
} from 'lucide-react';
import type { BankRecord, BankTransferRequest } from '../types';
import { exportToCsv, formatAmount, formatProcessingDuration } from '../lib/i18n';
import { CubeLoader } from './CubeLoader';
import { ConfirmRequestModal, RejectRequestModal } from './ActionModals';
import { ReceiptViewerModal } from './ReceiptViewerModal';

export type TransferViewMode =
  | 'pending-deposits'
  | 'deposit-requests'
  | 'pending-withdrawals'
  | 'withdrawal-requests';

interface ColumnDef {
  key: string;
  label: string;
  sortable?: boolean;
}

const PENDING_DEPOSIT_COLUMNS: ColumnDef[] = [
  { key: 'processingTime', label: 'PROCESSING TIME', sortable: true },
  { key: 'amount', label: 'AMOUNT', sortable: true },
  { key: 'confirm', label: 'CONFIRM' },
  { key: 'userInfo', label: 'USER INFO' },
  { key: 'transactionId', label: 'TRANSACTION ID' },
  { key: 'reject', label: 'REJECT' },
  { key: 'currency', label: 'CURRENCY' },
  { key: 'fullName', label: 'FIRST NAME, SURNAME, PATRONYMIC' },
  { key: 'userId', label: 'USER ID' },
  { key: 'agentPaymentDetails', label: "AGENT'S PAYMENT DETAILS" },
  { key: 'provider', label: 'PROVIDER' },
  { key: 'bankName', label: 'BANK NAME' },
  { key: 'dateOfCreation', label: 'DATE OF CREATION', sortable: true },
];

const PENDING_WITHDRAWAL_COLUMNS: ColumnDef[] = [
  { key: 'processingTime', label: 'PROCESSING TIME', sortable: true },
  { key: 'amount', label: 'AMOUNT', sortable: true },
  { key: 'confirm', label: 'CONFIRM' },
  { key: 'userInfo', label: 'USER INFO' },
  { key: 'userId', label: 'USER ID' },
  { key: 'reject', label: 'REJECT' },
  { key: 'transactionId', label: 'TRANSACTION ID' },
  { key: 'currency', label: 'CURRENCY' },
  { key: 'timeOfDeposit', label: 'TIME OF WITHDRAWAL', sortable: true },
  { key: 'fullName', label: 'FIRST NAME, SURNAME, PATRONYMIC' },
  { key: 'provider', label: 'PROVIDER' },
  { key: 'bankName', label: 'BANK NAME' },
];

function getHistoryColumns(isWithdrawal: boolean): ColumnDef[] {
  return [
    { key: 'processingTime', label: 'TIME OF PROCESSING', sortable: true },
    { key: 'amount', label: 'AMOUNT' },
    { key: 'userInfo', label: 'USER INFO' },
    { key: 'status', label: 'STATUS' },
    { key: 'userId', label: 'USER ID' },
    { key: 'fullName', label: 'FIRST NAME, SURNAME, PATRONYMIC' },
    { key: 'transactionId', label: 'TRANSACTION ID' },
    { key: 'currency', label: 'CURRENCY' },
    { key: 'agentPaymentDetails', label: "AGENT'S PAYMENT DETAILS" },
    { key: 'provider', label: 'PROVIDER' },
    { key: 'bankName', label: 'BANK NAME' },
    { key: 'dateOfCreation', label: 'DATE OF CREATION', sortable: true },
    { key: 'timeOfDeposit', label: isWithdrawal ? 'TIME OF WITHDRAWAL' : 'TIME OF DEPOSIT', sortable: true },
    { key: 'admin', label: 'ADMIN' },
  ];
}

function formatTodayDotRange(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}.${mm}.${yyyy} 00:00 ~ ${dd}.${mm}.${yyyy} 23:59`;
}

function parseDotDateTimeToIsoPrefix(val: string): string | null {
  const trimmed = val.trim();
  const dotMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})(?:\s+(\d{2}:\d{2}))?/);
  if (dotMatch) {
    const [, dd, mm, yyyy, hhmm] = dotMatch;
    return `${yyyy}-${mm}-${dd} ${hhmm || '00:00'}`;
  }
  const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}:\d{2}))?/);
  if (isoMatch) {
    return `${isoMatch[1]} ${isoMatch[2] || '00:00'}`;
  }
  return null;
}

interface TransferRequestsViewProps {
  mode: TransferViewMode;
  token: string;
  banks: BankRecord[];
  onDataMutated: () => void;
}

export const TransferRequestsView: React.FC<TransferRequestsViewProps> = ({
  mode,
  token,
  banks,
  onDataMutated,
}) => {
  const isPending = mode === 'pending-deposits' || mode === 'pending-withdrawals';
  const isWithdrawal = mode === 'pending-withdrawals' || mode === 'withdrawal-requests';
  const endpointBase = isWithdrawal ? '/api/withdrawals' : '/api/deposits';

  const title =
    mode === 'pending-deposits'
      ? 'PENDING DEPOSIT REQUESTS'
      : mode === 'deposit-requests'
      ? 'DEPOSIT REQUESTS'
      : mode === 'pending-withdrawals'
      ? 'PENDING WITHDRAWAL REQUESTS'
      : 'WITHDRAWAL REQUESTS';

  // Filters
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [dateRangeEnabled, setDateRangeEnabled] = useState(false);
  const [dateRangeText, setDateRangeText] = useState(() => formatTodayDotRange());
  const [dateFilterField, setDateFilterField] = useState<'created' | 'changed' | 'deposit'>('created');
  const [filterId, setFilterId] = useState('');
  const [filterUserId, setFilterUserId] = useState('');
  const [filterAdmin, setFilterAdmin] = useState('');
  const [filterAmount, setFilterAmount] = useState('');
  const [filterUserInfo, setFilterUserInfo] = useState('');
  const [filterProcessingTime, setFilterProcessingTime] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterCountry, setFilterCountry] = useState('All');
  const [filterCurrency, setFilterCurrency] = useState('All');
  const [filterProvider, setFilterProvider] = useState('All');
  const [filterPartner, setFilterPartner] = useState('All');
  const [filterOfficial, setFilterOfficial] = useState('All');
  const [filterBankId, setFilterBankId] = useState('All');
  const [autoUpdate, setAutoUpdate] = useState(true);

  // Table state
  const [rows, setRows] = useState<BankTransferRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const baseColumns = useMemo(
    () =>
      mode === 'pending-deposits'
        ? PENDING_DEPOSIT_COLUMNS
        : mode === 'pending-withdrawals'
        ? PENDING_WITHDRAWAL_COLUMNS
        : getHistoryColumns(isWithdrawal),
    [mode, isWithdrawal]
  );

  const [columnOrder, setColumnOrder] = useState<string[]>(baseColumns.map((c) => c.key));
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [colSettingsOpen, setColSettingsOpen] = useState(false);
  const [dragColKey, setDragColKey] = useState<string | null>(null);

  const [sortKey, setSortKey] = useState<string>('dateOfCreation');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [receiptRequest, setReceiptRequest] = useState<BankTransferRequest | null>(null);
  const [receiptIndex, setReceiptIndex] = useState(0);
  const [confirmRequest, setConfirmRequest] = useState<BankTransferRequest | null>(null);
  const [rejectRequest, setRejectRequest] = useState<BankTransferRequest | null>(null);

  useEffect(() => {
    setColumnOrder(baseColumns.map((c) => c.key));
    setHiddenCols(new Set());
    setCurrentPage(1);
    setFilterStatus('All');
    setDateRangeEnabled(false);
    setDateRangeText(formatTodayDotRange());
  }, [baseColumns]);

  const fetchRows = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (isPending) {
          params.set('pendingOnly', 'true');
          if (month.trim()) params.set('month', month.trim());
        } else {
          if (filterStatus !== 'All') params.set('status', filterStatus);
          if (dateRangeEnabled && dateRangeText.trim()) {
            const parts = dateRangeText.split('~').map((p) => p.trim());
            const parsedFrom = parts[0] ? parseDotDateTimeToIsoPrefix(parts[0]) : null;
            const parsedTo = parts[1] ? parseDotDateTimeToIsoPrefix(parts[1]) : null;
            if (parsedFrom) params.set('dateFrom', parsedFrom);
            if (parsedTo) params.set('dateTo', parsedTo);
            params.set('dateFilterField', dateFilterField);
          }
        }
        if (filterId.trim()) params.set('id', filterId.trim());
        if (filterUserId.trim()) params.set('userId', filterUserId.trim());
        if (filterAdmin.trim()) params.set('admin', filterAdmin.trim());
        if (filterAmount.trim()) params.set('amount', filterAmount.trim());
        if (filterUserInfo.trim()) params.set('userInfo', filterUserInfo.trim());
        if (filterCountry !== 'All') params.set('country', filterCountry);
        if (filterCurrency !== 'All') params.set('currency', filterCurrency);
        if (filterProvider !== 'All') params.set('provider', filterProvider);
        if (filterPartner !== 'All') params.set('partner', filterPartner);
        if (filterOfficial !== 'All') params.set('official', filterOfficial);
        if (filterBankId !== 'All') params.set('bankId', filterBankId);

        const res = await fetch(`${endpointBase}?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Connection failed. Please refresh and try again.');
        const data = await res.json();
        setRows(data.items || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load records.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [
      endpointBase,
      token,
      isPending,
      month,
      dateRangeEnabled,
      dateRangeText,
      dateFilterField,
      filterId,
      filterUserId,
      filterAdmin,
      filterAmount,
      filterUserInfo,
      filterStatus,
      filterCountry,
      filterCurrency,
      filterProvider,
      filterPartner,
      filterOfficial,
      filterBankId,
    ]
  );

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  // Fast 4s AutoUpdate polling on pending views so bots & operators see injected requests right away
  useEffect(() => {
    if (!isPending || !autoUpdate) return;
    const timer = setInterval(() => {
      fetchRows(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [isPending, autoUpdate, fetchRows]);

  const orderedVisibleColumns = useMemo(() => {
    const map = new Map(baseColumns.map((c) => [c.key, c]));
    return columnOrder
      .map((key) => map.get(key))
      .filter((col): col is ColumnDef => Boolean(col) && !hiddenCols.has(col!.key));
  }, [baseColumns, columnOrder, hiddenCols]);

  const sortedRows = useMemo(() => {
    const copy = [...rows].filter((r) => {
      if (!filterProcessingTime.trim()) return true;
      return formatProcessingDuration(r.processingMinutes)
        .toLowerCase()
        .includes(filterProcessingTime.trim().toLowerCase());
    });
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') cmp = a.amount - b.amount;
      else if (sortKey === 'processingTime') cmp = a.processingMinutes - b.processingMinutes;
      else if (sortKey === 'transactionId') cmp = a.transactionId.localeCompare(b.transactionId);
      else if (sortKey === 'userId') cmp = a.userId.localeCompare(b.userId);
      else if (sortKey === 'fullName') cmp = a.fullName.localeCompare(b.fullName);
      else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'dateOfChange') cmp = a.dateOfChange.localeCompare(b.dateOfChange);
      else if (sortKey === 'timeOfDeposit') cmp = a.timeOfDeposit.localeCompare(b.timeOfDeposit);
      else cmp = a.dateOfCreation.localeCompare(b.dateOfCreation);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [rows, filterProcessingTime, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const paginatedRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalAmount = useMemo(() => sortedRows.reduce((s, r) => s + r.amount, 0), [sortedRows]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleColumnDrop = (targetKey: string) => {
    if (!dragColKey || dragColKey === targetKey) return;
    setColumnOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(dragColKey);
      const toIdx = next.indexOf(targetKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, dragColKey);
      return next;
    });
    setDragColKey(null);
  };

  const toggleColVisibility = (key: string) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleConfirmSubmit = async (transactionId: string, comment?: string, amount?: number) => {
    const res = await fetch(`${endpointBase}/${transactionId}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment, amount }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Confirm failed.');
    }
    if (isPending) {
      setRows((prev) => prev.filter((r) => r.transactionId !== transactionId));
    }
    await fetchRows(true);
    onDataMutated();
  };

  const handleRejectSubmit = async (transactionId: string, comment: string) => {
    const res = await fetch(`${endpointBase}/${transactionId}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ comment }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Reject failed.');
    }
    if (isPending) {
      setRows((prev) => prev.filter((r) => r.transactionId !== transactionId));
    }
    await fetchRows(true);
    onDataMutated();
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleExport = (ext: 'csv' | 'xls' | 'xlsx') => {
    const exportCols = orderedVisibleColumns.filter((c) => c.key !== 'confirm' && c.key !== 'reject');
    const headers = exportCols.map((c) => c.label);
    const dataRows = sortedRows.map((row) =>
      exportCols.map((col) => {
        switch (col.key) {
          case 'processingTime':
            return formatProcessingDuration(row.processingMinutes);
          case 'amount':
            return row.amount;
          case 'userInfo':
            return `${row.userPhone} ${row.userComment || ''} ${row.adminComment || ''}`.trim();
          case 'transactionId':
            return row.transactionId;
          case 'status':
            return row.status;
          case 'currency':
            return row.currency;
          case 'fullName':
            return row.fullName;
          case 'userId':
            return row.userId;
          case 'agentPaymentDetails':
            return JSON.stringify(row.agentPaymentDetails);
          case 'provider':
            return row.provider;
          case 'bankName':
            return row.bankName;
          case 'dateOfCreation':
            return row.dateOfCreation;
          case 'dateOfChange':
            return row.dateOfChange;
          case 'timeOfDeposit':
            return row.timeOfDeposit;
          case 'admin':
            return row.admin || '';
          default:
            return '';
        }
      })
    );
    exportToCsv(`${mode}_${new Date().toISOString().slice(0, 10)}.${ext}`, headers, dataRows);
  };

  const renderCell = (row: BankTransferRequest, colKey: string) => {
    switch (colKey) {
      case 'processingTime':
        return (
          <span className="tabular-nums text-[#e1e8f0] whitespace-nowrap">
            {formatProcessingDuration(row.processingMinutes)}
          </span>
        );
      case 'amount':
        return (
          <span className="tabular-nums font-medium text-white whitespace-nowrap">
            {row.amount}
          </span>
        );
      case 'confirm':
        return (
          <button
            type="button"
            data-action="confirm"
            data-transaction-id={row.transactionId}
            onClick={() => setConfirmRequest(row)}
            className="text-[#26c6da] hover:text-[#67e8f9] underline font-medium cursor-pointer whitespace-nowrap"
          >
            Confirm
          </button>
        );
      case 'reject':
        return (
          <button
            type="button"
            data-action="reject"
            data-transaction-id={row.transactionId}
            onClick={() => setRejectRequest(row)}
            className="text-[#26c6da] hover:text-[#67e8f9] underline font-medium cursor-pointer whitespace-nowrap"
          >
            Reject
          </button>
        );
      case 'userInfo':
        if (row.type === 'withdrawal') {
          const recipientName = row.userComment || row.fullName;
          const nameCopyKey = `${row.transactionId}-name`;
          const phoneCopyKey = `${row.transactionId}-phone`;
          return (
            <div className="min-w-[230px] text-center space-y-1 leading-snug">
              <div className="inline-flex items-center justify-center gap-1.5 text-[11px] text-[#e2ebf3]">
                <span className="font-medium">የገንዘብ ተቀባዩ ሙሉ ስም</span>
                <span>{recipientName}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(nameCopyKey, recipientName)}
                  title="Copy recipient name"
                  className="text-[#cbd5e1] hover:text-white cursor-pointer"
                >
                  {copiedKey === nameCopyKey ? <Check className="w-3 h-3 text-[#4ade80]" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <div className="inline-flex items-center justify-center gap-1.5 text-[11px] text-[#e2ebf3]">
                <span className="font-medium">የእርስዎ የሲቢኢ ብር የስልክ ቁጥር</span>
                <span className="font-mono tabular-nums">{row.userPhone}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(phoneCopyKey, row.userPhone)}
                  title="Copy phone number"
                  className="text-[#cbd5e1] hover:text-white cursor-pointer"
                >
                  {copiedKey === phoneCopyKey ? <Check className="w-3 h-3 text-[#4ade80]" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              {row.adminComment && (
                <div className="text-[11px] text-[#fca5a5] break-words">{row.adminComment}</div>
              )}
            </div>
          );
        }

        // Deposit USER INFO format matching screenshots
        return (
          <div className="min-w-[235px] max-w-[300px] text-center space-y-1 leading-snug">
            {row.receipts.map((rcpt, idx) => (
              <div key={rcpt.id} className="space-y-0.5">
                <div className="text-[11px] text-white font-medium">
                  የተላለፈበትን ደረሰኝ ያያይዙ{row.receipts.length > 1 ? ` ${idx + 1}` : !isPending ? ':' : ''}
                </div>
                <div className="inline-flex items-center justify-center">
                  <a
                    href={rcpt.fileUrl || `/api/receipts/${rcpt.fileName}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      setReceiptIndex(idx);
                      setReceiptRequest(row);
                    }}
                    className="text-[#38bdf8] hover:text-[#7dd3fc] underline font-mono text-[11px]"
                  >
                    {rcpt.fileName}
                  </a>
                </div>
              </div>
            ))}

            <div className="inline-flex items-center justify-center gap-1.5 text-[11px] text-[#e2ebf3]">
              <span className="font-medium">
                የእርስዎ የሲቢኢ ብር የስልክ ቁጥር{!isPending ? ':' : ''}
              </span>
              <span className="font-mono tabular-nums">{row.userPhone}</span>
              {isPending && (
                <button
                  type="button"
                  onClick={() => handleCopy(`${row.transactionId}-phone`, row.userPhone)}
                  title="Copy phone number"
                  className="text-[#cbd5e1] hover:text-white cursor-pointer"
                >
                  {copiedKey === `${row.transactionId}-phone` ? (
                    <Check className="w-3 h-3 text-[#4ade80]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              )}
            </div>

            {row.adminComment && (
              <div className="text-[11px] text-[#fca5a5] break-words">{row.adminComment}</div>
            )}
          </div>
        );
      case 'transactionId':
        return <span className="font-mono tabular-nums text-[#e1e8f0]">{row.transactionId}</span>;
      case 'status':
        return (
          <span
            className={`font-normal whitespace-nowrap ${
              row.status === 'Rejected' || row.status === 'Error'
                ? 'text-[#fca5a5]'
                : row.status === 'Pending'
                ? 'text-[#fde68a]'
                : 'text-[#e2ebf3]'
            }`}
          >
            {row.status}
          </span>
        );
      case 'currency':
        return <span className="text-[#e1e8f0]">{row.currency}</span>;
      case 'fullName':
        return <span className="text-[#e1e8f0]">{row.fullName}</span>;
      case 'userId':
        return <span className="font-mono tabular-nums text-[#e1e8f0]">{row.userId}</span>;
      case 'agentPaymentDetails':
        return (
          <span
            className="font-mono text-[11px] text-[#cbd5e1] block max-w-[270px] break-all"
            title={JSON.stringify(row.agentPaymentDetails)}
          >
            {JSON.stringify(row.agentPaymentDetails)}
          </span>
        );
      case 'provider':
        return <span className="text-[#cbd5e1] max-w-[150px] block">{row.provider}</span>;
      case 'bankName':
        return <span className="text-[#e1e8f0] whitespace-nowrap">{row.bankName}</span>;
      case 'dateOfCreation':
        return (
          <span className="font-mono tabular-nums text-[#cbd5e1] whitespace-nowrap">
            {row.dateOfCreation}
          </span>
        );
      case 'dateOfChange':
        return (
          <span className="font-mono tabular-nums text-[#cbd5e1] whitespace-nowrap">
            {row.dateOfChange}
          </span>
        );
      case 'timeOfDeposit':
        return (
          <span className="font-mono tabular-nums text-[#cbd5e1] whitespace-nowrap">
            {row.timeOfDeposit}
          </span>
        );
      case 'admin':
        return <span className="text-[#cbd5e1]">{row.admin || '-'}</span>;
      default:
        return null;
    }
  };

  const filterInputClass =
    'h-9 px-3 text-xs bg-[#68798b] text-white placeholder-[#dce4ec] border border-[#738496]/60 rounded-[2px] focus:outline-none focus:border-[#00a6b8]';
  const filterSelectClass =
    'h-9 px-3 text-xs bg-[#68798b] text-white border border-[#738496]/60 rounded-[2px] focus:outline-none focus:border-[#00a6b8]';
  const hasRows = sortedRows.length > 0;

  return (
    <div className="px-6 pt-2 pb-8 space-y-4">
      <div className="bg-[#47586b] rounded-[2px] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[13px] font-semibold tracking-wide text-white uppercase">
            {title}
          </h2>
        </div>

        {/* Filter Bar inside inset dark slate container */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCurrentPage(1);
            fetchRows();
            onDataMutated();
          }}
          className="bg-[#3e4c5b] p-3 space-y-2.5"
        >
          {isPending ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="relative flex items-center h-9 px-3 bg-[#68798b] border border-[#738496]/60 rounded-[2px] focus-within:border-[#00a6b8]">
                  <input
                    type="text"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    placeholder="YYYY-MM"
                    aria-label="Filter month"
                    className="w-full pr-5 bg-transparent text-xs text-white text-center tabular-nums focus:outline-none"
                  />
                  <div className="relative flex items-center justify-center shrink-0">
                    <Calendar className="w-3.5 h-3.5 text-[#e2ebf3] pointer-events-none" />
                    <input
                      type="month"
                      value={/^\d{4}-\d{2}$/.test(month) ? month : ''}
                      onChange={(e) => setMonth(e.target.value)}
                      aria-label="Choose month"
                      className="absolute inset-0 w-5 h-5 opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={filterId}
                  onChange={(e) => setFilterId(e.target.value)}
                  placeholder="ID"
                  className={filterInputClass}
                />
                <input
                  type="text"
                  value={filterUserId}
                  onChange={(e) => setFilterUserId(e.target.value)}
                  placeholder="User ID"
                  className={filterInputClass}
                />
                <input
                  type="text"
                  value={filterUserInfo}
                  onChange={(e) => setFilterUserInfo(e.target.value)}
                  placeholder="User info"
                  className={filterInputClass}
                />
              </div>

              {isWithdrawal ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={filterProcessingTime}
                      onChange={(e) => setFilterProcessingTime(e.target.value)}
                      placeholder="Processing time"
                      className={filterInputClass}
                    />
                    <select
                      value={filterProvider}
                      onChange={(e) => setFilterProvider(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">All providers</option>
                      <option value="RishiTea Ethiopia CBEbirr Melbet">RishiTea Ethiopia CBEbirr Melbet</option>
                    </select>
                    <select
                      value={filterOfficial}
                      onChange={(e) => setFilterOfficial(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">Select refferal</option>
                      <option value="Alpha tsegay">Alpha tsegay</option>
                      <option value="Sarahel Tsegay">Sarahel Tsegay</option>
                    </select>
                    <select
                      value={filterBankId}
                      onChange={(e) => setFilterBankId(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">All banks</option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} #{b.id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
                    <select
                      value={filterCurrency}
                      onChange={(e) => setFilterCurrency(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">Available currencies</option>
                      <option value="ETB">ETB</option>
                    </select>

                    {/* AutoUpdate ON/OFF toggle */}
                    <div className="h-9 px-1 flex items-center gap-3">
                      <span className="text-xs text-[#e2ebf3]">AutoUpdate</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoUpdate}
                        onClick={() => setAutoUpdate((v) => !v)}
                        className={`inline-flex items-center gap-1.5 h-6 px-1.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                          autoUpdate
                            ? 'bg-[#00a6b8] text-white flex-row'
                            : 'bg-[#56687c] text-[#cbd5e1] flex-row-reverse'
                        }`}
                      >
                        <span className="px-1">{autoUpdate ? 'ON' : 'OFF'}</span>
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm shrink-0" />
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="sm:col-span-2 lg:col-span-2 w-full h-9 bg-[#00a6b8] hover:bg-[#0093a6] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
                    >
                      APPLY
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <select
                      value={filterProvider}
                      onChange={(e) => setFilterProvider(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">All providers</option>
                      <option value="RishiTea Ethiopia CBEbirr Melbet">RishiTea Ethiopia CBEbirr Melbet</option>
                      <option value="KuluTsu Ethiopia Telebirr Wallet">KuluTsu Ethiopia Telebirr Wallet</option>
                    </select>
                    <select
                      value={filterPartner}
                      onChange={(e) => setFilterPartner(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">All partners</option>
                      <option value="Melbet ET">Melbet ET</option>
                    </select>
                    <select
                      value={filterBankId}
                      onChange={(e) => setFilterBankId(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">All banks</option>
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bankName} #{b.id}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterCurrency}
                      onChange={(e) => setFilterCurrency(e.target.value)}
                      className={filterSelectClass}
                    >
                      <option value="All">Available currencies</option>
                      <option value="ETB">ETB</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-center">
                    {/* AutoUpdate ON/OFF toggle */}
                    <div className="sm:col-span-2 lg:col-span-2 h-9 px-1 flex items-center gap-3">
                      <span className="text-xs text-[#e2ebf3]">AutoUpdate</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoUpdate}
                        onClick={() => setAutoUpdate((v) => !v)}
                        className={`inline-flex items-center gap-1.5 h-6 px-1.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer ${
                          autoUpdate
                            ? 'bg-[#00a6b8] text-white flex-row'
                            : 'bg-[#56687c] text-[#cbd5e1] flex-row-reverse'
                        }`}
                      >
                        <span className="px-1">{autoUpdate ? 'ON' : 'OFF'}</span>
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm shrink-0" />
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="sm:col-span-2 lg:col-span-2 w-full h-9 bg-[#00a6b8] hover:bg-[#0093a6] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
                    >
                      APPLY
                    </button>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <div className="relative flex items-center h-9 px-3 bg-[#68798b] border border-[#738496]/60 rounded-[2px] focus-within:border-[#00a6b8]">
                  <input
                    type="text"
                    value={dateRangeText}
                    onChange={(e) => {
                      setDateRangeText(e.target.value);
                      setDateRangeEnabled(true);
                    }}
                    placeholder="DD.MM.YYYY 00:00 ~ DD.MM.YYYY 23:59"
                    className="w-full pr-5 bg-transparent text-xs text-white focus:outline-none text-center tabular-nums"
                  />
                  <Calendar className="w-3.5 h-3.5 text-[#e2ebf3] shrink-0 pointer-events-none" />
                </div>

                <select
                  value={dateFilterField}
                  onChange={(e) => setDateFilterField(e.target.value as 'created' | 'changed' | 'deposit')}
                  className={filterSelectClass}
                >
                  <option value="created">Filter by date created</option>
                  <option value="changed">Filter by date of change</option>
                  <option value="deposit">
                    {isWithdrawal ? 'Filter by time of withdrawal' : 'Filter by time of deposit'}
                  </option>
                </select>

                <input
                  type="text"
                  value={filterId}
                  onChange={(e) => setFilterId(e.target.value)}
                  placeholder="ID"
                  className={filterInputClass}
                />
                <input
                  type="text"
                  value={filterUserId}
                  onChange={(e) => setFilterUserId(e.target.value)}
                  placeholder="User ID"
                  className={filterInputClass}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  value={filterAdmin}
                  onChange={(e) => setFilterAdmin(e.target.value)}
                  placeholder="Admin"
                  className={filterInputClass}
                />
                <input
                  type="text"
                  value={filterAmount}
                  onChange={(e) => setFilterAmount(e.target.value)}
                  placeholder="Amount"
                  className={filterInputClass}
                />
                <input
                  type="text"
                  value={filterUserInfo}
                  onChange={(e) => setFilterUserInfo(e.target.value)}
                  placeholder="User info"
                  className={filterInputClass}
                />
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={filterSelectClass}
                >
                  <option value="All">All statuses</option>
                  <option value="OK">OK</option>
                  <option value="Error">Error</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Pending">Pending</option>
                  <option value="Refund">Refund</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <select
                  value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  className={filterSelectClass}
                >
                  <option value="All">All countries</option>
                  <option value="Ethiopia">Ethiopia</option>
                </select>
                <select
                  value={filterCurrency}
                  onChange={(e) => setFilterCurrency(e.target.value)}
                  className={filterSelectClass}
                >
                  <option value="All">Available currencies</option>
                  <option value="ETB">ETB</option>
                </select>
                <select
                  value={filterProvider}
                  onChange={(e) => setFilterProvider(e.target.value)}
                  className={filterSelectClass}
                >
                  <option value="All">All providers</option>
                  <option value="RishiTea Ethiopia CBEbirr Melbet">RishiTea Ethiopia CBEbirr Melbet</option>
                  <option value="KuluTsu Ethiopia Telebirr Wallet">KuluTsu Ethiopia Telebirr Wallet</option>
                </select>
                <select
                  value={filterOfficial}
                  onChange={(e) => setFilterOfficial(e.target.value)}
                  className={filterSelectClass}
                >
                  <option value="All">Select refferal</option>
                  <option value="Alpha tsegay">Alpha tsegay</option>
                  <option value="Sarahel Tsegay">Sarahel Tsegay</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <select
                  value={filterBankId}
                  onChange={(e) => setFilterBankId(e.target.value)}
                  className={`${filterSelectClass} sm:col-span-2 lg:col-span-2`}
                >
                  <option value="All">All banks</option>
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} #{b.id}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="sm:col-span-2 lg:col-span-2 w-full h-9 bg-[#00a6b8] hover:bg-[#0093a6] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
                >
                  APPLY
                </button>
              </div>
            </>
          )}
        </form>

        {/* Toolbar: COLUMN SETTINGS & CSV / XLS / XLSX */}
        <div className="bg-[#3e4c5b] p-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setColSettingsOpen((v) => !v)}
            className="h-9 px-4 bg-[#00a6b8] hover:bg-[#0093a6] text-white text-[11px] font-semibold tracking-wider uppercase rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>COLUMN SETTINGS</span>
            {colSettingsOpen ? (
              <ChevronsUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronsDown className="w-3.5 h-3.5" />
            )}
          </button>

          <div className="flex items-center divide-x divide-[#3e4c5b] rounded-[2px] overflow-hidden">
            <button
              type="button"
              disabled={!hasRows}
              onClick={() => handleExport('csv')}
              className={`h-9 px-3.5 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                hasRows
                  ? 'bg-[#00a6b8] hover:bg-[#0093a6] text-white cursor-pointer'
                  : 'bg-[#4f7b89] text-[#9ec4cf] cursor-not-allowed'
              }`}
            >
              CSV
            </button>
            <button
              type="button"
              disabled={!hasRows}
              onClick={() => handleExport('xls')}
              className={`h-9 px-3.5 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                hasRows
                  ? 'bg-[#00a6b8] hover:bg-[#0093a6] text-white cursor-pointer'
                  : 'bg-[#4f7b89] text-[#9ec4cf] cursor-not-allowed'
              }`}
            >
              XLS
            </button>
            <button
              type="button"
              disabled={!hasRows}
              onClick={() => handleExport('xlsx')}
              className={`h-9 px-3.5 text-[11px] font-semibold tracking-wider uppercase transition-colors ${
                hasRows
                  ? 'bg-[#00a6b8] hover:bg-[#0093a6] text-white cursor-pointer'
                  : 'bg-[#4f7b89] text-[#9ec4cf] cursor-not-allowed'
              }`}
            >
              XLSX
            </button>
          </div>
        </div>

        {/* Expandable Column Settings */}
        {colSettingsOpen && (
          <div className="bg-[#3a4856] border border-[#56687c] rounded-[2px] p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {baseColumns.map((col) => {
                const checked = !hiddenCols.has(col.key);
                return (
                  <label
                    key={col.key}
                    className="inline-flex items-center gap-2 text-xs text-[#e2ebf3] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleColVisibility(col.key)}
                      className="accent-[#00a6b8] w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="truncate">{col.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {loading ? (
          <CubeLoader label="Loading requests..." />
        ) : error ? (
          <div className="py-10 text-center text-xs text-[#fca5a5]">{error}</div>
        ) : sortedRows.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-xs font-semibold text-white">No data</p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#e2ebf3]">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="w-7 h-7 flex items-center justify-center rounded-[2px] bg-[#3e4c5b] disabled:opacity-40 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-[2px] font-mono tabular-nums text-xs cursor-pointer ${
                      page === currentPage
                        ? 'bg-[#00a6b8] text-white font-semibold'
                        : 'bg-[#3e4c5b] text-[#cbd5e1] hover:text-white'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="w-7 h-7 flex items-center justify-center rounded-[2px] bg-[#3e4c5b] disabled:opacity-40 text-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="tabular-nums">
                Showing from {(currentPage - 1) * pageSize + 1} to{' '}
                {Math.min(currentPage * pageSize, sortedRows.length)} of {sortedRows.length}
              </div>

              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-8 px-3 bg-[#68798b] text-white border border-[#738496]/60 rounded-[2px] text-xs font-mono tabular-nums min-w-[140px]"
              >
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </div>

            {/* Data Table */}
            <div className="overflow-x-auto border border-[#56687c]">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#3a4856] text-[#e2ebf3] uppercase tracking-wider">
                    {orderedVisibleColumns.map((col) => (
                      <th
                        key={col.key}
                        draggable
                        onDragStart={() => setDragColKey(col.key)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleColumnDrop(col.key)}
                        className={`px-3 py-2.5 text-center font-semibold border-b border-r border-[#56687c] last:border-r-0 select-none ${
                          dragColKey === col.key ? 'opacity-50 bg-[#00a6b8]/20' : ''
                        }`}
                      >
                        <div className="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                          {col.sortable ? (
                            <button
                              type="button"
                              onClick={() => handleSort(col.key)}
                              className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                            >
                              <span>{col.label}</span>
                              <ArrowUpDown className="w-3 h-3 text-[#b8c7d4]" />
                            </button>
                          ) : (
                            <span>{col.label}</span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {paginatedRows.map((row) => {
                    const isAgedAlert = isPending && row.processingMinutes >= 30;
                    return (
                      <tr
                        key={row.transactionId}
                        data-transaction-id={row.transactionId}
                        data-status={row.status}
                        className={`border-b border-[#56687c] transition-colors ${
                          isAgedAlert
                            ? 'bg-[#7a2f2f] hover:bg-[#8a3535]'
                            : 'bg-[#4f6073] hover:bg-[#586b80]'
                        }`}
                      >
                        {orderedVisibleColumns.map((col) => (
                          <td
                            key={col.key}
                            className="px-3 py-2.5 text-center border-r border-[#5d7084] last:border-r-0 align-middle"
                          >
                            {renderCell(row, col.key)}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>

                <tfoot>
                  <tr className="bg-[#939fa9] text-white font-semibold border-t border-[#6b7b8c]">
                    {orderedVisibleColumns.map((col) => (
                      <td
                        key={col.key}
                        className="px-3 py-2.5 text-center border-r border-[#7c8a97] last:border-r-0 font-mono tabular-nums"
                      >
                        {col.key === 'amount'
                          ? formatAmount(totalAmount)
                          : col.key === 'userId'
                          ? 'TOTAL:'
                          : ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>

      <ReceiptViewerModal
        request={receiptRequest}
        initialIndex={receiptIndex}
        onClose={() => setReceiptRequest(null)}
      />

      <ConfirmRequestModal
        request={confirmRequest}
        onClose={() => setConfirmRequest(null)}
        onSubmit={handleConfirmSubmit}
      />

      <RejectRequestModal
        request={rejectRequest}
        onClose={() => setRejectRequest(null)}
        onSubmit={handleRejectSubmit}
      />
    </div>
  );
};
