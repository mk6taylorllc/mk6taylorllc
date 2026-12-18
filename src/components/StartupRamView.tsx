import React, { useMemo, useState } from 'react';
import { Check, Search, Zap } from 'lucide-react';
import { AppliedTuneUpState, DiagnosticRig } from '../types/diagnostic';

interface StartupRamViewProps {
  rig: DiagnosticRig;
  applied: AppliedTuneUpState | null;
  selectedStartupIds: string[];
  selectedRamIds: string[];
  onToggleStartupSelection: (id: string) => void;
  onToggleRamSelection: (id: string) => void;
  onApplySelectedCleanup: () => void;
}

export const StartupRamView: React.FC<StartupRamViewProps> = ({
  rig,
  applied,
  selectedStartupIds,
  selectedRamIds,
  onToggleStartupSelection,
  onToggleRamSelection,
  onApplySelectedCleanup,
}) => {
  const [activeTab, setActiveTab] = useState<'startup' | 'ram'>('startup');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const disabledStartupIds = applied?.disabledStartupIds ?? [];
  const trimmedRamIds = applied?.trimmedRamIds ?? [];

  const filteredStartups = useMemo(() => {
    return rig.startupEntries.filter((item) => {
      const matchesQuery =
        query.trim() === '' ||
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        item.publisher.toLowerCase().includes(query.toLowerCase());
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesQuery && matchesCat;
    });
  }, [rig.startupEntries, query, categoryFilter]);

  const filteredRam = useMemo(() => {
    return rig.ramHogs.filter((item) => {
      const matchesQuery =
        query.trim() === '' ||
        item.friendlyName.toLowerCase().includes(query.toLowerCase()) ||
        item.processName.toLowerCase().includes(query.toLowerCase());
      return matchesQuery;
    });
  }, [rig.ramHogs, query]);

  const queuedBootSavedSec =
    rig.startupEntries
      .filter((s) => selectedStartupIds.includes(s.id) && !disabledStartupIds.includes(s.id))
      .reduce((acc, s) => acc + s.bootImpactMs, 0) / 1000;

  const queuedRamSavedGb =
    (rig.ramHogs
      .filter((r) => selectedRamIds.includes(r.id) && !trimmedRamIds.includes(r.id))
      .reduce((acc, r) => acc + r.reclaimableMb, 0) +
      rig.startupEntries
        .filter((s) => selectedStartupIds.includes(s.id) && !disabledStartupIds.includes(s.id))
        .reduce((acc, s) => acc + s.idleRamMb * 0.35, 0)) /
    1024;

  const categories = ['all', 'RGB & Peripherals', 'Game Launcher', 'Overlay & Telemetry', 'Cloud Sync'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Startup Bloat & Background RAM Hogs
          </h1>
          <p className="text-sm text-zinc-400">
            Select auto-start suites and idle memory consumers to include in your reversible cleanup queue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs font-mono tabular-nums text-zinc-400">
            Queue Savings:{' '}
            <span className="text-white font-semibold">
              -{queuedBootSavedSec.toFixed(1)}s boot
            </span>{' '}
            ·{' '}
            <span className="text-white font-semibold">
              +{queuedRamSavedGb.toFixed(1)} GB RAM
            </span>
          </div>
          <button
            type="button"
            onClick={onApplySelectedCleanup}
            disabled={queuedBootSavedSec === 0 && queuedRamSavedGb === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Apply Cleanup to Script Queue</span>
          </button>
        </div>
      </div>

      {/* Controls Bar: Segmented View Switch + Search + Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#111115] border border-[#27272A] rounded-md self-start">
          <button
            type="button"
            onClick={() => setActiveTab('startup')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'startup'
                ? 'bg-[#1A1A20] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Startup Bloat ({rig.startupEntries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ram')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              activeTab === 'ram'
                ? 'bg-[#1A1A20] text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Background RAM Hogs ({rig.ramHogs.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeTab === 'startup' && (
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter startup entries by category"
              className="px-3 py-2 text-xs bg-[#111115] border border-[#27272A] rounded-md text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeTab === 'startup'
                  ? 'Filter startup apps...'
                  : 'Filter background processes...'
              }
              className="pl-8 pr-3 py-2 text-xs bg-[#111115] border border-[#27272A] rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#0070F3] w-56"
            />
          </div>
        </div>
      </div>

      {/* High-Density Data Table */}
      <section className="border border-[#27272A] rounded-lg bg-[#111115] overflow-hidden">
        {activeTab === 'startup' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#27272A] text-xs text-zinc-400 bg-[#0F141E]">
                  <th className="py-3 pl-5 pr-2 font-medium w-10">Fix</th>
                  <th className="py-3 px-4 font-medium">Startup Application</th>
                  <th className="py-3 px-4 font-medium">Category & Registry Key</th>
                  <th className="py-3 px-3 font-medium text-right whitespace-nowrap">Boot Delay</th>
                  <th className="py-3 px-3 font-medium text-right whitespace-nowrap">Idle RAM</th>
                  <th className="py-3 pl-3 pr-5 font-medium text-right whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] text-sm">
                {filteredStartups.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-zinc-400">
                      No startup entries match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredStartups.map((item) => {
                    const isAlreadyDisabled = disabledStartupIds.includes(item.id);
                    const isChecked = selectedStartupIds.includes(item.id);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#16161A] transition-colors"
                      >
                        <td className="py-3 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={isAlreadyDisabled || isChecked}
                            disabled={isAlreadyDisabled}
                            onChange={() => onToggleStartupSelection(item.id)}
                            aria-label={`Select ${item.name} for startup cleanup`}
                            className="w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3]"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <p
                            className={`font-medium ${
                              isAlreadyDisabled
                                ? 'line-through text-zinc-500'
                                : 'text-white'
                            }`}
                          >
                            {item.name}
                          </p>
                          <p className="text-xs text-zinc-400 mt-0.5 max-w-xs">
                            {item.reason}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-400 max-w-[260px] xl:max-w-[340px]">
                          <p className="text-zinc-300">{item.category}</p>
                          <p
                            title={item.location}
                            className="font-mono text-[11px] text-zinc-500 mt-0.5 truncate"
                          >
                            {item.location}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                          +{(item.bootImpactMs / 1000).toFixed(2)}s
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                          {item.idleRamMb} MB
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right text-xs whitespace-nowrap">
                          {isAlreadyDisabled ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                              <Check className="w-3.5 h-3.5" />
                              <span>Disabled</span>
                            </span>
                          ) : item.recommendedDisable ? (
                            <span className="text-amber-400 font-medium">
                              Recommended Disable
                            </span>
                          ) : (
                            <span className="text-zinc-400">Optional</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#27272A] text-xs text-zinc-400 bg-[#0F141E]">
                  <th className="py-3 pl-5 pr-2 font-medium w-10">Trim</th>
                  <th className="py-3 px-4 font-medium">Process</th>
                  <th className="py-3 px-4 font-medium text-right">Working Set</th>
                  <th className="py-3 px-4 font-medium text-right">Reclaimable</th>
                  <th className="py-3 px-4 font-medium text-right">Idle CPU</th>
                  <th className="py-3 px-5 font-medium">Actionable Guidance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A] text-sm">
                {filteredRam.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-zinc-400">
                      No background processes match your search.
                    </td>
                  </tr>
                ) : (
                  filteredRam.map((proc) => {
                    const isTrimmed = trimmedRamIds.includes(proc.id);
                    const isChecked = selectedRamIds.includes(proc.id);

                    return (
                      <tr key={proc.id} className="hover:bg-[#16161A] transition-colors">
                        <td className="py-3 pl-5 pr-2">
                          <input
                            type="checkbox"
                            checked={isTrimmed || isChecked}
                            disabled={isTrimmed || !proc.canAutoTrim}
                            onChange={() => onToggleRamSelection(proc.id)}
                            aria-label={`Select ${proc.friendlyName} to trim background memory`}
                            className="w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3] disabled:opacity-40"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <p
                            className={`font-medium ${
                              isTrimmed ? 'line-through text-zinc-500' : 'text-white'
                            }`}
                          >
                            {proc.friendlyName}
                          </p>
                          <p className="font-mono text-xs text-zinc-500 mt-0.5">
                            {proc.processName} · {proc.category}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-200 whitespace-nowrap">
                          {proc.workingSetMb.toLocaleString()} MB
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-400 font-medium whitespace-nowrap">
                          {isTrimmed ? 'Reclaimed' : `${proc.reclaimableMb.toLocaleString()} MB`}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-300 whitespace-nowrap">
                          {proc.cpuPercent.toFixed(1)}%
                        </td>
                        <td className="py-3 px-5 text-xs text-zinc-400 max-w-sm">
                          {proc.recommendedAction}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
