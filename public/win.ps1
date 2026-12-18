<#
.SYNOPSIS
    Mk6Taylor LLC - Free All-In-One Windows 10/11 Debloater & Gaming GUI
.DESCRIPTION
    Launches a native dark-mode Windows Desktop GUI (WPF) with live hardware & XMP/RAM
    detection, categorized bloatware removal, Copilot/Recall & telemetry controls,
    low-latency gaming optimizations, automatic System Restore Point creation,
    one-click revert, and PC Health JSON export.
    100% open-source PowerShell. Zero installs. Defender & anti-cheat safe.
.LINK
    https://mk6taylor.xyz/
#>

# Ensure STA mode for WPF GUI
if ([System.Threading.Thread]::CurrentThread.GetApartmentState() -ne 'STA') {
    if ($PSCommandPath -and (Test-Path -LiteralPath $PSCommandPath)) {
        Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File `"$PSCommandPath`"" -Verb RunAs -WindowStyle Hidden
        exit
    }
}

# Check Administrator privileges
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
$isAdmin = $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    if ($PSCommandPath -and (Test-Path -LiteralPath $PSCommandPath)) {
        Write-Host "Requesting Administrator privileges..." -ForegroundColor Cyan
        Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File `"$PSCommandPath`"" -Verb RunAs -WindowStyle Hidden
        exit
    } else {
        Write-Host ""
        Write-Host "==================================================================" -ForegroundColor Yellow
        Write-Host "  Administrator Privileges Required                               " -ForegroundColor Yellow
        Write-Host "  Right-click Start -> Terminal (Admin) or PowerShell (Admin),    " -ForegroundColor White
        Write-Host "  then run the Mk6Taylor command again.                           " -ForegroundColor White
        Write-Host "==================================================================" -ForegroundColor Yellow
        Write-Host ""
        return
    }
}

$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName PresentationFramework
Add-Type -AssemblyName PresentationCore
Add-Type -AssemblyName WindowsBase
Add-Type -AssemblyName System.Windows.Forms

