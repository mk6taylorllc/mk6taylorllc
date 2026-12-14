import React from 'react';
import {
  Activity,
  Cpu,
  ExternalLink,
  FileText,
  HardDriveDownload,
  Layers,
  Package,
  Sliders,
  Thermometer,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { NavSection } from '../types/diagnostic';

const MK6TAYLOR_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Mk6Taylor_LLC_Logo-tiny_bea8cc2c.png`;

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  issueCounts: {
    thermals: number;
    bios: number;
    startup: number;
    drivers: number;
  };
  onOpenRemoteBooking: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  countKey?: 'thermals' | 'bios' | 'startup' | 'drivers';
}[] = [
  { id: 'debloater', label: 'Win11 Debloater', icon: Wrench },
  { id: 'apps', label: 'App Installer', icon: Package },
  { id: 'overview', label: 'PC Health Scan', icon: Activity },
  { id: 'thermals', label: 'Thermals', icon: Thermometer, countKey: 'thermals' },
  { id: 'bios', label: 'BIOS & Gaming', icon: Cpu, countKey: 'bios' },
  { id: 'startup', label: 'Startup & RAM', icon: Layers, countKey: 'startup' },
  { id: 'drivers', label: 'Drivers & Firmware', icon: HardDriveDownload, countKey: 'drivers' },
  { id: 'profiles', label: 'Gaming Profiles', icon: Sliders },
  { id: 'report', label: 'Health Report', icon: FileText },
];

const MAIN_SITE_LINKS = [
  { label: 'Home', href: 'https://mk6taylor.xyz/' },
  { label: 'Gallery', href: 'https://mk6taylor.xyz/gallery.html' },
  { label: 'Rig Advisor', href: 'https://mk6taylor.xyz/advisor.html' },
  { label: 'Guides', href: 'https://mk6taylor.xyz/guides.html' },
  { label: 'Shop', href: 'https://mk6taylor.xyz/shop.html' },
  { label: 'Gear', href: 'https://mk6taylor.xyz/gear.html' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  issueCounts,
  onOpenRemoteBooking,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-[#0E0E11] border-r border-[#27272A] select-none overflow-y-auto">
      <div>
        {/* Brand Zone */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-[#27272A]">
          <a
            href="https://mk6taylor.xyz/"
            title="Back to mk6taylor.xyz"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 text-left font-semibold text-base tracking-tight text-white hover:text-[#2E90FF] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3] rounded"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <img
              src={MK6TAYLOR_LOGO}
              alt="Mk6Taylor LLC logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded object-contain bg-[#16161A] border border-[#27272A] shrink-0"
            />
            <span>Mk6Taylor LLC</span>
          </a>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-2 text-zinc-400 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-4 space-y-1" aria-label="Utility sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const count = item.countKey ? issueCounts[item.countKey] : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3] ${
                  isActive
                    ? 'bg-[#1A1A20] text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-[#16161A]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#2E90FF]' : 'text-zinc-500'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-amber-400 shrink-0">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Traffic & Direct Remote Tune-Up Actions */}
      <div className="p-4 border-t border-[#27272A] space-y-4">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            mk6taylor.xyz
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {MAIN_SITE_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="px-2 py-1 rounded text-xs text-zinc-300 bg-[#141418] hover:bg-[#1C1C24] hover:text-white border border-[#23232A] transition-colors truncate"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
            <a
              href="https://www.youtube.com/@Mk6Taylor"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <span>YouTube</span>
              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
            </a>
            <a
              href="https://www.twitch.tv/mk6taylor"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <span>Twitch</span>
              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
            </a>
            <a
              href="https://discord.gg/CbrUuvEuey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-[#2E90FF] hover:text-[#60A5FA] transition-colors"
            >
              <span>Discord</span>
              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
            </a>
          </div>
        </div>

        <div className="pt-4 border-t border-[#27272A] space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md overflow-hidden bg-[#16161A] border border-[#27272A] shrink-0 p-0.5">
              <img
                src={MK6TAYLOR_LOGO}
                alt="Mk6Taylor LLC"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                OS/Software Cleanup
              </p>
              <p className="text-xs text-zinc-400 truncate">
                Remote Tune-Up · $85
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenRemoteBooking();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold text-white bg-[#0070F3] hover:bg-[#0051AF] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0070F3]"
          >
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>Book $85 Remote Tune-Up</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {sidebarBody}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[82vw] h-full z-10">{sidebarBody}</div>
        </div>
      )}
    </>
  );
};
