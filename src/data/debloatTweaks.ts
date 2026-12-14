export type DebloatCategory =
  | 'apps'
  | 'privacy'
  | 'gaming'
  | 'ui'
  | 'services';

export interface DebloatTweak {
  id: string;
  category: DebloatCategory;
  name: string;
  description: string;
  safety: 'Safe' | 'Moderate';
  win11Only?: boolean;
  presets: Array<'recommended' | 'minimal' | 'esports'>;
  applyCode: string;
  revertCode: string;
}

export const DEBLOAT_CATEGORY_META: Record<
  DebloatCategory,
  { label: string; shortLabel: string; description: string }
> = {
  apps: {
    label: 'App Bloat Removal',
    shortLabel: 'Apps',
    description: 'Uninstall pre-installed Microsoft Store promotional apps and consumer clutter.',
  },
  privacy: {
    label: 'AI, Copilot & Telemetry',
    shortLabel: 'AI & Privacy',
    description: 'Disable Windows Copilot, Recall, diagnostic telemetry, Bing web search, and Start ads.',
  },
  gaming: {
    label: 'Gaming & Latency',
    shortLabel: 'Gaming',
    description: 'Optimize GPU scheduling (HAGS), MMCSS priority, power plan, and disable Game DVR overhead.',
  },
  ui: {
    label: 'Taskbar & Explorer UI',
    shortLabel: 'Taskbar & UI',
    description: 'Restore classic right-click menu, show file extensions, and clean taskbar widgets.',
  },
  services: {
    label: 'Background & Startup',
    shortLabel: 'Startup',
    description: 'Trim Edge background boost, background UWP app execution, and unneeded scheduled tasks.',
  },
};