# Safe registry helpers (handles Windows 11 24H2 UCPD & policy protections cleanly with reg.exe fallback)
function Set-Mk6Reg {
    param([string]$Path, [string]$Name, [string]$Type, $Value)
    try {
        if (-not (Test-Path -LiteralPath $Path)) {
            New-Item -Path $Path -Force -ErrorAction Stop | Out-Null
        }
        Set-ItemProperty -LiteralPath $Path -Name $Name -Type $Type -Value $Value -ErrorAction Stop
    } catch {
        $regPath = $Path -replace '^HKLM:\\', 'HKLM\' -replace '^HKCU:\\', 'HKCU\'
        $regType = if ($Type -eq 'DWord') { 'REG_DWORD' } else { 'REG_SZ' }
        $regVal  = if ($Type -eq 'DWord') { ([uint32]$Value).ToString() } else { "$Value" }
        $proc = if ($Name -eq '(Default)') {
            Start-Process -FilePath 'reg.exe' -ArgumentList @('add', $regPath, '/ve', '/t', $regType, '/d', $regVal, '/f') -NoNewWindow -Wait -PassThru -ErrorAction SilentlyContinue
        } else {
            Start-Process -FilePath 'reg.exe' -ArgumentList @('add', $regPath, '/v', $Name, '/t', $regType, '/d', $regVal, '/f') -NoNewWindow -Wait -PassThru -ErrorAction SilentlyContinue
        }
        if ((-not $proc -or $proc.ExitCode -ne 0) -and (Get-Command Write-GuiLog -ErrorAction SilentlyContinue)) {
            Write-GuiLog "  [Note] Skipped Win11 protected key ($Name) safely."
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

# --- Gather Live Hardware Telemetry ---
Write-Host "Loading Mk6Taylor LLC Desktop GUI..." -ForegroundColor Cyan
$osObj   = Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue
$cpuObj  = Get-CimInstance Win32_Processor -ErrorAction SilentlyContinue | Select-Object -First 1
$allGpus = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch 'Basic|Remote|Parsec|Virtual|Meta|Citrix|IddSample|Spacedesk' })
$gpuObj  = $allGpus | Where-Object { $_.Name -match 'NVIDIA|GeForce|Quadro|Radeon RX|Radeon PRO|Intel.*Arc' } | Select-Object -First 1
if (-not $gpuObj) { $gpuObj = $allGpus | Select-Object -First 1 }
$mbObj   = Get-CimInstance Win32_BaseBoard -ErrorAction SilentlyContinue | Select-Object -First 1
$biosObj = Get-CimInstance Win32_BIOS -ErrorAction SilentlyContinue | Select-Object -First 1
$ramObjs = @(Get-CimInstance Win32_PhysicalMemory -ErrorAction SilentlyContinue)
$diskObj = Get-CimInstance Win32_DiskDrive -ErrorAction SilentlyContinue | Select-Object -First 1

$ramTotalGb = 0
if ($ramObjs.Count -gt 0) {
    $ramTotalGb = [math]::Round(($ramObjs | Measure-Object -Property Capacity -Sum).Sum / 1GB, 0)
}
$ramSpeedMhz = ($ramObjs | Measure-Object -Property ConfiguredClockSpeed -Maximum).Maximum
if (-not $ramSpeedMhz) { $ramSpeedMhz = ($ramObjs | Measure-Object -Property Speed -Maximum).Maximum }
if (-not $ramSpeedMhz) { $ramSpeedMhz = 0 }

$xmpWarning = ""
if (($ramSpeedMhz -ge 4400 -and $ramSpeedMhz -le 4800) -or ($ramSpeedMhz -ge 2133 -and $ramSpeedMhz -le 2666)) {
    $xmpWarning = " (JEDEC base - check BIOS XMP/EXPO!)"
}

$cpuName = if ($cpuObj -and $cpuObj.Name) { $cpuObj.Name.Trim() } else { "Unknown CPU" }
$gpuName = if ($gpuObj -and $gpuObj.Name) { $gpuObj.Name.Trim() } else { "Unknown GPU" }
$osName  = if ($osObj -and $osObj.Caption) { $osObj.Caption.Trim() } else { "Windows" }
$osBuild = if ($osObj) { $osObj.BuildNumber } else { "" }
$mbName  = if ($mbObj) { "$($mbObj.Manufacturer) $($mbObj.Product)".Trim() } else { "Unknown Motherboard" }

# --- Tweak Definitions ---
$Tweaks = @(
    @{
        Id = "app_bing"; Category = "App Bloat"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Remove Bing News, Weather, Finance & Sports Apps"
        Apply = {
            foreach ($a in @('Microsoft.BingNews','Microsoft.BingWeather','Microsoft.BingFinance','Microsoft.BingSports','Microsoft.BingSearch')) {
                Get-AppxPackage -AllUsers "*$a*" | Remove-AppxPackage -ErrorAction SilentlyContinue
                Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$a*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
            }
        }
        Revert = { }
    },
    @{
        Id = "app_media"; Category = "App Bloat"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Remove Clipchamp, Solitaire, Feedback Hub & Tips"
        Apply = {
            foreach ($a in @('Clipchamp.Clipchamp','Microsoft.MicrosoftSolitaireCollection','Microsoft.ZuneVideo','Microsoft.ZuneMusic','Microsoft.WindowsFeedbackHub','Microsoft.Getstarted','Microsoft.GetHelp','Microsoft.People','Microsoft.Todos','Microsoft.PowerAutomateDesktop')) {
                Get-AppxPackage -AllUsers "*$a*" | Remove-AppxPackage -ErrorAction SilentlyContinue
                Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$a*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
            }
        }
        Revert = { }
    },
    @{
        Id = "app_promos"; Category = "App Bloat"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Remove Sponsored Stubs (TikTok, Disney+, Candy Crush) & Block Auto-Installs"
        Apply = {
            foreach ($a in @('*TikTok*','*Disney*','*Spotify*','*CandyCrush*','*Instagram*','*Facebook*','*PrimeVideo*','*LinkedInforWindows*')) {
                Get-AppxPackage -AllUsers $a | Remove-AppxPackage -ErrorAction SilentlyContinue
            }
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent' 'DisableWindowsConsumerFeatures' 'DWord' 1
        }
        Revert = {
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\CloudContent' 'DisableWindowsConsumerFeatures'
        }
    },
    @{
        Id = "app_office_teams"; Category = "App Bloat"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Remove Microsoft 365 Hub, Teams Consumer & New Outlook Promos"
        Apply = {
            foreach ($a in @('Microsoft.MicrosoftOfficeHub','MicrosoftTeams','MSTeams','Microsoft.OutlookForWindows','Microsoft.549981C3F5F10')) {
                Get-AppxPackage -AllUsers "*$a*" | Remove-AppxPackage -ErrorAction SilentlyContinue
                Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$a*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
            }
        }
        Revert = { }
    },
    @{
        Id = "priv_copilot"; Category = "AI & Privacy"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Windows Copilot & Hide Copilot Taskbar Button"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot' 'TurnOffWindowsCopilot' 'DWord' 1
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsCopilot' 'TurnOffWindowsCopilot' 'DWord' 1
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'ShowCopilotButton' 'DWord' 0
        }
        Revert = {
            Remove-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\WindowsCopilot' 'TurnOffWindowsCopilot'
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsCopilot' 'TurnOffWindowsCopilot'
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'ShowCopilotButton' 'DWord' 1
        }
    },
    @{
        Id = "priv_recall"; Category = "AI & Privacy"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Windows Recall AI Snapshots (24H2+)"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\WindowsAI' 'DisableAIDataAnalysis' 'DWord' 1
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI' 'DisableAIDataAnalysis' 'DWord' 1
        }
        Revert = {
            Remove-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\WindowsAI' 'DisableAIDataAnalysis'
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\WindowsAI' 'DisableAIDataAnalysis'
        }
    },
    @{
        Id = "priv_telemetry"; Category = "AI & Privacy"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Diagnostic Telemetry & Stop DiagTrack Service"
        Apply = {
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection' 'AllowTelemetry' 'DWord' 0
            Stop-Service -Name 'DiagTrack' -Force -ErrorAction SilentlyContinue
            Set-Service -Name 'DiagTrack' -StartupType Disabled -ErrorAction SilentlyContinue
            Stop-Service -Name 'dmwappushservice' -Force -ErrorAction SilentlyContinue
            Set-Service -Name 'dmwappushservice' -StartupType Disabled -ErrorAction SilentlyContinue
        }
        Revert = {
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection' 'AllowTelemetry'
            Set-Service -Name 'DiagTrack' -StartupType Automatic -ErrorAction SilentlyContinue
        }
    },
    @{
        Id = "priv_bing_ads"; Category = "AI & Privacy"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Bing Web Search in Start Menu & Windows Ads/Tips"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\Explorer' 'DisableSearchBoxSuggestions' 'DWord' 1
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Search' 'BingSearchEnabled' 'DWord' 0
            $cdm = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\ContentDeliveryManager'
            foreach ($k in @('SubscribedContent-338388Enabled','SubscribedContent-338389Enabled','SubscribedContent-338393Enabled','SubscribedContent-353694Enabled','SubscribedContent-353696Enabled','SystemPaneSuggestionsEnabled','SoftLandingEnabled')) {
                Set-Mk6Reg $cdm $k 'DWord' 0
            }
        }
        Revert = {
            Remove-Mk6Reg 'HKCU:\Software\Policies\Microsoft\Windows\Explorer' 'DisableSearchBoxSuggestions'
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Search' 'BingSearchEnabled' 'DWord' 1
        }
    },
    @{
        Id = "game_hags"; Category = "Gaming"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Enable Hardware-Accelerated GPU Scheduling (HAGS) & Game Mode"
        Apply = {
            Set-Mk6Reg 'HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers' 'HwSchMode' 'DWord' 2
            Set-Mk6Reg 'HKCU:\Software\Microsoft\GameBar' 'AllowAutoGameMode' 'DWord' 1
            Set-Mk6Reg 'HKCU:\Software\Microsoft\GameBar' 'AutoGameModeEnabled' 'DWord' 1
        }
        Revert = {
            Set-Mk6Reg 'HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers' 'HwSchMode' 'DWord' 1
        }
    },
    @{
        Id = "game_dvr"; Category = "Gaming"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Xbox Background Game DVR Capture (Frees GPU Encoder)"
        Apply = {
            Set-Mk6Reg 'HKCU:\System\GameConfigStore' 'GameDVR_Enabled' 'DWord' 0
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\GameDVR' 'AllowGameDVR' 'DWord' 0
        }
        Revert = {
            Set-Mk6Reg 'HKCU:\System\GameConfigStore' 'GameDVR_Enabled' 'DWord' 1
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\GameDVR' 'AllowGameDVR'
        }
    },
    @{
        Id = "game_mmcss"; Category = "Gaming"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Optimize MMCSS Gaming Priority & Disable Network Throttling"
        Apply = {
            $mm = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games'
            Set-Mk6Reg $mm 'GPU Priority' 'DWord' 8
            Set-Mk6Reg $mm 'Priority' 'DWord' 6
            Set-Mk6Reg $mm 'Scheduling Category' 'String' 'High'
            Set-Mk6Reg 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile' 'NetworkThrottlingIndex' 'DWord' 0xffffffff
            Set-Mk6Reg 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile' 'SystemResponsiveness' 'DWord' 0
        }
        Revert = {
            $mm = 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games'
            Set-Mk6Reg $mm 'Priority' 'DWord' 2
            Set-Mk6Reg $mm 'Scheduling Category' 'String' 'Medium'
            Set-Mk6Reg 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile' 'NetworkThrottlingIndex' 'DWord' 10
            Set-Mk6Reg 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile' 'SystemResponsiveness' 'DWord' 20
        }
    },
    @{
        Id = "game_power"; Category = "Gaming"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Activate Ultimate Performance Power Plan & Disable PCIe/USB Sleep"
        Apply = {
            $ult = powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 2>$null
            if ($ult -match '([0-9a-fA-F-]{36})') { powercfg /setactive $Matches[1] } else { powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c }
            powercfg /SETACVALUEINDEX SCHEME_CURRENT SUB_PCIEXPRESS ASPM 0
            powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
            powercfg /SETACTIVE SCHEME_CURRENT
        }
        Revert = {
            powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
        }
    },
    @{
        Id = "game_mouse"; Category = "Gaming"; Safety = "Safe"
        Presets = @("esports")
        Label = "Disable Mouse Acceleration (Raw 1:1 Pointer Aim)"
        Apply = {
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseSpeed' 'String' '0'
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseThreshold1' 'String' '0'
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseThreshold2' 'String' '0'
        }
        Revert = {
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseSpeed' 'String' '1'
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseThreshold1' 'String' '6'
            Set-Mk6Reg 'HKCU:\Control Panel\Mouse' 'MouseThreshold2' 'String' '10'
        }
    },
    @{
        Id = "ui_context"; Category = "UI & Taskbar"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Restore Classic Full Windows 10 Right-Click Context Menu"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32' '(Default)' 'String' ''
        }
        Revert = {
            Remove-Item -Path 'HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}' -Recurse -Force -ErrorAction SilentlyContinue
        }
    },
    @{
        Id = "ui_explorer"; Category = "UI & Taskbar"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Show File Extensions & Open File Explorer to 'This PC'"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'HideFileExt' 'DWord' 0
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'LaunchTo' 'DWord' 1
        }
        Revert = {
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'HideFileExt' 'DWord' 1
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'LaunchTo' 'DWord' 2
        }
    },
    @{
        Id = "ui_widgets"; Category = "UI & Taskbar"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Remove Taskbar Widgets Feed, Chat Icon & Enable Taskbar End Task"
        Apply = {
            Get-AppxPackage -AllUsers '*MicrosoftWindows.Client.WebExperience*' | Remove-AppxPackage -ErrorAction SilentlyContinue
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Dsh' 'AllowNewsAndInterests' 'DWord' 0
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'TaskbarDa' 'DWord' 0
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'TaskbarMn' 'DWord' 0
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced\TaskbarDeveloperSettings' 'TaskbarEndTask' 'DWord' 1
        }
        Revert = {
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Dsh' 'AllowNewsAndInterests'
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'TaskbarDa' 'DWord' 1
        }
    },
    @{
        Id = "svc_edge"; Category = "Background"; Safety = "Safe"
        Presets = @("recommended","minimal","esports")
        Label = "Disable Edge Startup Boost, Background Mode & Windows Update P2P"
        Apply = {
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' 'StartupBoostEnabled' 'DWord' 0
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' 'BackgroundModeEnabled' 'DWord' 0
            Set-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DeliveryOptimization' 'DODownloadMode' 'DWord' 0
        }
        Revert = {
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' 'StartupBoostEnabled'
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Edge' 'BackgroundModeEnabled'
            Remove-Mk6Reg 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DeliveryOptimization' 'DODownloadMode'
        }
    },
    @{
        Id = "svc_bgapps"; Category = "Background"; Safety = "Safe"
        Presets = @("recommended","esports")
        Label = "Disable Background UWP Apps & Sticky Keys Prompt (Shift x5)"
        Apply = {
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications' 'GlobalUserDisabled' 'DWord' 1
            Set-Mk6Reg 'HKCU:\Control Panel\Accessibility\StickyKeys' 'Flags' 'String' '506'
        }
        Revert = {
            Set-Mk6Reg 'HKCU:\Software\Microsoft\Windows\CurrentVersion\BackgroundAccessApplications' 'GlobalUserDisabled' 'DWord' 0
            Set-Mk6Reg 'HKCU:\Control Panel\Accessibility\StickyKeys' 'Flags' 'String' '510'
        }
    },
    @{
        Id = "svc_hiber"; Category = "Background"; Safety = "Moderate"
        Presets = @("esports")
        Label = "Disable Hibernation / Fast Startup (Frees 6-16 GB SSD - Desktops Only)"
        Apply = { powercfg /h off }
        Revert = { powercfg /h on }
    }
)

