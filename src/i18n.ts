export type Lang = "de" | "en";

export interface Translations {
    // Header
    subtitle: string;
    runAll: string;
    protocol: string;
    admin: string;
    preflight: string;
    autoDetect: string;
    exportLog: string;

    // Config panel
    configuration: string;
    computerName: string;
    adminPassword: string;
    ipAddress: string;
    subnetPrefix: string;
    gateway: string;
    dns: string;
    dns2: string;
    domain: string;
    domainUser: string;
    domainPassword: string;
    ouPath: string;
    softwareWinget: string;
    serverRoles: string;
    webserverIIS: string;
    hyperV: string;
    fileStorageServer: string;
    timezone: string;
    productKey: string;

    // Placeholders
    phComputerName: string;
    phAdminPassword: string;
    phIp: string;
    phPrefix: string;
    phGateway: string;
    phDns: string;
    phDns2: string;
    phDomain: string;
    phDomainUser: string;
    phDomainPassword: string;
    phOuPath: string;
    phWinget: string;
    phProductKey: string;

    // Tasks panel
    steps: string;
    allOn: string;
    allOff: string;

    // Batch controls
    continueOnError: string;
    taskProgress: string;

    // Console
    psOutput: string;
    clear: string;
    ready: string;

    // Modal
    description: string;
    psCommand: string;
    noDescription: string;
    noCommand: string;
    close: string;

    // Log messages
    startingTask: string;
    abortAt: string;
    noTasksSelected: string;
    runStarted: string;
    runFinished: string;
    configExported: string;
    configImported: string;
    exportError: string;
    importError: string;
    reportSaved: string;
    reportError: string;
    errorContinuing: string;
    logExported: string;

    // Validation
    invalidIp: string;
    invalidComputerName: string;

    // Report
    reportTitle: string;
    reportDate: string;
    reportComputerName: string;
    reportDomain: string;
    reportIp: string;
    reportGateway: string;
    reportDns: string;
    reportSoftware: string;
    reportRoles: string;
    reportYes: string;
    reportNo: string;
    reportGeneratedBy: string;

    // Task names
    taskNames: string[];

    // Task descriptions
    taskDescriptions: string[];
}

