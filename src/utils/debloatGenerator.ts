import { DEBLOAT_TWEAKS, DebloatTweak } from '../data/debloatTweaks';

const PS_REG_HELPERS = `
# Safe registry helpers (handles Windows 11 24H2 UCPD & policy protections cleanly with reg.exe fallback)
function Set-Mk6Reg {
    param(
        [string]$Path,
        [string]$Name,
        [string]$Type,
        $Value
    )
    try {
        if (-not (Test-Path -LiteralPath $Path)) {
            New-Item -Path $Path -Force -ErrorAction Stop | Out-Null
        }
        Set-ItemProperty -LiteralPath $Path -Name $Name -Type $Type -Value $Value -ErrorAction Stop
    } catch {
        # Fallback to reg.exe (bypasses some PowerShell provider ACL quirks)
        $regPath = $Path -replace '^HKLM:\\\\', 'HKLM\\' -replace '^HKCU:\\\\', 'HKCU\\'
        $regType = if ($Type -eq 'DWord') { 'REG_DWORD' } else { 'REG_SZ' }
        $regVal  = if ($Type -eq 'DWord') { ([uint32]$Value).ToString() } else { "$Value" }
        $proc = if ($Name -eq '(Default)') {
            Start-Process -FilePath 'reg.exe' -ArgumentList @('add', $regPath, '/ve', '/t', $regType, '/d', $regVal, '/f') -NoNewWindow -Wait -PassThru -ErrorAction SilentlyContinue
        } else {
            Start-Process -FilePath 'reg.exe' -ArgumentList @('add', $regPath, '/v', $Name, '/t', $regType, '/d', $regVal, '/f') -NoNewWindow -Wait -PassThru -ErrorAction SilentlyContinue
        }
        if (-not $proc -or $proc.ExitCode -ne 0) {
            Write-Host "  [Note] Skipped protected Windows 11 key ($Name) - requires TrustedInstaller or disabled by UCPD." -ForegroundColor DarkGray
        }
    }
}

function Remove-Mk6Reg {
    param([string]$Path, [string]$Name)
    try {
        if (Test-Path -LiteralPath $Path) {
            Remove-ItemProperty -LiteralPath $Path -Name $Name -ErrorAction SilentlyContinue
        }
    } catch { }
}
`;

export function generateCustomDebloatPs1(
  selectedIds: string[],
  includeRestorePoint: boolean
): string {
  const chosen: DebloatTweak[] = DEBLOAT_TWEAKS.filter((t) => selectedIds.includes(t.id));
  const needsExplorerRestart = chosen.some((t) => t.category === 'ui');

  const stepsBody = chosen
    .map(
      (tweak, idx) => `
# [${idx + 1}/${chosen.length}] ${tweak.name}
Write-Host "[${idx + 1}/${chosen.length}] ${tweak.name.replace(/"/g, "'")}..." -ForegroundColor Yellow
${tweak.applyCode.trim()}
`
    )
    .join('\n');

  return `<#
.SYNOPSIS
    Mk6Taylor LLC — Free All-In-One Windows 10/11 Debloater & Gaming Optimizer
.DESCRIPTION
    Generated from https://mk6taylor.xyz/ with ${chosen.length} selected tweaks.
    Requires Administrator privileges, optionally creates a System Restore Point,
    and applies safe, reversible Windows optimizations (Win11 24H2 UCPD-safe).
.NOTES
    Mk6Taylor LLC — Custom PC Builds & IT Solutions (https://mk6taylor.xyz/)
#>

# Enforce Administrator privileges (auto-elevates local file; safely warns if pasted into non-Admin terminal)
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    if ($PSCommandPath -and (Test-Path -LiteralPath $PSCommandPath)) {
        Write-Host "Requesting Administrator privileges..." -ForegroundColor Cyan
        Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File \`"$PSCommandPath\`"" -Verb RunAs
        exit
    } else {
        Write-Host ""
        Write-Host "==============================================================" -ForegroundColor Yellow
        Write-Host "  Administrator Privileges Required!                          " -ForegroundColor Yellow
        Write-Host "  Right-click Start -> Terminal (Admin) / PowerShell (Admin), " -ForegroundColor White
        Write-Host "  then run this script again.                                 " -ForegroundColor White
        Write-Host "==============================================================" -ForegroundColor Yellow
        Write-Host ""
        return
    }
}

$ErrorActionPreference = 'Continue'
Clear-Host
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  Mk6Taylor LLC - Free Windows 10/11 Debloater & Gaming Tool  " -ForegroundColor Cyan
Write-Host "  https://mk6taylor.xyz/  |  Selected Tweaks: ${chosen.length}               " -ForegroundColor Gray
Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host ""
${PS_REG_HELPERS}
${
  includeRestorePoint
    ? `
Write-Host "[Safety] Creating Windows System Restore Point (Mk6Taylor_Debloat)..." -ForegroundColor Cyan
Enable-ComputerRestore -Drive "$env:SystemDrive\\" -ErrorAction SilentlyContinue
Checkpoint-Computer -Description "Mk6Taylor_Debloat_$(Get-Date -Format 'yyyyMMdd_HHmm')" -RestorePointType "MODIFY_SETTINGS" -ErrorAction SilentlyContinue
Write-Host ""`
    : ''
}
${stepsBody || '# No tweaks selected.'}
${
  needsExplorerRestart
    ? `
Write-Host ""
Write-Host "Restarting Windows Explorer to apply Taskbar & UI updates..." -ForegroundColor Cyan
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Process explorer.exe`
    : ''
}

Write-Host ""
Write-Host "==============================================================" -ForegroundColor Green
Write-Host "  Complete! Applied ${chosen.length} Mk6Taylor optimizations safely.         " -ForegroundColor Green
Write-Host "  Reboot your PC once to finalize HAGS & power plan changes.  " -ForegroundColor Gray
Write-Host "  Need BIOS/XMP, thermals, or custom PC builds? mk6taylor.xyz " -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Green
Write-Host ""
Read-Host "Press Enter to close"
`;
}