# --- Official Microsoft Winget Essential Apps Catalog ---
$WingetApps = @(
    [PSCustomObject]@{ Id = "Valve.Steam"; Category = "Gaming & Launchers"; Label = "Steam (Valve)"; Presets = @("gaming","creator") }
    [PSCustomObject]@{ Id = "Discord.Discord"; Category = "Gaming & Launchers"; Label = "Discord (Voice & Mk6Taylor Support)"; Presets = @("gaming","creator") }
    [PSCustomObject]@{ Id = "EpicGames.EpicGamesLauncher"; Category = "Gaming & Launchers"; Label = "Epic Games Launcher"; Presets = @() }
    [PSCustomObject]@{ Id = "GOG.Galaxy"; Category = "Gaming & Launchers"; Label = "GOG Galaxy"; Presets = @() }
    [PSCustomObject]@{ Id = "ElectronicArts.EADesktop"; Category = "Gaming & Launchers"; Label = "EA App"; Presets = @() }

    [PSCustomObject]@{ Id = "REALiX.HWiNFO"; Category = "Bench & Thermals"; Label = "HWiNFO64 (CPU/GPU Hotspot & XMP Sensors)"; Presets = @("gaming","creator","bench") }
    [PSCustomObject]@{ Id = "Guru3D.Afterburner"; Category = "Bench & Thermals"; Label = "MSI Afterburner + RTSS Overlay"; Presets = @("gaming","bench") }
    [PSCustomObject]@{ Id = "Rem0o.FanControl"; Category = "Bench & Thermals"; Label = "FanControl (Lightweight Custom Fan Curves)"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "CPUID.CPU-Z"; Category = "Bench & Thermals"; Label = "CPU-Z (Clocks & BIOS Verification)"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "TechPowerUp.GPU-Z"; Category = "Bench & Thermals"; Label = "GPU-Z (ReBAR & PCIe Verification)"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "CrystalDewWorld.CrystalDiskInfo"; Category = "Bench & Thermals"; Label = "CrystalDiskInfo (NVMe/SSD SMART Health)"; Presets = @("bench") }

    [PSCustomObject]@{ Id = "OBSProject.OBSStudio"; Category = "Streaming & Creator"; Label = "OBS Studio (NVENC/AV1 Streaming & Recording)"; Presets = @("creator") }
    [PSCustomObject]@{ Id = "MeldStudio.MeldStudio"; Category = "Streaming & Creator"; Label = "Meld Studio (Dual-Stream & Vertical Broadcasting)"; Presets = @("creator") }
    [PSCustomObject]@{ Id = "VideoLAN.VLC"; Category = "Streaming & Creator"; Label = "VLC Media Player"; Presets = @("gaming","creator") }
    [PSCustomObject]@{ Id = "ShareX.ShareX"; Category = "Streaming & Creator"; Label = "ShareX (Fast Screenshots & Clips)"; Presets = @("creator") }
    [PSCustomObject]@{ Id = "Audacity.Audacity"; Category = "Streaming & Creator"; Label = "Audacity (Audio Editor)"; Presets = @("creator") }
    [PSCustomObject]@{ Id = "HandBrake.HandBrake"; Category = "Streaming & Creator"; Label = "HandBrake (Video Transcoder)"; Presets = @() }

    [PSCustomObject]@{ Id = "7zip.7zip"; Category = "Browsers & Utilities"; Label = "7-Zip (Fast Archive Extractor)"; Presets = @("gaming","creator","bench") }
    [PSCustomObject]@{ Id = "Google.Chrome"; Category = "Browsers & Utilities"; Label = "Google Chrome"; Presets = @("gaming") }
    [PSCustomObject]@{ Id = "Mozilla.Firefox"; Category = "Browsers & Utilities"; Label = "Mozilla Firefox"; Presets = @() }
    [PSCustomObject]@{ Id = "Brave.Brave"; Category = "Browsers & Utilities"; Label = "Brave Browser (Built-In Adblock)"; Presets = @() }
    [PSCustomObject]@{ Id = "Notepad++.Notepad++"; Category = "Browsers & Utilities"; Label = "Notepad++"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "Microsoft.PowerToys"; Category = "Browsers & Utilities"; Label = "Microsoft PowerToys (FancyZones)"; Presets = @("creator") }

    [PSCustomObject]@{ Id = "RustDesk.RustDesk"; Category = "Remote Support & Runtimes"; Label = "RustDesk (Mk6Taylor Remote Tune-Up)"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "AnyDesk.AnyDesk"; Category = "Remote Support & Runtimes"; Label = "AnyDesk (Mk6Taylor Remote Tune-Up)"; Presets = @("bench") }
    [PSCustomObject]@{ Id = "Microsoft.VCRedist.2015+.x64"; Category = "Remote Support & Runtimes"; Label = "Visual C++ 2015-2022 Redistributable (x64)"; Presets = @("gaming","creator","bench") }
    [PSCustomObject]@{ Id = "Microsoft.DotNet.DesktopRuntime.8"; Category = "Remote Support & Runtimes"; Label = ".NET 8 Desktop Runtime"; Presets = @("bench") }
)

