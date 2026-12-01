import React, { useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { DiagnosticRig } from '../types/diagnostic';

interface DriversViewProps {
  rig: DiagnosticRig;
  onOpenRemoteBooking: () => void;
}

export const DriversView: React.FC<DriversViewProps> = ({
  rig,
  onOpenRemoteBooking,
}) => {
  const [markedUpdatedIds, setMarkedUpdatedIds] = useState<string[]>([]);

  const toggleMarked = (id: string) => {
    setMarkedUpdatedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Drivers & UEFI Firmware Audit
          </h1>
          <p className="text-sm text-zinc-400">
            Compares installed Windows WDM/WHQL driver signatures and BIOS revisions against verified stable releases.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRemoteBooking}
          className="px-4 py-2 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Let Taylor Run Clean DDU & BIOS Update ($85)
        </button>
      </div>

      {/* Driver Table */}
      <section className="border border-[#27272A] rounded-lg bg-[#111115] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#27272A] text-xs text-zinc-400 bg-[#0F141E]">
                <th className="py-3 px-6 font-medium">Component & Device</th>
                <th className="py-3 px-4 font-medium">Installed</th>
                <th className="py-3 px-4 font-medium">Target Stable</th>
                <th className="py-3 px-4 font-medium">Severity</th>
                <th className="py-3 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A] text-sm">
              {rig.drivers.map((drv) => {
                const isDone = markedUpdatedIds.includes(drv.id);
                const status = isDone ? 'optimal' : drv.status;

                return (
                  <tr key={drv.id} className="hover:bg-[#16161A] transition-colors align-top">
                    <td className="py-4 px-6 max-w-md">
                      <p className="text-xs text-zinc-400">{drv.component}</p>
                      <p className="font-semibold text-white mt-0.5">{drv.deviceName}</p>
                      <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                        {drv.impactSummary}
                      </p>
                      {drv.dduRecommended && !isDone && (
                        <p className="text-xs text-[#2E90FF] mt-1">
                          Clean DDU (Safe Mode) install recommended to clear stale shader cache.
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      <p className="text-zinc-200">{drv.installedVersion}</p>
                      <p className="text-zinc-500 mt-0.5">{drv.installedDate}</p>
                    </td>
                    <td className="py-4 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      <p className="text-emerald-400 font-medium">{drv.latestVersion}</p>
                      <p className="text-zinc-500 mt-0.5">{drv.latestDate}</p>
                    </td>
                    <td className="py-4 px-4 text-xs font-semibold whitespace-nowrap">
                      {status === 'critical' ? (
                        <span className="text-red-400">Critical Update</span>
                      ) : status === 'warning' ? (
                        <span className="text-amber-400">Update Available</span>
                      ) : (
                        <span className="text-emerald-400">Up to Date</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        {drv.status !== 'optimal' && (
                          <button
                            type="button"
                            onClick={() => toggleMarked(drv.id)}
                            className="text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                          >
                            {isDone ? (
                              <span className="inline-flex items-center gap-1 text-emerald-400">
                                <Check className="w-3.5 h-3.5" /> Marked Updated
                              </span>
                            ) : (
                              'Mark Updated'
                            )}
                          </button>
                        )}
                        <a
                          href={drv.vendorUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E90FF] hover:text-[#60A5FA] transition-colors"
                        >
                          <span>Vendor Page</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Clean GPU Driver Procedure Reference */}
      <section className="border border-[#27272A] rounded-lg bg-[#111115] p-6 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Mk6Taylor Clean GPU Driver Checklist (DDU Protocol)
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-zinc-400 list-decimal pl-4">
          <li className="leading-relaxed">
            <span className="text-zinc-200 font-medium block mb-1">
              Download Installer Offline First
            </span>
            Pre-download the exact WHQL Game Ready / Adrenalin package and pause Windows Update driver auto-fetch.
          </li>
          <li className="leading-relaxed">
            <span className="text-zinc-200 font-medium block mb-1">
              Clean in Safe Mode via DDU
            </span>
            Remove old shader caches and orphaned registry keys in Safe Mode before restarting into standard Windows.
          </li>
          <li className="leading-relaxed">
            <span className="text-zinc-200 font-medium block mb-1">
              Minimal Install + Re-Verify ReBAR
            </span>
            Install display driver and PhysX/Audio only (skip bloat telemetry modules) and confirm 10-bit / refresh rate in display settings.
          </li>
        </ol>
      </section>
    </div>
  );
};
