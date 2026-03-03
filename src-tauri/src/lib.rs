use std::process::Command;
use std::os::windows::process::CommandExt;

const CREATE_NO_WINDOW: u32 = 0x08000000;

// Helper to run PowerShell commands without a window
fn run_ps(script: &str) -> Result<String, String> {
    let output = Command::new("powershell")
        .creation_flags(CREATE_NO_WINDOW)
        .arg("-NoProfile")
        .arg("-NonInteractive")
        .arg("-Command")
        .arg(script)
        .output()
        .map_err(|e| format!("Failed to execute process: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();

    if output.status.success() {
        Ok(stdout)
    } else {
        Err(if stderr.is_empty() { stdout } else { stderr })
    }
}

// Helper to run PowerShell with environment variables (prevents command injection)
fn run_ps_with_env(script: &str, env_vars: Vec<(&str, &str)>) -> Result<String, String> {
    let mut cmd = Command::new("powershell");
    cmd.creation_flags(CREATE_NO_WINDOW)
        .arg("-NoProfile")
        .arg("-NonInteractive")
        .arg("-Command")
        .arg(script);

    for (key, value) in env_vars {
        cmd.env(key, value);
    }

    let output = cmd.output()
        .map_err(|e| format!("Failed to execute process: {}", e))?;

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    let stderr = String::from_utf8_lossy(&output.stderr).to_string();

    if output.status.success() {
        Ok(stdout)
    } else {
        Err(if stderr.is_empty() { stdout } else { stderr })
    }
}


// ==================== TASK 1: Rename Drives ====================
#[tauri::command]
async fn rename_drives() -> Result<String, String> {
    let script = r#"
        $volumes = Get-Volume | Where-Object DriveLetter -ne $null
        foreach ($vol in $volumes) {
            $newLabel = if ($vol.DriveLetter -eq 'C') { 'System' } else { 'Data' }
            Set-Volume -DriveLetter $vol.DriveLetter -NewFileSystemLabel $newLabel
        }
        Write-Output "Drives renamed (C: -> System, others -> Data)."
    "#;
    run_ps(script)
}

// ==================== TASK 2: Event Log Size ====================
#[tauri::command]
async fn set_eventlog_size() -> Result<String, String> {
    let script = r#"
        Limit-EventLog -LogName "Application" -MaximumSize 128MB
        Limit-EventLog -LogName "System" -MaximumSize 128MB
        Limit-EventLog -LogName "Security" -MaximumSize 128MB
        Write-Output "Event log sizes set to 128MB."
    "#;
    run_ps(script)
}

// ==================== TASK 3: Disable IE ESC ====================
#[tauri::command]
async fn disable_ieesc() -> Result<String, String> {
    let script = r#"
        $AdminKey = "HKLM:\SOFTWARE\Microsoft\Active Setup\Installed Components\{A509B1A7-37EF-4b3f-8CFC-4F3A74704073}"
        $UserKey = "HKLM:\SOFTWARE\Microsoft\Active Setup\Installed Components\{A509B1A8-37EF-4b3f-8CFC-4F3A74704073}"
        Set-ItemProperty -Path $AdminKey -Name "IsInstalled" -Value 0
        Set-ItemProperty -Path $UserKey -Name "IsInstalled" -Value 0
        Write-Output "IE ESC disabled."
    "#;
    run_ps(script)
}

// ==================== TASK 4: Set Admin Password (SECURE) ====================
#[tauri::command]
async fn set_admin_password(password: String) -> Result<String, String> {
    if password.is_empty() { return Err("Password must not be empty.".into()); }
    // SECURITY: Pass password via environment variable — not via command-line string interpolation
    let script = r#"
        $pw = $env:SC_ADMIN_PW
        Enable-LocalUser -Name "Administrator"
        $sec = ConvertTo-SecureString $pw -AsPlainText -Force
        Set-LocalUser -Name "Administrator" -Password $sec
        Write-Output "Administrator enabled and password set."
    "#;
    run_ps_with_env(script, vec![("SC_ADMIN_PW", &password)])
}

// ==================== TASK 5: Time Sync ====================
#[tauri::command]
async fn setup_timesync() -> Result<String, String> {
    let script = r#"
        net stop w32time 2>$null
        w32tm /config /syncfromflags:manual /manualpeerlist:"ptbtime1.ptb.de,ptbtime2.ptb.de,ptbtime3.ptb.de"
        w32tm /config /reliable:yes
        net start w32time
        w32tm /resync
        Write-Output "Time sync (PTB) configured."
    "#;
    run_ps(script)
}

// ==================== TASK 6: Rename Computer (SECURE) ====================
#[tauri::command]
async fn rename_computername(name: String) -> Result<String, String> {
    if name.is_empty() { return Err("Computer name must not be empty.".into()); }
    // Validate: only alphanumeric, hyphens, max 15 chars
    if !name.chars().all(|c| c.is_alphanumeric() || c == '-') || name.len() > 15 {
        return Err("Invalid computer name. Use only letters, numbers, hyphens (max 15 chars).".into());
    }
    let script = r#"
        $n = $env:SC_COMPUTER_NAME
        Rename-Computer -NewName $n -Force
        Write-Output "Computer renamed to '$n'. Restart required."
    "#;
    run_ps_with_env(script, vec![("SC_COMPUTER_NAME", &name)])
}

// ==================== TASK 7: Join Domain (SECURE) ====================
#[tauri::command]
async fn join_domain(domain: String, user: String, pass: String, ou_path: String) -> Result<String, String> {
    if domain.is_empty() { return Err("Domain must not be empty.".into()); }
    if user.is_empty() || pass.is_empty() { return Err("Domain user and password are required.".into()); }

    // SECURITY: All credentials passed via env vars
    let script = if ou_path.trim().is_empty() {
        r#"
            $secpasswd = ConvertTo-SecureString $env:SC_DOMAIN_PASS -AsPlainText -Force
            $cred = New-Object System.Management.Automation.PSCredential ($env:SC_DOMAIN_USER, $secpasswd)
            Add-Computer -DomainName $env:SC_DOMAIN -Credential $cred -Force -PassThru
            Write-Output "Joined domain '$($env:SC_DOMAIN)'. Restart required."
        "#.to_string()
    } else {
        r#"
            $secpasswd = ConvertTo-SecureString $env:SC_DOMAIN_PASS -AsPlainText -Force
            $cred = New-Object System.Management.Automation.PSCredential ($env:SC_DOMAIN_USER, $secpasswd)
            Add-Computer -DomainName $env:SC_DOMAIN -Credential $cred -OUPath $env:SC_OU_PATH -Force -PassThru
            Write-Output "Joined domain '$($env:SC_DOMAIN)' (OU: $($env:SC_OU_PATH)). Restart required."
        "#.to_string()
    };

    run_ps_with_env(&script, vec![
        ("SC_DOMAIN", &domain),
        ("SC_DOMAIN_USER", &user),
        ("SC_DOMAIN_PASS", &pass),
        ("SC_OU_PATH", &ou_path),
    ])
}

// ==================== TASK 8: Desktop Icon Size ====================
#[tauri::command]
async fn set_desktop_iconsize() -> Result<String, String> {
    let script = r#"
        $path = "HKCU:\SOFTWARE\Microsoft\Windows\Shell\Bags\1\Desktop"
        if (-not (Test-Path $path)) { New-Item -Force $path | Out-Null }
        Set-ItemProperty -Path $path -Name IconSize -Value 32
        Stop-Process -Name explorer -ErrorAction SilentlyContinue
        Start-Sleep 1
        Start-Process explorer.exe
        Write-Output "Desktop icon size set to small (32px)."
    "#;
    run_ps(script)
}

// ==================== TASK 9: Install Telnet (FIXED) ====================
#[tauri::command]
async fn install_telnet() -> Result<String, String> {
    let script = r#"
        Install-WindowsFeature -Name Telnet-Client -ErrorAction Stop
        Write-Output "Telnet client installed."
    "#;
    run_ps(script)
}

// ==================== TASK 10: Configure Network (SECURE + ENHANCED) ====================
#[tauri::command]
async fn configure_network(ip: String, gateway: String, dns: String, dns2: String, prefix: String) -> Result<String, String> {
    if ip.is_empty() || gateway.is_empty() || dns.is_empty() {
        return Err("IP, Gateway and DNS must not be empty.".into());
    }
    let pfx = if prefix.is_empty() { "24".to_string() } else { prefix };

    let script = r#"
        $adapter = Get-NetAdapter | Where-Object Status -eq "Up" | Select-Object -First 1
        if (-not $adapter) { throw "No active network adapter found." }
        $adapter | Remove-NetIPAddress -AddressFamily IPv4 -Confirm:$false -ErrorAction SilentlyContinue
        $adapter | Remove-NetRoute -AddressFamily IPv4 -Confirm:$false -ErrorAction SilentlyContinue
        $adapter | New-NetIPAddress -AddressFamily IPv4 -IPAddress $env:SC_IP -PrefixLength ([int]$env:SC_PREFIX) -DefaultGateway $env:SC_GW
        $dnsServers = @($env:SC_DNS)
        if ($env:SC_DNS2 -and $env:SC_DNS2 -ne '') { $dnsServers += $env:SC_DNS2 }
        $adapter | Set-DnsClientServerAddress -ServerAddresses $dnsServers
        Write-Output "Network configured (IP: $($env:SC_IP)/$($env:SC_PREFIX), GW: $($env:SC_GW), DNS: $($dnsServers -join ', '))."
    "#;

    run_ps_with_env(script, vec![
        ("SC_IP", &ip),
        ("SC_GW", &gateway),
        ("SC_DNS", &dns),
        ("SC_DNS2", &dns2),
        ("SC_PREFIX", &pfx),
    ])
}

// ==================== TASK 11: Install SNMP ====================
#[tauri::command]
async fn install_snmp() -> Result<String, String> {
    let script = r#"
        Install-WindowsFeature -Name SNMP-Service
        Write-Output "SNMP service installed."
    "#;
    run_ps(script)
}

// ==================== TASK 12: Read Windows Key ====================
#[tauri::command]
async fn read_windows_key() -> Result<String, String> {
    let script = r#"
        $key = (Get-WmiObject -query 'select * from SoftwareLicensingService').OA3xOriginalProductKey
        if ([string]::IsNullOrWhiteSpace($key)) {
            Write-Output "No BIOS/UEFI embedded Windows key (OA3x) found."
        } else {
            Write-Output "Windows Key: $key"
        }
    "#;
    run_ps(script)
}

// ==================== TASK 13: Windows Updates (FIXED) ====================
#[tauri::command]
async fn run_windows_update() -> Result<String, String> {
    let script = r#"
        if (-not (Get-Module -ListAvailable -Name PSWindowsUpdate)) {
            Install-PackageProvider -Name NuGet -Force -ErrorAction SilentlyContinue
            Install-Module -Name PSWindowsUpdate -Force -Confirm:$false
        }
        Import-Module PSWindowsUpdate
        $updates = Get-WindowsUpdate -AcceptAll -Install -IgnoreReboot -ErrorAction SilentlyContinue
        if ($updates) {
            Write-Output "Installed $($updates.Count) Windows Update(s). A restart may be required."
        } else {
            Write-Output "No pending Windows Updates found."
        }
    "#;
    run_ps(script)
}

// ==================== TASK 14: Enable RDP & NLA ====================
#[tauri::command]
async fn enable_rdp() -> Result<String, String> {
    let script = r#"
        Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server' -name "fDenyTSConnections" -value 0
        Enable-NetFirewallRule -DisplayGroup "Remote Desktop" -ErrorAction SilentlyContinue
        Set-ItemProperty -Path 'HKLM:\System\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp' -name "UserAuthentication" -value 1
        Write-Output "Remote Desktop (RDP + NLA) enabled."
    "#;
    run_ps(script)
}

// ==================== TASK 15: High Performance Power Plan ====================
#[tauri::command]
async fn set_high_performance_power_plan() -> Result<String, String> {
    let script = r#"
        powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c
        Write-Output "Power plan set to High Performance."
    "#;
    run_ps(script)
}

// ==================== TASK 16: Enable ICMP Ping ====================
#[tauri::command]
async fn enable_icmp_ping() -> Result<String, String> {
    let script = r#"
        Enable-NetFirewallRule -Name FPS-ICMP4-ERQ-In -ErrorAction SilentlyContinue
        Enable-NetFirewallRule -Name FPS-ICMP6-ERQ-In -ErrorAction SilentlyContinue
        Write-Output "ICMP (Ping) allowed in Windows Firewall."
    "#;
    run_ps(script)
}

// ==================== TASK 17: Disable SMBv1 ====================
#[tauri::command]
async fn disable_smbv1() -> Result<String, String> {
    let script = r#"
        Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force -ErrorAction SilentlyContinue
        Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart -ErrorAction SilentlyContinue
        Write-Output "SMBv1 protocol disabled."
    "#;
    run_ps(script)
}

// ==================== TASK 18: Install Sysadmin Tools (SECURE) ====================
#[tauri::command]
async fn install_sysadmin_tools(winget_ids: String) -> Result<String, String> {
    if winget_ids.trim().is_empty() {
        return Ok("No Winget IDs provided. Skipped.".into());
    }

    // Validate: only allow safe characters in winget IDs
    let mut script = String::new();
    for id in winget_ids.split(',') {
        let pkg = id.trim();
        if !pkg.is_empty() {
            if !pkg.chars().all(|c| c.is_alphanumeric() || c == '.' || c == '-' || c == '_' || c == '+') {
                return Err(format!("Invalid Winget ID: '{}'. Only letters, numbers, dots, hyphens allowed.", pkg));
            }
            script.push_str(&format!(
                "winget install -e --id {} --accept-package-agreements --accept-source-agreements\n",
                pkg
            ));
        }
    }
    script.push_str("Write-Output \"Software installed via Winget.\"");
    run_ps(&script)
}

// ==================== TASK 19: Disable Telemetry ====================
#[tauri::command]
async fn disable_telemetry() -> Result<String, String> {
    let script = r#"
        $path = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection"
        if (-not (Test-Path $path)) { New-Item -Force $path | Out-Null }
        Set-ItemProperty -Path $path -Name "AllowTelemetry" -Value 0
        Stop-Service -Name "DiagTrack" -ErrorAction SilentlyContinue
        Set-Service -Name "DiagTrack" -StartupType Disabled -ErrorAction SilentlyContinue
        Write-Output "Windows telemetry disabled."
    "#;
    run_ps(script)
}

// ==================== TASK 20: Cleanup Temp Files ====================
#[tauri::command]
async fn cleanup_temp_files() -> Result<String, String> {
    let script = r#"
        Remove-Item -Path "$env:TEMP\*" -Recurse -Force -ErrorAction SilentlyContinue
        Remove-Item -Path "$env:WINDIR\Temp\*" -Recurse -Force -ErrorAction SilentlyContinue
        Write-Output "Temporary files cleaned."
    "#;
    run_ps(script)
}

// ==================== TASK 21: Disable Visual Effects ====================
#[tauri::command]
async fn disable_visual_effects() -> Result<String, String> {
    let script = r#"
        $path = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects"
        if (-not (Test-Path $path)) { New-Item -Force $path | Out-Null }
        Set-ItemProperty -Path $path -Name "VisualFXSetting" -Value 2
        Write-Output "Visual effects disabled for best performance."
    "#;
    run_ps(script)
}

// ==================== TASK 22: Install Windows Roles ====================
#[tauri::command]
async fn install_windows_roles(iis: bool, hyperv: bool, fileserver: bool) -> Result<String, String> {
    let mut roles = Vec::new();
    if iis { roles.push("Web-Server"); }
    if hyperv { roles.push("Hyper-V"); }
    if fileserver { roles.push("FS-FileServer"); }

    if roles.is_empty() {
        return Ok("No server roles selected. Skipped.".into());
    }

    let roles_str = roles.join(",");
    let script = format!(r#"
        Install-WindowsFeature -Name {} -IncludeManagementTools
        Write-Output "Server roles installed: {}"
    "#, roles_str, roles_str);
    run_ps(&script)
}

// ==================== TASK 23: Disable Guest Account ====================
#[tauri::command]
async fn disable_guest_account() -> Result<String, String> {
    let script = r#"
        Disable-LocalUser -Name "Guest" -ErrorAction SilentlyContinue
        Write-Output "Guest account disabled."
    "#;
    run_ps(script)
}

// ==================== TASK 24: Enable Windows Firewall ====================
#[tauri::command]
async fn enable_firewall() -> Result<String, String> {
    let script = r#"
        Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled True
        Set-NetFirewallProfile -Profile Domain,Public,Private -DefaultInboundAction Block -DefaultOutboundAction Allow
        Write-Output "Windows Firewall enabled (all profiles, inbound blocked by default)."
    "#;
    run_ps(script)
}

// ==================== TASK 25: Set Password Policy ====================
#[tauri::command]
async fn set_password_policy() -> Result<String, String> {
    let script = r#"
        net accounts /minpwlen:12 /maxpwage:90 /minpwage:1 /uniquepw:5 /lockoutthreshold:5 /lockoutduration:30 /lockoutwindow:30
        Write-Output "Password policy set: Min 12 chars, 90d max age, 5 failed attempts lockout (30min)."
    "#;
    run_ps(script)
}

// ==================== TASK 26: Set Timezone (SECURE) ====================
#[tauri::command]
async fn set_timezone(timezone: String) -> Result<String, String> {
    if timezone.is_empty() { return Err("Timezone must not be empty.".into()); }
    let script = r#"
        Set-TimeZone -Id $env:SC_TIMEZONE
        $tz = (Get-TimeZone).DisplayName
        Write-Output "Timezone set to: $tz"
    "#;
    run_ps_with_env(script, vec![("SC_TIMEZONE", &timezone)])
}

// ==================== TASK 27: Disable Unnecessary Services ====================
#[tauri::command]
async fn disable_unnecessary_services() -> Result<String, String> {
    let script = r#"
        $services = @('Spooler', 'XblAuthManager', 'XblGameSave', 'XboxGipSvc', 'XboxNetApiSvc', 'MapsBroker', 'WMPNetworkSvc', 'lfsvc')
        $stopped = 0
        foreach ($svc in $services) {
            $s = Get-Service -Name $svc -ErrorAction SilentlyContinue
            if ($s) {
                Stop-Service -Name $svc -Force -ErrorAction SilentlyContinue
                Set-Service -Name $svc -StartupType Disabled -ErrorAction SilentlyContinue
                $stopped++
            }
        }
        Write-Output "Disabled $stopped unnecessary services (Print Spooler, Xbox, Maps, etc.)."
    "#;
    run_ps(script)
}

// ==================== TASK 28: Activate Windows (SECURE) ====================
#[tauri::command]
async fn activate_windows(product_key: String) -> Result<String, String> {
    if product_key.trim().is_empty() {
        return Err("Product key must not be empty.".into());
    }
    // Validate format: XXXXX-XXXXX-XXXXX-XXXXX-XXXXX
    let key = product_key.trim();
    let parts: Vec<&str> = key.split('-').collect();
    if parts.len() != 5 || !parts.iter().all(|p| p.len() == 5 && p.chars().all(|c| c.is_alphanumeric())) {
        return Err("Invalid product key format. Expected: XXXXX-XXXXX-XXXXX-XXXXX-XXXXX".into());
    }

    let script = r#"
        $key = $env:SC_PRODUCT_KEY
        slmgr.vbs /ipk $key
        Start-Sleep 2
        slmgr.vbs /ato
        Start-Sleep 2
        $status = (cscript //nologo "$env:WINDIR\System32\slmgr.vbs" /dli 2>$null) -join "`n"
        Write-Output "Windows activation attempted.`n$status"
    "#;
    run_ps_with_env(script, vec![("SC_PRODUCT_KEY", key)])
}

// ==================== UTILITY: Pre-flight Check ====================
#[tauri::command]
async fn preflight_check() -> Result<String, String> {
    let script = r#"
        $results = @()

        # Check admin rights
        $isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
        $results += "Admin Rights: $(if ($isAdmin) { 'YES' } else { 'NO (required!)' })"

        # OS Version
        $os = (Get-CimInstance Win32_OperatingSystem)
        $results += "OS: $($os.Caption) ($($os.Version))"

        # Hostname
        $results += "Hostname: $env:COMPUTERNAME"

        # Current IP
        $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' } | Select-Object -First 1)
        if ($ip) { $results += "Current IP: $($ip.IPAddress)/$($ip.PrefixLength)" } else { $results += "Current IP: None" }

        # Gateway
        $gw = (Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Select-Object -First 1)
        if ($gw) { $results += "Current Gateway: $($gw.NextHop)" } else { $results += "Current Gateway: None" }

        # DNS
        $dnsAddr = (Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' } | Select-Object -First 1)
        if ($dnsAddr) { $results += "Current DNS: $($dnsAddr.ServerAddresses -join ', ')" } else { $results += "Current DNS: None" }

        # Domain
        $cs = Get-CimInstance Win32_ComputerSystem
        if ($cs.PartOfDomain) { $results += "Domain: $($cs.Domain)" } else { $results += "Domain: WORKGROUP" }

        # Timezone
        $tz = (Get-TimeZone).Id
        $results += "Timezone: $tz"

        # Network connectivity
        $ping = Test-Connection -ComputerName 8.8.8.8 -Count 1 -Quiet -ErrorAction SilentlyContinue
        $results += "Internet: $(if ($ping) { 'Connected' } else { 'No connection' })"

        $results -join "`n"
    "#;
    run_ps(script)
}

// ==================== UTILITY: Auto-Detect Config ====================
#[tauri::command]
async fn autodetect_config() -> Result<String, String> {
    let script = r#"
        $result = @{}
        $result['computerName'] = $env:COMPUTERNAME

        $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' -and $_.PrefixOrigin -ne 'WellKnown' } | Select-Object -First 1)
        if ($ip) {
            $result['ip'] = $ip.IPAddress
            $result['prefix'] = [string]$ip.PrefixLength
        }

        $gw = (Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Select-Object -First 1)
        if ($gw) { $result['gateway'] = $gw.NextHop }

        $dns = (Get-DnsClientServerAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' } | Select-Object -First 1)
        if ($dns -and $dns.ServerAddresses.Count -gt 0) {
            $result['dns'] = $dns.ServerAddresses[0]
            if ($dns.ServerAddresses.Count -gt 1) { $result['dns2'] = $dns.ServerAddresses[1] }
        }

        $cs = Get-CimInstance Win32_ComputerSystem
        if ($cs.PartOfDomain) { $result['domain'] = $cs.Domain }

        $result['timezone'] = (Get-TimeZone).Id

        $result | ConvertTo-Json
    "#;
    run_ps(script)
}


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            rename_drives,
            set_eventlog_size,
            disable_ieesc,
            set_admin_password,
            setup_timesync,
            rename_computername,
            join_domain,
            set_desktop_iconsize,
            install_telnet,
            configure_network,
            install_snmp,
            read_windows_key,
            run_windows_update,
            enable_rdp,
            set_high_performance_power_plan,
            enable_icmp_ping,
            disable_smbv1,
            install_sysadmin_tools,
            disable_telemetry,
            cleanup_temp_files,
            disable_visual_effects,
            install_windows_roles,
            disable_guest_account,
            enable_firewall,
            set_password_policy,
            set_timezone,
            disable_unnecessary_services,
            activate_windows,
            preflight_check,
            autodetect_config
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