const de: Translations = {
    subtitle: "Windows Server Automatisierung",
    runAll: "Alle Tasks starten",
    protocol: "Protokoll",
    admin: "Admin",
    preflight: "System-Check",
    autoDetect: "Auto-Erkennung",
    exportLog: "Log exportieren",

    configuration: "Konfiguration",
    computerName: "Computername",
    adminPassword: "Admin Passwort",
    ipAddress: "IP Adresse",
    subnetPrefix: "Subnetz",
    gateway: "Gateway",
    dns: "DNS primär",
    dns2: "DNS sekundär",
    domain: "Domäne",
    domainUser: "Domain User",
    domainPassword: "Domain Passwort",
    ouPath: "OU-Pfad",
    softwareWinget: "Software (Winget IDs)",
    serverRoles: "Server-Rollen (Task 22)",
    webserverIIS: "Webserver (IIS)",
    hyperV: "Hyper-V",
    fileStorageServer: "File & Storage Server",
    timezone: "Zeitzone",
    productKey: "Product Key",

    phComputerName: "z.B. SRV-DC01",
    phAdminPassword: "Admin-Kennwort",
    phIp: "192.168.1.10",
    phPrefix: "24",
    phGateway: "192.168.1.1",
    phDns: "192.168.1.1",
    phDns2: "8.8.8.8 (optional)",
    phDomain: "firma.local",
    phDomainUser: "admin@firma.local",
    phDomainPassword: "Kennwort",
    phOuPath: "OU=Server,DC=firma,DC=local",
    phWinget: "7zip.7zip, Notepad++.Notepad++",
    phProductKey: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX",

    steps: "Einzelschritte",
    allOn: "Alle an",
    allOff: "Alle aus",

    continueOnError: "Bei Fehler fortfahren",
    taskProgress: "Task {current} von {total}",

    psOutput: "PowerShell Output",
    clear: "Clear",
    ready: "Bereit. Warte auf Befehle...\n",

    description: "Beschreibung",
    psCommand: "PowerShell Befehl (im Hintergrund)",
    noDescription: "Keine Beschreibung verfügbar.",
    noCommand: "Kein Befehl hinterlegt.",
    close: "Schließen",

    startingTask: "Starte Task:",
    abortAt: "Abbruch bei",
    noTasksSelected: "Keine Tasks ausgewählt.",
    runStarted: "--- Starte alle Tasks nacheinander ---",
    runFinished: "--- Durchlauf beendet ---",
    configExported: "Konfiguration exportiert nach:",
    configImported: "Konfiguration importiert von:",
    exportError: "Fehler beim Exportieren:",
    importError: "Fehler beim Importieren:",
    reportSaved: "Report erfolgreich gespeichert:",
    reportError: "Fehler beim Erstellen des Reports:",
    errorContinuing: "Fehler — fahre fort:",
    logExported: "Log exportiert nach:",

    invalidIp: "Ungültiges IP-Format",
    invalidComputerName: "Ungültiger Computername (max 15 Zeichen, nur Buchstaben/Zahlen/Bindestrich)",

    reportTitle: "SERVER ÜBERGABEPROTOKOLL",
    reportDate: "Datum",
    reportComputerName: "Computername",
    reportDomain: "Domäne",
    reportIp: "IP-Adresse",
    reportGateway: "Gateway",
    reportDns: "DNS",
    reportSoftware: "Zusätzliche Software (Winget)",
    reportRoles: "Server-Rollen",
    reportYes: "Ja",
    reportNo: "Nein",
    reportGeneratedBy: "Generiert von: Server Config",

    taskNames: [
        "1. Laufwerke umbenennen",
        "2. Eventloggröße anpassen",
        "3. IE Security deaktivieren",
        "4. Admin-Passwort setzen",
        "5. Zeitsync einrichten",
        "6. Computernamen ändern",
        "7. Domänenbeitritt",
        "8. Desktop Icon-Größe",
        "9. Telnet installieren",
        "10. Netzwerk konfigurieren",
        "11. SNMP installieren",
        "12. Windows-Key auslesen",
        "13. Windows Updates",
        "14. RDP & NLA aktivieren",
        "15. Energieplan: Höchstleistung",
        "16. ICMP (Ping) erlauben",
        "17. SMBv1 deaktivieren",
        "18. Sysadmin-Tools laden",
        "19. Telemetrie deaktivieren",
        "20. Temp-Files bereinigen",
        "21. Visuelle Effekte aus",
        "22. Server-Rollen installieren",
        "23. Gastkonto deaktivieren",
        "24. Firewall aktivieren",
        "25. Kennwortrichtlinie setzen",
        "26. Zeitzone setzen",
        "27. Unnötige Dienste aus",
        "28. Windows aktivieren",
    ],

    taskDescriptions: [
        "Benennt C: in 'System' und andere Laufwerke in 'Data' um.",
        "Setzt Application, System und Security Eventlogs auf 128 MB.",
        "Deaktiviert die IE Enhanced Security Configuration für Admins und User.",
        "Aktiviert den lokalen Administrator und setzt das Passwort.",
        "Konfiguriert NTP-Zeitserver (ptbtime1/2/3.ptb.de) und synchronisiert.",
        "Ändert den Computernamen. Neustart erforderlich.",
        "Vollautomatischer AD-Domänenbeitritt mit Credentials. Optional mit OU-Pfad.",
        "Setzt Desktop-Symbole auf 32px (kleine Symbole).",
        "Installiert den Telnet-Client (Windows Server Feature).",
        "Statische IP, Subnetz, Gateway, primärer + sekundärer DNS.",
        "Installiert den SNMP-Service für Monitoring.",
        "Liest den OA3x Product Key aus BIOS/UEFI.",
        "Installiert Windows Updates über PSWindowsUpdate Modul.",
        "Aktiviert Remote Desktop + NLA + Firewall-Regel.",
        "Setzt Energieplan auf Höchstleistung (kein CPU-Throttling).",
        "Erlaubt ICMPv4/v6 Ping in der Windows-Firewall.",
        "Deaktiviert das unsichere SMBv1 Protokoll.",
        "Installiert Software per Winget (kommagetrennte IDs).",
        "Stoppt DiagTrack, setzt AllowTelemetry auf 0.",
        "Leert %TEMP% und C:\\Windows\\Temp.",
        "Deaktiviert Windows-Animationen für Server-Performance.",
        "Installiert IIS, Hyper-V und/oder FileServer.",
        "Deaktiviert das Gastkonto für mehr Sicherheit.",
        "Aktiviert Windows-Firewall (alle Profile, Inbound geblockt).",
        "Setzt Passwort-Richtlinie: min 12 Zeichen, 5 Fehlversuche Lockout.",
        "Setzt die Windows-Zeitzone.",
        "Stoppt und deaktiviert Print Spooler, Xbox-Dienste, Maps etc.",
        "Aktiviert Windows mit dem eingegebenen Product Key.",
    ],
};

