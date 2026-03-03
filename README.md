# <img src="docs/server.png" width="28" align="top"> Server Config

> **Windows Server Automation** — A portable desktop app for fully automated provisioning and configuration of Windows Servers.

![Built with Tauri](https://img.shields.io/badge/Built%20with-Tauri%20v2-blue?logo=tauri)
![React](https://img.shields.io/badge/Frontend-React%2019-61dafb?logo=react)
![Rust](https://img.shields.io/badge/Backend-Rust-orange?logo=rust)
![License](https://img.shields.io/badge/License-MIT-green)

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **22 Automation Tasks** | From network config to RDP to server roles — all in one click |
| **Batch Mode** | Run all (or selected) tasks sequentially with a single click |
| **Single Execution** | Run any individual task by clicking its card |
| **Profile Import/Export** | Save and load server configurations as JSON |
| **Handover Report** | Auto-generate a server documentation report |
| **Info Modals** | Full transparency: every task shows the exact PowerShell command |
| **Domain Join** | Fully automated AD join with user/password input |
| **Software via Winget** | Install any program by Winget ID |
| **Server Roles** | Install IIS, Hyper-V, or File Server via checkbox |
| **Standalone .exe** | No installation required — just run it |
| **Multi-Language** | German & English UI |

---

## 📋 The 22 Tasks

| # | Task | Description |
|---|------|-------------|
| 1 | Rename Drives | C: → System, others → Data |
| 2 | Adjust Event Log Size | Application/System/Security → 128 MB |
| 3 | Disable IE Security | Turn off IE Enhanced Security Configuration |
| 4 | Set Local Admin | Enable Administrator account + set password |
| 5 | Configure Time Sync | NTP via PTB time servers |
| 6 | Rename Computer | Set hostname (restart required) |
| 7 | Domain Join | Active Directory join with credentials |
| 8 | Desktop Icon Size | Small icons (32px) via registry |
| 9 | Install Telnet | Enable TelnetClient Windows feature |
| 10 | Network Config | Set static IP, gateway, DNS |
| 11 | Install SNMP | Enable SNMP-Service feature |
| 12 | Read Windows Key | Read OA3x key from BIOS/UEFI |
| 13 | Windows Updates | `winget upgrade --all` |
| 14 | Enable RDP & NLA | Remote Desktop + Firewall rule |
| 15 | Power Plan: High Perf | Disable CPU throttling |
| 16 | Allow ICMP (Ping) | Firewall rule for echo requests |
| 17 | Disable SMBv1 | Turn off insecure protocol |
| 18 | Install Sysadmin Tools | Install software via Winget |
| 19 | Disable Telemetry | Stop DiagTrack, AllowTelemetry = 0 |
| 20 | Clean Temp Files | Clear temp directories |
| 21 | Disable Visual Effects | Turn off animations (performance) |
| 22 | Install Server Roles | IIS / Hyper-V / File Server |

---

## 🚀 Quick Start

### Use the pre-built app
1. Copy `server-config.exe` to your Windows Server
2. Double-click → confirm UAC prompt (admin rights required)
3. Fill in the configuration on the left (or load a JSON profile)
4. Select tasks on the right and click **"Run All Tasks"**

### Build from source

**Prerequisites:**
- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://rustup.rs/) (stable)
- Windows 10/11 or Windows Server 2016+

```bash
# Clone the repository
git clone https://github.com/<your-user>/server-config.git
cd server-config

# Install dependencies
npm install

# Start development
npm run tauri dev

# Create release build
npm run tauri build
```

The built `.exe` will be at:
```
src-tauri/target/release/server-config.exe
```

---

## 🖥️ User Interface

![Screenshot](docs/screen.png)

### Left Column — Configuration
- **Computer Name**, **Admin Password**, **IP**, **Gateway**, **DNS**
- **Domain**, **Domain User**, **Domain Password**
- **Software (Winget IDs)** — comma-separated, e.g. `7zip.7zip, Notepad++.Notepad++`
- **Server Roles** — Checkboxes for IIS, Hyper-V, File Server
- **Load/Save Profile** — Import/export configuration as JSON

### Right Column — Tasks & Console
- **22 Task Cards** with checkboxes for selection
- **Info Button** (ℹ️) — shows description and PowerShell command
- **Single Click** on a card runs only that task
- **PowerShell Output** — Live log (green = success, red = error)

### Header
- **Run All Tasks** — execute selected tasks sequentially
- **Report** — export a handover report as .txt

---

## 🏗️ Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React 19, TypeScript, TailwindCSS v4, Lucide Icons |
| Backend | Rust, Tauri v2 |
| Build | Vite 7 |
| Config | JSON Import/Export via Tauri Plugins |

---

## 📁 Project Structure

```
├── docs/
│   ├── screen.png       # App screenshot
│   └── server.png       # App icon (used in README)
├── src/
│   ├── App.tsx          # Main UI with all 22 tasks
│   ├── App.css          # Styles
│   ├── i18n.ts          # Internationalization (DE/EN)
│   └── main.tsx         # Entry point
├── src-tauri/
│   ├── src/
│   │   ├── lib.rs       # 22 Tauri commands (PowerShell)
│   │   └── main.rs      # Entry point
│   ├── icons/           # App icons (all sizes)
│   ├── Cargo.toml       # Rust dependencies
│   └── tauri.conf.json  # Tauri configuration
├── public/              # Static assets
├── index.html           # HTML entry
├── package.json         # Node dependencies
├── MANUAL.md            # User guide
└── LICENSE              # MIT License
```

---

## 📖 Documentation

- [MANUAL.md](MANUAL.md) — Detailed user guide (English & Deutsch)

---

## 📄 License

[MIT License](LICENSE) — Free to use and modify.