# --- WPF XAML Window Layout ---
[xml]$xaml = @'
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="Mk6Taylor LLC - Free Windows 10/11 Debloater &amp; Winget App Installer"
        Height="780" Width="1000" MinHeight="660" MinWidth="840"
        WindowStartupLocation="CenterScreen"
        Background="#0A0A0B" Foreground="#FFFFFF"
        FontFamily="Segoe UI">
    <Grid Margin="18">
        <Grid.RowDefinitions>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="Auto"/>
            <RowDefinition Height="*"/>
            <RowDefinition Height="145"/>
            <RowDefinition Height="Auto"/>
        </Grid.RowDefinitions>

        <!-- Header -->
        <Border Grid.Row="0" Background="#111115" BorderBrush="#27272A" BorderThickness="1" CornerRadius="6" Padding="16,12" Margin="0,0,0,10">
            <Grid>
                <Grid.ColumnDefinitions>
                    <ColumnDefinition Width="*"/>
                    <ColumnDefinition Width="Auto"/>
                </Grid.ColumnDefinitions>
                <StackPanel Grid.Column="0">
                    <TextBlock Text="MK6TAYLOR LLC - WINDOWS 10/11 DEBLOATER &amp; WINGET INSTALLER" FontSize="15" FontWeight="Bold" Foreground="#FFFFFF"/>
                    <TextBlock x:Name="TxtHardwareLine1" FontSize="12" Foreground="#A1A1AA" Margin="0,4,0,0"/>
                    <TextBlock x:Name="TxtHardwareLine2" FontSize="12" Foreground="#D4D4D8" Margin="0,2,0,0"/>
                </StackPanel>
                <StackPanel Grid.Column="1" Orientation="Horizontal" VerticalAlignment="Center">
                    <Button x:Name="BtnExportScan" Content="Export PC Health JSON" Padding="12,7" Margin="0,0,8,0"
                            Background="#1A1A20" Foreground="#FFFFFF" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
                    <Button x:Name="BtnWebsite" Content="mk6taylor.xyz" Padding="12,7"
                            Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12" FontWeight="SemiBold"/>
                </StackPanel>
            </Grid>
        </Border>

        <!-- Mode Switcher (Debloater vs Essential Apps) -->
        <StackPanel Grid.Row="1" Orientation="Horizontal" Margin="0,0,0,10">
            <Button x:Name="BtnTabTweaks" Content="01  Debloat &amp; Gaming Tweaks" Padding="14,7" Margin="0,0,8,0"
                    Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12" FontWeight="SemiBold"/>
            <Button x:Name="BtnTabApps" Content="02  Essential Apps (Official Winget)" Padding="14,7"
                    Background="#1A1A20" Foreground="#D4D4D8" BorderBrush="#27272A" Cursor="Hand" FontSize="12" FontWeight="SemiBold"/>
        </StackPanel>

        <!-- Presets Bar: Tweaks -->
        <Grid x:Name="BarTweaksPresets" Grid.Row="2" Margin="0,0,0,10">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="Auto"/>
            </Grid.ColumnDefinitions>
            <StackPanel Grid.Column="0" Orientation="Horizontal">
                <TextBlock Text="Presets:" VerticalAlignment="Center" Foreground="#A1A1AA" FontSize="12" Margin="0,0,10,0"/>
                <Button x:Name="BtnPresetRec" Content="Gaming Recommended" Padding="11,6" Margin="0,0,8,0"
                        Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12" FontWeight="SemiBold"/>
                <Button x:Name="BtnPresetMin" Content="Safe &amp; Minimal" Padding="11,6" Margin="0,0,8,0"
                        Background="#1A1A20" Foreground="#D4D4D8" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
                <Button x:Name="BtnPresetEsports" Content="Competitive Esports" Padding="11,6" Margin="0,0,8,0"
                        Background="#1A1A20" Foreground="#D4D4D8" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
                <Button x:Name="BtnPresetClear" Content="Clear All" Padding="11,6"
                        Background="#111115" Foreground="#A1A1AA" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
            </StackPanel>
            <CheckBox x:Name="ChkRestorePoint" Grid.Column="1" Content="Create Windows System Restore Point First"
                      IsChecked="True" Foreground="#E4E4E7" VerticalAlignment="Center" FontSize="12"/>
        </Grid>

        <!-- Presets Bar: Winget Apps -->
        <Grid x:Name="BarAppsPresets" Grid.Row="2" Margin="0,0,0,10" Visibility="Collapsed">
            <StackPanel Orientation="Horizontal">
                <TextBlock Text="App Packs:" VerticalAlignment="Center" Foreground="#A1A1AA" FontSize="12" Margin="0,0,10,0"/>
                <Button x:Name="BtnAppGaming" Content="New Gaming PC Pack" Padding="11,6" Margin="0,0,8,0"
                        Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12" FontWeight="SemiBold"/>
                <Button x:Name="BtnAppCreator" Content="Creator &amp; Streamer Pack" Padding="11,6" Margin="0,0,8,0"
                        Background="#1A1A20" Foreground="#D4D4D8" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
                <Button x:Name="BtnAppBench" Content="Mk6Taylor Bench &amp; Remote" Padding="11,6" Margin="0,0,8,0"
                        Background="#1A1A20" Foreground="#D4D4D8" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
                <Button x:Name="BtnAppClear" Content="Clear All" Padding="11,6"
                        Background="#111115" Foreground="#A1A1AA" BorderBrush="#27272A" Cursor="Hand" FontSize="12"/>
            </StackPanel>
        </Grid>

        <!-- Scrollable Tweaks List -->
        <Border x:Name="PanelTweaks" Grid.Row="3" Background="#111115" BorderBrush="#27272A" BorderThickness="1" CornerRadius="6" Padding="14,10" Margin="0,0,0,12">
            <ScrollViewer VerticalScrollBarVisibility="Auto">
                <StackPanel x:Name="TweakContainer"/>
            </ScrollViewer>
        </Border>

        <!-- Scrollable Winget Apps List -->
        <Border x:Name="PanelApps" Grid.Row="3" Background="#111115" BorderBrush="#27272A" BorderThickness="1" CornerRadius="6" Padding="14,10" Margin="0,0,0,12" Visibility="Collapsed">
            <ScrollViewer VerticalScrollBarVisibility="Auto">
                <StackPanel x:Name="AppContainer"/>
            </ScrollViewer>
        </Border>

        <!-- Live Execution Log -->
        <Border Grid.Row="4" Background="#0A0A0B" BorderBrush="#27272A" BorderThickness="1" CornerRadius="6" Padding="10" Margin="0,0,0,12">
            <TextBox x:Name="TxtLog" IsReadOnly="True" TextWrapping="Wrap" VerticalScrollBarVisibility="Auto"
                     Background="Transparent" Foreground="#3B9EFF" BorderThickness="0"
                     FontFamily="Consolas" FontSize="11.5"/>
        </Border>

        <!-- Footer Action Buttons -->
        <Grid Grid.Row="5">
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="*"/>
                <ColumnDefinition Width="Auto"/>
            </Grid.ColumnDefinitions>
            <TextBlock Grid.Column="0" VerticalAlignment="Center" FontSize="11.5" Foreground="#A1A1AA"
                       TextWrapping="Wrap" Margin="0,0,16,0"
                       Text="100% Free by Mk6Taylor LLC | Live BIOS &amp; OS Cleanup ($85) at mk6taylor.xyz"/>
            <StackPanel x:Name="FooterTweaksActions" Grid.Column="1" Orientation="Horizontal">
                <Button x:Name="BtnRevert" Content="Revert Selected" Padding="14,8" Margin="0,0,10,0"
                        Background="#1A1A20" Foreground="#FFFFFF" BorderBrush="#27272A" Cursor="Hand" FontSize="12.5"/>
                <Button x:Name="BtnApply" Content="Apply Selected Tweaks" Padding="18,8"
                        Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12.5" FontWeight="SemiBold"/>
            </StackPanel>
            <StackPanel x:Name="FooterAppsActions" Grid.Column="1" Orientation="Horizontal" Visibility="Collapsed">
                <Button x:Name="BtnUpgradeAll" Content="Upgrade All Installed Apps" Padding="14,8" Margin="0,0,10,0"
                        Background="#1A1A20" Foreground="#FFFFFF" BorderBrush="#27272A" Cursor="Hand" FontSize="12.5"/>
                <Button x:Name="BtnInstallApps" Content="Install Selected Apps (Winget)" Padding="18,8"
                        Background="#0070F3" Foreground="#FFFFFF" BorderBrush="#0070F3" Cursor="Hand" FontSize="12.5" FontWeight="SemiBold"/>
            </StackPanel>
        </Grid>
    </Grid>
