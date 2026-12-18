/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Menu, Trash2, Video } from 'lucide-react';
import { GAMING_PROFILES } from './data/presets';
import {
  AppliedTuneUpState,
  DiagnosticRig,
  GamingProfileId,
  NavSection,
  RemoteBooking,
} from './types/diagnostic';
import {
  downloadTextFile,
  generateScannerPowerShellScript,
} from './utils/scriptGenerators';
import { Sidebar } from './components/Sidebar';
import { DebloaterView } from './components/DebloaterView';
import { OverviewView } from './components/OverviewView';
import { ThermalsView } from './components/ThermalsView';
import { BiosGamingView } from './components/BiosGamingView';
import { StartupRamView } from './components/StartupRamView';
import { DriversView } from './components/DriversView';
import { TuneUpProfilesView } from './components/TuneUpProfilesView';
import { HealthReportView } from './components/HealthReportView';
import { RemoteBookingModal } from './components/RemoteBookingModal';
import { ScanRequiredEmptyState } from './components/ScanRequiredEmptyState';
import { AppInstallerView } from './components/AppInstallerView';

const SECTION_LABELS: Record<NavSection, string> = {
  debloater: 'Win11 Debloater',
  apps: 'App Installer (Winget)',
  overview: 'PC Health Scan',
  thermals: 'Thermals',
  bios: 'BIOS & Gaming',
  startup: 'Startup & RAM',
  drivers: 'Drivers & Firmware',
  profiles: 'Gaming Profiles',
  report: 'Health Report',
};

const SCAN_STAGES = [
  'Reading ACPI thermal zones & GPU hotspot sensors...',
  'Verifying SMBIOS DDR5 clock vs XMP/EXPO & Resizable BAR...',
  'Auditing HKCU/HKLM startup registry keys & scheduled tasks...',
  'Checking WDDM GPU driver, chipset & UEFI BIOS signatures...',
  'Profiling idle background process working sets...',
];

