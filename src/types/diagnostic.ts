export type DiagnosticSeverity = 'optimal' | 'warning' | 'critical';

export type NavSection =
  | 'debloater'
  | 'apps'
  | 'overview'
  | 'thermals'
  | 'bios'
  | 'startup'
  | 'drivers'
  | 'profiles'
  | 'report';

export type LicenseTier = 'free' | 'standard' | 'pro';

export type GamingProfileId = 'competitive' | 'balanced' | 'creator';

export interface SystemSpecs {
  machineName: string;
  osName: string;
  osBuild: string;
  cpu: string;
  gpu: string;
  ramSummary: string;
  ramTotalGb: number;
  ramRatedMhz: number;
  ramCurrentMhz: number;
  motherboard: string;
  biosVersion: string;
  biosDate: string;
  primaryStorage: string;
  powerPlan: string;
  uptimeHours: number;
}

export interface ThermalSensor {
  id: string;
  component: string;
  sensorName: string;
  idleC: number;
  loadC: number;
  throttleC: number;
  status: DiagnosticSeverity;
  rpmOrFlow: string;
  note: string;
}

export interface ThermalTracePoint {
  second: number;
  cpuC: number;
  gpuHotspotC: number;
  nvmeC: number;
}

export interface BiosGamingCheck {
  id: string;
  label: string;
  category: 'Memory' | 'PCIe & GPU' | 'Windows Kernel' | 'Power';
  currentValue: string;
  expectedValue: string;
  status: DiagnosticSeverity;
  fpsImpact: string;
  canAutoFix: boolean;
  explanation: string;
  fixGuidance: string;
}

export interface StartupEntry {
  id: string;
  name: string;
  publisher: string;
  location: string;
  category: 'RGB & Peripherals' | 'Game Launcher' | 'Overlay & Telemetry' | 'Cloud Sync' | 'System';
  bootImpactMs: number;
  idleRamMb: number;
  safeToDisable: boolean;
  recommendedDisable: boolean;
  reason: string;
}

export interface RamHogProcess {
  id: string;
  processName: string;
  friendlyName: string;
  category: 'Browser Helper' | 'RGB Suite' | 'Overlay' | 'Launcher' | 'Telemetry';
  workingSetMb: number;
  reclaimableMb: number;
  cpuPercent: number;
  recommendedAction: string;
  canAutoTrim: boolean;
}

export interface DriverAuditItem {
  id: string;
  component: string;
  deviceName: string;
  installedVersion: string;
  installedDate: string;
  latestVersion: string;
  latestDate: string;
  status: DiagnosticSeverity;
  impactSummary: string;
  dduRecommended?: boolean;
  vendorUrl: string;
}

export interface DiagnosticRig {
  id: string;
  label: string;
  source: 'preset' | 'imported';
  scannedAt: string;
  specs: SystemSpecs;
  baselineBootSec: number;
  baselineIdleRamGb: number;
  estimatedOnePercentLowGainPct: number;
  thermals: ThermalSensor[];
  thermalTrace: ThermalTracePoint[];
  biosChecks: BiosGamingCheck[];
  startupEntries: StartupEntry[];
  ramHogs: RamHogProcess[];
  drivers: DriverAuditItem[];
}

export interface GamingProfile {
  id: GamingProfileId;
  name: string;
  audience: string;
  summary: string;
  powerPlanTarget: string;
  expectedRamSavedGb: number;
  expectedBootSavedSec: number;
  expectedLatencyDelta: string;
  expectedTempDelta: string;
  actions: {
    id: string;
    title: string;
    target: string;
    detail: string;
    reversible: boolean;
  }[];
}

export interface AppliedTuneUpState {
  appliedAt: string;
  profileId: GamingProfileId;
  disabledStartupIds: string[];
  trimmedRamIds: string[];
  fixedBiosCheckIds: string[];
  restorePointName: string;
}

export interface RemoteBooking {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  clientDiscord?: string;
  remoteTool: 'AnyDesk' | 'RustDesk';
  remoteAddressId: string;
  dateLabel: string;
  timeSlot: string;
  attachReport: boolean;
  machineName: string;
  hardwareSummary?: string;
  notes: string;
  bookedAt: string;
  priceUsd: number;
  submittedViaNetlify?: boolean;
}
