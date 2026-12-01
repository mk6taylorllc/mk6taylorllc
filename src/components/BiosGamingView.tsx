import React, { useState } from 'react';
import { Check, Sliders } from 'lucide-react';
import { BIOS_VENDOR_GUIDES } from '../data/presets';
import { AppliedTuneUpState, DiagnosticRig } from '../types/diagnostic';

interface BiosGamingViewProps {
  rig: DiagnosticRig;
  applied: AppliedTuneUpState | null;
  onApplyAutoFixBios: (checkId: string) => void;
  onOpenRemoteBooking: () => void;
}

const VENDORS: Array<'ASUS' | 'MSI' | 'Gigabyte' | 'ASRock'> = [
  'ASUS',
  'MSI',
  'Gigabyte',
  'ASRock',
];

export const BiosGamingView: React.FC<BiosGamingViewProps> = ({
  rig,
  applied,
  onApplyAutoFixBios,
  onOpenRemoteBooking,
}) => {
  const defaultVendor: 'ASUS' | 'MSI' | 'Gigabyte' | 'ASRock' =
    rig.specs.motherboard.toUpperCase().includes('MSI')
      ? 'MSI'
      : rig.specs.motherboard.toUpperCase().includes('GIGABYTE')
      ? 'Gigabyte'
      : rig.specs.motherboard.toUpperCase().includes('ASROCK')
      ? 'ASRock'
      : 'ASUS';

  const [vendor, setVendor] = useState<'ASUS' | 'MSI' | 'Gigabyte' | 'ASRock'>(defaultVendor);

  const memoryRatio = Math.min(
    100,
    Math.round((rig.specs.ramCurrentMhz / rig.specs.ramRatedMhz) * 100)
  );
  const memoryUnderclocked = rig.specs.ramCurrentMhz < rig.specs.ramRatedMhz;
  const vendorGuide = BIOS_VENDOR_GUIDES[vendor];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            BIOS, XMP/EXPO & Resizable BAR Audit
          </h1>
          <p className="text-sm text-slate-400">
            Hardware-level firmware and Windows gaming pipeline flags detected on {rig.specs.motherboard}.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRemoteBooking}
          className="px-4 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Walk Through BIOS Live with Taylor ($79)
        </button>
      </div>

      {/* Memory Clock Gap Strip */}
      <section className="border border-[#1F2937] rounded-lg bg-[#121721] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">
              SMBIOS Memory Speed Verification · {rig.specs.ramSummary}
            </p>
            <h2 className="text-base font-semibold text-slate-100">
              {memoryUnderclocked
                ? `Running at ${rig.specs.ramCurrentMhz} MT/s instead of rated ${rig.specs.ramRatedMhz} MT/s`
                : `Verified at full rated ${rig.specs.ramCurrentMhz} MT/s speed`}
            </h2>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span
              className={`text-sm font-semibold ${
                memoryUnderclocked ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              {memoryUnderclocked ? `-${rig.specs.ramRatedMhz - rig.specs.ramCurrentMhz} MT/s Lost` : '100% Rated Clock'}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="w-full h-2 bg-[#1F2937] rounded-full overflow-hidden">
            <div
              className={`h-full ${memoryUnderclocked ? 'bg-red-500' : 'bg-emerald-500'}`}
              style={{ width: `${memoryRatio}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
            <span>Current: {rig.specs.ramCurrentMhz} MT/s</span>
            <span>Rated XMP / EXPO Target: {rig.specs.ramRatedMhz} MT/s</span>
          </div>
        </div>
      </section>

      {/* Flag Matrix */}
      <section className="border border-[#1F2937] rounded-lg bg-[#121721] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1F2937]">
          <h2 className="text-sm font-semibold text-slate-100">
            UEFI & Windows Gaming Configuration Checks
          </h2>
        </div>

        <div className="divide-y divide-[#1F2937]">
          {rig.biosChecks.map((check) => {
            const isFixed = applied?.fixedBiosCheckIds.includes(check.id) ?? false;
            const effectiveStatus = isFixed ? 'optimal' : check.status;

            return (
              <div
                key={check.id}
                className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
              >
                <div className="space-y-2 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={
                        effectiveStatus === 'critical'
                          ? 'font-semibold text-red-400'
                          : effectiveStatus === 'warning'
                          ? 'font-semibold text-amber-400'
                          : 'font-semibold text-emerald-400'
                      }
                    >
                      {isFixed
                        ? 'Fixed · Automated'
                        : effectiveStatus === 'critical'
                        ? 'Critical · Action Required'
                        : effectiveStatus === 'warning'
                        ? 'Warning · Suboptimal'
                        : 'Optimal'}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">{check.category}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-slate-300">{check.fpsImpact}</span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-100">{check.label}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {check.explanation}
                  </p>

                  <div className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Detected State: </span>
                      <span className="font-mono text-slate-200">
                        {isFixed ? check.expectedValue : check.currentValue}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Recommended Target: </span>
                      <span className="font-mono text-emerald-400">{check.expectedValue}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 pt-1">
                    <span className="text-slate-300 font-medium">Fix Path: </span>
                    {check.fixGuidance}
                  </p>
                </div>

                <div className="shrink-0 flex items-center">
                  {isFixed || check.status === 'optimal' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      <span>Verified</span>
                    </span>
                  ) : check.canAutoFix ? (
                    <button
                      type="button"
                      onClick={() => onApplyAutoFixBios(check.id)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Queue Free Script Fix</span>
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      Manual UEFI BIOS Toggle
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Motherboard BIOS Guide */}
      <section className="border border-[#1F2937] rounded-lg bg-[#121721] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1F2937] pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Exact UEFI Menu Paths by Motherboard Vendor
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              BIOS toggles cannot be safely changed from inside Windows; follow your board&apos;s exact path below.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#0B0E14] border border-[#1F2937] rounded-md self-start sm:self-auto">
            {VENDORS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVendor(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  vendor === v
                    ? 'bg-[#1D283A] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400">1. Enter UEFI Setup</p>
            <p className="text-slate-200">{vendorGuide.biosKey}</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400">2. Enable XMP / EXPO Memory</p>
            <p className="font-mono text-xs text-slate-200 leading-relaxed">
              {vendorGuide.xmpPath}
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400">3. Enable Resizable BAR</p>
            <p className="font-mono text-xs text-slate-200 leading-relaxed">
              {vendorGuide.rebarPath}
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-400">4. Chassis & CPU Fan Tip</p>
            <p className="text-xs text-slate-300 leading-relaxed">{vendorGuide.fanTip}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