export const DEBLOAT_TWEAKS: DebloatTweak[] = [
  // --- APPS ---
  {
    id: 'app-consumer-bloat',
    category: 'apps',
    name: 'Remove Bing News, Weather, Finance & Sports Apps',
    description: 'Uninstalls MSN/Bing feed AppX packages that run background live-tile updates.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
$bingApps = @('Microsoft.BingNews','Microsoft.BingWeather','Microsoft.BingFinance','Microsoft.BingSports','Microsoft.BingSearch')
foreach ($app in $bingApps) {
    Get-AppxPackage -AllUsers "*$app*" | Remove-AppxPackage -ErrorAction SilentlyContinue
    Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$app*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
}`,
    revertCode: `# Reinstall individual Bing apps anytime from the Microsoft Store if desired.`,
  },
  {
    id: 'app-clipchamp-solitaire',
    category: 'apps',
    name: 'Remove Clipchamp, Solitaire, Zune & Feedback Hub',
    description: 'Removes bundled media promos, casual games, Microsoft Tips, and Feedback Hub.',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
$mediaApps = @('Clipchamp.Clipchamp','Microsoft.MicrosoftSolitaireCollection','Microsoft.ZuneVideo','Microsoft.ZuneMusic','Microsoft.WindowsFeedbackHub','Microsoft.Getstarted','Microsoft.GetHelp','Microsoft.People','Microsoft.Todos','Microsoft.PowerAutomateDesktop')
foreach ($app in $mediaApps) {
    Get-AppxPackage -AllUsers "*$app*" | Remove-AppxPackage -ErrorAction SilentlyContinue
    Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$app*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
}`,
    revertCode: `# Reinstall Clipchamp or Microsoft Store apps anytime via winget or Microsoft Store.`,
  },
  {
    id: 'app-office-teams',
    category: 'apps',
    name: 'Remove Microsoft 365 Hub, Teams Consumer & Mail Promos',
    description: 'Clears pre-installed Office Hub nagware and consumer Teams chat stub (keeps paid desktop Office intact).',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
$promoApps = @('Microsoft.MicrosoftOfficeHub','MicrosoftTeams','MSTeams','Microsoft.OutlookForWindows','Microsoft.YourPhone','Microsoft.549981C3F5F10')
foreach ($app in $promoApps) {
    Get-AppxPackage -AllUsers "*$app*" | Remove-AppxPackage -ErrorAction SilentlyContinue
    Get-AppxProvisionedPackage -Online | Where-Object DisplayName -like "*$app*" | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue
}`,
    revertCode: `# Reinstall Outlook / Teams / Phone Link from Microsoft Store if needed.`,
  },
  {
    id: 'app-sponsored-stubs',
    category: 'apps',
    name: 'Remove Sponsored 3rd-Party Stubs (TikTok, Disney+, Candy Crush)',
    description: 'Strips OEM/Windows sponsored app placeholders and prevents Windows from silently auto-installing them.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
$sponsored = @('*TikTok*','*Disney*','*Spotify*','*CandyCrush*','*Instagram*','*Facebook*','*PrimeVideo*','*LinkedInforWindows*','*AdobeNotification*')
foreach ($app in $sponsored) {
    Get-AppxPackage -AllUsers $app | Remove-AppxPackage -ErrorAction SilentlyContinue
}
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\CloudContent' 'DisableWindowsConsumerFeatures' 'DWord' 1`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\CloudContent' 'DisableWindowsConsumerFeatures'`,
  },
  {
    id: 'app-xbox-bloat',
    category: 'apps',
    name: 'Remove Xbox App & Game Bar Packages (Skip if using Game Pass)',
    description: 'Removes Xbox TCUI, Gaming Overlay, and Xbox Speech to Text. Leave unchecked if you play PC Game Pass.',
    safety: 'Moderate',
    presets: [],
    applyCode: `
$xboxApps = @('Microsoft.XboxGamingOverlay','Microsoft.XboxGameOverlay','Microsoft.XboxSpeechToTextOverlay','Microsoft.Xbox.TCUI','Microsoft.GamingApp')
foreach ($app in $xboxApps) {
    Get-AppxPackage -AllUsers "*$app*" | Remove-AppxPackage -ErrorAction SilentlyContinue
}`,
    revertCode: `# Reinstall Xbox App from Microsoft Store (ms-windows-store://pdp/?ProductId=9MV0B5HZVK9Z).`,
  },
  {
    id: 'app-onedrive-disable',
    category: 'apps',
    name: 'Disable OneDrive Auto-Start & Explorer Sync Nag',
    description: 'Stops OneDrive from launching at login and causing disk I/O spikes during gameplay (keeps your existing files safe).',
    safety: 'Moderate',
    presets: ['esports'],
    applyCode: `
Remove-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' 'OneDrive'
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive' 'DisableFileSyncNGSC' 'DWord' 1`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\OneDrive' 'DisableFileSyncNGSC'`,
  },

  // --- PRIVACY, AI & TELEMETRY ---
  {
    id: 'priv-copilot',
    category: 'privacy',
    name: 'Disable Windows Copilot & Copilot Taskbar Button',
    description: 'Turns off Windows Copilot sidebar policies and removes Copilot from taskbar and Edge integration.',
    safety: 'Safe',
    win11Only: true,
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot' 'TurnOffWindowsCopilot' 'DWord' 1
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot' 'TurnOffWindowsCopilot' 'DWord' 1
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'ShowCopilotButton' 'DWord' 0`,
    revertCode: `
Remove-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsCopilot' 'TurnOffWindowsCopilot'
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsCopilot' 'TurnOffWindowsCopilot'
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'ShowCopilotButton' 'DWord' 1`,
  },
  {
    id: 'priv-recall',
    category: 'privacy',
    name: 'Disable Windows Recall AI Snapshots (24H2+)',
    description: 'Disables Windows Recall background screen indexing and AI snapshot capture via policy.',
    safety: 'Safe',
    win11Only: true,
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsAI' 'DisableAIDataAnalysis' 'DWord' 1
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI' 'DisableAIDataAnalysis' 'DWord' 1`,
    revertCode: `
Remove-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\WindowsAI' 'DisableAIDataAnalysis'
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\WindowsAI' 'DisableAIDataAnalysis'`,
  },
  {
    id: 'priv-telemetry',
    category: 'privacy',
    name: 'Disable Diagnostic Telemetry & DiagTrack Service',
    description: 'Sets Windows diagnostic data collection to minimum and stops the Connected User Experiences telemetry service.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' 'AllowTelemetry' 'DWord' 0
Stop-Service -Name 'DiagTrack' -Force -ErrorAction SilentlyContinue
Set-Service -Name 'DiagTrack' -StartupType Disabled -ErrorAction SilentlyContinue
Stop-Service -Name 'dmwappushservice' -Force -ErrorAction SilentlyContinue
Set-Service -Name 'dmwappushservice' -StartupType Disabled -ErrorAction SilentlyContinue`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' 'AllowTelemetry'
Set-Service -Name 'DiagTrack' -StartupType Automatic -ErrorAction SilentlyContinue`,
  },
  {
    id: 'priv-bing-search',
    category: 'privacy',
    name: 'Disable Bing Web Search & Start Menu Ads / Suggestions',
    description: 'Makes Start Menu search fast and local-only while hiding sponsored suggestions, lock-screen tips, and Settings ads.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' 'DisableSearchBoxSuggestions' 'DWord' 1
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' 'BingSearchEnabled' 'DWord' 0
$cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
foreach ($k in @('SubscribedContent-338388Enabled','SubscribedContent-338389Enabled','SubscribedContent-338393Enabled','SubscribedContent-353694Enabled','SubscribedContent-353696Enabled','SystemPaneSuggestionsEnabled','SoftLandingEnabled')) {
    Set-Mk6Reg $cdm $k 'DWord' 0
}`,
    revertCode: `
Remove-Mk6Reg 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' 'DisableSearchBoxSuggestions'
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Search' 'BingSearchEnabled' 'DWord' 1`,
  },
  {
    id: 'priv-advertising-id',
    category: 'privacy',
    name: 'Disable Advertising ID & Activity History Tracking',
    description: 'Turns off cross-app ad tracking IDs and Windows timeline activity upload.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo' 'Enabled' 'DWord' 0
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' 'EnableActivityFeed' 'DWord' 0
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' 'PublishUserActivities' 'DWord' 0`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo' 'Enabled' 'DWord' 1
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' 'EnableActivityFeed'`,
  },

  // --- GAMING & LATENCY ---
  {
    id: 'game-hags-gamemode',
    category: 'gaming',
    name: 'Enable Hardware-Accelerated GPU Scheduling (HAGS) & Game Mode',
    description: 'Enables HwSchMode=2 (required for DLSS 3 / FSR Frame Gen) and ensures Windows Game Mode thread prioritization is on.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' 'HwSchMode' 'DWord' 2
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\GameBar' 'AllowAutoGameMode' 'DWord' 1
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\GameBar' 'AutoGameModeEnabled' 'DWord' 1`,
    revertCode: `
Set-Mk6Reg 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\GraphicsDrivers' 'HwSchMode' 'DWord' 1`,
  },
  {
    id: 'game-disable-dvr',
    category: 'gaming',
    name: 'Disable Xbox Background Game DVR Capture',
    description: 'Stops Windows background video ring-buffer capture from eating NVENC/VCE encoder cycles and hurting 1% low FPS.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\System\\GameConfigStore' 'GameDVR_Enabled' 'DWord' 0
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR' 'AllowGameDVR' 'DWord' 0`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\System\\GameConfigStore' 'GameDVR_Enabled' 'DWord' 1
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\GameDVR' 'AllowGameDVR'`,
  },
  {
    id: 'game-mmcss',
    category: 'gaming',
    name: 'Optimize MMCSS Gaming Scheduler Priority & Network Throttling',
    description: 'Sets Games GPU Priority to 8, Scheduling Category to High, and removes Windows multimedia network throttling.',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
$mmcss = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games'
Set-Mk6Reg $mmcss 'GPU Priority' 'DWord' 8
Set-Mk6Reg $mmcss 'Priority' 'DWord' 6
Set-Mk6Reg $mmcss 'Scheduling Category' 'String' 'High'
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' 'NetworkThrottlingIndex' 'DWord' 0xffffffff
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' 'SystemResponsiveness' 'DWord' 0`,
    revertCode: `
$mmcss = 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile\\Tasks\\Games'
Set-Mk6Reg $mmcss 'GPU Priority' 'DWord' 8
Set-Mk6Reg $mmcss 'Priority' 'DWord' 2
Set-Mk6Reg $mmcss 'Scheduling Category' 'String' 'Medium'
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' 'NetworkThrottlingIndex' 'DWord' 10
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Multimedia\\SystemProfile' 'SystemResponsiveness' 'DWord' 20`,
  },
  {
    id: 'game-power-plan',
    category: 'gaming',
    name: 'Unlock Ultimate Performance Power Plan & Disable PCIe/USB Sleep',
    description: 'Activates Ultimate/High Performance power scheme, disables PCIe Link State Power Management (ASPM) and USB Selective Suspend.',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
$ult = powercfg -duplicatescheme e9a42b02-d5df-448d-aa00-03f14749eb61 2>$null
if ($ult -match '([0-9a-fA-F-]{36})') { powercfg /setactive $Matches[1] } else { powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c }
powercfg /SETACVALUEINDEX SCHEME_CURRENT SUB_PCIEXPRESS ASPM 0
powercfg /SETACVALUEINDEX SCHEME_CURRENT 2a737441-1930-4402-8d77-b2bebba308a3 48e6b7a6-50f5-4782-a5d4-53bb8f07e226 0
powercfg /SETACTIVE SCHEME_CURRENT`,
    revertCode: `
powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e`,
  },
  {
    id: 'game-mouse-accel',
    category: 'gaming',
    name: 'Disable Mouse Acceleration (Raw 1:1 Pointer Aim)',
    description: 'Turns off Windows "Enhance Pointer Precision" so in-game aim muscle memory stays 1:1.',
    safety: 'Safe',
    presets: ['esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseSpeed' 'String' '0'
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseThreshold1' 'String' '0'
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseThreshold2' 'String' '0'`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseSpeed' 'String' '1'
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseThreshold1' 'String' '6'
Set-Mk6Reg 'HKCU:\\Control Panel\\Mouse' 'MouseThreshold2' 'String' '10'`,
  },

  // --- TASKBAR & EXPLORER UI ---
  {
    id: 'ui-classic-context',
    category: 'ui',
    name: 'Restore Classic Full Right-Click Context Menu',
    description: 'Replaces Windows 11 truncated "Show more options" menu with the instant full right-click menu.',
    safety: 'Safe',
    win11Only: true,
    presets: ['recommended', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32' '(Default)' 'String' ''`,
    revertCode: `
Remove-Item -Path 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}' -Recurse -Force -ErrorAction SilentlyContinue`,
  },
  {
    id: 'ui-file-extensions',
    category: 'ui',
    name: 'Show File Extensions & Open Explorer to "This PC"',
    description: 'Displays real file extensions (.exe, .ps1, .json) and skips cluttered Home/Quick Access view.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'HideFileExt' 'DWord' 0
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'LaunchTo' 'DWord' 1`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'HideFileExt' 'DWord' 1
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'LaunchTo' 'DWord' 2`,
  },
  {
    id: 'ui-taskbar-widgets',
    category: 'ui',
    name: 'Remove Taskbar Widgets Feed, Chat Icon & Task View Clutter',
    description: 'Removes the RAM-hungry Windows Web Experience Widgets package (Win11 24H2 UCPD-safe) and cleans taskbar icons.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
# Remove Windows Web Experience Pack (cleanest Win11 24H2 UCPD-safe Widgets removal)
Get-AppxPackage -AllUsers '*MicrosoftWindows.Client.WebExperience*' | Remove-AppxPackage -ErrorAction SilentlyContinue
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Dsh' 'AllowNewsAndInterests' 'DWord' 0
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'TaskbarDa' 'DWord' 0
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'TaskbarMn' 'DWord' 0
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'ShowTaskViewButton' 'DWord' 0`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Dsh' 'AllowNewsAndInterests'
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'TaskbarDa' 'DWord' 1
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' 'ShowTaskViewButton' 'DWord' 1`,
  },
  {
    id: 'ui-sticky-keys',
    category: 'ui',
    name: 'Disable Sticky Keys Pop-Up Prompt (Shift x5)',
    description: 'Prevents the Sticky Keys popup from alt-tabbing you out of games when tapping Shift rapidly.',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Control Panel\\Accessibility\\StickyKeys' 'Flags' 'String' '506'`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Control Panel\\Accessibility\\StickyKeys' 'Flags' 'String' '510'`,
  },
  {
    id: 'ui-end-task',
    category: 'ui',
    name: 'Enable "End Task" Directly on Taskbar Right-Click',
    description: 'Adds a one-click End Task button directly in the Windows 11 taskbar context menu for frozen games.',
    safety: 'Safe',
    win11Only: true,
    presets: ['recommended', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' 'TaskbarEndTask' 'DWord' 1`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced\\TaskbarDeveloperSettings' 'TaskbarEndTask' 'DWord' 0`,
  },

  // --- BACKGROUND & STARTUP ---
  {
    id: 'svc-edge-boost',
    category: 'services',
    name: 'Disable Microsoft Edge Startup Boost & Background Mode',
    description: 'Stops headless Edge processes from silently running in RAM after closing the browser or booting Windows.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' 'StartupBoostEnabled' 'DWord' 0
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' 'BackgroundModeEnabled' 'DWord' 0`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' 'StartupBoostEnabled'
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Edge' 'BackgroundModeEnabled'`,
  },
  {
    id: 'svc-background-apps',
    category: 'services',
    name: 'Disable Background UWP App Execution Globally',
    description: 'Prevents idle Microsoft Store apps from waking the CPU and holding background RAM while gaming.',
    safety: 'Safe',
    presets: ['recommended', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' 'GlobalUserDisabled' 'DWord' 1
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\AppPrivacy' 'LetAppsRunInBackground' 'DWord' 2`,
    revertCode: `
Set-Mk6Reg 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\BackgroundAccessApplications' 'GlobalUserDisabled' 'DWord' 0
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\AppPrivacy' 'LetAppsRunInBackground'`,
  },
  {
    id: 'svc-delivery-opt',
    category: 'services',
    name: 'Disable Windows Update P2P Bandwidth Sharing (Delivery Optimization)',
    description: 'Stops Windows from using your upload bandwidth to seed Windows Updates to other PCs on the internet.',
    safety: 'Safe',
    presets: ['recommended', 'minimal', 'esports'],
    applyCode: `
Set-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' 'DODownloadMode' 'DWord' 0`,
    revertCode: `
Remove-Mk6Reg 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DeliveryOptimization' 'DODownloadMode'`,
  },
  {
    id: 'svc-hibernation',
    category: 'services',
    name: 'Disable Hibernation & Fast Startup (Frees 6–16 GB SSD Space)',
    description: 'Removes hiberfil.sys and prevents Fast Startup kernel cache quirks on desktop gaming PCs (skip on laptops).',
    safety: 'Moderate',
    presets: ['esports'],
    applyCode: `
powercfg /h off`,
    revertCode: `
powercfg /h on`,
  },
];
