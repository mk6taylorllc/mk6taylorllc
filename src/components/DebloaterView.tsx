import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
  Terminal,
  Video,
} from 'lucide-react';
import {
  DEBLOAT_CATEGORY_META,
  DEBLOAT_TWEAKS,
  DebloatCategory,
} from '../data/debloatTweaks';
import {
  generateCustomDebloatPs1,
  generateOneClickCmdLauncher,
  generateRevertPs1,
} from '../utils/debloatGenerator';
import { downloadTextFile } from '../utils/scriptGenerators';

const MK6TAYLOR_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Mk6Taylor_LLC_Logo-tiny_bea8cc2c.png`;

interface DebloaterViewProps {
  onOpenRemoteBooking: () => void;
  onJumpToScanner: () => void;
  onNotify: (msg: string) => void;
}

const CATEGORIES: Array<DebloatCategory | 'all'> = [
  'all',
  'apps',
  'privacy',
  'gaming',
  'ui',
  'services',
];

export const DebloaterView: React.FC<DebloaterViewProps> = ({
  onOpenRemoteBooking,
  onJumpToScanner,
  onNotify,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    DEBLOAT_TWEAKS.filter((t) => t.presets.includes('recommended')).map((t) => t.id)
  );
  const [activePreset, setActivePreset] = useState<'recommended' | 'minimal' | 'esports' | 'custom'>(
    'recommended'
  );
  const [categoryFilter, setCategoryFilter] = useState<DebloatCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [includeRestorePoint, setIncludeRestorePoint] = useState(true);
  const [expandedCodeIds, setExpandedCodeIds] = useState<string[]>([]);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [copiedPs1, setCopiedPs1] = useState(false);
  const [copiedOneLiner, setCopiedOneLiner] = useState(false);
  const [hostSource, setHostSource] = useState<'netlify' | 'github'>('netlify');
  const [githubUser, setGithubUser] = useState('Mk6Taylor');
  const [githubRepo, setGithubRepo] = useState('Mk6Taylor-WinDebloat');

  const guiScriptUrl =
    hostSource === 'netlify'
      ? 'https://mk6taylor.xyz/win.ps1'
      : `https://raw.githubusercontent.com/${githubUser.trim() || 'Mk6Taylor'}/${githubRepo.trim() || 'Mk6Taylor-WinDebloat'}/main/Mk6Taylor-GUI.ps1`;

  const oneLineCommand = `irm ${guiScriptUrl} | iex`;

  const handleCopyOneLiner = async () => {
    try {
      await navigator.clipboard.writeText(oneLineCommand);
      setCopiedOneLiner(true);
      setTimeout(() => setCopiedOneLiner(false), 2000);
      onNotify('Copied 1-line PowerShell GUI command. Paste into Windows Terminal (Admin).');
    } catch {
      onNotify('Copy blocked — select the command text directly.');
    }
  };

  const handleDownloadWpfGui = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}win.ps1`);
      if (!res.ok) throw new Error('Could not load GUI script');
      const text = await res.text();
      downloadTextFile('Mk6Taylor-GUI.ps1', text, 'text/plain;charset=utf-8');
      onNotify('Downloaded Mk6Taylor-GUI.ps1. Right-click -> Run with PowerShell or push straight to GitHub.');
    } catch {
      onNotify('Could not fetch win.ps1.');
    }
  };

  const handleDownloadReadme = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}GITHUB_README.md`);
      if (!res.ok) throw new Error('Could not load README');
      const text = await res.text();
      downloadTextFile('README.md', text, 'text/markdown;charset=utf-8');
      onNotify('Downloaded GitHub README.md ready for your Mk6Taylor-WinDebloat repository.');
    } catch {
      onNotify('Could not fetch /GITHUB_README.md.');
    }
  };

  const applyPreset = (preset: 'recommended' | 'minimal' | 'esports') => {
    const ids = DEBLOAT_TWEAKS.filter((t) => t.presets.includes(preset)).map((t) => t.id);
    setSelectedIds(ids);
    setActivePreset(preset);
  };

  const toggleTweak = (id: string) => {
    setActivePreset('custom');
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleExpandCode = (id: string) => {
    setExpandedCodeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const filteredTweaks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DEBLOAT_TWEAKS.filter((t) => {
      const catMatch = categoryFilter === 'all' || t.category === categoryFilter;
      const queryMatch =
        q === '' ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [categoryFilter, searchQuery]);

  const fullPs1Script = useMemo(
    () => generateCustomDebloatPs1(selectedIds, includeRestorePoint),
    [selectedIds, includeRestorePoint]
  );

  const handleDownloadCmd = () => {
    if (selectedIds.length === 0) return;
    const cmdContent = generateOneClickCmdLauncher(selectedIds, includeRestorePoint);
    downloadTextFile('Run-Mk6Taylor-Debloat.cmd', cmdContent, 'text/plain;charset=utf-8');
    onNotify(
      `Downloaded Run-Mk6Taylor-Debloat.cmd (${selectedIds.length} tweaks). Double-click it on Windows and click Yes on Admin prompt.`
    );
  };

  const handleDownloadPs1 = () => {
    if (selectedIds.length === 0) return;
    downloadTextFile('Mk6Taylor-Debloat.ps1', fullPs1Script, 'text/plain;charset=utf-8');
    onNotify(`Downloaded Mk6Taylor-Debloat.ps1 with ${selectedIds.length} selected tweaks.`);
  };

  const handleDownloadRevert = () => {
    if (selectedIds.length === 0) return;
    const revertScript = generateRevertPs1(selectedIds);
    downloadTextFile('Mk6Taylor-Revert.ps1', revertScript, 'text/plain;charset=utf-8');
    onNotify('Downloaded Mk6Taylor-Revert.ps1 to undo your selected tweaks anytime.');
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(fullPs1Script);
      setCopiedPs1(true);
      setTimeout(() => setCopiedPs1(false), 2000);
      onNotify('Copied full PowerShell script to clipboard.');
    } catch {
      onNotify('Clipboard access blocked — use Download .ps1 instead.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner: Free Win11Debloat-style All-in-One Script Builder */}
      <section className="rounded-lg border border-[#1F2937] bg-[#121721] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="text-emerald-400 font-semibold">100% Free &amp; Open Script</span>
                <span aria-hidden="true">·</span>
                <span>Windows 10 &amp; 11</span>
                <span aria-hidden="true">·</span>
                <span>Anti-Cheat &amp; Defender Safe</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
                Mk6Taylor All-In-One Windows Debloater &amp; Gaming Optimizer
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
                Pick the exact bloatware removals, AI/telemetry blocks, and low-latency gaming tweaks you want below, then download a single double-click Windows launcher (<span className="font-mono text-slate-200">.cmd</span>) or auditable PowerShell script (<span className="font-mono text-slate-200">.ps1</span>). Because browsers can&apos;t touch Windows directly, your custom script runs locally on your PC with an automatic System Restore Point.
              </p>
            </div>

            {/* 1-Click Presets */}
            <div className="space-y-2 pt-2 border-t border-[#1F2937]">
              <p className="text-xs text-slate-400">Quick Presets</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('recommended')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'recommended'
                      ? 'bg-[#182438] border-blue-500 text-slate-100'
                      : 'bg-[#0E131C] border-[#1F2937] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  Gaming Recommended
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('minimal')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'minimal'
                      ? 'bg-[#182438] border-blue-500 text-slate-100'
                      : 'bg-[#0E131C] border-[#1F2937] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  Safe &amp; Minimal
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('esports')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'esports'
                      ? 'bg-[#182438] border-blue-500 text-slate-100'
                      : 'bg-[#0E131C] border-[#1F2937] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  Competitive Esports
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds([]);
                    setActivePreset('custom');
                  }}
                  className="px-3 py-2 text-xs text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#1B2026] border-t lg:border-t-0 lg:border-l border-[#1F2937] p-6 flex flex-col items-center justify-between gap-4">
            <div className="flex-1 flex items-center justify-center py-2">
              <img
                src={MK6TAYLOR_LOGO}
                alt="Mk6Taylor LLC — Custom PC Builds & IT Solutions"
                referrerPolicy="no-referrer"
                className="w-44 sm:w-48 max-w-full h-auto object-contain"
              />
            </div>
            <div className="w-full pt-3 border-t border-[#2A3340] flex items-center justify-between text-xs">
              <a
                href="https://mk6taylor.xyz/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-medium transition-colors"
              >
                <span>mk6taylor.xyz</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={onJumpToScanner}
                className="text-slate-300 hover:text-white transition-colors"
              >
                PC Health Scan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Native Windows WPF Desktop GUI — 1-Line PowerShell Command (WinUtil / Win11Debloat Style) */}
      <section className="rounded-lg border border-[#243248] bg-[#121721] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="text-blue-400 font-semibold">Native Windows Desktop GUI</span>
              <span aria-hidden="true">·</span>
              <span>Built-in .NET WPF (No .exe install)</span>
              <span aria-hidden="true">·</span>
              <span>Live CPU/GPU/XMP Detection</span>
            </div>
            <h2 className="text-base font-semibold text-slate-100">
              Launch the Interactive Windows GUI in 1 PowerShell Line
            </h2>
            <p className="text-xs text-slate-400">
              Open <span className="text-slate-200 font-medium">Windows Terminal (Admin)</span> or{' '}
              <span className="text-slate-200 font-medium">PowerShell (Admin)</span> and paste this command—just like Win11Debloat &amp; WinUtil:
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#0B0E14] border border-[#1F2937] rounded-md self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setHostSource('netlify')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                hostSource === 'netlify'
                  ? 'bg-[#1D283A] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Hosted on mk6taylor.xyz
            </button>
            <button
              type="button"
              onClick={() => setHostSource('github')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                hostSource === 'github'
                  ? 'bg-[#1D283A] text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              GitHub Raw URL
            </button>
          </div>
        </div>

        {hostSource === 'github' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400">GitHub Username / Org</label>
              <input
                type="text"
                value={githubUser}
                onChange={(e) => setGithubUser(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-slate-400">GitHub Repository Name</label>
              <input
                type="text"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 bg-[#090C11] border border-[#1F2937] rounded-md px-4 py-3 font-mono text-xs sm:text-sm text-blue-300 overflow-x-auto whitespace-nowrap select-all">
            {oneLineCommand}
          </div>
          <button
            type="button"
            onClick={handleCopyOneLiner}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedOneLiner ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copiedOneLiner ? 'Copied Command' : 'Copy 1-Line Command'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1F2937] text-xs">
          <span className="text-slate-400">
            Test the native desktop window locally right now or publish it straight to GitHub:
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadWpfGui}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Mk6Taylor-GUI.ps1</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadReadme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-300 bg-[#0E131C] hover:bg-[#172030] border border-[#1F2937] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download GitHub README.md</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Builder Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Categorized Tweak Selector (8 cols) */}
        <div className="xl:col-span-8 space-y-4">
          {/* Category Filter + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#121721] border border-[#1F2937] rounded-md">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#1D283A] text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'all' ? 'All' : DEBLOAT_CATEGORY_META[cat].label.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tweaks (Copilot, HAGS...)"
                className="pl-8 pr-3 py-2 text-xs bg-[#121721] border border-[#1F2937] rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-60"
              />
            </div>
          </div>

          {/* Tweaks List */}
          <section className="border border-[#1F2937] rounded-lg bg-[#121721] divide-y divide-[#1F2937]">
            {filteredTweaks.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No tweaks match your search. Clear your filter to see all {DEBLOAT_TWEAKS.length} options.
              </div>
            ) : (
              filteredTweaks.map((tweak) => {
                const isSelected = selectedIds.includes(tweak.id);
                const isCodeOpen = expandedCodeIds.includes(tweak.id);

                return (
                  <div key={tweak.id} className="p-4 sm:px-5 transition-colors hover:bg-[#151C29]">
                    <div className="flex items-start gap-3.5">
                      <input
                        id={`tweak-${tweak.id}`}
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleTweak(tweak.id)}
                        className="mt-1 w-4 h-4 rounded border-[#334155] bg-[#0B0E14] text-blue-600 focus:ring-blue-500 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`tweak-${tweak.id}`}
                            className="text-sm font-medium text-slate-100 cursor-pointer"
                          >
                            {tweak.name}
                          </label>
                          <div className="flex items-center gap-2.5 text-xs shrink-0">
                            <span
                              className={
                                tweak.safety === 'Safe'
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-amber-400 font-medium'
                              }
                            >
                              {tweak.safety}
                            </span>
                            {tweak.win11Only && (
                              <>
                                <span className="text-slate-600" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-slate-400">Win 11</span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleExpandCode(tweak.id)}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-200 transition-colors"
                              aria-expanded={isCodeOpen}
                            >
                              <span>Code</span>
                              {isCodeOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {tweak.description}
                        </p>

                        {isCodeOpen && (
                          <pre className="mt-3 p-3 rounded-md bg-[#0B0E14] border border-[#1F2937] font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
                            {tweak.applyCode.trim()}
                          </pre>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>

        {/* Right: Sticky Build & Download Launcher Panel (4 cols) */}
        <aside className="xl:col-span-4 xl:sticky xl:top-20 space-y-5">
          <div className="border border-[#1F2937] rounded-lg bg-[#121721] p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#1F2937]">
              <div>
                <h2 className="text-base font-semibold text-slate-100">
                  Your Custom Debloater
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Runs locally on Windows · Zero install
                </p>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-blue-400">
                {selectedIds.length}/{DEBLOAT_TWEAKS.length}
              </span>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRestorePoint}
                onChange={(e) => setIncludeRestorePoint(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#334155] bg-[#0B0E14] text-blue-600 focus:ring-blue-500"
              />
              <span>
                <span className="font-medium text-slate-100 block">
                  Create Windows System Restore Point First
                </span>
                <span className="text-slate-400">
                  Recommended snapshot before applying registry &amp; app changes.
                </span>
              </span>
            </label>

            {/* Primary Download Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleDownloadCmd}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download 1-Click Launcher (.cmd)</span>
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleDownloadPs1}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span>Download PowerShell Script (.ps1)</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleCopyScript}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-slate-300 bg-[#0E131C] hover:bg-[#172030] border border-[#1F2937] disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  {copiedPs1 ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedPs1 ? 'Copied' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleDownloadRevert}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-slate-300 bg-[#0E131C] hover:bg-[#172030] border border-[#1F2937] disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revert (.ps1)</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFullPreview((v) => !v)}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors pt-1"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showFullPreview ? 'Hide Full Script Preview' : 'Audit Full Generated Script'}</span>
            </button>

            <div className="pt-4 border-t border-[#1F2937] space-y-2 text-xs text-slate-400">
              <p className="font-medium text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>How to Run on Windows</span>
              </p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Download <span className="font-mono text-slate-200">Run-Mk6Taylor-Debloat.cmd</span> above.</li>
                <li>Double-click the file (if SmartScreen asks, click <span className="text-slate-200">More info -&gt; Run anyway</span>).</li>
                <li>Click <span className="text-slate-200">Yes</span> on Administrator prompt and reboot once finished.</li>
              </ol>
            </div>
          </div>

          {/* Traffic Conversion Card -> $79 Remote Tune-Up / Custom Builds */}
          <div className="border border-[#1F2937] rounded-lg bg-[#121721] p-5 space-y-3.5">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Mk6Taylor LLC · Live Hardware &amp; BIOS Service</p>
              <h3 className="text-sm font-semibold text-slate-100">
                Want BIOS XMP, ReBAR, DDU &amp; Thermals Done Live?
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Scripts handle Windows—book Taylor over AnyDesk or RustDesk for full UEFI BIOS tuning, custom fan curves, and clean GPU driver installs.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRemoteBooking}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white bg-[#1A2436] hover:bg-[#23314A] border border-[#2D3E5E] transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-blue-400" />
              <span>Book $79 Live Remote Tune-Up</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Full Script Audit Drawer */}
      {showFullPreview && (
        <section className="border border-[#1F2937] rounded-lg bg-[#0E131C] p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-mono text-slate-300">
              Mk6Taylor-Debloat.ps1 ({selectedIds.length} tweaks · 100% open &amp; auditable)
            </p>
            <button
              type="button"
              onClick={handleCopyScript}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              {copiedPs1 ? 'Copied' : 'Copy Full Script'}
            </button>
          </div>
          <pre className="p-4 rounded-md bg-[#0B0E14] border border-[#1F2937] font-mono text-xs text-slate-300 overflow-x-auto max-h-96 leading-relaxed">
            {fullPs1Script}
          </pre>
        </section>
      )}
    </div>
  );
};
