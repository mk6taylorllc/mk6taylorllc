export type WingetCategory =
  | 'gaming'
  | 'diagnostics'
  | 'creator'
  | 'utilities'
  | 'remote';

export interface WingetAppItem {
  id: string;
  wingetId: string;
  name: string;
  publisher: string;
  category: WingetCategory;
  description: string;
  presets: Array<'gaming' | 'creator' | 'bench'>;
}

export const WINGET_CATEGORY_LABELS: Record<WingetCategory, string> = {
  gaming: 'Gaming & Launchers',
  diagnostics: 'Bench & Thermals',
  creator: 'Streaming & Creator',
  utilities: 'Browsers & Utilities',
  remote: 'Remote Support & Runtimes',
};

export const WINGET_APPS: WingetAppItem[] = [
  // Gaming & Launchers
  {
    id: 'steam',
    wingetId: 'Valve.Steam',
    name: 'Steam',
    publisher: 'Valve',
    category: 'gaming',
    description: 'Primary PC game store and library client.',
    presets: ['gaming', 'creator'],
  },
  {
    id: 'discord',
    wingetId: 'Discord.Discord',
    name: 'Discord',
    publisher: 'Discord Inc.',
    category: 'gaming',
    description: 'Voice, screen-share, and Mk6Taylor support community.',
    presets: ['gaming', 'creator'],
  },
  {
    id: 'epic',
    wingetId: 'EpicGames.EpicGamesLauncher',
    name: 'Epic Games Launcher',
    publisher: 'Epic Games',
    category: 'gaming',
    description: 'Fortnite, Unreal Engine, and Epic Store library.',
    presets: [],
  },
  {
    id: 'gog',
    wingetId: 'GOG.Galaxy',
    name: 'GOG Galaxy',
    publisher: 'GOG',
    category: 'gaming',
    description: 'DRM-free game library and unified launcher.',
    presets: [],
  },
  {
    id: 'ea',
    wingetId: 'ElectronicArts.EADesktop',
    name: 'EA App',
    publisher: 'Electronic Arts',
    category: 'gaming',
    description: 'Battlefield, Apex Legends, and EA Play desktop client.',
    presets: [],
  },

  // Bench & Thermals
  {
    id: 'hwinfo',
    wingetId: 'REALiX.HWiNFO',
    name: 'HWiNFO64',
    publisher: 'REALiX',
    category: 'diagnostics',
    description: 'Gold-standard live CPU/GPU hotspot, VRM, and DDR5/XMP sensor monitor.',
    presets: ['gaming', 'creator', 'bench'],
  },
  {
    id: 'afterburner',
    wingetId: 'Guru3D.Afterburner',
    name: 'MSI Afterburner',
    publisher: 'Guru3D / MSI',
    category: 'diagnostics',
    description: 'GPU fan curve control, undervolting, and RTSS FPS/1% low overlay.',
    presets: ['gaming', 'bench'],
  },
  {
    id: 'fancontrol',
    wingetId: 'Rem0o.FanControl',
    name: 'FanControl',
    publisher: 'Rem0o (Open Source)',
    category: 'diagnostics',
    description: 'Lightweight custom case & AIO fan curve controller with zero bloat.',
    presets: ['bench'],
  },
  {
    id: 'cpuz',
    wingetId: 'CPUID.CPU-Z',
    name: 'CPU-Z',
    publisher: 'CPUID',
    category: 'diagnostics',
    description: 'Quick verification of CPU clocks, motherboard BIOS version, and RAM timings.',
    presets: ['bench'],
  },
  {
    id: 'gpuz',
    wingetId: 'TechPowerUp.GPU-Z',
    name: 'GPU-Z',
    publisher: 'TechPowerUp',
    category: 'diagnostics',
    description: 'Verifies Resizable BAR, PCIe link speed, VBIOS, and GPU memory sensors.',
    presets: ['bench'],
  },
  {
    id: 'crystaldiskinfo',
    wingetId: 'CrystalDewWorld.CrystalDiskInfo',
    name: 'CrystalDiskInfo',
    publisher: 'Crystal Dew World',
    category: 'diagnostics',
    description: 'Checks NVMe/SSD SMART health, wear percentage, and drive temperatures.',
    presets: ['bench'],
  },

  // Streaming & Creator
  {
    id: 'obs',
    wingetId: 'OBSProject.OBSStudio',
    name: 'OBS Studio',
    publisher: 'OBS Project',
    category: 'creator',
    description: 'Open-source streaming & 1440p/4K NVENC/AV1 recording studio.',
    presets: ['creator'],
  },
  {
    id: 'meldstudio',
    wingetId: 'MeldStudio.MeldStudio',
    name: 'Meld Studio',
    publisher: 'Meld Studio',
    category: 'creator',
    description: 'Modern dual-stream & horizontal/vertical creator broadcasting studio.',
    presets: ['creator'],
  },
  {
    id: 'vlc',
    wingetId: 'VideoLAN.VLC',
    name: 'VLC Media Player',
    publisher: 'VideoLAN',
    category: 'creator',
    description: 'Plays MKV, Hybrid MP4, AV1, and HEVC recordings cleanly.',
    presets: ['gaming', 'creator'],
  },
  {
    id: 'sharex',
    wingetId: 'ShareX.ShareX',
    name: 'ShareX',
    publisher: 'ShareX Team',
    category: 'creator',
    description: 'Fast screenshot & short clip capture utility for creators.',
    presets: ['creator'],
  },
  {
    id: 'audacity',
    wingetId: 'Audacity.Audacity',
    name: 'Audacity',
    publisher: 'Muse Group',
    category: 'creator',
    description: 'Free multi-track audio editor for voiceovers and mic testing.',
    presets: ['creator'],
  },
  {
    id: 'handbrake',
    wingetId: 'HandBrake.HandBrake',
    name: 'HandBrake',
    publisher: 'HandBrake Team',
    category: 'creator',
    description: 'Open-source video transcoder for compressing gameplay captures.',
    presets: [],
  },

  // Browsers & Utilities
  {
    id: '7zip',
    wingetId: '7zip.7zip',
    name: '7-Zip',
    publisher: 'Igor Pavlov',
    category: 'utilities',
    description: 'Fast, lightweight archive extractor with zero nags or ads.',
    presets: ['gaming', 'creator', 'bench'],
  },
  {
    id: 'chrome',
    wingetId: 'Google.Chrome',
    name: 'Google Chrome',
    publisher: 'Google',
    category: 'utilities',
    description: 'Standard Chromium web browser (default in New Gaming PC Pack).',
    presets: ['gaming'],
  },
  {
    id: 'firefox',
    wingetId: 'Mozilla.Firefox',
    name: 'Mozilla Firefox',
    publisher: 'Mozilla',
    category: 'utilities',
    description: 'Privacy-focused open-source web browser.',
    presets: [],
  },
  {
    id: 'brave',
    wingetId: 'Brave.Brave',
    name: 'Brave Browser',
    publisher: 'Brave Software',
    category: 'utilities',
    description: 'Chromium browser with built-in ad & tracker blocking.',
    presets: [],
  },
  {
    id: 'notepadpp',
    wingetId: 'Notepad++.Notepad++',
    name: 'Notepad++',
    publisher: 'Don Ho',
    category: 'utilities',
    description: 'Lightweight code, config, and game .ini text editor.',
    presets: ['bench'],
  },
  {
    id: 'powertoys',
    wingetId: 'Microsoft.PowerToys',
    name: 'Microsoft PowerToys',
    publisher: 'Microsoft',
    category: 'utilities',
    description: 'FancyZones ultrawide window snapping, color picker, and quick launcher.',
    presets: ['creator'],
  },

  // Remote Support & Runtimes
  {
    id: 'rustdesk',
    wingetId: 'RustDesk.RustDesk',
    name: 'RustDesk',
    publisher: 'RustDesk (Open Source)',
    category: 'remote',
    description: 'Open-source remote desktop tool for Mk6Taylor $85 OS/Software Cleanup sessions.',
    presets: ['bench'],
  },
  {
    id: 'anydesk',
    wingetId: 'AnyDesk.AnyDesk',
    name: 'AnyDesk',
    publisher: 'AnyDesk Software',
    category: 'remote',
    description: 'Fast screen-sharing client for Mk6Taylor $85 Remote OS/Software Cleanups.',
    presets: ['bench'],
  },
  {
    id: 'vcredist',
    wingetId: 'Microsoft.VCRedist.2015+.x64',
    name: 'Visual C++ 2015–2022 Redist (x64)',
    publisher: 'Microsoft',
    category: 'remote',
    description: 'Fixes missing DLL launch errors on fresh Windows gaming installs.',
    presets: ['gaming', 'creator', 'bench'],
  },
  {
    id: 'dotnet8',
    wingetId: 'Microsoft.DotNet.DesktopRuntime.8',
    name: '.NET 8 Desktop Runtime',
    publisher: 'Microsoft',
    category: 'remote',
    description: 'Required runtime for FanControl and modern Windows utilities.',
    presets: ['bench'],
  },
];

