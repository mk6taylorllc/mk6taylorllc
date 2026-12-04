import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Package,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Video,
} from 'lucide-react';
import {
  WINGET_APPS,
  WINGET_CATEGORY_LABELS,
  WingetCategory,
  generateWingetCmdLauncher,
  generateWingetOneLiner,
  generateWingetPs1,
} from '../data/wingetApps';
import { downloadTextFile } from '../utils/scriptGenerators';

interface AppInstallerViewProps {
  onOpenRemoteBooking: () => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: Array<WingetCategory | 'all'> = [
  'all',
  'gaming',
  'diagnostics',
  'creator',
  'utilities',
  'remote',
];

export const AppInstallerView: React.FC<AppInstallerViewProps> = ({
  onOpenRemoteBooking,
  onNotify,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    WINGET_APPS.filter((a) => a.presets.includes('gaming')).map((a) => a.id)
  );
  const [activePreset, setActivePreset] = useState<'gaming' | 'creator' | 'bench' | 'custom'>(
    'gaming'
  );
  const [categoryFilter, setCategoryFilter] = useState<WingetCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeUpgradeAll, setIncludeUpgradeAll] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WINGET_APPS.filter((app) => {
      if (categoryFilter !== 'all' && app.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.publisher.toLowerCase().includes(q) ||
        app.wingetId.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchQuery]);

  const applyPreset = (preset: 'gaming' | 'creator' | 'bench') => {
    setActivePreset(preset);
    setSelectedIds(
      WINGET_APPS.filter((a) => a.presets.includes(preset)).map((a) => a.id)
    );
  };

  const toggleApp = (id: string) => {
    setActivePreset('custom');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const oneLiner = useMemo(
    () => generateWingetOneLiner(selectedIds, includeUpgradeAll),
    [selectedIds, includeUpgradeAll]
  );

  const canBuild = selectedIds.length > 0 || includeUpgradeAll;

  const handleCopyOneLiner = async () => {
    if (!canBuild) return;
    try {
      await navigator.clipboard.writeText(oneLiner);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
      onNotify('Copied winget PowerShell command. Paste into Windows Terminal to install.');
    } catch {
      onNotify('Copy blocked - download the .cmd or .ps1 launcher instead.');
    }
  };

  const handleDownloadCmd = () => {
    if (!canBuild) return;
    downloadTextFile(
      'Run-Mk6Taylor-Apps.cmd',
      generateWingetCmdLauncher(selectedIds, includeUpgradeAll),
      'text/plain;charset=utf-8'
    );
    onNotify(
      `Downloaded Run-Mk6Taylor-Apps.cmd (${selectedIds.length} apps). Double-click on Windows to install via official Microsoft winget.`
    );
  };

  const handleDownloadPs1 = () => {
    if (!canBuild) return;
    downloadTextFile(
      'Mk6Taylor-Apps.ps1',
      generateWingetPs1(selectedIds, includeUpgradeAll),
      'text/plain;charset=utf-8'
    );
    onNotify('Downloaded Mk6Taylor-Apps.ps1. Right-click -> Run with PowerShell.');
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <section className="rounded-lg border border-[#27272A] bg-[#111115] p-6 lg:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#2E90FF]">
              <Package className="w-4 h-4 shrink-0" />
              <span>Powered by Official Microsoft Winget · Zero Third-Party Bundles</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              1-Click Essential Gaming &amp; Creator App Installer
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
              Setting up a fresh Windows install or new custom build? Pick your apps below and install official signed releases straight from each vendor using Windows&apos; built-in <span className="font-mono text-zinc-200">winget</span> package manager.
            </p>
          </div>
        </div>

        {/* Preset Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#27272A]">
          <span className="text-xs font-medium text-zinc-400 mr-1">Quick Packs:</span>
          {(
            [
              { id: 'gaming', label: 'New Gaming PC Pack' },
              { id: 'creator', label: 'Creator & Streamer Pack' },
              { id: 'bench', label: 'Mk6Taylor Bench & Remote Pack' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                activePreset === p.id
                  ? 'bg-[#0070F3] border-[#0070F3] text-white'
                  : 'bg-[#1A1A20] border-[#27272A] text-zinc-300 hover:text-white hover:border-zinc-500'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setActivePreset('custom');
              setSelectedIds([]);
            }}
            className="px-3 py-1.5 rounded-md text-xs font-medium text-zinc-400 hover:text-white bg-[#0A0A0B] border border-[#27272A] transition-colors"
          >
            Clear All
          </button>
        </div>
      </section>

      {/* Main Two-Column App Picker + Download Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: App Catalog (8 cols) */}
        <div className="xl:col-span-8 space-y-4">
          {/* Category Filters & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111115] border border-[#27272A] rounded-md">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#0070F3] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat === 'all' ? 'All Apps' : WINGET_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search apps or winget ID..."
                className="pl-8 pr-3 py-2 text-xs bg-[#111115] border border-[#27272A] rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#0070F3] w-full sm:w-56"
              />
            </div>
          </div>

          {/* Apps Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredApps.map((app) => {
              const checked = selectedIds.includes(app.id);
              return (
                <label
                  key={app.id}
                  className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[#16161A] border-[#0070F3]'
                      : 'bg-[#111115] border-[#27272A] hover:border-zinc-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleApp(app.id)}
                    className="mt-1 w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3] shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white truncate">
                        {app.name}
                      </span>
                      <span className="text-[11px] text-zinc-500 shrink-0">
                        {app.publisher}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      {app.description}
                    </p>
                    <p className="font-mono text-[11px] text-[#2E90FF] truncate">
                      {app.wingetId}
                    </p>
                  </div>
                </label>
              );
            })}
          </section>
        </div>

        {/* Right: Sticky Installer Box (4 cols) */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
          <div className="border border-[#0070F3]/60 rounded-lg bg-[#16161A] p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#27272A]">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Your App Bundle
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Official vendor installers via winget
                </p>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-[#2E90FF]">
                {selectedIds.length}
              </span>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeUpgradeAll}
                onChange={(e) => setIncludeUpgradeAll(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3]"
              />
              <span>
                <span className="font-medium text-white flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-[#2E90FF]" />
                  <span>Also update all existing apps</span>
                </span>
                <span className="text-zinc-400 block mt-0.5">
                  Runs <span className="font-mono">winget upgrade --all</span> after installing.
                </span>
              </span>
            </label>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={!canBuild}
                onClick={handleDownloadCmd}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download 1-Click Installer (.cmd)</span>
              </button>

              <button
                type="button"
                disabled={!canBuild}
                onClick={handleDownloadPs1}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span>Download PowerShell Script (.ps1)</span>
              </button>

              <button
                type="button"
                disabled={!canBuild}
                onClick={handleCopyOneLiner}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md text-xs font-medium text-zinc-300 bg-[#0E0E11] hover:bg-[#1A1A20] border border-[#27272A] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                {copiedCmd ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedCmd ? 'Copied PowerShell Command' : 'Copy 1-Line PowerShell Command'}</span>
              </button>
            </div>

            {canBuild && (
              <div className="pt-3 border-t border-[#27272A] space-y-1.5">
                <p className="text-[11px] font-medium text-zinc-400">
                  Live Winget Command Preview
                </p>
                <pre className="p-3 rounded-md bg-[#0A0A0B] border border-[#27272A] font-mono text-[11px] text-zinc-300 overflow-x-auto max-h-28 leading-relaxed whitespace-pre-wrap break-all">
                  {oneLiner}
                </pre>
              </div>
            )}

            <div className="pt-3 border-t border-[#27272A] space-y-1.5 text-xs text-zinc-400">
              <p className="font-medium text-zinc-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>100% Official Vendor Sources</span>
              </p>
              <p className="leading-relaxed">
                Uses Microsoft&apos;s built-in <span className="font-mono text-zinc-300">winget</span> repository - no mirrored downloads, no adware wrappers.
              </p>
            </div>
          </div>

          {/* Remote Setup Conversion Card */}
          <div className="border border-[#27272A] rounded-lg bg-[#111115] p-5 space-y-3">
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Fresh Build or Streamer Setup?</p>
              <h3 className="text-sm font-semibold text-white">
                Need OBS Audio, FanControl Curves &amp; BIOS Dialed In?
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Book a live 60-minute remote session with Taylor (Mon–Fri evenings 6–9 PM MT &amp; Saturday mornings).
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRemoteBooking}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white bg-[#1A1A20] hover:bg-[#22222A] border border-[#0070F3]/50 transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-[#2E90FF]" />
              <span>Request $85 Remote Setup</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
