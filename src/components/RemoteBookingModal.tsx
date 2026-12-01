import React, { useState } from 'react';
import { Calendar, CheckCircle2, Download, ShieldCheck, Video, X } from 'lucide-react';
import { DiagnosticRig, RemoteBooking } from '../types/diagnostic';
import { downloadTextFile } from '../utils/scriptGenerators';

const MK6TAYLOR_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Mk6Taylor_LLC_Logo-tiny_bea8cc2c.png`;

interface RemoteBookingModalProps {
  open: boolean;
  rig: DiagnosticRig | null;
  existingBooking: RemoteBooking | null;
  onClose: () => void;
  onConfirmBooking: (booking: RemoteBooking) => void;
}

const DATE_OPTIONS = [
  'Tomorrow · Wed, Dec 2',
  'Thu, Dec 3',
  'Fri, Dec 4',
  'Sat, Dec 5',
];

const TIME_SLOTS = [
  '10:00 AM PST',
  '12:30 PM PST',
  '3:00 PM PST',
  '5:30 PM PST',
  '8:00 PM PST',
];

export const RemoteBookingModal: React.FC<RemoteBookingModalProps> = ({
  open,
  rig,
  existingBooking,
  onClose,
  onConfirmBooking,
}) => {
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [remoteTool, setRemoteTool] = useState<'AnyDesk' | 'RustDesk'>('AnyDesk');
  const [remoteAddressId, setRemoteAddressId] = useState('');
  const [dateLabel, setDateLabel] = useState(DATE_OPTIONS[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [attachReport, setAttachReport] = useState(true);
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState<RemoteBooking | null>(existingBooking);

  if (!open) return null;

  const sessionPrice = 79;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const booking: RemoteBooking = {
      id: `MK6T-REM-${Math.floor(100000 + Math.random() * 900000)}`,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      remoteTool,
      remoteAddressId: remoteAddressId.trim() || 'Will share at session start',
      dateLabel,
      timeSlot,
      attachReport: rig ? attachReport : false,
      machineName: rig ? rig.specs.machineName : 'Windows Gaming PC (No Scan Uploaded)',
      notes: notes.trim(),
      bookedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      priceUsd: sessionPrice,
    };
    setConfirmed(booking);
    onConfirmBooking(booking);
  };

  const handleDownloadIcs = (b: RemoteBooking) => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Mk6Taylor LLC PC Tune-Up//EN
BEGIN:VEVENT
UID:${b.id}@mk6taylor.local
SUMMARY:Mk6Taylor LLC Live Remote PC Tune-Up (${b.remoteTool})
DESCRIPTION:60-minute live remote tune-up with Taylor for ${b.machineName}. Tool: ${b.remoteTool} (${b.remoteAddressId}).
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;
    downloadTextFile(`Mk6Taylor-Session-${b.id}.ics`, ics, 'text/calendar;charset=utf-8');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remote-booking-title"
    >
      <div className="w-full max-w-2xl bg-[#121721] border border-[#243044] rounded-lg overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1F2937]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-md overflow-hidden bg-[#1A1F26] border border-[#263248] shrink-0 p-0.5">
              <img
                src={MK6TAYLOR_LOGO}
                alt="Mk6Taylor LLC logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 id="remote-booking-title" className="text-lg font-bold text-slate-100">
                Book a ${sessionPrice} Live Remote Tune-Up with Taylor
              </h2>
              <p className="text-xs text-slate-400">
                60-minute live screen-shared session via AnyDesk or RustDesk · You watch every click
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="p-2 text-slate-400 hover:text-slate-100 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 space-y-6">
            <div className="flex items-start gap-3.5 pb-5 border-b border-[#1F2937]">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-mono text-emerald-400">
                  Confirmation {confirmed.id}
                </p>
                <h3 className="text-lg font-semibold text-slate-100">
                  Your Live Remote Tune-Up with Taylor is Reserved
                </h3>
                <p className="text-xs text-slate-400">
                  Receipt and connection checklist sent to {confirmed.clientEmail}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500">Scheduled Window</span>
                <p className="text-slate-100 font-medium mt-0.5">
                  {confirmed.dateLabel} · {confirmed.timeSlot}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Remote Access Tool</span>
                <p className="font-mono text-slate-100 mt-0.5">
                  {confirmed.remoteTool} ({confirmed.remoteAddressId})
                </p>
              </div>
              <div>
                <span className="text-slate-500">Target System & Report</span>
                <p className="font-mono text-slate-100 mt-0.5">
                  {confirmed.machineName}{' '}
                  {confirmed.attachReport ? '· Health Report Attached' : ''}
                </p>
              </div>
              <div>
                <span className="text-slate-500">Session Total</span>
                <p className="font-mono text-slate-100 font-semibold mt-0.5">
                  ${confirmed.priceUsd}.00 USD (Flat Rate)
                </p>
              </div>
            </div>

            <div className="bg-[#0B0E14] border border-[#1F2937] rounded-md p-4 space-y-2 text-xs text-slate-300">
              <p className="font-semibold text-slate-100">Pre-Session 2-Minute Prep</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-400">
                <li>Have {confirmed.remoteTool} installed and open 5 minutes before your slot.</li>
                <li>Keep your phone handy on Discord/voice if we reboot into UEFI BIOS for XMP & Resizable BAR.</li>
                <li>You maintain full keyboard/mouse override control at all times.</li>
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmed(null)}
                className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
              >
                Reschedule or Edit Details
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(confirmed)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-slate-200 bg-[#1A2233] hover:bg-[#232E44] border border-[#2B374E] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Add to Calendar (.ics)</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Concrete Scope Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4 border-b border-[#1F2937] text-xs">
              <div>
                <p className="font-semibold text-slate-100">BIOS & Drivers</p>
                <p className="text-slate-400 mt-0.5">
                  XMP/EXPO, ReBAR, DDU GPU clean install & chipset update
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Windows Debloat</p>
                <p className="text-slate-400 mt-0.5">
                  Startup strip, DPC latency & power scheme calibration
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-100">Thermals & Verify</p>
                <p className="text-slate-400 mt-0.5">
                  Fan curve tuning + before/after 1% low benchmark pass
                </p>
              </div>
            </div>

            {/* Client Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3 py-2 text-sm bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Email for Confirmation
                </label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3 py-2 text-sm bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Remote Tool Choice (AnyDesk vs RustDesk) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Preferred Remote Desktop Tool
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#0B0E14] border border-[#1F2937] rounded-md">
                  {(['AnyDesk', 'RustDesk'] as const).map((tool) => (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => setRemoteTool(tool)}
                      className={`py-2 text-xs font-medium rounded transition-colors ${
                        remoteTool === tool
                          ? 'bg-[#1D283A] text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tool}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {remoteTool} ID (Optional — can share later)
                </label>
                <input
                  type="text"
                  value={remoteAddressId}
                  onChange={(e) => setRemoteAddressId(e.target.value)}
                  placeholder={remoteTool === 'AnyDesk' ? 'e.g. 482 910 331' : 'e.g. 819 204 512'}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Date & Time Slot */}
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Select Live Session Window</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DATE_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDateLabel(d)}
                    className={`py-2 px-2.5 text-xs rounded-md border transition-colors text-center ${
                      dateLabel === d
                        ? 'bg-[#172133] border-blue-500 text-slate-100 font-medium'
                        : 'bg-[#0B0E14] border-[#1F2937] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`py-1.5 px-3 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                      timeSlot === slot
                        ? 'bg-[#172133] border-blue-500 text-slate-100 font-medium'
                        : 'bg-[#0B0E14] border-[#1F2937] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            {/* Report Attachment & Notes */}
            <div className="space-y-3">
              {rig && (
                <label className="flex items-center gap-2.5 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachReport}
                    onChange={(e) => setAttachReport(e.target.checked)}
                    className="w-4 h-4 rounded border-[#334155] bg-[#0B0E14] text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    Attach current diagnostic Health Report for{' '}
                    <span className="font-mono text-slate-100">{rig.specs.machineName}</span>
                  </span>
                </label>
              )}

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Primary games you play or specific stuttering/thermal symptoms (optional)..."
                className="w-full px-3 py-2 text-xs bg-[#0B0E14] border border-[#1F2937] rounded-md text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#1F2937]">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Flat $79 rate · No hidden hourly fees</span>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Confirm ${sessionPrice} Remote Session</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
