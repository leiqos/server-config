import { useState, useRef, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Server, Settings, Terminal, Play, ShieldAlert, CheckCircle2, XCircle, Loader2, Download, Upload, Info, X, Globe, Scan, Zap, FileText } from "lucide-react";
import { save, open } from "@tauri-apps/plugin-dialog";
import { writeTextFile, readTextFile } from "@tauri-apps/plugin-fs";
import { type Lang, getTranslations } from "./i18n";
import "./App.css";

type TaskStatus = "idle" | "running" | "success" | "error";

interface Task {
  id: string;
  name: string;
  command: string;
  status: TaskStatus;
  selected: boolean;
  args?: Record<string, string>;
  description?: string;
  backgroundCmd?: string;
}

const TASK_COMMANDS = [
  "rename_drives", "set_eventlog_size", "disable_ieesc", "set_admin_password",
  "setup_timesync", "rename_computername", "join_domain", "set_desktop_iconsize",
  "install_telnet", "configure_network", "install_snmp", "read_windows_key",
  "run_windows_update", "enable_rdp", "set_high_performance_power_plan",
  "enable_icmp_ping", "disable_smbv1", "install_sysadmin_tools",
  "disable_telemetry", "cleanup_temp_files", "disable_visual_effects",
  "install_windows_roles", "disable_guest_account", "enable_firewall",
  "set_password_policy", "set_timezone", "disable_unnecessary_services",
  "activate_windows",
];

const TASK_BACKGROUND_CMDS = [
  "Set-Volume -DriveLetter C -NewFileSystemLabel 'System'",
  "Limit-EventLog -LogName System,Security,Application -MaximumSize 128MB",
  "Set-ItemProperty -Path 'HKLM:\\...\\Active Setup\\...' -Name 'IsInstalled' -Value 0",
  "Set-LocalUser -Name 'Administrator' -Password (ConvertTo-SecureString $env:SC_ADMIN_PW ...)",
  "w32tm /config /manualpeerlist:'ptbtime1.ptb.de' /syncfromflags:manual",
  "Rename-Computer -NewName $env:SC_COMPUTER_NAME -Force",
  "Add-Computer -DomainName $env:SC_DOMAIN -Credential $cred [-OUPath ...]",
  "Set-ItemProperty -Path 'HKCU:\\...\\Desktop' -Name 'IconSize' -Value 32",
  "Install-WindowsFeature -Name Telnet-Client",
  "New-NetIPAddress -IPAddress $env:SC_IP -PrefixLength $env:SC_PREFIX -DefaultGateway $env:SC_GW",
  "Install-WindowsFeature -Name SNMP-Service",
  "(Get-WmiObject -query 'select * from SoftwareLicensingService').OA3xOriginalProductKey",
  "Install-Module PSWindowsUpdate; Install-WindowsUpdate -AcceptAll",
  "Set-ItemProperty -Path 'HKLM:\\...\\Terminal Server' -Name 'fDenyTSConnections' -Value 0",
  "powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c",
  "Enable-NetFirewallRule -Name FPS-ICMP4-ERQ-In",
  "Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force",
  "winget install -e --id $ID --accept-package-agreements --accept-source-agreements",
  "Set-ItemProperty -Path 'HKLM:\\...\\DataCollection' -Name 'AllowTelemetry' -Value 0",
  "Remove-Item -Path 'C:\\Windows\\Temp\\*' -Recurse -Force",
  "Set-ItemProperty -Path 'HKCU:\\...\\VisualEffects' -Name 'VisualFXSetting' -Value 2",
  "Install-WindowsFeature -Name Web-Server,Hyper-V,FS-FileServer -IncludeManagementTools",
  "Disable-LocalUser -Name 'Guest'",
  "Set-NetFirewallProfile -Profile Domain,Public,Private -Enabled True -DefaultInboundAction Block",
  "net accounts /minpwlen:12 /maxpwage:90 /lockoutthreshold:5 /lockoutduration:30",
  "Set-TimeZone -Id $env:SC_TIMEZONE",
  "Set-Service -Name 'Spooler','XblAuthManager',... -StartupType Disabled",
  "slmgr.vbs /ipk $env:SC_PRODUCT_KEY; slmgr.vbs /ato",
];

