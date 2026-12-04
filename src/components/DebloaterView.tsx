import React, { useMemo, useRef, useState } from 'react';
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
  wrapPs1InCmdLauncher,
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
  const [commandSelected, setCommandSelected] = useState(false);
  const [hostSource, setHostSource] = useState<'netlify' | 'github'>('netlify');
  const [githubUser, setGithubUser] = useState('Mk6Taylor');
  const [githubRepo, setGithubRepo] = useState('Mk6Taylor-WinDebloat');
  const oneLineInputRef = useRef<HTMLInputElement | null>(null);

  const guiScriptUrl =
    hostSource === 'netlify'
      ? 'https://mk6taylor.xyz/win.ps1'
      : `https://raw.githubusercontent.com/${githubUser.trim() || 'Mk6Taylor'}/${githubRepo.trim() || 'Mk6Taylor-WinDebloat'}/main/Mk6Taylor-GUI.ps1`;

  const oneLineCommand = `irm ${guiScriptUrl} | iex`;

  // Highlight text for manual Ctrl+C instead of calling navigator.clipboard.writeText()
  // so ad-blockers like uBlock Origin do not flag legitimate PowerShell commands as ClickFix.
  const handleSelectOneLiner = () => {
    const input = oneLineInputRef.current;
    if (input) {
      input.focus();
      input.select();
      input.setSelectionRange(0, oneLineCommand.length);
    }
    setCommandSelected(true);
    setTimeout(() => setCommandSelected(false), 3000);
    onNotify('Command highlighted - press Ctrl+C to copy, then paste into Windows Terminal (Admin).');
  };

  const handleDownloadWpfGuiCmd = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}win.ps1`);
      if (!res.ok) throw new Error('Could not load GUI script');
      const text = await res.text();
      const cmdContent = wrapPs1InCmdLauncher(
        text,
        'Mk6Taylor LLC - Free Windows Debloater & App Installer GUI',
        'Mk6Taylor-GUI',
        true,
        true
      );
      downloadTextFile('Run-Mk6Taylor-GUI.cmd', cmdContent, 'text/plain;charset=utf-8');
      onNotify(
        'Downloaded Run-Mk6Taylor-GUI.cmd. Double-click on Windows and click Yes on Admin prompt to open the desktop GUI.'
      );
    } catch {
      onNotify('Could not fetch win.ps1.');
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
      onNotify('Clipboard access blocked - use Download .ps1 instead.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner: Free Win11Debloat-style All-in-One Script Builder */}
      <section className="rounded-lg border border-[#27272A] bg-[#111115] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 lg:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="text-emerald-400 font-semibold">100% Free &amp; Open Script</span>
                <span aria-hidden="true">·</span>
                <span>Windows 10 &amp; 11</span>
                <span aria-hidden="true">·</span>
                <span>Anti-Cheat &amp; Defender Safe</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Mk6Taylor All-In-One Windows Debloater &amp; Gaming Optimizer
              </h1>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-2xl">
                Pick the exact bloatware removals, AI/telemetry blocks, and low-latency gaming tweaks you want below, then download a single double-click Windows launcher (<span className="font-mono text-zinc-200">.cmd</span>) or auditable PowerShell script (<span className="font-mono text-zinc-200">.ps1</span>). Because browsers can&apos;t touch Windows directly, your custom script runs locally on your PC with an automatic System Restore Point.
              </p>
            </div>

            {/* 1-Click Presets */}
            <div className="space-y-2 pt-2 border-t border-[#27272A]">
              <p className="text-xs text-zinc-400">Quick Presets</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('recommended')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'recommended'
                      ? 'bg-[#182438] border-[#0070F3] text-white'
                      : 'bg-[#0E0E11] border-[#27272A] text-zinc-300 hover:text-white'
                  }`}
                >
                  Gaming Recommended
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('minimal')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'minimal'
                      ? 'bg-[#182438] border-[#0070F3] text-white'
                      : 'bg-[#0E0E11] border-[#27272A] text-zinc-300 hover:text-white'
                  }`}
                >
                  Safe &amp; Minimal
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset('esports')}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    activePreset === 'esports'
                      ? 'bg-[#182438] border-[#0070F3] text-white'
                      : 'bg-[#0E0E11] border-[#27272A] text-zinc-300 hover:text-white'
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
                  className="px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 transition-colors whitespace-nowrap"
                >
                  Clear All
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#1B2026] border-t lg:border-t-0 lg:border-l border-[#27272A] p-6 flex flex-col items-center justify-between gap-4">
            <div className="flex-1 flex items-center justify-center py-2">
              <img
                src={MK6TAYLOR_LOGO}
                alt="Mk6Taylor LLC - Custom PC Builds & IT Solutions"
                referrerPolicy="no-referrer"
                className="w-44 sm:w-48 max-w-full h-auto object-contain"
              />
            </div>
            <div className="w-full pt-3 border-t border-[#27272A] flex items-center justify-between text-xs">
              <a
                href="https://mk6taylor.xyz/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[#2E90FF] hover:text-[#60A5FA] font-medium transition-colors"
              >
                <span>mk6taylor.xyz</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={onJumpToScanner}
                className="text-zinc-300 hover:text-white transition-colors"
              >
                PC Health Scan
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Native Windows WPF Desktop GUI — 1-Line PowerShell Command (WinUtil / Win11Debloat Style) */}
      <section className="rounded-lg border border-[#243248] bg-[#111115] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="text-[#2E90FF] font-semibold">Native Windows Desktop GUI</span>
              <span aria-hidden="true">·</span>
              <span>Built-in .NET WPF (No .exe install)</span>
              <span aria-hidden="true">·</span>
              <span>Live CPU/GPU/XMP Detection</span>
            </div>
            <h2 className="text-base font-semibold text-white">
              Launch the Interactive Windows GUI in 1 PowerShell Line
            </h2>
            <p className="text-xs text-zinc-400">
              Open <span className="text-zinc-200 font-medium">Windows Terminal (Admin)</span> or{' '}
              <span className="text-zinc-200 font-medium">PowerShell (Admin)</span> and paste this command - just like Win11Debloat &amp; WinUtil:
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#0A0A0B] border border-[#27272A] rounded-md self-start lg:self-auto shrink-0">
            <button
              type="button"
              onClick={() => setHostSource('netlify')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                hostSource === 'netlify'
                  ? 'bg-[#1A1A20] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Hosted on mk6taylor.xyz
            </button>
            <button
              type="button"
              onClick={() => setHostSource('github')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                hostSource === 'github'
                  ? 'bg-[#1A1A20] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              GitHub Raw URL
            </button>
          </div>
        </div>

        {hostSource === 'github' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="block text-[11px] text-zinc-400">GitHub Username / Org</label>
              <input
                type="text"
                value={githubUser}
                onChange={(e) => setGithubUser(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0A0A0B] border border-[#27272A] rounded-md text-white focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-zinc-400">GitHub Repository Name</label>
              <input
                type="text"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-[#0A0A0B] border border-[#27272A] rounded-md text-white focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            ref={oneLineInputRef}
            type="text"
            readOnly
            aria-label="PowerShell 1-line GUI command"
            value={oneLineCommand}
            onClick={(e) => {
              e.currentTarget.select();
              setCommandSelected(true);
              setTimeout(() => setCommandSelected(false), 3000);
            }}
            className="flex-1 bg-[#0A0A0B] border border-[#27272A] rounded-md px-4 py-3 font-mono text-xs sm:text-sm text-blue-300 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
          />
          <button
            type="button"
            onClick={handleSelectOneLiner}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors whitespace-nowrap shrink-0"
          >
            {commandSelected ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Terminal className="w-4 h-4 text-[#2E90FF]" />
            )}
            <span>{commandSelected ? 'Selected - Press Ctrl+C' : 'Select Command (Ctrl+C)'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadWpfGuiCmd}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download GUI (.cmd)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#27272A] text-xs">
          <span className="text-zinc-400">
            Click the command box and press <span className="font-mono text-zinc-200">Ctrl+C</span> (avoids ad-blocker clipboard alerts), or double-click <span className="font-mono text-zinc-200">Run-Mk6Taylor-GUI.cmd</span>.
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadWpfGui}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Raw .ps1</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadReadme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-zinc-300 bg-[#0E0E11] hover:bg-[#1A1A20] border border-[#27272A] transition-colors whitespace-nowrap"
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
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111115] border border-[#27272A] rounded-md">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#1A1A20] text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat === 'all' ? 'All' : DEBLOAT_CATEGORY_META[cat].label.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tweaks (Copilot, HAGS...)"
                className="pl-8 pr-3 py-2 text-xs bg-[#111115] border border-[#27272A] rounded-md text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#0070F3] w-full sm:w-60"
              />
            </div>
          </div>

          {/* Tweaks List */}
          <section className="border border-[#27272A] rounded-lg bg-[#111115] divide-y divide-[#27272A]">
            {filteredTweaks.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                No tweaks match your search. Clear your filter to see all {DEBLOAT_TWEAKS.length} options.
              </div>
            ) : (
              filteredTweaks.map((tweak) => {
                const isSelected = selectedIds.includes(tweak.id);
                const isCodeOpen = expandedCodeIds.includes(tweak.id);

                return (
                  <div key={tweak.id} className="p-4 sm:px-5 transition-colors hover:bg-[#16161A]">
                    <div className="flex items-start gap-3.5">
                      <input
                        id={`tweak-${tweak.id}`}
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleTweak(tweak.id)}
                        className="mt-1 w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3] shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor={`tweak-${tweak.id}`}
                            className="text-sm font-medium text-white cursor-pointer"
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
                                <span className="text-zinc-600" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-zinc-400">Win 11</span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleExpandCode(tweak.id)}
                              className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200 transition-colors"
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
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {tweak.description}
                        </p>

                        {isCodeOpen && (
                          <pre className="mt-3 p-3 rounded-md bg-[#0A0A0B] border border-[#27272A] font-mono text-[11px] text-zinc-300 overflow-x-auto leading-relaxed">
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
          <div className="border border-[#0070F3]/60 rounded-lg bg-[#16161A] p-6 space-y-5">
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[#27272A]">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Your Custom Debloater
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Runs locally on Windows · Zero install
                </p>
              </div>
              <span className="font-mono text-lg font-bold tabular-nums text-[#2E90FF]">
                {selectedIds.length}/{DEBLOAT_TWEAKS.length}
              </span>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeRestorePoint}
                onChange={(e) => setIncludeRestorePoint(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3]"
              />
              <span>
                <span className="font-medium text-white block">
                  Create Windows System Restore Point First
                </span>
                <span className="text-zinc-400">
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Download 1-Click Launcher (.cmd)</span>
              </button>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleDownloadPs1}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3.5 h-3.5 shrink-0" />
                <span>Download PowerShell Script (.ps1)</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={handleCopyScript}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-zinc-300 bg-[#0E0E11] hover:bg-[#1A1A20] border border-[#27272A] disabled:opacity-40 transition-colors whitespace-nowrap"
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-zinc-300 bg-[#0E0E11] hover:bg-[#1A1A20] border border-[#27272A] disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Revert (.ps1)</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowFullPreview((v) => !v)}
              className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors pt-1"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showFullPreview ? 'Hide Full Script Preview' : 'Audit Full Generated Script'}</span>
            </button>

            <div className="pt-4 border-t border-[#27272A] space-y-2 text-xs text-zinc-400">
              <p className="font-medium text-zinc-200 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>How to Run on Windows</span>
              </p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Download <span className="font-mono text-zinc-200">Run-Mk6Taylor-Debloat.cmd</span> above.</li>
                <li>Double-click the file (if SmartScreen asks, click <span className="text-zinc-200">More info -&gt; Run anyway</span>).</li>
                <li>Click <span className="text-zinc-200">Yes</span> on Administrator prompt and reboot once finished.</li>
              </ol>
            </div>
          </div>

          {/* Traffic Conversion Card -> $85 Remote OS/Software Cleanup & Tune-Up */}
          <div className="border border-[#27272A] rounded-lg bg-[#111115] p-5 space-y-3.5">
            <div className="space-y-1">
              <p className="text-xs text-zinc-400">Mk6Taylor LLC · OS/Software Cleanup &amp; BIOS Service</p>
              <h3 className="text-sm font-semibold text-white">
                Want BIOS XMP, ReBAR, DDU &amp; Thermals Done Live?
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Scripts handle Windows - book Taylor over AnyDesk or RustDesk for full OS cleanup, driver optimization, UEFI BIOS tuning, and custom fan curves.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenRemoteBooking}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-semibold text-white bg-[#1A1A20] hover:bg-[#22222A] border border-[#0070F3]/50 transition-colors whitespace-nowrap"
            >
              <Video className="w-3.5 h-3.5 text-[#2E90FF]" />
              <span>Book $85 Remote Cleanup</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Full Script Audit Drawer */}
      {showFullPreview && (
        <section className="border border-[#27272A] rounded-lg bg-[#0E0E11] p-6 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-mono text-zinc-300">
              Mk6Taylor-Debloat.ps1 ({selectedIds.length} tweaks · 100% open &amp; auditable)
            </p>
            <button
              type="button"
              onClick={handleCopyScript}
              className="text-xs font-medium text-[#2E90FF] hover:text-[#60A5FA]"
            >
              {copiedPs1 ? 'Copied' : 'Copy Full Script'}
            </button>
          </div>
          <pre className="p-4 rounded-md bg-[#0A0A0B] border border-[#27272A] font-mono text-xs text-zinc-300 overflow-x-auto max-h-96 leading-relaxed">
            {fullPs1Script}
          </pre>
        </section>
      )}
    </div>
  );
};