export function generateWingetOneLiner(
  selectedIds: string[],
  includeUpgradeAll: boolean
): string {
  const apps = WINGET_APPS.filter((a) => selectedIds.includes(a.id));
  const parts: string[] = [];
  if (apps.length > 0) {
    const idList = apps.map((a) => `'${a.wingetId}'`).join(',');
    parts.push(
      `@(${idList}) | ForEach-Object { winget install --id $_ -e --source winget --accept-package-agreements --accept-source-agreements }`
    );
  }
  if (includeUpgradeAll) {
    parts.push(
      'winget upgrade --all --accept-package-agreements --accept-source-agreements'
    );
  }
  return parts.join('; ');
}

export function generateWingetPs1(
  selectedIds: string[],
  includeUpgradeAll: boolean
): string {
  const apps = WINGET_APPS.filter((a) => selectedIds.includes(a.id));
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const lines: string[] = [
    '# ============================================================================',
    '# Mk6Taylor LLC - Free Essential Gaming & Creator App Installer (Winget)',
    '# Official Windows Package Manager (Microsoft winget) - Zero bundled installers',
    `# Generated: ${now} | Selected Apps: ${apps.length}`,
    '# Website: https://mk6taylor.xyz/ | Discord: https://discord.gg/CbrUuvEuey',
    '# ============================================================================',
    '$ErrorActionPreference = "Continue"',
    '',
    'Write-Host ""',
    'Write-Host "==========================================================" -ForegroundColor Cyan',
    'Write-Host "  Mk6Taylor LLC - Official Winget App Installer" -ForegroundColor Cyan',
    'Write-Host "  Downloads official signed apps directly from vendors" -ForegroundColor DarkCyan',
    'Write-Host "==========================================================" -ForegroundColor Cyan',
    'Write-Host ""',
    '',
    'if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {',
    '    Write-Host "ERROR: Microsoft winget (App Installer) was not found on this PC." -ForegroundColor Red',
    '    Write-Host "Open Microsoft Store -> search for App Installer -> Update, then re-run." -ForegroundColor Yellow',
    '    Pause',
    '    exit 1',
    '}',
    '',
    'function Install-Mk6App([string]$Name, [string]$Id) {',
    '    Write-Host "-> Installing $Name ($Id)..." -ForegroundColor White',
    '    winget install --id $Id -e --source winget --accept-package-agreements --accept-source-agreements --disable-interactivity',
    '    if ($LASTEXITCODE -eq 0 -or $LASTEXITCODE -eq -1978335189) {',
    '        Write-Host "   [OK] $Name ready." -ForegroundColor Green',
    '    } else {',
    '        Write-Host "   [NOTE] $Name returned code $LASTEXITCODE (may already be installed or require manual prompt)." -ForegroundColor Yellow',
    '    }',
    '}',
    '',
  ];

  apps.forEach((app) => {
    lines.push(`Install-Mk6App -Name '${app.name.replace(/'/g, "''")}' -Id '${app.wingetId}'`);
  });

  if (includeUpgradeAll) {
    lines.push('');
    lines.push('Write-Host ""');
    lines.push('Write-Host "-> Checking for updates across all installed winget apps..." -ForegroundColor Cyan');
    lines.push('winget upgrade --all --accept-package-agreements --accept-source-agreements --disable-interactivity');
  }

  lines.push('');
  lines.push('Write-Host ""');
  lines.push('Write-Host "==========================================================" -ForegroundColor Green');
  lines.push('Write-Host "  All selected apps finished!" -ForegroundColor Green');
  lines.push('Write-Host "  Need live BIOS, XMP, thermal, or OBS setup? mk6taylor.xyz" -ForegroundColor Gray');
  lines.push('Write-Host "==========================================================" -ForegroundColor Green');
  lines.push('Pause');

  return lines.join('\r\n');
}