export default function App() {
  // Start completely blank — no pre-loaded sample rig until the user uploads/pastes their own JSON scan
  const [rigs, setRigs] = useState<DiagnosticRig[]>([]);
  const [activeRigId, setActiveRigId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('debloater');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [remoteModalOpen, setRemoteModalOpen] = useState(false);

  const [booking, setBooking] = useState<RemoteBooking | null>(() => {
    try {
      const raw = localStorage.getItem('mk6t_remote_booking');
      return raw ? (JSON.parse(raw) as RemoteBooking) : null;
    } catch {
      return null;
    }
  });

  // Per-rig tune-up & selection state
  const [appliedByRig, setAppliedByRig] = useState<Record<string, AppliedTuneUpState | null>>({});
  const [selectedProfileId, setSelectedProfileId] = useState<GamingProfileId>('competitive');
  const [selectedStartupsByRig, setSelectedStartupsByRig] = useState<Record<string, string[]>>({});
  const [selectedRamByRig, setSelectedRamByRig] = useState<Record<string, string[]>>({});

  // Scan refresh & preview progress states
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStageLabel, setScanStageLabel] = useState(SCAN_STAGES[0]);

  const [isApplying, setIsApplying] = useState(false);
  const [applyStepIndex, setApplyStepIndex] = useState(0);

  // Brief non-intrusive feedback banner
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
  };

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const activeRig = useMemo(
    () => (activeRigId ? rigs.find((r) => r.id === activeRigId) ?? null : null),
    [rigs, activeRigId]
  );

  const activeApplied = activeRig ? appliedByRig[activeRig.id] ?? null : null;
  const activeSelectedStartups = activeRig ? selectedStartupsByRig[activeRig.id] ?? [] : [];
  const activeSelectedRam = activeRig ? selectedRamByRig[activeRig.id] ?? [] : [];

  // Sidebar issue counts (zero until a real JSON scan is uploaded)
  const issueCounts = useMemo(() => {
    if (!activeRig) {
      return { thermals: 0, bios: 0, startup: 0, drivers: 0 };
    }
    const thermals = activeRig.thermals.filter((t) => t.status !== 'optimal').length;
    const bios = activeRig.biosChecks.filter(
      (b) => b.status !== 'optimal' && !(activeApplied?.fixedBiosCheckIds.includes(b.id))
    ).length;
    const disabledIds = activeApplied?.disabledStartupIds ?? [];
    const startup = activeRig.startupEntries.filter(
      (s) => s.recommendedDisable && !disabledIds.includes(s.id)
    ).length;
    const drivers = activeRig.drivers.filter((d) => d.status !== 'optimal').length;
    return { thermals, bios, startup, drivers };
  }, [activeRig, activeApplied]);

  const handleRunScan = () => {
    if (isScanning || !activeRig) return;
    setActiveSection('overview');
    setIsScanning(true);
    setScanProgress(8);
    setScanStageLabel(SCAN_STAGES[0]);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < SCAN_STAGES.length) {
        setScanStageLabel(SCAN_STAGES[step]);
        setScanProgress(Math.min(95, Math.round(((step + 1) / SCAN_STAGES.length) * 92)));
      } else {
        clearInterval(interval);
        setScanProgress(100);
        const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
        setRigs((prev) =>
          prev.map((r) => (r.id === activeRig.id ? { ...r, scannedAt: nowStr } : r))
        );
        setTimeout(() => {
          setIsScanning(false);
          showNotice(`Diagnostic analysis refreshed for ${activeRig.specs.machineName}.`);
        }, 250);
      }
    }, 340);
  };

  const handleDownloadScanner = () => {
    downloadTextFile(
      'Mk6Taylor-Scan.ps1',
      generateScannerPowerShellScript(),
      'text/plain;charset=utf-8'
    );
    showNotice(
      'Downloaded Mk6Taylor-Scan.ps1. Run it on Windows, then upload mk6taylor-scan.json or press Ctrl+V.'
    );
  };

  const handleImportRig = (newRig: DiagnosticRig) => {
    setRigs((prev) => [newRig, ...prev]);
    setActiveRigId(newRig.id);
    if (activeSection === 'debloater') {
      setActiveSection('overview');
    }
    setSelectedStartupsByRig((prev) => ({
      ...prev,
      [newRig.id]: newRig.startupEntries.filter((s) => s.recommendedDisable).map((s) => s.id),
    }));
    setSelectedRamByRig((prev) => ({
      ...prev,
      [newRig.id]: newRig.ramHogs.filter((h) => h.canAutoTrim).map((h) => h.id),
    }));
    showNotice(`Loaded Windows diagnostic scan for ${newRig.specs.machineName}.`);
  };

  const handleClearScan = () => {
    if (!activeRig) return;
    const remaining = rigs.filter((r) => r.id !== activeRig.id);
    setRigs(remaining);
    setActiveRigId(remaining[0]?.id ?? null);
    showNotice(`Cleared scan for ${activeRig.specs.machineName}.`);
  };

  const handleConfirmBooking = (newBooking: RemoteBooking) => {
    setBooking(newBooking);
    try {
      localStorage.setItem('mk6t_remote_booking', JSON.stringify(newBooking));
    } catch {
      // ignore storage errors
    }
    showNotice(
      `Remote OS/Software Cleanup requested (${newBooking.id}) for ${newBooking.dateLabel} at ${newBooking.timeSlot}.`
    );
  };

  const handleCancelBooking = (canceled: RemoteBooking, notifiedViaNetlify: boolean) => {
    setBooking(null);
    try {
      localStorage.removeItem('mk6t_remote_booking');
    } catch {
      // ignore storage errors
    }
    showNotice(
      notifiedViaNetlify
        ? `Canceled appointment ${canceled.id} and notified Taylor.`
        : `Cleared appointment ${canceled.id} from this browser. Text (435) 277-0987 if you already confirmed.`
    );
  };

  const handleToggleStartup = (id: string) => {
    if (!activeRig) return;
    setSelectedStartupsByRig((prev) => {
      const current = prev[activeRig.id] ?? [];
      const updated = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { ...prev, [activeRig.id]: updated };
    });
  };

  const handleToggleRam = (id: string) => {
    if (!activeRig) return;
    setSelectedRamByRig((prev) => {
      const current = prev[activeRig.id] ?? [];
      const updated = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      return { ...prev, [activeRig.id]: updated };
    });
  };

  const handleApplySelectedCleanup = () => {
    if (!activeRig) return;
    const existing = appliedByRig[activeRig.id];
    const nextState: AppliedTuneUpState = {
      appliedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
      profileId: existing?.profileId ?? selectedProfileId,
      disabledStartupIds: Array.from(
        new Set([...(existing?.disabledStartupIds ?? []), ...activeSelectedStartups])
      ),
      trimmedRamIds: Array.from(
        new Set([...(existing?.trimmedRamIds ?? []), ...activeSelectedRam])
      ),
      fixedBiosCheckIds: existing?.fixedBiosCheckIds ?? [],
      restorePointName:
        existing?.restorePointName ?? `Mk6Taylor_Cleanup_${Date.now().toString().slice(-4)}`,
    };
    setAppliedByRig((prev) => ({ ...prev, [activeRig.id]: nextState }));
    showNotice(
      'Added selected startup items & RAM trims to your custom script. Download the runner in Gaming Profiles.'
    );
  };

  const handleApplyAutoFixBios = (checkId: string) => {
    if (!activeRig) return;
    const existing = appliedByRig[activeRig.id];
    const nextState: AppliedTuneUpState = {
      appliedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
      profileId: existing?.profileId ?? selectedProfileId,
      disabledStartupIds: existing?.disabledStartupIds ?? [],
      trimmedRamIds: existing?.trimmedRamIds ?? [],
      fixedBiosCheckIds: Array.from(new Set([...(existing?.fixedBiosCheckIds ?? []), checkId])),
      restorePointName:
        existing?.restorePointName ?? `Mk6Taylor_Registry_${Date.now().toString().slice(-4)}`,
    };
    setAppliedByRig((prev) => ({ ...prev, [activeRig.id]: nextState }));
    showNotice('Queued Windows gaming optimization in your free script.');
  };

  const handleRunAutomatedTuneUp = () => {
    if (isApplying || !activeRig) return;

    const profile =
      GAMING_PROFILES.find((p) => p.id === selectedProfileId) ?? GAMING_PROFILES[0];

    setIsApplying(true);
    setApplyStepIndex(0);

    let step = 0;
    const interval = setInterval(() => {
      step += 1;
      if (step < profile.actions.length) {
        setApplyStepIndex(step);
      } else {
        clearInterval(interval);
        const autoFixableBios = activeRig.biosChecks
          .filter((b) => b.canAutoFix)
          .map((b) => b.id);

        const nextState: AppliedTuneUpState = {
          appliedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
          profileId: profile.id,
          disabledStartupIds: Array.from(
            new Set([
              ...(appliedByRig[activeRig.id]?.disabledStartupIds ?? []),
              ...activeSelectedStartups,
            ])
          ),
          trimmedRamIds: Array.from(
            new Set([
              ...(appliedByRig[activeRig.id]?.trimmedRamIds ?? []),
              ...activeSelectedRam,
            ])
          ),
          fixedBiosCheckIds: Array.from(
            new Set([
              ...(appliedByRig[activeRig.id]?.fixedBiosCheckIds ?? []),
              ...autoFixableBios,
            ])
          ),
          restorePointName: `Mk6Taylor_PreTuneUp_${profile.id}`,
        };

        setAppliedByRig((prev) => ({ ...prev, [activeRig.id]: nextState }));
        setIsApplying(false);
        showNotice(
          `Previewing "${profile.name}" gains. Click Download Free .ps1 Runner to execute locally on Windows.`
        );
      }
    }, 320);
  };

  const handleRevertTuneUp = () => {
    if (!activeRig) return;
    setAppliedByRig((prev) => ({ ...prev, [activeRig.id]: null }));
    showNotice(`Reset preview state for ${activeRig.specs.machineName}.`);
  };

  return (
    <div className="min-h-screen flex bg-[#0A0A0B] text-white">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        issueCounts={issueCounts}
        onOpenRemoteBooking={() => setRemoteModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <header className="h-16 sticky top-0 z-30 bg-[#0A0A0B]/95 backdrop-blur border-b border-[#27272A] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-zinc-400 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400 whitespace-nowrap">
              <span>Mk6Taylor Free Utility</span>
              <span aria-hidden="true">/</span>
              <span className="text-white font-medium">
                {SECTION_LABELS[activeSection]}
              </span>
            </div>

            {activeSection !== 'debloater' && activeSection !== 'apps' && activeRig && (
              <>
                <span className="hidden md:inline text-zinc-700" aria-hidden="true">
                  |
                </span>
                <select
                  value={activeRig.id}
                  onChange={(e) => setActiveRigId(e.target.value)}
                  aria-label="Select uploaded Windows scan"
                  className="max-w-[220px] sm:max-w-[270px] truncate px-2.5 py-1.5 text-xs font-mono bg-[#111115] border border-[#27272A] rounded-md text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                >
                  {rigs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeSection !== 'debloater' && activeSection !== 'apps' && activeRig && (
              <button
                type="button"
                onClick={handleClearScan}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-zinc-300 bg-[#16161A] hover:bg-[#22222A] border border-[#27272A] transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 text-zinc-400" />
                <span className="hidden sm:inline">Clear Scan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setRemoteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-3.5 h-3.5" />
              <span>{booking ? 'View Remote Booking' : 'Book $85 Tune-Up'}</span>
            </button>
          </div>
        </header>

        {/* Action Notice Bar */}
        {notice && (
          <div className="bg-[#0E1624] border-b border-[#0070F3]/40 px-4 sm:px-8 py-2.5 text-xs text-blue-100 flex items-center justify-between gap-4 no-print">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[#2E90FF] hover:text-white whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Viewport Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8">
          {activeSection === 'debloater' ? (
            <DebloaterView
              onOpenRemoteBooking={() => setRemoteModalOpen(true)}
              onJumpToScanner={() => setActiveSection('overview')}
              onNotify={showNotice}
            />
          ) : activeSection === 'apps' ? (
            <AppInstallerView
              onOpenRemoteBooking={() => setRemoteModalOpen(true)}
              onNotify={showNotice}
            />
          ) : !activeRig ? (
            <ScanRequiredEmptyState
              section={activeSection}
              onDownloadScanner={handleDownloadScanner}
              onImportRig={handleImportRig}
              onJumpToDebloater={() => setActiveSection('debloater')}
            />
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewView
                  rig={activeRig}
                  applied={activeApplied}
                  isScanning={isScanning}
                  scanProgress={scanProgress}
                  scanStageLabel={scanStageLabel}
                  onRunScan={handleRunScan}
                  onNavigate={setActiveSection}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                  onDownloadScanner={handleDownloadScanner}
                  onImportRig={handleImportRig}
                />
              )}

              {activeSection === 'thermals' && (
                <ThermalsView
                  rig={activeRig}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                />
              )}

              {activeSection === 'bios' && (
                <BiosGamingView
                  rig={activeRig}
                  applied={activeApplied}
                  onApplyAutoFixBios={handleApplyAutoFixBios}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                />
              )}

              {activeSection === 'startup' && (
                <StartupRamView
                  rig={activeRig}
                  applied={activeApplied}
                  selectedStartupIds={activeSelectedStartups}
                  selectedRamIds={activeSelectedRam}
                  onToggleStartupSelection={handleToggleStartup}
                  onToggleRamSelection={handleToggleRam}
                  onApplySelectedCleanup={handleApplySelectedCleanup}
                />
              )}

              {activeSection === 'drivers' && (
                <DriversView
                  rig={activeRig}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                />
              )}

              {activeSection === 'profiles' && (
                <TuneUpProfilesView
                  rig={activeRig}
                  applied={activeApplied}
                  selectedProfileId={selectedProfileId}
                  selectedStartupIds={activeSelectedStartups}
                  selectedRamIds={activeSelectedRam}
                  isApplying={isApplying}
                  applyStepIndex={applyStepIndex}
                  onSelectProfile={setSelectedProfileId}
                  onRunAutomatedTuneUp={handleRunAutomatedTuneUp}
                  onRevertTuneUp={handleRevertTuneUp}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                />
              )}

              {activeSection === 'report' && (
                <HealthReportView
                  rig={activeRig}
                  applied={activeApplied}
                  onImportRig={handleImportRig}
                  onOpenRemoteBooking={() => setRemoteModalOpen(true)}
                />
              )}
            </>
          )}
        </main>

        {/* Quiet Functional Footer */}
        <footer className="border-t border-[#27272A] px-4 sm:px-8 py-4 text-xs text-zinc-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <span>
            <a
              href="https://mk6taylor.xyz/"
              className="text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Mk6Taylor LLC (mk6taylor.xyz)
            </a>{' '}
            · Free Windows 10 &amp; 11 Debloater &amp; PC Health Utility
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <a href="https://mk6taylor.xyz/gallery.html" className="hover:text-zinc-300 transition-colors">
              Gallery
            </a>
            <a href="https://mk6taylor.xyz/advisor.html" className="hover:text-zinc-300 transition-colors">
              Rig Advisor
            </a>
            <a href="https://mk6taylor.xyz/guides.html" className="hover:text-zinc-300 transition-colors">
              Guides
            </a>
            <a href="https://www.youtube.com/@Mk6Taylor" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              YouTube
            </a>
            <a href="https://discord.gg/CbrUuvEuey" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              Discord
            </a>
            <button
              type="button"
              onClick={handleDownloadScanner}
              className="hover:text-zinc-300 transition-colors"
            >
              Scanner (.ps1)
            </button>
            <button
              type="button"
              onClick={() => setRemoteModalOpen(true)}
              className="hover:text-zinc-300 transition-colors"
            >
              Cleanup ($85)
            </button>
          </div>
        </footer>
      </div>

      {/* $85 Remote OS/Software Cleanup & Tune-Up Booking Modal */}
      <RemoteBookingModal
        open={remoteModalOpen}
        rig={activeRig}
        existingBooking={booking}
        onClose={() => setRemoteModalOpen(false)}
        onConfirmBooking={handleConfirmBooking}
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
}