export function wrapPs1InCmdLauncher(
  ps1: string,
  windowTitle: string,
  tempPrefix: string,
  useSta = false,
  hideConsole = false
): string {
  const normalizedPs1 = ps1.replace(/\r?\n/g, '\r\n');
  const staFlag = useSta ? '-STA ' : '';
  const elevateWindowStyle = hideConsole ? ' -WindowStyle Hidden' : '';
  const launchLines = hideConsole
    ? [
        `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$q = [char]34; Start-Process -FilePath 'powershell.exe' -ArgumentList ('-NoProfile ${staFlag}-WindowStyle Hidden -ExecutionPolicy Bypass -File ' + $q + $env:MK6_TMP + $q) -WindowStyle Hidden"`,
      ]
    : [
        `powershell.exe -NoProfile ${staFlag}-ExecutionPolicy Bypass -File "%MK6_TMP%"`,
        'if exist "%MK6_TMP%" del /f /q "%MK6_TMP%" >nul 2>&1',
      ];
  const cmdHeader = [
    '@echo off',
    'setlocal EnableExtensions',
    `title ${windowTitle}`,
    'set "MK6_SRC=%~f0"',
    ':: Check for Administrator privileges and auto-elevate safely (supports spaces & special chars in paths)',
    'net session >nul 2>&1',
    'if %errorlevel% neq 0 (',
    '    echo Requesting Administrator privileges...',
    `    powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath $env:MK6_SRC -Verb RunAs${elevateWindowStyle}"`,
    '    exit /b',
    ')',
    '',
    ':: Extract embedded PowerShell script to TEMP, unblock Mark-of-the-Web, and run with Bypass',
    `set "MK6_TMP=%TEMP%\\${tempPrefix}-%RANDOM%.ps1"`,
    'powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$c = Get-Content -LiteralPath $env:MK6_SRC -Raw; $m = \'###MK6TAYLOR_\' + \'PS1_START###\'; $i = $c.LastIndexOf($m); if ($i -lt 0) { throw \'Embedded script marker not found.\' }; $s = $c.Substring($i + $m.Length).TrimStart(); [System.IO.File]::WriteAllText($env:MK6_TMP, $s, (New-Object System.Text.UTF8Encoding($false))); Unblock-File -LiteralPath $env:MK6_TMP -ErrorAction SilentlyContinue"',
    ...launchLines,
    'endlocal',
    'exit /b',
    '',
    '###MK6TAYLOR_PS1_START###',
  ].join('\r\n');
  return `${cmdHeader}\r\n${normalizedPs1}\r\n`;
}

export function generateOneClickCmdLauncher(
  selectedIds: string[],
  includeRestorePoint: boolean
): string {
  const ps1 = generateCustomDebloatPs1(selectedIds, includeRestorePoint);
  return wrapPs1InCmdLauncher(
    ps1,
    'Mk6Taylor LLC - Free Windows 10/11 Debloater',
    'Mk6Taylor-Debloat',
    false
  );
}

export function generateRevertPs1(selectedIds: string[]): string {
  const chosen: DebloatTweak[] = DEBLOAT_TWEAKS.filter((t) => selectedIds.includes(t.id));
  const body = chosen
    .map(
      (t, idx) => `
# [${idx + 1}/${chosen.length}] Revert: ${t.name}
Write-Host "[${idx + 1}/${chosen.length}] Reverting: ${t.name.replace(/"/g, "'")}..." -ForegroundColor Yellow
${t.revertCode.trim()}
`
    )
    .join('\n');

  return `<#
.SYNOPSIS
    Mk6Taylor LLC — Revert Windows Debloater Changes
.DESCRIPTION
    Restores Windows defaults for the ${chosen.length} selected Mk6Taylor tweaks.
#>

$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    if ($PSCommandPath -and (Test-Path -LiteralPath $PSCommandPath)) {
        Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File \`"$PSCommandPath\`"" -Verb RunAs
        exit
    } else {
        Write-Host "Please run from an Administrator PowerShell window." -ForegroundColor Yellow
        return
    }
}
${PS_REG_HELPERS}
Write-Host "Reverting ${chosen.length} Mk6Taylor tweaks back to Windows defaults..." -ForegroundColor Cyan
${body || '# No tweaks selected.'}

Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Process explorer.exe

Write-Host "Revert complete! Reboot to restore all default policies." -ForegroundColor Green
Read-Host "Press Enter to close"
`;
}
