import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MessageSquare,
  ShieldCheck,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { DiagnosticRig, RemoteBooking } from '../types/diagnostic';
import { downloadTextFile } from '../utils/scriptGenerators';

const MK6TAYLOR_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Mk6Taylor_LLC_Logo-tiny_bea8cc2c.png`;
const TAYLOR_SMS_NUMBER = '+14352770987';
const TAYLOR_PHONE_DISPLAY = '(435) 277-0987';
const DISCORD_INVITE_URL = 'https://discord.gg/CbrUuvEuey';

interface RemoteBookingModalProps {
  open: boolean;
  rig: DiagnosticRig | null;
  existingBooking: RemoteBooking | null;
  onClose: () => void;
  onConfirmBooking: (booking: RemoteBooking) => void;
  onCancelBooking: (booking: RemoteBooking, notifiedViaNetlify: boolean) => void;
}

interface BookableDateOption {
  id: string;
  label: string;
  isSaturday: boolean;
}

const WEEKDAY_EVENING_SLOTS = ['6:00 PM MT', '7:00 PM MT', '8:00 PM MT'];
const SATURDAY_MORNING_SLOTS = ['9:00 AM MT', '10:00 AM MT', '11:00 AM MT'];

function buildUpcomingDates(count = 6): BookableDateOption[] {
  const options: BookableDateOption[] = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  // Start from tomorrow so Taylor has lead time after his 8-5 workday
  cursor.setDate(cursor.getDate() + 1);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];

  while (options.length < count) {
    const dow = cursor.getDay();
    // Skip Sundays completely (reserved for business & content posting)
    if (dow !== 0) {
      const isSaturday = dow === 6;
      const prefix = options.length === 0 ? 'Next · ' : '';
      const label = `${prefix}${dayNames[dow]}, ${monthNames[cursor.getMonth()]} ${cursor.getDate()}`;
      options.push({
        id: cursor.toISOString().slice(0, 10),
        label,
        isSaturday,
      });
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return options;
}

function encodeFormData(data: Record<string, string>): string {
  return Object.entries(data)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

export const RemoteBookingModal: React.FC<RemoteBookingModalProps> = ({
  open,
  rig,
  existingBooking,
  onClose,
  onConfirmBooking,
  onCancelBooking,
}) => {
  const dateOptions = useMemo(() => buildUpcomingDates(6), []);

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientDiscord, setClientDiscord] = useState('');
  const [remoteTool, setRemoteTool] = useState<'AnyDesk' | 'RustDesk'>('AnyDesk');
  const [remoteAddressId, setRemoteAddressId] = useState('');
  const [selectedDateId, setSelectedDateId] = useState(dateOptions[0].id);
  const [timeSlot, setTimeSlot] = useState(
    dateOptions[0].isSaturday ? SATURDAY_MORNING_SLOTS[0] : WEEKDAY_EVENING_SLOTS[0]
  );
  const [attachReport, setAttachReport] = useState(true);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<RemoteBooking | null>(existingBooking);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [isCanceling, setIsCanceling] = useState(false);
  const [canceledReceipt, setCanceledReceipt] = useState<{
    booking: RemoteBooking;
    notifiedViaNetlify: boolean;
    reason: string;
  } | null>(null);

  if (!open) return null;

  const sessionPrice = 85;
  const selectedDate =
    dateOptions.find((d) => d.id === selectedDateId) ?? dateOptions[0];
  const activeTimeSlots = selectedDate.isSaturday
    ? SATURDAY_MORNING_SLOTS
    : WEEKDAY_EVENING_SLOTS;

  const handleSelectDate = (opt: BookableDateOption) => {
    setSelectedDateId(opt.id);
    const nextSlots = opt.isSaturday ? SATURDAY_MORNING_SLOTS : WEEKDAY_EVENING_SLOTS;
    if (!nextSlots.includes(timeSlot)) {
      setTimeSlot(nextSlots[0]);
    }
  };

  const buildHardwareSummary = (): string => {
    if (!rig || !attachReport) return 'No PC Health JSON scan attached';
    const openBios = rig.biosChecks
      .filter((b) => b.status !== 'optimal')
      .map((b) => b.label)
      .join(', ');
    return [
      `PC: ${rig.specs.machineName}`,
      `CPU: ${rig.specs.cpu}`,
      `GPU: ${rig.specs.gpu}`,
      `RAM: ${rig.specs.ramTotalGb}GB @ ${rig.specs.ramCurrentMhz} MT/s (Rated ${rig.specs.ramRatedMhz})`,
      `MB/BIOS: ${rig.specs.motherboard} (${rig.specs.biosVersion})`,
      openBios ? `Flags: ${openBios}` : '',
    ]
      .filter(Boolean)
      .join(' | ');
  };

  const buildSmsHref = (b: RemoteBooking): string => {
    const lines = [
      `Hi Taylor, I just requested an $85 Remote OS/Software Cleanup & Tune-Up (${b.id}).`,
      `Name: ${b.clientName}`,
      b.clientDiscord ? `Discord: ${b.clientDiscord}` : '',
      `Requested Slot: ${b.dateLabel} at ${b.timeSlot}`,
      `Tool: ${b.remoteTool}${b.remoteAddressId !== 'Will share at session start' ? ` (${b.remoteAddressId})` : ''}`,
      b.hardwareSummary && b.attachReport ? `Specs: ${b.hardwareSummary}` : '',
      b.notes ? `Notes: ${b.notes}` : '',
    ].filter(Boolean);
    return `sms:${TAYLOR_SMS_NUMBER}?&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  const buildCancelSmsHref = (b: RemoteBooking, reason: string): string => {
    const lines = [
      `Hi Taylor, I need to cancel my remote appointment (${b.id}) originally requested for ${b.dateLabel} at ${b.timeSlot}.`,
      `Name: ${b.clientName}`,
      reason.trim() ? `Reason: ${reason.trim()}` : '',
    ].filter(Boolean);
    return `sms:${TAYLOR_SMS_NUMBER}?&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  const handleCloseModal = () => {
    setShowCancelConfirm(false);
    setCancelReason('');
    setCanceledReceipt(null);
    onClose();
  };

  const handleEditRequest = (b: RemoteBooking) => {
    setClientName(b.clientName);
    setClientEmail(b.clientEmail);
    setClientPhone(b.clientPhone ?? '');
    setClientDiscord(b.clientDiscord ?? '');
    setRemoteTool(b.remoteTool);
    setRemoteAddressId(
      b.remoteAddressId === 'Will share at session start' ? '' : b.remoteAddressId
    );
    setNotes(b.notes ?? '');
    setShowCancelConfirm(false);
    setConfirmed(null);
  };

  const handleConfirmCancel = async () => {
    if (!confirmed || isCanceling) return;
    setIsCanceling(true);
    const target = confirmed;
    const trimmedReason = cancelReason.trim();

    const cancelMessage = [
      `=== APPOINTMENT CANCELLATION NOTICE (${target.id}) ===`,
      `Original Slot: ${target.dateLabel} at ${target.timeSlot}`,
      target.clientDiscord ? `Discord Username: ${target.clientDiscord}` : '',
      `Remote Tool: ${target.remoteTool} (${target.remoteAddressId})`,
      `Target PC: ${target.machineName}`,
      trimmedReason ? `Reason: ${trimmedReason}` : 'Reason: Client canceled via web app',
    ]
      .filter(Boolean)
      .join('\n');

    let notifiedViaNetlify = false;
    try {
      const isMainDomain = window.location.hostname.toLowerCase().includes('mk6taylor.xyz');
      const postTarget = isMainDomain ? '/' : '/forms.html';

      const response = await fetch(postTarget, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'pc-leads',
          'bot-field': '',
          name: target.clientName,
          email: target.clientEmail,
          phone: target.clientPhone || 'Not provided',
          intent: 'CANCELLED - Remote OS/Software Cleanup ($85)',
          message: cancelMessage,
        }),
      });
      notifiedViaNetlify = response.ok;
    } catch {
      notifiedViaNetlify = false;
    }

    setIsCanceling(false);
    setShowCancelConfirm(false);
    setCancelReason('');
    setConfirmed(null);
    setCanceledReceipt({
      booking: target,
      notifiedViaNetlify,
      reason: trimmedReason,
    });
    onCancelBooking(target, notifiedViaNetlify);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    const bookingId = `MK6T-REM-${Math.floor(100000 + Math.random() * 900000)}`;
    const hardwareSummary = buildHardwareSummary();
    const trimmedPhone = clientPhone.trim();
    const trimmedDiscord = clientDiscord.trim();
    const trimmedAddr = remoteAddressId.trim() || 'Will share at session start';

    const formattedMessage = [
      `=== $85 REMOTE OS/SOFTWARE CLEANUP REQUEST (${bookingId}) ===`,
      `Requested Slot: ${selectedDate.label} at ${timeSlot}`,
      trimmedDiscord ? `Discord Username: ${trimmedDiscord}` : '',
      `Remote Tool: ${remoteTool} (${trimmedAddr})`,
      `Target PC: ${rig ? rig.specs.machineName : 'No PC Health scan uploaded'}`,
      rig && attachReport ? `Hardware Summary: ${hardwareSummary}` : '',
      notes.trim() ? `Client Notes: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    let submittedViaNetlify = false;
    try {
      // On mk6taylor.xyz, POST directly to "/" so the main site's native pc-leads
      // Netlify Form handles it directly (Netlify 200 proxies do not run Site B form handlers).
      // On mk6taylordebloat.netlify.app, POST directly to static /forms.html.
      const isMainDomain = window.location.hostname.toLowerCase().includes('mk6taylor.xyz');
      const postTarget = isMainDomain ? '/' : '/forms.html';

      const response = await fetch(postTarget, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encodeFormData({
          'form-name': 'pc-leads',
          'bot-field': '',
          name: clientName.trim(),
          email: clientEmail.trim(),
          phone: trimmedPhone || 'Not provided',
          intent: 'OS/Software Cleanup - Remote ($85)',
          message: formattedMessage,
        }),
      });
      submittedViaNetlify = response.ok;
    } catch {
      submittedViaNetlify = false;
    }

    const booking: RemoteBooking = {
      id: bookingId,
      clientName: clientName.trim(),
      clientEmail: clientEmail.trim(),
      clientPhone: trimmedPhone || undefined,
      clientDiscord: trimmedDiscord || undefined,
      remoteTool,
      remoteAddressId: trimmedAddr,
      dateLabel: selectedDate.label,
      timeSlot,
      attachReport: rig ? attachReport : false,
      machineName: rig ? rig.specs.machineName : 'Windows Gaming PC (No Scan Uploaded)',
      hardwareSummary,
      notes: notes.trim(),
      bookedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      priceUsd: sessionPrice,
      submittedViaNetlify,
    };

    setIsSubmitting(false);
    setConfirmed(booking);
    onConfirmBooking(booking);
  };

  const handleDownloadIcs = (b: RemoteBooking) => {
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Mk6Taylor LLC PC Tune-Up//EN
BEGIN:VEVENT
UID:${b.id}@mk6taylor.xyz
SUMMARY:Mk6Taylor LLC Live Remote PC Tune-Up (${b.remoteTool})
DESCRIPTION:60-minute live remote tune-up request with Taylor for ${b.machineName}. Requested slot: ${b.dateLabel} at ${b.timeSlot}. Tool: ${b.remoteTool} (${b.remoteAddressId}). Text ${TAYLOR_PHONE_DISPLAY} to confirm.
STATUS:TENTATIVE
END:VEVENT
END:VCALENDAR`;
    downloadTextFile(`Mk6Taylor-Session-${b.id}.ics`, ics, 'text/calendar;charset=utf-8');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remote-booking-title"
    >
      <div className="w-full max-w-2xl bg-[#111115] border border-[#0070F3]/50 rounded-lg overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#27272A]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-md overflow-hidden bg-[#16161A] border border-[#27272A] shrink-0 p-0.5">
              <img
                src={MK6TAYLOR_LOGO}
                alt="Mk6Taylor LLC logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 id="remote-booking-title" className="text-lg font-bold text-white">
                {`Remote OS/Software Cleanup & Tune-Up - $${sessionPrice}`}
              </h2>
              <p className="text-xs text-zinc-400">
                After-Hours Mon–Fri (6–9 PM MT) &amp; Sat Mornings · AnyDesk / RustDesk
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            aria-label="Close booking modal"
            className="p-2 text-zinc-400 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {canceledReceipt ? (
          <div className="p-6 space-y-6">
            <div className="flex items-start gap-3.5 pb-5 border-b border-[#27272A]">
              <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-mono text-rose-400">
                  Canceled · {canceledReceipt.booking.id}
                </p>
                <h3 className="text-lg font-semibold text-white">
                  {canceledReceipt.notifiedViaNetlify
                    ? 'Appointment Canceled & Taylor Notified'
                    : 'Appointment Cleared Locally'}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {canceledReceipt.notifiedViaNetlify ? (
                    <>
                      Your request for{' '}
                      <strong className="text-zinc-200">
                        {canceledReceipt.booking.dateLabel} · {canceledReceipt.booking.timeSlot}
                      </strong>{' '}
                      has been canceled and a cancellation notice was emailed to Mk6Taylor LLC. No payment is ever collected upfront.
                    </>
                  ) : (
                    <>
                      Your saved slot was cleared from this browser. Tap{' '}
                      <strong className="text-zinc-200">Text Taylor</strong> below so he knows your{' '}
                      {canceledReceipt.booking.dateLabel} slot is open again.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setCanceledReceipt(null)}
                className="text-xs font-medium text-[#2E90FF] hover:text-white transition-colors"
              >
                Book a Different Time
              </button>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={buildCancelSmsHref(canceledReceipt.booking, canceledReceipt.reason)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors whitespace-nowrap"
                >
                  <span>Text {TAYLOR_PHONE_DISPLAY}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : confirmed ? (
          <div className="p-6 space-y-6">
            <div className="flex items-start gap-3.5 pb-5 border-b border-[#27272A]">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-mono text-emerald-400">
                  Request ID {confirmed.id}
                </p>
                <h3 className="text-lg font-semibold text-white">
                  {confirmed.submittedViaNetlify
                    ? 'Tune-Up Request Sent to Taylor'
                    : 'Request Ready - Tap Text Taylor Below to Send'}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {confirmed.submittedViaNetlify ? (
                    <>
                      Your request was delivered to Mk6Taylor LLC. Taylor reviews requests after 5:00 PM MT and will confirm your slot by text or email ({confirmed.clientEmail}). Want a faster reply? Tap{' '}
                      <strong className="text-zinc-200">Text Taylor</strong> below.
                    </>
                  ) : (
                    <>
                      Could not confirm automatic email delivery from this environment - tap{' '}
                      <strong className="text-zinc-200">Text Taylor {TAYLOR_PHONE_DISPLAY}</strong> below to send your pre-filled slot and specs directly.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-zinc-500">Requested Window</span>
                <p className="text-white font-medium mt-0.5">
                  {confirmed.dateLabel} · {confirmed.timeSlot}
                </p>
              </div>
              <div>
                <span className="text-zinc-500">Remote Access Tool</span>
                <p className="font-mono text-white mt-0.5">
                  {confirmed.remoteTool} ({confirmed.remoteAddressId})
                </p>
              </div>
              <div>
                <span className="text-zinc-500">Target System</span>
                <p className="font-mono text-white mt-0.5">
                  {confirmed.machineName}
                </p>
              </div>
              <div>
                <span className="text-zinc-500">Session Rate</span>
                <p className="font-mono text-white font-semibold mt-0.5">
                  ${confirmed.priceUsd}.00 USD (Flat Rate · Paid at Session)
                </p>
              </div>
            </div>

            <div className="bg-[#0A0A0B] border border-[#27272A] rounded-md p-4 space-y-2 text-xs text-zinc-300">
              <p className="font-semibold text-white">Pre-Session 2-Minute Prep</p>
              <ul className="list-disc pl-4 space-y-1 text-zinc-400">
                <li>Have {confirmed.remoteTool} installed and open 5 minutes before your confirmed slot.</li>
                <li>Keep your phone handy on text/voice if we reboot into UEFI BIOS for XMP &amp; Resizable BAR.</li>
                <li>You watch every click and keep full keyboard/mouse override control at all times.</li>
              </ul>
            </div>

            {showCancelConfirm && (
              <div className="bg-[#191114] border border-rose-500/40 rounded-md p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white">
                      Cancel your {confirmed.dateLabel} ({confirmed.timeSlot}) appointment?
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      This notifies Taylor automatically so your slot opens back up and clears the saved booking from this browser.
                    </p>
                  </div>
                </div>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Optional reason (e.g., Need to reschedule, resolved issue)..."
                  className="w-full px-3 py-1.5 text-xs bg-[#0A0A0B] border border-[#27272A] rounded-md text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isCanceling}
                    onClick={() => {
                      setShowCancelConfirm(false);
                      setCancelReason('');
                    }}
                    className="px-3 py-1.5 rounded-md text-xs font-medium text-zinc-300 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors"
                  >
                    Keep Appointment
                  </button>
                  <button
                    type="button"
                    disabled={isCanceling}
                    onClick={handleConfirmCancel}
                    className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 disabled:opacity-60 transition-colors"
                  >
                    {isCanceling ? 'Canceling...' : 'Yes, Cancel Appointment'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleEditRequest(confirmed)}
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  Edit Request Details
                </button>
                {!showCancelConfirm && (
                  <button
                    type="button"
                    onClick={() => setShowCancelConfirm(true)}
                    className="text-xs text-rose-400 hover:text-rose-300 transition-colors"
                  >
                    Cancel Appointment
                  </button>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] transition-colors whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Join Mk6Taylor Discord</span>
                </a>
                <a
                  href={buildSmsHref(confirmed)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors whitespace-nowrap"
                >
                  <span>Text {TAYLOR_PHONE_DISPLAY}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleDownloadIcs(confirmed)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium text-zinc-200 bg-[#1A1A20] hover:bg-[#22222A] border border-[#2E2E34] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Calendar (.ics)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-md text-xs font-medium text-zinc-300 bg-[#0E0E11] hover:bg-[#1A1A20] border border-[#27272A] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Concrete Scope Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4 border-b border-[#27272A] text-xs">
              <div>
                <p className="font-semibold text-white">BIOS &amp; Drivers</p>
                <p className="text-zinc-400 mt-0.5">
                  XMP/EXPO, ReBAR, DDU GPU clean install &amp; chipset update
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Windows Debloat</p>
                <p className="text-zinc-400 mt-0.5">
                  Startup strip, DPC latency &amp; power scheme calibration
                </p>
              </div>
              <div>
                <p className="font-semibold text-white">Thermals &amp; Verify</p>
                <p className="text-zinc-400 mt-0.5">
                  Fan curve tuning + before/after 1% low benchmark pass
                </p>
              </div>
            </div>

            {/* Client Info (2x2 Grid with Phone & Discord) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#27272A] rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#27272A] rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Phone (Optional · Text Preferred)
                </label>
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="(435) 555-0199"
                  className="w-full px-3 py-2 text-sm bg-[#0A0A0B] border border-[#27272A] rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Discord Username (Optional · Best for Live BIOS Voice)
                </label>
                <input
                  type="text"
                  value={clientDiscord}
                  onChange={(e) => setClientDiscord(e.target.value)}
                  placeholder="e.g. username"
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0A0A0B] border border-[#27272A] rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                />
              </div>
            </div>

            {/* Remote Tool Choice (AnyDesk vs RustDesk) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  Preferred Remote Desktop Tool
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#0A0A0B] border border-[#27272A] rounded-md">
                  {(['AnyDesk', 'RustDesk'] as const).map((tool) => (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => setRemoteTool(tool)}
                      className={`py-2 text-xs font-medium rounded transition-colors ${
                        remoteTool === tool
                          ? 'bg-[#0070F3] text-white'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {tool}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-300">
                  {remoteTool} ID (Optional - can share later)
                </label>
                <input
                  type="text"
                  value={remoteAddressId}
                  onChange={(e) => setRemoteAddressId(e.target.value)}
                  placeholder={remoteTool === 'AnyDesk' ? 'e.g. 482 910 331' : 'e.g. 819 204 512'}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#0A0A0B] border border-[#27272A] rounded-md text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
                />
              </div>
            </div>

            {/* Real After-Hours Date & Time Slot (MT) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-zinc-200">
                  <Calendar className="w-3.5 h-3.5 text-[#2E90FF]" />
                  <span>Select Preferred Day (Mon–Fri Evenings · Sat Mornings)</span>
                </div>
                <span className="text-[11px] text-zinc-500">Closed Sundays · Mountain Time</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {dateOptions.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleSelectDate(d)}
                    className={`py-2 px-2.5 text-xs rounded-md border transition-colors text-center ${
                      selectedDate.id === d.id
                        ? 'bg-[#0070F3]/15 border-[#0070F3] text-white font-semibold'
                        : 'bg-[#0A0A0B] border-[#27272A] text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span>{d.label}</span>
                    <span className="block text-[10px] text-zinc-500 mt-0.5">
                      {d.isSaturday ? 'Morning (9 AM–12 PM)' : 'Evening (6–9 PM)'}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  <span>
                    {selectedDate.isSaturday
                      ? 'Saturday Morning Start Time (60-min session)'
                      : 'After-Hours Evening Start Time (60-min session, finishes by 9 PM MT)'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeTimeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2 px-3.5 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                        timeSlot === slot
                          ? 'bg-[#0070F3] border-[#0070F3] text-white font-semibold'
                          : 'bg-[#0A0A0B] border-[#27272A] text-zinc-400 hover:text-white'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Report Attachment & Notes */}
            <div className="space-y-3">
              {rig && (
                <label className="flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachReport}
                    onChange={(e) => setAttachReport(e.target.checked)}
                    className="w-4 h-4 rounded border-[#3F3F46] bg-[#0A0A0B] text-[#0070F3] focus:ring-[#0070F3]"
                  />
                  <span>
                    Include scanned hardware summary for{' '}
                    <span className="font-mono text-white">{rig.specs.machineName}</span>
                  </span>
                </label>
              )}

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Primary games you play or specific stuttering/thermal symptoms (optional)..."
                className="w-full px-3 py-2 text-xs bg-[#0A0A0B] border border-[#27272A] rounded-md text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#0070F3]"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#27272A]">
              <div className="space-y-0.5 text-xs text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Flat $85 OS Cleanup · Bench Diagnostic $65 (waived w/ service) · Overhaul $120</span>
                </div>
                <p className="text-[11px] text-zinc-500 pl-5">
                  Text{' '}
                  <a
                    href={`sms:${TAYLOR_SMS_NUMBER}`}
                    className="text-[#2E90FF] hover:underline font-medium"
                  >
                    {TAYLOR_PHONE_DISPLAY}
                  </a>{' '}
                  or join{' '}
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2E90FF] hover:underline font-medium"
                  >
                    Mk6Taylor Discord
                  </a>
                </p>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Sending Request...' : `Request $${sessionPrice} Session`}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