</Window>
'@

$reader = New-Object System.Xml.XmlNodeReader $xaml
$window = [Windows.Markup.XamlReader]::Load($reader)

$txtHw1            = $window.FindName("TxtHardwareLine1")
$txtHw2            = $window.FindName("TxtHardwareLine2")
$tweakPanel        = $window.FindName("TweakContainer")
$appPanel          = $window.FindName("AppContainer")
$panelTweaks       = $window.FindName("PanelTweaks")
$panelApps         = $window.FindName("PanelApps")
$barTweaksPresets  = $window.FindName("BarTweaksPresets")
$barAppsPresets    = $window.FindName("BarAppsPresets")
$footerTweaks      = $window.FindName("FooterTweaksActions")
$footerApps        = $window.FindName("FooterAppsActions")
$btnTabTweaks      = $window.FindName("BtnTabTweaks")
$btnTabApps        = $window.FindName("BtnTabApps")
$txtLog            = $window.FindName("TxtLog")
$chkRestore        = $window.FindName("ChkRestorePoint")
$btnPresetRec      = $window.FindName("BtnPresetRec")
$btnPresetMin      = $window.FindName("BtnPresetMin")
$btnPresetEsp      = $window.FindName("BtnPresetEsports")
$btnPresetClr      = $window.FindName("BtnPresetClear")
$btnAppGaming      = $window.FindName("BtnAppGaming")
$btnAppCreator     = $window.FindName("BtnAppCreator")
$btnAppBench       = $window.FindName("BtnAppBench")
$btnAppClear       = $window.FindName("BtnAppClear")
$btnApply          = $window.FindName("BtnApply")
$btnRevert         = $window.FindName("BtnRevert")
$btnInstallApps    = $window.FindName("BtnInstallApps")
$btnUpgradeAll     = $window.FindName("BtnUpgradeAll")
$btnExportScan     = $window.FindName("BtnExportScan")
$btnWebsite        = $window.FindName("BtnWebsite")