export function generateWingetCmdLauncher(
  selectedIds: string[],
  includeUpgradeAll: boolean
): string {
  const ps1 = generateWingetPs1(selectedIds, includeUpgradeAll);
  const bytes = new TextEncoder().encode(ps1);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  const chunks = base64.match(/.{1,110}/g) ?? [];

  const lines: string[] = [
    '@echo off',
    'setlocal EnableExtensions',
    'title Mk6Taylor LLC - Essential Windows App Installer (Winget)',
    'color 0B',
    'echo.',
    'echo ==========================================================',
    'echo   Mk6Taylor LLC - 1-Click Official Winget App Installer',
    'echo   Installs official signed apps directly via Microsoft winget',
    'echo ==========================================================',
    'echo.',
    'set "MK6_PS=%TEMP%\\Mk6Taylor-Apps-%RANDOM%.ps1"',
    'set "MK6_B64=%TEMP%\\Mk6Taylor-Apps-%RANDOM%.b64"',
    'if exist "%MK6_PS%" del /f /q "%MK6_PS%"',
    'if exist "%MK6_B64%" del /f /q "%MK6_B64%"',
    '(',
  ];

  chunks.forEach((chunk) => {
    lines.push(`echo ${chunk}`);
  });

  lines.push(') > "%MK6_B64%"');
  lines.push('certutil -decode "%MK6_B64%" "%MK6_PS%" >nul');
  lines.push('powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Unblock-File -LiteralPath $env:MK6_PS -ErrorAction SilentlyContinue"');
  lines.push('powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%MK6_PS%"');
  lines.push('if exist "%MK6_B64%" del /f /q "%MK6_B64%"');
  lines.push('if exist "%MK6_PS%" del /f /q "%MK6_PS%"');
  lines.push('endlocal');

  return lines.join('\r\n');
}
