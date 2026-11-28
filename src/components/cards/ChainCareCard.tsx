'use client';

import React, { useState, useEffect } from 'react';
import { Droplet, Plus } from 'lucide-react';
import { ChainLubeRecord } from '@/types/fuel';
import { StorageService } from '@/services/googleSheetsService';
import { saveChainLubeToSupabase } from '@/services/supabaseService';

interface ChainCareCardProps {
  latestOdometer: number;
  isOwnerMode: boolean;
  onLubeLogged?: () => void;
}

export const ChainCareCard: React.FC<ChainCareCardProps> = ({
  latestOdometer,
  onLubeLogged,
}) => {
  const [record, setRecord] = useState<ChainLubeRecord>(() => StorageService.getChainLube());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formOdo, setFormOdo] = useState<number>(latestOdometer || 0);
  const [formDate, setFormDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [formBrand, setFormBrand] = useState<string>('Motul Chain Lube');
  const [formSlack, setFormSlack] = useState<boolean>(true);
  const [formNotes, setFormNotes] = useState<string>('Cleaned & lubed; slack checked at 25 mm');

  const prevLatestOdometer = React.useRef(latestOdometer);
  useEffect(() => {
    if (latestOdometer === prevLatestOdometer.current) return;
    prevLatestOdometer.current = latestOdometer;
    if (latestOdometer && latestOdometer > formOdo) {
      const t = setTimeout(() => setFormOdo(latestOdometer), 0);
      return () => clearTimeout(t);
    }
  }, [latestOdometer, formOdo]);

  const kmSinceLube = Math.max(0, (latestOdometer || record.lastLubeOdometer) - record.lastLubeOdometer);
  const remainingKm = Math.max(0, 500 - kmSinceLube);
  const progressPercent = Math.min(100, Math.round((kmSinceLube / 500) * 100));

  const isOverdue = kmSinceLube >= 500;
  const isDueSoon = kmSinceLube >= 400 && !isOverdue;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: ChainLubeRecord = {
      lastLubeOdometer: Number(formOdo),
      lastLubeDate: formDate,
      lubeBrand: formBrand,
      slackChecked: formSlack,
      notes: formNotes,
    };
    StorageService.saveChainLube(newRecord);
    saveChainLubeToSupabase(newRecord).catch(() => {});
    setRecord(newRecord);
    setIsModalOpen(false);
    if (onLubeLogged) onLubeLogged();
  };

  return (
    <>
      <div className="bg-surface border border-[var(--color-border)]/85 rounded-3xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)] relative overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              isOverdue
                ? 'bg-danger-bg text-danger-fg border border-danger/30'
                : isDueSoon
                ? 'bg-danger-bg text-danger-fg border border-danger/30'
                : 'bg-accent-bg text-accent-fg border border-accent/30'
            }`}>
              <Droplet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-ink-1">
                  500 km O-Ring Chain Care
                </h3>
                <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-surface-2 text-ink-2">
                  Manual Spec
                </span>
              </div>
              <p className="text-xs text-ink-3">
                Sealed chain lubrication & 20–30mm slack monitoring
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="px-3 py-1.5 bg-accent hover:bg-accent active:scale-95 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Lube</span>
          </button>
        </div>

        {/* Status Bar */}
        <div className="space-y-2 mb-4">
          <div className="flex justify-between items-baseline text-xs">
            <span className="text-ink-2">
              Interval: <strong className="text-ink-1">{kmSinceLube} km</strong> / 500 km
            </span>
            <span className={`font-bold ${isOverdue ? 'text-danger-fg' : isDueSoon ? 'text-warn-fg' : 'text-accent-fg'}`}>
              {isOverdue
                ? `Overdue by ${kmSinceLube - 500} km`
                : `${remainingKm} km remaining`}
            </span>
          </div>

          {/* Progress track */}
          <div className="w-full bg-surface-2 rounded-full h-3 overflow-hidden p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isOverdue
                  ? 'bg-danger'
                  : isDueSoon
                  ? 'bg-danger'
                  : 'bg-accent'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Specifications & Log Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--color-border)] text-xs">
          <div className="bg-surface-2/80 rounded-xl p-3 border border-[var(--color-border)]">
            <span className="text-xs text-ink-2 block font-medium">Last Lubed At</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-sm font-bold text-ink-1">{record.lastLubeOdometer.toLocaleString('en-IN')}</span>
              <span className="text-xs text-ink-3">km</span>
            </div>
            <span className="text-xs text-ink-3 block mt-0.5">
              {record.lastLubeDate ? new Date(record.lastLubeDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recorded'}
            </span>
          </div>

          <div className="bg-surface-2/80 rounded-xl p-3 border border-[var(--color-border)]">
            <span className="text-xs text-ink-2 block font-medium">Lubricant Used</span>
            <span className="text-sm font-bold text-ink-1 block mt-0.5 truncate">{record.lubeBrand || 'Motul/OKS Spray'}</span>
            <span className="text-xs text-ink-3 block mt-0.5">
              {record.slackChecked ? '✓ Slack 20–30mm Verified' : 'Slack check pending'}
            </span>
          </div>

          <div className="bg-surface-2/80 rounded-xl p-3 border border-[var(--color-border)]">
            <span className="text-xs text-ink-2 block font-medium">Factory Guideline</span>
            <span className="text-xs font-bold text-ink-2 block mt-0.5">Keep O-rings wet</span>
            <span className="text-xs text-ink-2 block mt-0.5 leading-tight">
              Wash with diesel/SAE 90 (50:50). Never use petrol.
            </span>
          </div>
        </div>
      </div>

      {/* Modal for Logging Chain Lube */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-surface rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-[var(--color-border)]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent-bg text-accent-fg flex items-center justify-center">
                  <Droplet className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-ink-1">Record Chain Lubrication</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-ink-3 hover:text-ink-2 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Odometer Reading (km)
                </label>
                <input
                  type="number"
                  required
                  value={formOdo}
                  onChange={(e) => setFormOdo(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="e.g. 2640"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Date of Service
                </label>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Lube Product
                </label>
                <select
                  value={formBrand}
                  onChange={(e) => setFormBrand(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] text-sm focus:outline-none focus:ring-2 focus:ring-accent bg-surface"
                >
                  <option value="Motul Chain Lube">Motul Chain Lube</option>
                  <option value="OKS Chain Lube Spray">OKS Chain Lube Spray (Bajaj Rec.)</option>
                  <option value="SAE 90 Gear Oil">SAE 90 Gear Oil</option>
                  <option value="Wurth High Performance Lube">Wurth High Performance Lube</option>
                  <option value="Other">Other Lube Spray</option>
                </select>
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <input
                  type="checkbox"
                  id="slackCheck"
                  checked={formSlack}
                  onChange={(e) => setFormSlack(e.target.checked)}
                  className="w-4 h-4 rounded text-accent-fg focus:ring-accent border-[var(--color-border)]"
                />
                <label htmlFor="slackCheck" className="text-xs text-ink-2">
                  Verified chain slackness is within <strong>20–30 mm</strong>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-2 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="e.g. Cleaned with brush before spray"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-ink-2 hover:bg-surface-2 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-accent hover:bg-accent text-white text-xs font-semibold rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  Save Lube Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
