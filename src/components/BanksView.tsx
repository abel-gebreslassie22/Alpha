import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, Upload, X } from 'lucide-react';
import type { BankDetailField, BankRecord } from '../types';
import { CubeLoader } from './CubeLoader';

interface BanksViewProps {
  token: string;
  editingBankId: string | null;
  onOpenEdit: (bankId: string) => void;
  onBackToList: () => void;
  onBanksUpdated: () => void;
}

const PROVIDERS = [
  'KuluTsu Ethiopia CBEBirr Wallet',
  'KuluTsu Ethiopia Telebirr Wallet',
  'Commercial Bank of Ethiopia Direct',
];

export const BanksView: React.FC<BanksViewProps> = ({
  token,
  editingBankId,
  onOpenEdit,
  onBackToList,
  onBanksUpdated,
}) => {
  const [banks, setBanks] = useState<BankRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Edit / Create state
  const [creatingNew, setCreatingNew] = useState(false);
  const [bankName, setBankName] = useState('');
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [active, setActive] = useState(true);
  const [details, setDetails] = useState<BankDetailField[]>([]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadJsonText, setUploadJsonText] = useState('');

  const loadBanks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/banks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to load banks');
      const data = await res.json();
      setBanks(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load banks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanks();
  }, [token]);

  useEffect(() => {
    if (!editingBankId) {
      setCreatingNew(false);
      return;
    }
    const found = banks.find((b) => b.id === editingBankId);
    if (found) {
      setBankName(found.bankName);
      setProvider(found.provider);
      setActive(found.active);
      setDetails(found.details.length ? found.details.map((d) => ({ ...d })) : [{ name: '', value: '' }]);
    }
  }, [editingBankId, banks]);

  const handleStartCreate = () => {
    setCreatingNew(true);
    setBankName('');
    setProvider(PROVIDERS[0]);
    setActive(true);
    setDetails([
      { name: 'AAA_TEL_NAME_NO', value: '' },
      { name: 'name', value: '' },
    ]);
  };

  const handleAddField = () => {
    setDetails((prev) => [...prev, { name: '', value: '' }]);
  };

  const handleRemoveField = (index: number) => {
    setDetails((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleFieldChange = (index: number, key: 'name' | 'value', val: string) => {
    setDetails((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [key]: val } : item))
    );
  };

  const handleOpenUploadModal = () => {
    const obj: Record<string, string> = {};
    for (const d of details) {
      if (d.name.trim()) obj[d.name.trim()] = d.value;
    }
    setUploadJsonText(JSON.stringify(obj, null, 2));
    setUploadModalOpen(true);
  };

  const handleApplyUploadJson = () => {
    try {
      const parsed = JSON.parse(uploadJsonText) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setError('Details JSON must be a flat key-value object.');
        return;
      }
      const nextDetails: BankDetailField[] = Object.entries(parsed).map(([k, v]) => ({
        name: k,
        value: String(v ?? ''),
      }));
      setDetails(nextDetails.length ? nextDetails : [{ name: '', value: '' }]);
      setUploadModalOpen(false);
      setError(null);
    } catch {
      setError('Invalid JSON format in details upload.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim()) {
      setError('Bank name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const url = creatingNew ? '/api/banks' : `/api/banks/${editingBankId}`;
      const method = creatingNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bankName: bankName.trim(),
          provider,
          active,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save bank configuration.');
      }
      await loadBanks();
      onBanksUpdated();
      setCreatingNew(false);
      setStatusMessage(`Saved configuration for ${bankName.trim()}.`);
      onBackToList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  if (loading && banks.length === 0) {
    return (
      <div className="p-5">
        <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-6">
          <CubeLoader label="Loading banks..." />
        </div>
      </div>
    );
  }

  // Edit / Create screen (12:26 - 12:41 in video)
  if (editingBankId || creatingNew) {
    return (
      <div className="p-5 space-y-4">
        {error && (
          <div className="bg-[#5c2329] border border-[#8e363f] text-[#ffd7db] px-4 py-2.5 text-xs rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* Left Panel: EDIT */}
            <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-5 flex flex-col justify-between">
              <div className="space-y-4">
                <h2 className="text-xs font-semibold tracking-wider text-[#d9e2ec] uppercase">
                  {creatingNew ? 'NEW BANK' : 'EDIT'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bank-name-input" className="block text-xs text-[#b8c7d4] mb-1.5">
                      Bank name
                    </label>
                    <input
                      id="bank-name-input"
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      required
                      className="w-full h-9 px-3 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="bank-provider-select" className="block text-xs text-[#b8c7d4] mb-1.5">
                      Provider
                    </label>
                    <select
                      id="bank-provider-select"
                      value={provider}
                      onChange={(e) => setProvider(e.target.value)}
                      className="w-full h-9 px-3 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-1">
                  <label className="inline-flex items-center gap-2.5 text-xs text-[#d9e2ec] cursor-pointer">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={active}
                      onClick={() => setActive((v) => !v)}
                      className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                        active ? 'bg-[#17a2b8]' : 'bg-[#46596b]'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-white transition-transform absolute top-0.5 ${
                          active ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                    <span>Active: {active ? 'Yes' : 'No'}</span>
                  </label>
                </div>
              </div>

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    onBackToList();
                  }}
                  className="text-xs text-[#9cb0c2] hover:text-white underline cursor-pointer"
                >
                  Back to List of banks
                </button>
              </div>
            </div>

            {/* Right Panel: DETAILS */}
            <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-5 space-y-4">
              <h2 className="text-xs font-semibold tracking-wider text-[#d9e2ec] uppercase">
                DETAILS
              </h2>

              <div className="space-y-3">
                {details.map((field, index) => (
                  <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-3 items-end">
                    <div>
                      <label className="block text-xs text-[#b8c7d4] mb-1">Name</label>
                      <input
                        type="text"
                        value={field.name}
                        onChange={(e) => handleFieldChange(index, 'name', e.target.value)}
                        placeholder="e.g. AAA_TEL_NAME_NO"
                        className="w-full h-9 px-3 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#b8c7d4] mb-1">Value</label>
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) => handleFieldChange(index, 'value', e.target.value)}
                        placeholder="e.g. 0937501138"
                        className="w-full h-9 px-3 text-sm bg-white text-[#1f2933] rounded-[2px] border border-[#cfd8e3] focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveField(index)}
                      disabled={details.length <= 1}
                      title="Remove field"
                      className="h-9 w-9 flex items-center justify-center bg-[#394b5c] hover:bg-[#5c2329] disabled:opacity-40 text-[#d9e2ec] rounded-[2px] transition-colors cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={handleAddField}
                  title="Add detail field"
                  className="px-4 h-8 bg-[#3d5062] hover:bg-[#4b6277] text-white rounded-[2px] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleOpenUploadModal}
                className="w-full h-9 bg-[#17a2b8] hover:bg-[#138a9d] text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>UPLOAD DETAILS</span>
              </button>
            </div>
          </div>

          <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-4">
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 bg-[#17a2b8] hover:bg-[#138a9d] disabled:opacity-60 text-white text-xs font-semibold tracking-wider uppercase rounded-[2px] transition-colors cursor-pointer"
            >
              {saving ? 'SAVING...' : 'SAVE'}
            </button>
          </div>
        </form>

        {/* JSON Upload Details Modal */}
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-md bg-[#2c3a47] border border-[#415364] rounded shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 border-b border-[#3b4d5e]">
                <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
                  Upload Details JSON
                </h3>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="text-[#9cb0c2] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-3">
                <textarea
                  rows={6}
                  value={uploadJsonText}
                  onChange={(e) => setUploadJsonText(e.target.value)}
                  className="w-full p-3 text-xs font-mono bg-[#1e2933] text-[#e2ebf3] border border-[#3c4e60] rounded focus:outline-none focus:ring-2 focus:ring-[#17a2b8]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold bg-[#46596b] hover:bg-[#52677b] text-white rounded-[2px] cursor-pointer"
                  >
                    CANCEL
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyUploadJson}
                    className="px-4 py-2 text-xs font-semibold bg-[#17a2b8] hover:bg-[#138a9d] text-white rounded-[2px] cursor-pointer"
                  >
                    APPLY JSON
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // List of banks view (12:15 - 12:25 in video)
  return (
    <div className="p-5 space-y-4">
      {statusMessage && (
        <div className="bg-[#1b4332] border border-[#2d6a4f] text-[#d8f3dc] px-4 py-2.5 text-xs rounded flex items-center justify-between">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[#d8f3dc] hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#2c3a47] border border-[#3a4b5c] rounded-[2px] p-5">
        <div className="flex items-center justify-between mb-4 gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xs font-semibold tracking-wider text-[#d9e2ec] uppercase">
              LIST OF BANKS
            </h2>
            <span className="text-xs text-[#9cb0c2] tabular-nums">
              Showing from 1 to {banks.length} of {banks.length}
            </span>
          </div>

          <button
            type="button"
            onClick={handleStartCreate}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#17a2b8] hover:bg-[#138a9d] text-white rounded-[2px] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Bank</span>
          </button>
        </div>

        <div className="overflow-x-auto border border-[#3c4e60]">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#25323e] text-[#c4d3e0] uppercase tracking-wider">
                <th className="px-4 py-3 text-center font-semibold border-b border-[#3c4e60]">ID</th>
                <th className="px-4 py-3 text-center font-semibold border-b border-[#3c4e60]">BANK NAME</th>
                <th className="px-4 py-3 text-center font-semibold border-b border-[#3c4e60]">PROVIDER</th>
                <th className="px-4 py-3 text-center font-semibold border-b border-[#3c4e60]">DATE OF CREATION</th>
                <th className="px-4 py-3 text-center font-semibold border-b border-[#3c4e60]">ACTIVE</th>
              </tr>
            </thead>
            <tbody>
              {banks.map((bank) => (
                <tr
                  key={bank.id}
                  onClick={() => onOpenEdit(bank.id)}
                  className="bg-[#344454] hover:bg-[#3e5266] border-b border-[#3f5264] transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3 text-center font-mono tabular-nums text-[#38bdf8] font-medium">
                    {bank.id}
                  </td>
                  <td className="px-4 py-3 text-center text-white font-medium">
                    {bank.bankName}
                  </td>
                  <td className="px-4 py-3 text-center text-[#c9d6e2]">
                    {bank.provider}
                  </td>
                  <td className="px-4 py-3 text-center font-mono tabular-nums text-[#c9d6e2]">
                    {bank.dateOfCreation}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={bank.active ? 'text-[#4ade80] font-medium' : 'text-[#f87171] font-medium'}>
                      {bank.active ? 'Yes' : 'No'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