$txtHw1.Text = "$env:COMPUTERNAME  |  $osName (Build $osBuild)  |  $mbName"
$txtHw2.Text = "CPU: $cpuName  |  GPU: $gpuName  |  RAM: ${ramTotalGb}GB @ ${ramSpeedMhz} MT/s$xmpWarning"

function Write-GuiLog([string]$Message) {
    $ts = (Get-Date).ToString("HH:mm:ss")
    $txtLog.AppendText("[$ts] $Message`r`n")
    $txtLog.ScrollToEnd()
    [System.Windows.Forms.Application]::DoEvents()
}

function Format-WingetLine([string]$Raw) {
    if ($null -eq $Raw) { return $null }
    $clean = ($Raw -replace '\x1b\[[0-9;?]*[ -/]*[@-~]', '').Trim()
    if ([string]::IsNullOrWhiteSpace($clean)) { return $null }
    if ($clean -match '^[\-\/\\\|]+$') { return $null }
    if ($clean -match '^[\s\u2580-\u259F\u2500-\u257F\.\-]+$') { return $null }
    return $clean
}

function Invoke-WingetLive {
    param([string]$Arguments)

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = "winget.exe"
    $psi.Arguments = $Arguments
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
    $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    $proc.Start() | Out-Null

    $outTask = $proc.StandardOutput.ReadLineAsync()
    $errTask = $proc.StandardError.ReadLineAsync()
    $lastProgressAt = [DateTime]::MinValue
    $lastLine = ""

    try {
        while ($true) {
            if (-not $window.IsVisible) {
                try { if (-not $proc.HasExited) { $proc.Kill() } } catch {}
                break
            }

            $didWork = $false

            if ($null -ne $outTask -and $outTask.IsCompleted) {
                $didWork = $true
                $rawOut = $outTask.Result
                if ($null -eq $rawOut) {
                    $outTask = $null
                } else {
                    $clean = Format-WingetLine $rawOut
                    if ($clean -and $clean -ne $lastLine) {
                        $isProgress = ($clean -match '(\d+(\.\d+)?\s*(KB|MB|GB)\s*/\s*\d+)|(\d{1,3}%)|[\u2588\u2591\u2592\u2593]')
                        if ($isProgress) {
                            $now = Get-Date
                            if (($now - $lastProgressAt).TotalSeconds -ge 2.0) {
                                $compact = ($clean -replace '[\u2580-\u259F]+', '').Trim()
                                if ($compact) {
                                    Write-GuiLog "  | $compact"
                                    $lastLine = $clean
                                    $lastProgressAt = $now
                                }
                            }
                        } else {
                            Write-GuiLog "  | $clean"
                            $lastLine = $clean
                        }
                    }
                    $outTask = $proc.StandardOutput.ReadLineAsync()
                }
            }

            if ($null -ne $errTask -and $errTask.IsCompleted) {
                $didWork = $true
                $rawErr = $errTask.Result
                if ($null -eq $rawErr) {
                    $errTask = $null
                } else {
                    $cleanErr = Format-WingetLine $rawErr
                    if ($cleanErr) {
                        Write-GuiLog "  | $cleanErr"
                    }
                    $errTask = $proc.StandardError.ReadLineAsync()
                }
            }

            [System.Windows.Forms.Application]::DoEvents()

            if ($proc.HasExited -and $null -eq $outTask -and $null -eq $errTask) {
                break
            }
            if (-not $didWork) {
                Start-Sleep -Milliseconds 35
            }
        }
        return $proc.ExitCode
    } finally {
        $proc.Dispose()
    }
}

# Build categorized checkboxes dynamically
$checkboxMap = @{}
$grouped = $Tweaks | Group-Object -Property Category

foreach ($grp in $grouped) {
    $hdr = New-Object System.Windows.Controls.TextBlock
    $hdr.Text = $grp.Name.ToUpper()
    $hdr.Foreground = [System.Windows.Media.BrushConverter]::new().ConvertFromString("#2E90FF")
    $hdr.FontSize = 11.5
    $hdr.FontWeight = "SemiBold"
    $hdr.Margin = New-Object System.Windows.Thickness(0, 10, 0, 5)
    $tweakPanel.Children.Add($hdr) | Out-Null

    foreach ($t in $grp.Group) {
        $cb = New-Object System.Windows.Controls.CheckBox
        $cb.Content = "$($t.Label)  [$($t.Safety)]"
        $cb.Foreground = [System.Windows.Media.BrushConverter]::new().ConvertFromString("#E4E4E7")
        $cb.FontSize = 12.5
        $cb.Margin = New-Object System.Windows.Thickness(6, 3, 0, 4)
        $cb.IsChecked = ($t.Presets -contains "recommended")
        $tweakPanel.Children.Add($cb) | Out-Null
        $checkboxMap[$t.Id] = $cb
    }
}

# Build Winget Essential Apps checkboxes dynamically
$appCheckboxMap = @{}
$groupedApps = $WingetApps | Group-Object -Property Category
$brushConverter = [System.Windows.Media.BrushConverter]::new()

foreach ($grp in $groupedApps) {
    $hdr = New-Object System.Windows.Controls.TextBlock
    $hdr.Text = $grp.Name.ToUpper()
    $hdr.Foreground = $brushConverter.ConvertFromString("#2E90FF")
    $hdr.FontSize = 11.5
    $hdr.FontWeight = "SemiBold"
    $hdr.Margin = New-Object System.Windows.Thickness(0, 10, 0, 5)
    $appPanel.Children.Add($hdr) | Out-Null

    foreach ($a in $grp.Group) {
        $cb = New-Object System.Windows.Controls.CheckBox
        $cb.Content = "$($a.Label)  [$($a.Id)]"
        $cb.Foreground = $brushConverter.ConvertFromString("#E4E4E7")
        $cb.FontSize = 12.5
        $cb.Margin = New-Object System.Windows.Thickness(6, 3, 0, 4)
        $cb.IsChecked = ($a.Presets -contains "gaming")
        $appPanel.Children.Add($cb) | Out-Null
        $appCheckboxMap[$a.Id] = $cb
    }
}

