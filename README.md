# Mk6Taylor LLC — Free Windows 10/11 Debloater & PC Health Utility

A lightweight, open-source Windows 10 & 11 debloater, native PowerShell WPF desktop GUI, and PC health diagnostic web configurator built by **[Mk6Taylor LLC](https://mk6taylor.xyz/)**.

Safely strips Windows bloatware, Copilot/Recall, telemetry, and background overhead while keeping Windows Defender, Microsoft Store, Xbox Game Pass, and kernel anti-cheats (Vanguard, BattlEye, EAC) fully intact.

---

## Quick Launch (1-Line PowerShell GUI)

1. Right-click the **Windows Start Button** and choose **Terminal (Admin)** or **PowerShell (Admin)**.
2. Paste and run:

```powershell
irm https://mk6taylor.xyz/win.ps1 | iex
```

---

## What's Included

- **Native Windows WPF Desktop GUI (`public/win.ps1`)**: Detects your CPU, GPU, Motherboard, OS Build, and DDR4/DDR5 RAM clock speed (flagging disabled XMP/EXPO), offers 1-click presets (`Gaming Recommended`, `Safe & Minimal`, `Competitive Esports`), creates an automatic System Restore Point, and includes a built-in **Revert Selected** button.
- **Interactive Web Configurator (`mk6taylor.xyz/debloat`)**: Pick individual tweaks, inspect exact PowerShell commands before running, and download custom `.cmd`, `.ps1`, or revert scripts.
- **Read-Only PC Health Scanner**: Generates a safe read-only PowerShell scan script (`Mk6Taylor-Scan.ps1`) and imports the resulting JSON report to inspect thermals, BIOS XMP/ReBAR flags, startup load, and driver status.

---

## Run & Build Locally

Requires **Node.js 18+**. No API keys or environment variables are needed.

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

---

## Need Hands-On BIOS, XMP/ReBAR, Thermal, or Custom PC Work?

Visit **[mk6taylor.xyz](https://mk6taylor.xyz/)** for Custom PC Builds, IT Engineering in Grantsville & the Salt Lake Valley, or to book a **$79 Live Remote PC Tune-Up** over AnyDesk / RustDesk.
