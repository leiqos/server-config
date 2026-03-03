# Server Config — User Manual

## 1. Getting Started

The application must be run on a Windows Server. On launch, Windows **User Account Control (UAC)** will prompt for **administrator privileges**, as the app modifies core system settings. No installation is required — just double-click the `.exe`.

---

## 2. User Interface

The app is divided into a **header bar** and two main areas: **Configuration** (left) and **Tasks / Console** (right).

### Header Bar
- **Run All Tasks** — Starts the batch workflow for **all checked** tasks, left to right.
- **Report** — Saves a handover report (.txt) documenting the server configuration and all applied settings.
- **Language Toggle** — Switch between German and English.

### Left Column: Configuration
Set your server parameters here:
- **Computer Name**, **Admin Password**, **IP Address**, **Gateway**, **DNS**, **Domain**, **Domain User**, **Domain Password**
- **Software (Winget IDs)** — Comma-separated program IDs, e.g. `7zip.7zip, Notepad++.Notepad++`
- **Server Roles (Task 22)** — Check IIS, Hyper-V, or File Server to install these Windows roles.

**Buttons:**
- **Load Profile** (↑) — Import a previously saved JSON configuration file to auto-fill all fields.
- **Save Profile** (↓) — Export your current settings as `config.json`. Ideal for provisioning multiple similar servers.

### Right Column: Tasks & Output
Contains **22 action buttons** (task cards):
- **Checkboxes** — Enable/disable individual tasks. Unchecked tasks are skipped during "Run All Tasks". Use **Select All** / **Deselect All** for quick toggling.
- **Info Modal** — Hover over a task to reveal an info icon. Click it to see a detailed description and the exact PowerShell command that runs behind the scenes.
- **Single Click** — Click any task card to run **only that one step**, independent of the batch process.

The **PowerShell Output** console at the bottom logs all actions in real-time:
- 🟢 Green = Success
- 🔴 Red = Error (e.g. wrong password, missing admin rights)

---

## 3. The 22 Tasks in Detail

### 1 — Rename Drives
Renames C: to "System" and all other drives to "Data".

### 2 — Adjust Event Log Size
Sets Application, System, and Security logs to a maximum of 128 MB.

### 3 — Disable IE Security
Turns off IE Enhanced Security Configuration for administrators and users.

### 4 — Set Local Admin
Enables the built-in `Administrator` account and sets the password from the configuration panel.

### 5 — Configure Time Sync
Configures NTP time synchronization via `w32time` using `ptbtime1.ptb.de`.

### 6 — Rename Computer
Changes the Windows hostname. **Requires a restart to take effect.**

### 7 — Domain Join
Performs a fully automated Active Directory join using the **Domain User** and **Domain Password** fields from the configuration panel. Uses `Add-Computer` in the background.

### 8 — Desktop Icon Size
Sets desktop icons to small (32px) via a registry fix and soft-restarts `explorer.exe`.

### 9 — Install Telnet
Enables the `TelnetClient` Windows feature.

### 10 — Network Config
Removes existing network settings from the primary adapter and applies static IP, gateway, and DNS from the configuration.

### 11 — Install SNMP
Enables the `SNMP-Service` Windows feature.

### 12 — Read Windows Key
Reads the OA3x original product key from the BIOS/UEFI via WMI.

### 13 — Windows Updates
Runs `winget upgrade --all` to update all installed software.

### 14 — Enable RDP & NLA
Enables Remote Desktop with Network Level Authentication and opens the corresponding firewall rule.

### 15 — Power Plan: High Performance
Switches to the "High Performance" power plan via `powercfg`, preventing CPU throttling on servers.

### 16 — Allow ICMP (Ping)
Creates firewall rules to allow IPv4 and IPv6 echo requests (ping).

### 17 — Disable SMBv1
Disables the legacy, insecure SMBv1 protocol.

### 18 — Install Sysadmin Tools
Installs all programs specified in the **Software (Winget IDs)** field via `winget install --silent`.

### 19 — Disable Telemetry
Sets `AllowTelemetry` to 0 in the registry and permanently stops the `DiagTrack` (Connected User Experiences) service.

### 20 — Clean Temp Files
Recursively deletes all files in `%TEMP%` and `C:\Windows\Temp`. Ideal for final cleanup before handover.

### 21 — Disable Visual Effects
Disables Windows animations and window shadows via registry for maximum system performance.

### 22 — Install Server Roles
Installs the selected Windows roles (Web Server / IIS, Hyper-V, File & Storage Server) including their management tools via `Install-WindowsFeature`.