function Set-ActiveButtonGroup {
    param([hashtable]$ButtonMap, [string]$ActiveKey)
    foreach ($key in $ButtonMap.Keys) {
        $btn = $ButtonMap[$key]
        $isActive = ($key -eq $ActiveKey)
        $btn.Background  = $brushConverter.ConvertFromString($(if ($isActive) { "#0070F3" } else { "#1A1A20" }))
        $btn.BorderBrush = $brushConverter.ConvertFromString($(if ($isActive) { "#0070F3" } else { "#27272A" }))
        $btn.Foreground  = $brushConverter.ConvertFromString($(if ($isActive) { "#FFFFFF" } else { "#D4D4D8" }))
        $btn.FontWeight  = if ($isActive) { "SemiBold" } else { "Normal" }
    }
}

$tweakPresetButtons = @{
    recommended = $btnPresetRec
    minimal     = $btnPresetMin
    esports     = $btnPresetEsp
}

$appPackButtons = @{
    gaming  = $btnAppGaming
    creator = $btnAppCreator
    bench   = $btnAppBench
}

foreach ($cb in $checkboxMap.Values) {
    $cb.Add_Click({ Set-ActiveButtonGroup -ButtonMap $tweakPresetButtons -ActiveKey "custom" })
}
foreach ($cb in $appCheckboxMap.Values) {
    $cb.Add_Click({ Set-ActiveButtonGroup -ButtonMap $appPackButtons -ActiveKey "custom" })
}

function Set-ActiveTab([string]$TabName) {
    $isTweaks = ($TabName -eq "tweaks")
    $panelTweaks.Visibility      = if ($isTweaks) { "Visible" } else { "Collapsed" }
    $barTweaksPresets.Visibility = if ($isTweaks) { "Visible" } else { "Collapsed" }
    $footerTweaks.Visibility     = if ($isTweaks) { "Visible" } else { "Collapsed" }
    $panelApps.Visibility        = if ($isTweaks) { "Collapsed" } else { "Visible" }
    $barAppsPresets.Visibility   = if ($isTweaks) { "Collapsed" } else { "Visible" }
    $footerApps.Visibility       = if ($isTweaks) { "Collapsed" } else { "Visible" }

    $btnTabTweaks.Background  = $brushConverter.ConvertFromString($(if ($isTweaks) { "#0070F3" } else { "#1A1A20" }))
    $btnTabTweaks.BorderBrush = $brushConverter.ConvertFromString($(if ($isTweaks) { "#0070F3" } else { "#27272A" }))
    $btnTabTweaks.Foreground  = $brushConverter.ConvertFromString($(if ($isTweaks) { "#FFFFFF" } else { "#D4D4D8" }))
    $btnTabApps.Background    = $brushConverter.ConvertFromString($(if ($isTweaks) { "#1A1A20" } else { "#0070F3" }))
    $btnTabApps.BorderBrush   = $brushConverter.ConvertFromString($(if ($isTweaks) { "#27272A" } else { "#0070F3" }))
    $btnTabApps.Foreground    = $brushConverter.ConvertFromString($(if ($isTweaks) { "#D4D4D8" } else { "#FFFFFF" }))
}

$btnTabTweaks.Add_Click({ Set-ActiveTab "tweaks" })
$btnTabApps.Add_Click({ Set-ActiveTab "apps" })

function Set-Preset([string]$PresetName) {
    foreach ($t in $Tweaks) {
        $checkboxMap[$t.Id].IsChecked = ($PresetName -ne "none" -and ($t.Presets -contains $PresetName))
    }
    Set-ActiveButtonGroup -ButtonMap $tweakPresetButtons -ActiveKey $PresetName
    Write-GuiLog "Loaded debloat preset: $PresetName"
}

function Set-AppPack([string]$PackName) {
    foreach ($a in $WingetApps) {
        $appCheckboxMap[$a.Id].IsChecked = ($PackName -ne "none" -and ($a.Presets -contains $PackName))
    }
    Set-ActiveButtonGroup -ButtonMap $appPackButtons -ActiveKey $PackName
    Write-GuiLog "Loaded Winget app pack: $PackName"
}

$btnPresetRec.Add_Click({ Set-Preset "recommended" })
$btnPresetMin.Add_Click({ Set-Preset "minimal" })
$btnPresetEsp.Add_Click({ Set-Preset "esports" })
$btnPresetClr.Add_Click({ Set-Preset "none" })

$btnAppGaming.Add_Click({ Set-AppPack "gaming" })
$btnAppCreator.Add_Click({ Set-AppPack "creator" })
$btnAppBench.Add_Click({ Set-AppPack "bench" })
$btnAppClear.Add_Click({ Set-AppPack "none" })

$btnWebsite.Add_Click({
    Start-Process "https://mk6taylor.xyz/"
})