function buildTasks(lang: Lang): Task[] {
  const t = getTranslations(lang);
  return TASK_COMMANDS.map((cmd, i) => ({
    id: String(i + 1),
    name: t.taskNames[i],
    command: cmd,
    status: "idle" as TaskStatus,
    selected: true,
    description: t.taskDescriptions[i],
    backgroundCmd: TASK_BACKGROUND_CMDS[i],
  }));
}

// IP validation regex
const isValidIp = (v: string) => !v || /^(\d{1,3}\.){3}\d{1,3}$/.test(v);
const isValidComputerName = (v: string) => !v || (/^[a-zA-Z0-9-]{1,15}$/.test(v));

// Common timezone options
const TIMEZONES = [
  "W. Europe Standard Time",
  "Central European Standard Time",
  "Romance Standard Time",
  "GMT Standard Time",
  "UTC",
  "Eastern Standard Time",
  "Central Standard Time",
  "Mountain Standard Time",
  "Pacific Standard Time",
  "Tokyo Standard Time",
  "AUS Eastern Standard Time",
  "India Standard Time",
  "China Standard Time",
];

function App() {
  const [lang, setLang] = useState<Lang>("de");
  const t = getTranslations(lang);

  const [output, setOutput] = useState<string>(t.ready);
  const outputRef = useRef<HTMLDivElement>(null);

  // Config State
  const [ip, setIp] = useState("");
  const [subnetPrefix, setSubnetPrefix] = useState("24");
  const [gateway, setGateway] = useState("");
  const [dns, setDns] = useState("");
  const [dns2, setDns2] = useState("");
  const [domain, setDomain] = useState("");
  const [domainUser, setDomainUser] = useState("");
  const [domainPassword, setDomainPassword] = useState("");
  const [ouPath, setOuPath] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [computerName, setComputerName] = useState("");
  const [wingetIds, setWingetIds] = useState("");
  const [roleIis, setRoleIis] = useState(false);
  const [roleHyperV, setRoleHyperV] = useState(false);
  const [roleFileServer, setRoleFileServer] = useState(false);
  const [timezone, setTimezone] = useState("W. Europe Standard Time");
  const [productKey, setProductKey] = useState("");

  // Batch controls
  const [isRunningAll, setIsRunningAll] = useState(false);
  const [continueOnError, setContinueOnError] = useState(true);
  const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0 });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedTaskInfo, setSelectedTaskInfo] = useState<Task | null>(null);
  const [tasks, setTasks] = useState<Task[]>(() => buildTasks(lang));

  // Update task names/descriptions when language changes
  useEffect(() => {
    const newT = getTranslations(lang);
    setTasks((prev) =>
      prev.map((task, i) => ({
        ...task,
        name: newT.taskNames[i],
        description: newT.taskDescriptions[i],
      }))
    );
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === "de" ? "en" : "de"));

  const openInfoModal = (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedTaskInfo(task);
    setIsModalOpen(true);
  };

  const closeInfoModal = () => {
    setIsModalOpen(false);
    setSelectedTaskInfo(null);
  };

  const toggleTaskSelection = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isRunningAll) return;
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, selected: !t.selected } : t)));
  };

  const toggleAllSelections = (selected: boolean) => {
    if (isRunningAll) return;
    setTasks((prev) => prev.map((t) => ({ ...t, selected })));
  };

  const appendLog = (msg: string, isError = false) => {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = isError ? "[ERROR]" : "[INFO]";
    setOutput((prev) => prev + `${timestamp} ${prefix} ${msg}\n`);
  };

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  // ========== Config import/export ==========
  const exportConfig = async () => {
    try {
      const filePath = await save({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        defaultPath: 'server-config.json',
      });
      if (!filePath) return;
      const config = { computerName, ip, subnetPrefix, gateway, dns, dns2, domain, ouPath, wingetIds, roleIis, roleHyperV, roleFileServer, timezone, productKey };
      await writeTextFile(filePath, JSON.stringify(config, null, 2));
      appendLog(`${t.configExported} ${filePath}`);
    } catch (e) {
      appendLog(`${t.exportError} ${e}`, true);
    }
  };

  const importConfig = async () => {
    try {
      const filePath = await open({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        multiple: false,
      });
      if (!filePath) return;
      const content = await readTextFile(filePath as string);
      const c = JSON.parse(content);
      if (c.computerName !== undefined) setComputerName(c.computerName);
      if (c.ip !== undefined) setIp(c.ip);
      if (c.subnetPrefix !== undefined) setSubnetPrefix(c.subnetPrefix);
      if (c.gateway !== undefined) setGateway(c.gateway);
      if (c.dns !== undefined) setDns(c.dns);
      if (c.dns2 !== undefined) setDns2(c.dns2);
      if (c.domain !== undefined) setDomain(c.domain);
      if (c.ouPath !== undefined) setOuPath(c.ouPath);
      if (c.wingetIds !== undefined) setWingetIds(c.wingetIds);
      if (c.roleIis !== undefined) setRoleIis(c.roleIis);
      if (c.roleHyperV !== undefined) setRoleHyperV(c.roleHyperV);
      if (c.roleFileServer !== undefined) setRoleFileServer(c.roleFileServer);
      if (c.timezone !== undefined) setTimezone(c.timezone);
      if (c.productKey !== undefined) setProductKey(c.productKey);
      appendLog(`${t.configImported} ${filePath}`);
    } catch (e) {
      appendLog(`${t.importError} ${e}`, true);
    }
  };

  // ========== Export Log ==========
  const exportLog = async () => {
    try {
      const filePath = await save({
        filters: [{ name: 'Text', extensions: ['txt'] }],
        defaultPath: `${computerName || "server"}_log.txt`,
      });
      if (!filePath) return;
      await writeTextFile(filePath, output);
      appendLog(`${t.logExported} ${filePath}`);
    } catch (e) {
      appendLog(`${t.exportError} ${e}`, true);
    }
  };

  // ========== Report ==========
  const generateReport = async () => {
    try {
      const filePath = await save({
        filters: [{ name: 'Text', extensions: ['txt'] }],
        defaultPath: `${computerName || "Server"}_Report.txt`,
      });
      if (!filePath) return;
      const yes = t.reportYes;
      const no = t.reportNo;
      const reportContent = `=========================================
${t.reportTitle}
=========================================
${t.reportDate}: ${new Date().toLocaleString()}
${t.reportComputerName}: ${computerName}
${t.reportDomain}: ${domain}
${t.reportIp}: ${ip}/${subnetPrefix}
${t.reportGateway}: ${gateway}
${t.reportDns}: ${dns}${dns2 ? `, ${dns2}` : ""}
${t.timezone}: ${timezone}

${t.reportSoftware}:
${wingetIds}

${t.reportRoles}:
 - ${t.webserverIIS}: ${roleIis ? yes : no}
 - Hyper-V: ${roleHyperV ? yes : no}
 - File-Server: ${roleFileServer ? yes : no}

${t.reportGeneratedBy}
=========================================`;
      await writeTextFile(filePath, reportContent);
      appendLog(`${t.reportSaved} ${filePath}`);
    } catch (e) {
      appendLog(`${t.reportError} ${e}`, true);
    }
  };

  // ========== Pre-flight check ==========
  const runPreflight = async () => {
    appendLog(`${t.preflight}...`);
    try {
      const res: string = await invoke("preflight_check");
      appendLog(res);
    } catch (e) {
      appendLog(String(e), true);
    }
  };

  // ========== Auto-detect ==========
  const runAutoDetect = async () => {
    appendLog(`${t.autoDetect}...`);
    try {
      const res: string = await invoke("autodetect_config");
      const config = JSON.parse(res);
      if (config.computerName) setComputerName(config.computerName);
      if (config.ip) setIp(config.ip);
      if (config.prefix) setSubnetPrefix(config.prefix);
      if (config.gateway) setGateway(config.gateway);
      if (config.dns) setDns(config.dns);
      if (config.dns2) setDns2(config.dns2);
      if (config.domain) setDomain(config.domain);
      if (config.timezone) setTimezone(config.timezone);
      appendLog("Auto-detect complete — fields populated.");
    } catch (e) {
      appendLog(String(e), true);
    }
  };

  // ========== Task execution ==========
  const getTaskArgs = (command: string) => {
    switch (command) {
      case "set_admin_password": return { password: adminPassword };
      case "rename_computername": return { name: computerName };
      case "join_domain": return { domain, user: domainUser, pass: domainPassword, ouPath };
      case "configure_network": return { ip, gateway, dns, dns2, prefix: subnetPrefix };
      case "install_sysadmin_tools": return { wingetIds };
      case "install_windows_roles": return { iis: roleIis, hyperv: roleHyperV, fileserver: roleFileServer };
      case "set_timezone": return { timezone };
      case "activate_windows": return { productKey };
      default: return {};
    }
  };

  const runTask = async (task: Task) => {
    if (task.status === "running") return false;
    updateTaskStatus(task.id, "running");
    appendLog(`${t.startingTask} ${task.name}...`);
    try {
      const args = getTaskArgs(task.command);
      const res: string = await invoke(task.command, args);
      appendLog(res);
      updateTaskStatus(task.id, "success");
      return true;
    } catch (err) {
      appendLog(String(err), true);
      updateTaskStatus(task.id, "error");
      return false;
    }
  };

  const runAllTasks = async () => {
    if (isRunningAll) return;
    setIsRunningAll(true);
    appendLog(t.runStarted);
    setTasks((prev) => prev.map((t) => ({ ...t, status: "idle" })));

    const selectedTasks = tasks.filter((t) => t.selected);
    const total = selectedTasks.length;
    setBatchProgress({ current: 0, total });

    if (total === 0) {
      appendLog(t.noTasksSelected, true);
      setIsRunningAll(false);
      return;
    }

    let current = 0;
    for (const task of selectedTasks) {
      current++;
      setBatchProgress({ current, total });
      const success = await runTask(task);
      if (!success) {
        if (continueOnError) {
          appendLog(`${t.errorContinuing} ${task.name}`, true);
        } else {
          appendLog(`${t.abortAt} ${task.name}.`, true);
          break;
        }
      }
    }

    appendLog(t.runFinished);
    setBatchProgress({ current: 0, total: 0 });
    setIsRunningAll(false);
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case "idle": return <div className="w-2 h-2 rounded-full bg-slate-600"></div>;
      case "running": return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      case "success": return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case "error": return <XCircle className="w-4 h-4 text-rose-400" />;
    }
  };

  // Validation helper
  const inputCls = (valid: boolean) =>
    `w-full bg-slate-800 border rounded-lg px-2.5 py-1.5 text-[13px] focus:outline-none focus:ring-2 disabled:opacity-50 transition-colors placeholder:text-slate-600 ${valid
      ? "border-slate-700 focus:ring-blue-500/50 focus:border-blue-500"
      : "border-rose-500/70 focus:ring-rose-500/50 focus:border-rose-500"
    }`;

  return (
    <div className="flex flex-col h-screen text-slate-100 p-4 bg-slate-900 overflow-hidden glassmorphism">
      {/* ========== HEADER ========== */}
      <header className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-blue-500/20 rounded-lg border border-blue-500/30">
            <Server className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Server Config</h1>
            <p className="text-[11px] text-slate-400">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language toggle */}
          <button onClick={toggleLang} className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all" title={lang === "de" ? "Switch to English" : "Auf Deutsch wechseln"}>
            <Globe className="w-3.5 h-3.5" />
            {lang === "de" ? "EN" : "DE"}
          </button>

          {/* Pre-flight check */}
          <button onClick={runPreflight} disabled={isRunningAll} className="bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 min-w-[110px] justify-center">
            <Scan className="w-3.5 h-3.5" />
            {t.preflight}
          </button>

          {/* Run all */}
          <button onClick={runAllTasks} disabled={isRunningAll} className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:opacity-50 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-all flex items-center gap-1.5 shadow-[0_0_10px_rgba(59,130,246,0.5)] min-w-[140px] justify-center">
            {isRunningAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {isRunningAll && batchProgress.total > 0
              ? t.taskProgress.replace("{current}", String(batchProgress.current)).replace("{total}", String(batchProgress.total))
              : t.runAll}
          </button>

          {/* Report */}
          <button onClick={generateReport} disabled={isRunningAll} className="bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 min-w-[90px] justify-center">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {t.protocol}
          </button>

          {/* Export log */}
          <button onClick={exportLog} disabled={isRunningAll} className="bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 min-w-[110px] justify-center">
            <FileText className="w-3.5 h-3.5" />
            {t.exportLog}
          </button>

          <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-1 rounded-full text-[11px] font-medium ml-1">
            <ShieldAlert className="w-3 h-3" />
            {t.admin}
          </div>
        </div>
      </header>

      {/* ========== MAIN CONTENT ========== */}
      <div className="flex flex-1 gap-4 pt-4 overflow-hidden">
        {/* LEFT: Configuration */}
        <aside className="w-80 flex flex-col gap-2 pr-2">
          <div className="flex items-center justify-between text-slate-300">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              <h2 className="text-sm font-semibold uppercase tracking-wider">{t.configuration}</h2>
            </div>
            <div className="flex gap-1">
              <button onClick={runAutoDetect} disabled={isRunningAll} title={t.autoDetect} className="p-1 hover:bg-slate-800 rounded-md transition-colors text-slate-400 hover:text-cyan-400">
                <Zap className="w-3.5 h-3.5" />
              </button>
              <button onClick={importConfig} disabled={isRunningAll} title="Import" className="p-1 hover:bg-slate-800 rounded-md transition-colors text-slate-400 hover:text-blue-400">
                <Upload className="w-3.5 h-3.5" />
              </button>
              <button onClick={exportConfig} disabled={isRunningAll} title="Export" className="p-1 hover:bg-slate-800 rounded-md transition-colors text-slate-400 hover:text-emerald-400">
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {/* Computer Name + Admin Password */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.computerName}</label>
                <input value={computerName} onChange={(e) => setComputerName(e.target.value)} disabled={isRunningAll} placeholder={t.phComputerName} className={inputCls(isValidComputerName(computerName))} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.adminPassword}</label>
                <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} disabled={isRunningAll} placeholder={t.phAdminPassword} className={inputCls(true)} />
              </div>
            </div>

            {/* IP + Subnet + Gateway */}
            <div className="grid gap-2" style={{ gridTemplateColumns: '5fr 2fr 4fr' }}>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.ipAddress}</label>
                <input value={ip} onChange={(e) => setIp(e.target.value)} disabled={isRunningAll} placeholder={t.phIp} className={inputCls(isValidIp(ip))} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.subnetPrefix}</label>
                <input value={subnetPrefix} onChange={(e) => setSubnetPrefix(e.target.value)} disabled={isRunningAll} placeholder={t.phPrefix} className={inputCls(true)} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.gateway}</label>
                <input value={gateway} onChange={(e) => setGateway(e.target.value)} disabled={isRunningAll} placeholder={t.phGateway} className={inputCls(isValidIp(gateway))} />
              </div>
            </div>

            {/* DNS + DNS2 */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.dns}</label>
                <input value={dns} onChange={(e) => setDns(e.target.value)} disabled={isRunningAll} placeholder={t.phDns} className={inputCls(isValidIp(dns))} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.dns2}</label>
                <input value={dns2} onChange={(e) => setDns2(e.target.value)} disabled={isRunningAll} placeholder={t.phDns2} className={inputCls(isValidIp(dns2))} />
              </div>
            </div>

            {/* Domain + OU Path */}
            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-800">
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.domain}</label>
                <input value={domain} onChange={(e) => setDomain(e.target.value)} disabled={isRunningAll} placeholder={t.phDomain} className={inputCls(true)} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.ouPath}</label>
                <input value={ouPath} onChange={(e) => setOuPath(e.target.value)} disabled={isRunningAll} placeholder={t.phOuPath} className={inputCls(true)} />
              </div>
            </div>

            {/* Domain User + Password */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.domainUser}</label>
                <input value={domainUser} onChange={(e) => setDomainUser(e.target.value)} disabled={isRunningAll} placeholder={t.phDomainUser} className={inputCls(true)} />
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.domainPassword}</label>
                <input type="password" value={domainPassword} onChange={(e) => setDomainPassword(e.target.value)} disabled={isRunningAll} placeholder={t.phDomainPassword} className={inputCls(true)} />
              </div>
            </div>

            {/* Timezone + Product Key */}
            <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-800">
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.timezone}</label>
                <select value={timezone} onChange={(e) => setTimezone(e.target.value)} disabled={isRunningAll} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-[12px] focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 disabled:opacity-50 transition-colors">
                  {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
                </select>
              </div>
              <div className="space-y-0.5">
                <label className="text-[11px] text-slate-400 font-medium">{t.productKey}</label>
                <input value={productKey} onChange={(e) => setProductKey(e.target.value)} disabled={isRunningAll} placeholder={t.phProductKey} className={inputCls(true)} />
              </div>
            </div>

            {/* Winget IDs */}
            <div className="space-y-0.5 pt-1.5 border-t border-slate-800">
              <label className="text-[11px] text-slate-400 font-medium">{t.softwareWinget}</label>
              <input value={wingetIds} onChange={(e) => setWingetIds(e.target.value)} disabled={isRunningAll} placeholder={t.phWinget} className={inputCls(true)} />
            </div>

            {/* Server Roles — horizontal */}
            <div className="space-y-1 pt-1.5 border-t border-slate-800">
              <label className="text-[11px] text-slate-400 font-medium">{t.serverRoles}</label>
              <div className="flex gap-3">
                <label className="flex items-center gap-1.5 text-[12px] text-slate-300 cursor-pointer hover:text-white transition-colors">
                  <input type="checkbox" checked={roleIis} onChange={(e) => setRoleIis(e.target.checked)} disabled={isRunningAll} className="rounded bg-slate-800 border-slate-700 text-blue-500 focus:ring-blue-500/50 w-3.5 h-3.5" />
                  IIS
                </label>
                <label className="flex items-center gap-1.5 text-[12px] text-slate-300 cursor-pointer hover:text-white transition-colors">
                  <input type="checkbox" checked={roleHyperV} onChange={(e) => setRoleHyperV(e.target.checked)} disabled={isRunningAll} className="rounded bg-slate-800 border-slate-700 text-blue-500 focus:ring-blue-500/50 w-3.5 h-3.5" />
                  Hyper-V
                </label>
                <label className="flex items-center gap-1.5 text-[12px] text-slate-300 cursor-pointer hover:text-white transition-colors">
                  <input type="checkbox" checked={roleFileServer} onChange={(e) => setRoleFileServer(e.target.checked)} disabled={isRunningAll} className="rounded bg-slate-800 border-slate-700 text-blue-500 focus:ring-blue-500/50 w-3.5 h-3.5" />
                  File
                </label>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT: Tasks Grid & Console */}
        <main className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-3 overflow-y-auto custom-scrollbar shrink-0">
            <div className="flex items-center justify-between mb-3 pb-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">{t.steps} ({tasks.length})</h2>
              <div className="flex items-center gap-3">
                {/* Continue on error toggle */}
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
                  <input type="checkbox" checked={continueOnError} onChange={(e) => setContinueOnError(e.target.checked)} className="rounded bg-slate-800 border-slate-600 text-emerald-500 focus:ring-emerald-500/50 w-3 h-3" />
                  {t.continueOnError}
                </label>
                <button onClick={() => toggleAllSelections(true)} disabled={isRunningAll} className="text-[11px] text-slate-400 hover:text-blue-400 hover:bg-slate-700/50 transition-colors bg-slate-800 px-2 py-0.5 rounded">{t.allOn}</button>
                <button onClick={() => toggleAllSelections(false)} disabled={isRunningAll} className="text-[11px] text-slate-400 hover:text-blue-400 hover:bg-slate-700/50 transition-colors bg-slate-800 px-2 py-0.5 rounded">{t.allOff}</button>
              </div>
            </div>

            {/* Progress bar */}
            {isRunningAll && batchProgress.total > 0 && (
              <div className="mb-3 h-1 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 transition-all duration-300 rounded-full" style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }} />
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => !isRunningAll && runTask(task)}
                  className={`
                    flex items-center justify-between px-2 py-1.5 border rounded-lg transition-colors group
                    ${isRunningAll ? "cursor-not-allowed opacity-75" : "cursor-pointer"}
                    ${!task.selected && task.status === "idle" ? "opacity-40 grayscale hover:opacity-100 hover:grayscale-0" : ""}
                    ${task.status === "error" ? "bg-rose-950/20 border-rose-900/50 hover:border-rose-700/50" : ""}
                    ${task.status === "success" ? "bg-emerald-950/20 border-emerald-900/50 hover:border-emerald-700/50" : ""}
                    ${task.status === "running" ? "bg-blue-950/20 border-blue-900/50 border-blue-500/50" : ""}
                    ${task.status === "idle" ? "bg-slate-800 border-slate-700 hover:border-slate-500 hover:bg-slate-800/80" : ""}
                  `}
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div
                      onClick={(e) => toggleTaskSelection(task.id, e)}
                      className={`w-4 h-4 rounded border flex-shrink-0 flex items-center justify-center transition-colors cursor-pointer
                        ${task.selected ? "bg-blue-500 border-blue-500" : "border-slate-500 bg-transparent"}
                        ${isRunningAll ? "pointer-events-none opacity-50" : ""}
                      `}
                    >
                      {task.selected && <svg viewBox="0 0 14 14" fill="none" className="w-3 h-3 text-white"><path d="M3 8L6 11L11 3.5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" /></svg>}
                    </div>
                    <span className={`text-xs font-medium truncate transition-colors
                      ${task.status === "error" ? "text-rose-400 group-hover:text-rose-300" : ""}
                      ${task.status === "success" ? "text-emerald-400 group-hover:text-emerald-300" : ""}
                      ${task.status === "running" ? "text-blue-400" : ""}
                      ${task.status === "idle" ? "text-slate-300 group-hover:text-white" : ""}
                    `}>
                      {task.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button onClick={(e) => openInfoModal(task, e)} className="p-1 text-slate-500 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-blue-400 hover:bg-slate-700/50 rounded transition-all" title={t.description}>
                      <Info className="w-3.5 h-3.5" />
                    </button>
                    {getStatusIcon(task.status)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Console */}
          <div className="flex-1 min-h-[160px] bg-black/60 rounded-xl border border-slate-700 flex flex-col overflow-hidden shadow-inner">
            <div className="px-3 py-1.5 bg-slate-800/80 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">{t.psOutput}</span>
              </div>
              <button onClick={() => setOutput(t.ready)} className="text-[10px] text-slate-500 hover:text-slate-300 transition-colors">{t.clear}</button>
            </div>
            <div ref={outputRef} className="p-3 font-mono text-xs overflow-y-auto flex-1 custom-scrollbar leading-relaxed">
              <div className="whitespace-pre-wrap">
                {output.split('\n').map((line, i) => {
                  let color = "text-slate-300";
                  if (line.includes("[ERROR]")) color = "text-rose-400 font-semibold";
                  if (line.includes("[INFO]")) color = "text-emerald-400";
                  if (line.includes("Starte") || line.includes("Starting") || line.includes("---")) color = "text-blue-400";
                  return <div key={i} className={color}>{line}</div>;
                })}
              </div>
            </div>
          </div>
        </main>
      </div >

      {/* ========== INFO MODAL ========== */}
      {
        isModalOpen && selectedTaskInfo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4" onClick={closeInfoModal}>
            <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-[0_0_40px_rgba(0,0,0,0.6)] max-w-lg w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-800/80">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-semibold text-slate-200">{selectedTaskInfo.name}</h3>
                </div>
                <button onClick={closeInfoModal} className="p-1 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 space-y-4 text-sm">
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> {t.description}
                  </h4>
                  <p className="text-slate-300 leading-relaxed text-[13px]">{selectedTaskInfo.description || t.noDescription}</p>
                </div>
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> {t.psCommand}
                  </h4>
                  <div className="bg-black/60 border border-slate-700/50 rounded-lg p-2.5 text-[12px] font-mono text-emerald-400 overflow-x-auto shadow-inner">
                    {selectedTaskInfo.backgroundCmd || t.noCommand}
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-slate-800 bg-slate-800/50 flex justify-end">
                <button onClick={closeInfoModal} className="px-4 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-sm font-medium transition-colors">{t.close}</button>
              </div>
            </div>
          </div>
        )
      }
    </div >
  );
}

export default App;
