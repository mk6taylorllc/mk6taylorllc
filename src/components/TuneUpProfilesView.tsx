import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { GAMING_PROFILES } from '../data/presets';
import {
  AppliedTuneUpState,
  DiagnosticRig,
  GamingProfileId,
} from '../types/diagnostic';
import {
  downloadTextFile,
  generateTuneUpPowerShellScript,
} from '../utils/scriptGenerators';

interface TuneUpProfilesViewProps {
  rig: DiagnosticRig;
  applied: AppliedTuneUpState | null;
  selectedProfileId: GamingProfileId;
  selectedStartupIds: string[];
  selectedRamIds: string[];
  isApplying: boolean;
  applyStepIndex: number;
  onSelectProfile: (id: GamingProfileId) => void;
  onRunAutomatedTuneUp: () => void;
  onRevertTuneUp: () => void;
  onOpenRemoteBooking: () => void;
}

export const TuneUpProfilesView: React.FC<TuneUpProfilesViewProps> = ({
  rig,
  applied,
  selectedProfileId,
  selectedStartupIds,
  selectedRamIds,
  isApplying,
  applyStepIndex,
  onSelectProfile,
  onRunAutomatedTuneUp,
  onRevertTuneUp,
  onOpenRemoteBooking,
}) => {
  const [showScriptPreview, setShowScriptPreview] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const activeProfile =
    GAMING_PROFILES.find((p) => p.id === selectedProfileId) ?? GAMING_PROFILES[0];

  const generatedScript = generateTuneUpPowerShellScript(
    rig,
    activeProfile,
    selectedStartupIds,
    selectedRamIds
  );

  const handleDownloadScript = () => {
    downloadTextFile(
      `Mk6Taylor-TuneUp-${rig.specs.machineName}-${activeProfile.id}.ps1`,
      generatedScript,
      'text/plain;charset=utf-8'
    );
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(generatedScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // Clipboard fallback unavailable
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            Free Gaming Tune-Up Profiles
          </h1>
          <p className="text-sm text-slate-400">
            Download a tailored Windows PowerShell profile for {rig.specs.machineName} with automatic System Restore Point creation and startup backup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {applied && (
            <button
              type="button"
              onClick={onRevertTuneUp}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-slate-300 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Preview State</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenRemoteBooking}
            className="px-4 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
          >
            Want Taylor To Tune Live? ($79)
          </button>
        </div>
      </div>

      {/* Profile Selector Row (3 Clean Options) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {GAMING_PROFILES.map((profile) => {
          const isSelected = profile.id === selectedProfileId;
          const isCurrentlyApplied = applied?.profileId === profile.id;

          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelectProfile(profile.id)}
              className={`text-left p-5 rounded-lg border transition-colors flex flex-col justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isSelected
                  ? 'bg-[#161F30] border-blue-500/70'
                  : 'bg-[#121721] border-[#1F2937] hover:border-[#334155]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400">{profile.audience}</span>
                  {isCurrentlyApplied && (
                    <span className="text-emerald-400 font-semibold whitespace-nowrap">
                      Simulated
                    </span>
                  )}
                </div>
                <h2 className="text-base font-semibold text-slate-100">
                  {profile.name}
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {profile.summary}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#1F2937] text-xs font-mono tabular-nums">
                <div>
                  <span className="text-slate-500 block font-sans">Est. RAM Freed</span>
                  <span className="text-slate-100 font-semibold">
                    +{profile.expectedRamSavedGb.toFixed(1)} GB
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block font-sans">Est. Boot Gain</span>
                  <span className="text-slate-100 font-semibold">
                    -{profile.expectedBootSavedSec.toFixed(1)}s
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Profile Execution Manifest */}
      <section className="border border-[#1F2937] rounded-lg bg-[#121721] overflow-hidden">
        <div className="p-6 border-b border-[#1F2937] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">
              Selected Profile Manifest · {activeProfile.powerPlanTarget}
            </p>
            <h2 className="text-lg font-semibold text-slate-100">
              {activeProfile.name} — {activeProfile.actions.length} Reversible Steps
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowScriptPreview((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-slate-300 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showScriptPreview ? 'Hide PowerShell Preview' : 'Inspect Script'}</span>
            </button>

            <button
              type="button"
              onClick={onRunAutomatedTuneUp}
              disabled={isApplying}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-blue-400" />
              <span>{isApplying ? 'Simulating...' : 'Preview Expected Gains'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadScript}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Free .ps1 Runner</span>
            </button>
          </div>
        </div>

        {/* Step-by-step operations list */}
        <div className="divide-y divide-[#1F2937]">
          {activeProfile.actions.map((step, index) => {
            const isStepRunning = isApplying && applyStepIndex === index;
            const isStepComplete =
              (isApplying && applyStepIndex > index) ||
              (applied !== null && applied.profileId === activeProfile.id);

            return (
              <div
                key={step.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 text-sm font-medium text-slate-100">
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      0{index + 1}.
                    </span>
                    <span>{step.title}</span>
                  </div>
                  <p className="text-xs text-slate-400 pl-7">{step.detail}</p>
                  <p className="font-mono text-[11px] text-slate-500 pl-7">
                    {step.target}
                  </p>
                </div>

                <div className="pl-7 sm:pl-0 text-xs font-medium whitespace-nowrap shrink-0">
                  {isStepRunning ? (
                    <span className="text-blue-400 font-mono">Previewing...</span>
                  ) : isStepComplete ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <Check className="w-3.5 h-3.5" />
                      <span>Included in Script</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">Reversible · Ready</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* PowerShell Preview Drawer */}
        {showScriptPreview && (
          <div className="border-t border-[#1F2937] bg-[#0B0E14] p-6 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-mono text-slate-400">
                Mk6Taylor-TuneUp-{rig.specs.machineName}-{activeProfile.id}.ps1
              </p>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 transition-colors"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy PowerShell</span>
                  </>
                )}
              </button>
            </div>
            <pre className="text-xs font-mono text-slate-300 bg-[#0F141E] border border-[#1F2937] rounded-md p-4 overflow-x-auto max-h-80 leading-relaxed">
              {generatedScript}
            </pre>
          </div>
        )}
      </section>

      {/* Verification Safety Note */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#1F2937] rounded-lg bg-[#121721] px-6 py-4 text-xs text-slate-400">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Zero destructive Windows Defender removals, zero anti-cheat kernel conflicts (Vanguard / BattlEye / EAC safe).
          </span>
        </div>
        <span className="font-mono text-slate-300 whitespace-nowrap">
          {activeProfile.expectedLatencyDelta} · {activeProfile.expectedTempDelta}
        </span>
      </section>
    </div>
  );
};