$btnExportScan.Add_Click({
    Write-GuiLog "Exporting read-only PC Health JSON..."
    $powerPlanRaw = (powercfg /getactivescheme) -replace '.*\((.*)\).*', '$1'
    $hagsVal = (Get-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\GraphicsDrivers' -Name 'HwSchMode' -ErrorAction SilentlyContinue).HwSchMode
    $dvrVal  = (Get-ItemProperty -Path 'HKCU:\System\GameConfigStore' -Name 'GameDVR_Enabled' -ErrorAction SilentlyContinue).GameDVR_Enabled
    $startupItems = @(Get-CimInstance Win32_StartupCommand -ErrorAction SilentlyContinue | ForEach-Object {
        [PSCustomObject]@{ name = $_.Name; command = $_.Command; location = $_.Location }
    })
    $topProcs = @(Get-Process -ErrorAction SilentlyContinue | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 | ForEach-Object {
        [PSCustomObject]@{ processName = $_.ProcessName + ".exe"; workingSetMb = [math]::Round($_.WorkingSet64 / 1MB, 0) }
    })
    $freeRamGb = if ($osObj) { [math]::Round($osObj.FreePhysicalMemory / 1MB, 2) } else { 0 }
    $report = [PSCustomObject]@{
        schemaVersion    = "1.1"
        scannedAt        = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        machineName      = $env:COMPUTERNAME
        osName           = $osName
        osBuild          = $osBuild
        cpu              = $cpuName
        gpu              = $gpuName
        gpuDriverVer     = if ($gpuObj) { $gpuObj.DriverVersion } else { "Unknown" }
        gpuDriverDate    = if ($gpuObj -and $gpuObj.DriverDate) { $gpuObj.DriverDate.ToString("yyyy-MM-dd") } else { "Unknown" }
        motherboard      = $mbName
        biosVersion      = if ($biosObj) { $biosObj.SMBIOSBIOSVersion } else { "Unknown" }
        biosDate         = if ($biosObj -and $biosObj.ReleaseDate) { $biosObj.ReleaseDate.ToString("yyyy-MM-dd") } else { "Unknown" }
        ramTotalGb       = $ramTotalGb
        ramCurrentMhz    = $ramSpeedMhz
        primaryStorage   = if ($diskObj -and $diskObj.Model) { $diskObj.Model.Trim() } else { "NVMe / SSD" }
        powerPlan        = $powerPlanRaw
        hagsEnabled      = ($hagsVal -eq 2)
        gameDvrActive    = ($dvrVal -eq 1)
        idleRamUsedGb    = [math]::Round($ramTotalGb - $freeRamGb, 2)
        thermalReadingsC = @()
        startupEntries   = $startupItems
        topProcesses     = $topProcs
    }
    $json = $report | ConvertTo-Json -Depth 5
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    $desktopDir = [Environment]::GetFolderPath('Desktop')
    $saveDir = if ($desktopDir -and (Test-Path -LiteralPath $desktopDir)) { $desktopDir } else { (Get-Location).Path }
    $outPath = Join-Path $saveDir "mk6taylor-scan.json"
    try {
        [System.IO.File]::WriteAllText($outPath, $json, $utf8NoBom)
        Set-Clipboard -Value $json -ErrorAction SilentlyContinue
        Write-GuiLog "Saved $outPath (and copied to clipboard for Upload/Ctrl+V at mk6taylor.xyz)."
    } catch {
        Write-GuiLog "Export failed: $($_.Exception.Message)"
    }
})

$btnApply.Add_Click({
    $selected = @($Tweaks | Where-Object { $checkboxMap[$_.Id].IsChecked -eq $true })
    if ($selected.Count -eq 0) {
        Write-GuiLog "No tweaks selected. Pick a preset or check at least one option."
        return
    }
    $btnApply.IsEnabled = $false
    $btnRevert.IsEnabled = $false

    if ($chkRestore.IsChecked -eq $true) {
        Write-GuiLog "Creating Windows System Restore Point (Mk6Taylor_Debloat)..."
        Enable-ComputerRestore -Drive "$env:SystemDrive\" -ErrorAction SilentlyContinue
        Checkpoint-Computer -Description "Mk6Taylor_Debloat_$(Get-Date -Format 'yyyyMMdd_HHmm')" -RestorePointType "MODIFY_SETTINGS" -ErrorAction SilentlyContinue
    }

    $idx = 0
    foreach ($t in $selected) {
        $idx++
        Write-GuiLog "[$idx/$($selected.Count)] Applying: $($t.Label)"
        try {
            & $t.Apply
        } catch {
            Write-GuiLog "  Note: $($_.Exception.Message)"
        }
    }

    Write-GuiLog "Restarting Windows Explorer to apply UI updates..."
    Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
    Start-Process explorer.exe

    Write-GuiLog "Done! Applied $($selected.Count) optimizations. Reboot once to finalize HAGS and power settings."
    $btnApply.IsEnabled = $true
    $btnRevert.IsEnabled = $true
})

$btnRevert.Add_Click({
    $selected = @($Tweaks | Where-Object { $checkboxMap[$_.Id].IsChecked -eq $true })
    if ($selected.Count -eq 0) {
        Write-GuiLog "Select the tweaks you want to revert back to Windows defaults."
        return
    }
    $btnApply.IsEnabled = $false
    $btnRevert.IsEnabled = $false

    foreach ($t in $selected) {
        Write-GuiLog "Reverting: $($t.Label)"
        try {
            & $t.Revert
        } catch {
            Write-GuiLog "  Note: $($_.Exception.Message)"
        }
    }

    Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
    Start-Process explorer.exe
    Write-GuiLog "Revert complete! Reboot to restore default Windows policies."
    $btnApply.IsEnabled = $true
    $btnRevert.IsEnabled = $true
})

$btnInstallApps.Add_Click({
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-GuiLog "ERROR: Microsoft winget (App Installer) was not found. Update 'App Installer' in Microsoft Store first."
        return
    }
    $selectedApps = @($WingetApps | Where-Object { $appCheckboxMap[$_.Id].IsChecked -eq $true })
    if ($selectedApps.Count -eq 0) {
        Write-GuiLog "No apps selected. Pick an App Pack or check at least one app."
        return
    }
    $btnInstallApps.IsEnabled = $false
    $btnUpgradeAll.IsEnabled = $false
    try {
        $idx = 0
        foreach ($a in $selectedApps) {
            if (-not $window.IsVisible) { break }
            $idx++
            Write-GuiLog "[$idx/$($selectedApps.Count)] Installing $($a.Label) via official winget..."
            try {
                $code = Invoke-WingetLive -Arguments "install --id $($a.Id) -e --source winget --accept-package-agreements --accept-source-agreements --disable-interactivity"
                if ($code -eq 0 -or $code -eq -1978335189) {
                    Write-GuiLog "  [OK] $($a.Label) ready."
                } else {
                    Write-GuiLog "  [NOTE] $($a.Label) exited with code $code (may already be up to date)."
                }
            } catch {
                Write-GuiLog "  Note: $($_.Exception.Message)"
            }
        }
        Write-GuiLog "Finished installing $($selectedApps.Count) official Winget apps!"
    } finally {
        $btnInstallApps.IsEnabled = $true
        $btnUpgradeAll.IsEnabled = $true
    }
})

$btnUpgradeAll.Add_Click({
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-GuiLog "ERROR: Microsoft winget (App Installer) was not found."
        return
    }
    $btnInstallApps.IsEnabled = $false
    $btnUpgradeAll.IsEnabled = $false
    try {
        Write-GuiLog "Running 'winget upgrade --all' to update installed apps..."
        $code = Invoke-WingetLive -Arguments "upgrade --all --accept-package-agreements --accept-source-agreements --disable-interactivity"
        if ($code -eq 0 -or $code -eq -1978335189) {
            Write-GuiLog "All available Winget app updates finished!"
        } else {
            Write-GuiLog "Winget upgrade completed (exit code $code)."
        }
    } catch {
        Write-GuiLog "Upgrade note: $($_.Exception.Message)"
    } finally {
        $btnInstallApps.IsEnabled = $true
        $btnUpgradeAll.IsEnabled = $true
    }
})

Write-GuiLog "Ready. Detected $cpuName / $gpuName / ${ramTotalGb}GB @ ${ramSpeedMhz} MT/s."
Write-GuiLog "Use tab 01 for Debloat & Gaming Tweaks or tab 02 for Essential Apps (Official Microsoft Winget)."

$window.ShowDialog() | Out-Null

# Clean up temporary extracted script when launched from Run-Mk6Taylor-GUI.cmd
if ($PSCommandPath -and ($PSCommandPath -like "$env:TEMP\Mk6Taylor-GUI-*.ps1")) {
    Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
}
