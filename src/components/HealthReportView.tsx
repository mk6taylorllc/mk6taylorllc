import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Printer,
  Upload,
  Video,
} from 'lucide-react';
import { AppliedTuneUpState, DiagnosticRig } from '../types/diagnostic';
import {
  downloadTextFile,
  generateHtmlReport,
  generateMarkdownReport,
  generateScannerPowerShellScript,
  parseImportedScanJson,
} from '../utils/scriptGenerators';

interface HealthReportViewProps {
  rig: DiagnosticRig;
  applied: AppliedTuneUpState | null;
  onImportRig: (newRig: DiagnosticRig) => void;
  onOpenRemoteBooking: () => void;
}

export const HealthReportView: React.FC<HealthReportViewProps> = ({
  rig,
  applied,
  onImportRig,
  onOpenRemoteBooking,
}) => {
  const [copiedMd, setCopiedMd] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const markdownReport = generateMarkdownReport(rig, applied);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownReport);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleDownloadHtml = () => {
    downloadTextFile(
      `Mk6Taylor-Health-Report-${rig.specs.machineName}.html`,
      generateHtmlReport(rig, applied),
      'text/html;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    downloadTextFile(
      `Mk6Taylor-Diagnostic-${rig.specs.machineName}.json`,
      JSON.stringify({ rig, applied }, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleDownloadScanner = () => {
    downloadTextFile(
      'Mk6Taylor-Scan.ps1',
      generateScannerPowerShellScript(),
      'text/plain;charset=utf-8'
    );
  };

  const processImportedText = (raw: string) => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = parseImportedScanJson(raw);
      onImportRig(parsed);
      setPasteJson('');
      setImportSuccess(
        `Loaded real Windows diagnostic scan for ${parsed.specs.machineName}. All tabs updated.`
      );
    } catch (err) {
      setImportError(
        err instanceof Error
          ? err.message
          : 'Could not parse JSON. Verify you selected mk6taylor-scan.json.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImportedText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      {/* Header Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 no-print">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            PC Health Report & Real Windows Scanner
          </h1>
          <p className="text-sm text-slate-400">
            Export a clean diagnostic summary, or run the signed read-only PowerShell scanner on your own Windows PC and import the JSON here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
          >
            {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedMd ? 'Copied Markdown' : 'Copy Markdown'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export HTML</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Real Windows Scanner Download & JSON Import Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        <div className="lg:col-span-6 border border-[#1F2937] rounded-lg bg-[#121721] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <p className="text-xs text-slate-400">Step 1 · Run Locally on Windows 10 / 11</p>
            <h2 className="text-base font-semibold text-slate-100">
              Download Mk6Taylor-Scan.ps1 (Read-Only)
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Right-click and select &ldquo;Run with PowerShell&rdquo; or execute in Windows Terminal. It inspects CPU/GPU/RAM clocks, startup registry entries, power plan, HAGS, and top RAM consumers, saving <span className="font-mono text-slate-200">mk6taylor-scan.json</span> to your Desktop without changing a single setting.
            </p>
            <div className="bg-[#0B0E14] border border-[#1F2937] rounded-md p-3 font-mono text-xs text-slate-300 overflow-x-auto">
              powershell -ExecutionPolicy Bypass -File .\Mk6Taylor-Scan.ps1
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadScanner}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Mk6Taylor-Scan.ps1</span>
            </button>
            <span className="text-xs text-slate-500">
              Lightweight · 4 KB PowerShell · Zero install
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 border border-[#1F2937] rounded-lg bg-[#121721] p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs text-slate-400">Step 2 · Load Your Own PC Telemetry</p>
              <h2 className="text-base font-semibold text-slate-100">
                Import mk6taylor-scan.json
              </h2>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload JSON File</span>
            </button>
          </div>

          <textarea
            value={pasteJson}
            onChange={(e) => setPasteJson(e.target.value)}
            rows={4}
            placeholder='Or paste contents of Desktop\mk6taylor-scan.json here...'
            className="w-full rounded-md bg-[#0B0E14] border border-[#1F2937] p-3 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => processImportedText(pasteJson)}
              disabled={!pasteJson.trim()}
              className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              Analyze Imported Scan
            </button>
            {importError && <p className="text-xs text-red-400">{importError}</p>}
            {importSuccess && <p className="text-xs text-emerald-400">{importSuccess}</p>}
          </div>
        </div>
      </section>

      {/* Clean Printable Health Report Document */}
      <section className="print-report border border-[#1F2937] rounded-lg bg-[#121721] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#1F2937] pb-5">
          <div className="flex items-center gap-4">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/Mk6Taylor_LLC_Logo-tiny_bea8cc2c.png`}
              alt="Mk6Taylor LLC logo"
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-md bg-[#1A1F26] border border-[#263248] object-contain p-1 shrink-0"
            />
            <div>
              <p className="text-xs text-slate-400">Mk6Taylor LLC · PC Health & Gaming Diagnostic Report</p>
              <h2 className="text-xl font-bold text-slate-100 mt-1">
                {rig.specs.machineName}
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-1">
                Scanned {rig.scannedAt} · {rig.specs.osName} (Build {rig.specs.osBuild})
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right text-xs">
            <p className="font-medium text-slate-200">
              {applied ? `Tune-Up Applied (${applied.profileId})` : 'Diagnostic Audit Only'}
            </p>
            <p className="text-slate-400 mt-0.5">
              Est. 1% Low FPS Upside: +{rig.estimatedOnePercentLowGainPct}%
            </p>
          </div>
        </div>

        {/* Hardware Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs pb-5 border-b border-[#1F2937]">
          <div>
            <span className="text-slate-500">Processor</span>
            <p className="text-slate-200 font-medium mt-0.5">{rig.specs.cpu}</p>
          </div>
          <div>
            <span className="text-slate-500">Graphics</span>
            <p className="text-slate-200 font-medium mt-0.5">{rig.specs.gpu}</p>
          </div>
          <div>
            <span className="text-slate-500">Memory Configuration</span>
            <p className="font-mono text-slate-200 mt-0.5">
              {rig.specs.ramTotalGb} GB · {rig.specs.ramCurrentMhz} / {rig.specs.ramRatedMhz} MT/s
            </p>
          </div>
          <div>
            <span className="text-slate-500">Motherboard & BIOS</span>
            <p className="text-slate-200 mt-0.5">
              {rig.specs.motherboard} ({rig.specs.biosVersion})
            </p>
          </div>
          <div>
            <span className="text-slate-500">Primary Storage</span>
            <p className="text-slate-200 mt-0.5">{rig.specs.primaryStorage}</p>
          </div>
          <div>
            <span className="text-slate-500">Active Power Scheme</span>
            <p className="text-slate-200 mt-0.5">{rig.specs.powerPlan}</p>
          </div>
        </div>

        {/* Report Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-xs">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              1. Thermal & BIOS Findings
            </h3>
            <ul className="space-y-2.5">
              {rig.thermals.map((t) => (
                <li
                  key={t.id}
                  className="flex items-start justify-between gap-4 pb-2 border-b border-[#1F2937]/60"
                >
                  <span className="text-slate-300">{t.component}</span>
                  <span className="font-mono tabular-nums text-slate-200 whitespace-nowrap">
                    {t.idleC}°C idle / {t.loadC}°C load ({t.status})
                  </span>
                </li>
              ))}
              {rig.biosChecks.map((b) => (
                <li
                  key={b.id}
                  className="flex items-start justify-between gap-4 pb-2 border-b border-[#1F2937]/60"
                >
                  <span className="text-slate-300">{b.label}</span>
                  <span className="font-mono text-right text-slate-200">
                    {applied?.fixedBiosCheckIds.includes(b.id)
                      ? `${b.expectedValue} (fixed)`
                      : b.currentValue}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-100">
              2. Drivers, Startup & RAM Footprint
            </h3>
            <ul className="space-y-2.5">
              {rig.drivers.map((d) => (
                <li
                  key={d.id}
                  className="flex items-start justify-between gap-4 pb-2 border-b border-[#1F2937]/60"
                >
                  <span className="text-slate-300">{d.deviceName}</span>
                  <span className="font-mono tabular-nums text-slate-200 whitespace-nowrap">
                    {d.installedVersion} -&gt; {d.latestVersion}
                  </span>
                </li>
              ))}
              <li className="flex items-start justify-between gap-4 pb-2 border-b border-[#1F2937]/60">
                <span className="text-slate-300">Startup Bloat Entries</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {rig.startupEntries.length} detected ({applied?.disabledStartupIds.length ?? 0} disabled)
                </span>
              </li>
              <li className="flex items-start justify-between gap-4 pb-2 border-b border-[#1F2937]/60">
                <span className="text-slate-300">Background RAM Hogs</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {(
                    rig.ramHogs.reduce((acc, r) => acc + r.reclaimableMb, 0) / 1024
                  ).toFixed(1)}{' '}
                  GB reclaimable
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer CTA inside report */}
        <div className="pt-4 border-t border-[#1F2937] flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
          <p className="text-xs text-slate-400">
            Ready to hand this report directly to Taylor for a 60-minute live AnyDesk / RustDesk tune-up?
          </p>
          <button
            type="button"
            onClick={onOpenRemoteBooking}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Video className="w-3.5 h-3.5" />
            <span>Attach Report & Book $79 Session</span>
          </button>
        </div>
      </section>
    </div>
  );
};
