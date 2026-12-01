# Mk6Taylor LLC — Free Windows 10/11 Debloater & Gaming GUI

A lightweight, 100% open-source PowerShell desktop utility (native Windows WPF GUI) built by **[Mk6Taylor LLC](https://mk6taylor.xyz/)** to clean Windows 10 & 11 bloatware, disable Copilot/Recall and telemetry, and apply safe, reversible gaming & latency optimizations—without breaking Windows Defender or anti-cheat (Vanguard, BattlEye, EAC safe).

---

## Quick Launch (1-Line PowerShell Command)

1. Right-click the **Windows Start Button** and select **Terminal (Admin)** or **PowerShell (Admin)**.
2. Paste and run:

```powershell
irm https://mk6taylor.xyz/win.ps1 | iex
```

*(Or point directly to your GitHub raw file once uploaded:)*

```powershell
irm https://raw.githubusercontent.com/YOUR_GITHUB_USERNAME/Mk6Taylor-WinDebloat/main/Mk6Taylor-GUI.ps1 | iex
```

---

## What It Does

- **Live Hardware & XMP Detection:** Instantly reads your CPU, GPU, Motherboard, OS Build, and actual DDR4/DDR5 RAM clock speed (flagging if XMP/EXPO is disabled in BIOS).
- **1-Click Presets:** `Gaming Recommended`, `Safe & Minimal`, and `Competitive Esports`.
- **App Bloat Removal:** Safely removes Bing/MSN news & weather apps, Clipchamp, Solitaire, Feedback Hub, Microsoft 365 promos, and OEM sponsored stubs while keeping Microsoft Store and Xbox Game Pass intact.
- **AI & Privacy Controls:** Disables Windows Copilot, Windows Recall (24H2+), diagnostic telemetry (`DiagTrack`), Bing Start Menu web search, and Windows ads.
- **Gaming & Latency Tweaks:** Enables Hardware-Accelerated GPU Scheduling (HAGS) & Game Mode, disables Xbox background DVR recording, tunes MMCSS gaming priority, and activates Ultimate Performance power plan with PCIe ASPM & USB Selective Suspend off.
- **UI & Taskbar Cleanup:** Restores classic right-click context menu, shows file extensions, opens Explorer to *This PC*, disables Taskbar Widgets, and enables one-click *End Task* on the taskbar.
- **Safe & Reversible:** Automatically creates a Windows System Restore Point (`Mk6Taylor_Debloat`) before making changes, plus includes a built-in **Revert Selected** button.

---

## Need Live BIOS, XMP/ReBAR, DDU Driver, or Thermal Tuning?

PowerShell optimizes Windows, while hardware/UEFI tuning requires hands-on work.
Visit **[mk6taylor.xyz](https://mk6taylor.xyz/)** for Custom PC Builds, IT Solutions, or to book an **$85 Remote OS/Software Cleanup & Tune-Up** over AnyDesk / RustDesk.