const en: Translations = {
    subtitle: "Windows Server Automation",
    runAll: "Run All Tasks",
    protocol: "Report",
    admin: "Admin",
    preflight: "System Check",
    autoDetect: "Auto-Detect",
    exportLog: "Export Log",

    configuration: "Configuration",
    computerName: "Computer Name",
    adminPassword: "Admin Password",
    ipAddress: "IP Address",
    subnetPrefix: "Subnet",
    gateway: "Gateway",
    dns: "Primary DNS",
    dns2: "Secondary DNS",
    domain: "Domain",
    domainUser: "Domain User",
    domainPassword: "Domain Password",
    ouPath: "OU Path",
    softwareWinget: "Software (Winget IDs)",
    serverRoles: "Server Roles (Task 22)",
    webserverIIS: "Web Server (IIS)",
    hyperV: "Hyper-V",
    fileStorageServer: "File & Storage Server",
    timezone: "Timezone",
    productKey: "Product Key",

    phComputerName: "e.g. SRV-DC01",
    phAdminPassword: "Admin password",
    phIp: "192.168.1.10",
    phPrefix: "24",
    phGateway: "192.168.1.1",
    phDns: "192.168.1.1",
    phDns2: "8.8.8.8 (optional)",
    phDomain: "company.local",
    phDomainUser: "admin@company.local",
    phDomainPassword: "Password",
    phOuPath: "OU=Servers,DC=company,DC=local",
    phWinget: "7zip.7zip, Notepad++.Notepad++",
    phProductKey: "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX",

    steps: "Tasks",
    allOn: "All on",
    allOff: "All off",

    continueOnError: "Continue on error",
    taskProgress: "Task {current} of {total}",

    psOutput: "PowerShell Output",
    clear: "Clear",
    ready: "Ready. Waiting for commands...\n",

    description: "Description",
    psCommand: "PowerShell Command (background)",
    noDescription: "No description available.",
    noCommand: "No command specified.",
    close: "Close",

    startingTask: "Starting task:",
    abortAt: "Aborted at",
    noTasksSelected: "No tasks selected.",
    runStarted: "--- Starting all tasks sequentially ---",
    runFinished: "--- Run finished ---",
    configExported: "Configuration exported to:",
    configImported: "Configuration imported from:",
    exportError: "Export error:",
    importError: "Import error:",
    reportSaved: "Report saved successfully:",
    reportError: "Error creating report:",
    errorContinuing: "Error — continuing:",
    logExported: "Log exported to:",

    invalidIp: "Invalid IP format",
    invalidComputerName: "Invalid computer name (max 15 chars, alphanumeric + hyphens only)",

    reportTitle: "SERVER HANDOVER REPORT",
    reportDate: "Date",
    reportComputerName: "Computer Name",
    reportDomain: "Domain",
    reportIp: "IP Address",
    reportGateway: "Gateway",
    reportDns: "DNS",
    reportSoftware: "Additional Software (Winget)",
    reportRoles: "Server Roles",
    reportYes: "Yes",
    reportNo: "No",
    reportGeneratedBy: "Generated by: Server Config",

    taskNames: [
        "1. Rename Drives",
        "2. Adjust Event Log Size",
        "3. Disable IE Security",
        "4. Set Admin Password",
        "5. Setup Time Sync",
        "6. Change Computer Name",
        "7. Join Domain",
        "8. Desktop Icon Size",
        "9. Install Telnet",
        "10. Network Config",
        "11. Install SNMP",
        "12. Read Windows Key",
        "13. Windows Updates",
        "14. Enable RDP & NLA",
        "15. High Performance Plan",
        "16. Allow ICMP (Ping)",
        "17. Disable SMBv1",
        "18. Install Sysadmin Tools",
        "19. Disable Telemetry",
        "20. Clean Temp Files",
        "21. Disable Visual Effects",
        "22. Install Server Roles",
        "23. Disable Guest Account",
        "24. Enable Firewall",
        "25. Set Password Policy",
        "26. Set Timezone",
        "27. Disable Unused Services",
        "28. Activate Windows",
    ],

    taskDescriptions: [
        "Renames drive C: to 'System' and other drives to 'Data'.",
        "Sets Application, System and Security event logs to 128 MB.",
        "Disables IE Enhanced Security Configuration for admins and users.",
        "Enables built-in Administrator and sets the password.",
        "Configures NTP time servers and forces sync.",
        "Changes the computer name. Restart required.",
        "Fully automated AD domain join with credentials. Optional OU path.",
        "Sets desktop icons to 32px (small icons).",
        "Installs Telnet Client (Windows Server Feature).",
        "Static IP, subnet, gateway, primary + secondary DNS.",
        "Installs SNMP service for monitoring.",
        "Reads OA3x product key from BIOS/UEFI.",
        "Installs Windows Updates via PSWindowsUpdate module.",
        "Enables Remote Desktop + NLA + Firewall rule.",
        "Sets power plan to High Performance (no CPU throttling).",
        "Allows ICMPv4/v6 Ping in Windows Firewall.",
        "Disables the insecure SMBv1 protocol.",
        "Installs software via Winget (comma-separated IDs).",
        "Stops DiagTrack, sets AllowTelemetry to 0.",
        "Clears %TEMP% and C:\\Windows\\Temp.",
        "Disables Windows animations for server performance.",
        "Installs IIS, Hyper-V and/or FileServer roles.",
        "Disables the Guest account for better security.",
        "Enables Windows Firewall (all profiles, inbound blocked).",
        "Sets password policy: min 12 chars, 5 failed attempts lockout.",
        "Sets the Windows timezone.",
        "Stops and disables Print Spooler, Xbox services, Maps, etc.",
        "Activates Windows with the entered product key.",
    ],
};

const translations: Record<Lang, Translations> = { de, en };

export function getTranslations(lang: Lang): Translations {
    return translations[lang];
}
