import React, { useState, useEffect } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { NativeSelect } from '@/components/ui/NativeSelect'
import { Switch } from '@/components/ui/Switch'
import { Avatar } from '@/components/ui/Avatar'
import { useAppStore, ThemeMode, AccentTheme } from '@/stores/useAppStore'
import { isAdminUser } from '@/lib/utils'
import {
  getApiClientConfig,
  updateApiClientConfig,
  resetApiClientConfig,
  ApiClientConfig,
  workspaceService
} from '@/services'
import {
  User,
  Building2,
  Bell,
  ShieldCheck,
  Database,
  Download,
  RefreshCw,
  Copy,
  Check,
  AlertTriangle,
  Sliders,
  Laptop,
  Sun,
  Moon,
  Monitor
} from 'lucide-react'
import { toast } from 'sonner'

type SettingsTab = 'profile' | 'workspace' | 'notifications' | 'appearance' | 'api' | 'security'
const ADMIN_SETTINGS_TABS: SettingsTab[] = ['workspace', 'api', 'security']

export const SettingsPage: React.FC = () => {
  const {
    currentUser,
    currentWorkspace,
    setCurrentWorkspace,
    teamMembers,
    activities,
    themeMode,
    setThemeMode,
    accentColor,
    setAccentColor
  } = useAppStore()
  const isAdmin = isAdminUser(currentUser)

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile')
  const visibleTab: SettingsTab =
    !isAdmin && ADMIN_SETTINGS_TABS.includes(activeTab) ? 'profile' : activeTab

  // Profile Form state
  const [profileName, setProfileName] = useState(currentUser.name)
  const [profileRole, setProfileRole] = useState(currentUser.role)
  const [profileDept, setProfileDept] = useState(currentUser.department)
  const [timezone, setTimezone] = useState('America/New_York (EST / UTC-5)')
  const [language, setLanguage] = useState('en-US (English)')

  // Workspace Form state
  const [workspaceName, setWorkspaceName] = useState(currentWorkspace.name)
  const [workspaceRegion, setWorkspaceRegion] = useState('us-east-1 (N. Virginia, USA)')

  // Notification Toggles
  const [notifyAiRisks, setNotifyAiRisks] = useState(true)
  const [notifyProductionHolds, setNotifyProductionHolds] = useState(true)
  const [notifyTaskMentions, setNotifyTaskMentions] = useState(true)
  const [notifyWeeklyDigest, setNotifyWeeklyDigest] = useState(false)
  const [desktopSound, setDesktopSound] = useState(true)

  // Appearance
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable')

  // API Client Configuration State
  const [apiState, setApiState] = useState<ApiClientConfig>(getApiClientConfig())
  const [copiedKey, setCopiedKey] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    setApiState(getApiClientConfig())
  }, [])

  const handleUpdateApiConfig = (updates: Partial<ApiClientConfig>) => {
    const updated = updateApiClientConfig(updates)
    setApiState(updated)
    toast.success('API configuration updated')
  }

  const handleResetApiConfig = () => {
    const reset = resetApiClientConfig()
    setApiState(reset)
    toast.info('API configuration reset to defaults')
  }

  const handleCopyKey = () => {
    if (apiState.apiKey) {
      navigator.clipboard?.writeText(apiState.apiKey)
      setCopiedKey(true)
      toast.success('API token copied to clipboard')
      setTimeout(() => setCopiedKey(false), 2000)
    }
  }

  const handleExportWorkspace = async () => {
    try {
      setIsExporting(true)
      const dataStr = await workspaceService.exportWorkspaceData()
      const blob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `thecloves_export_${Date.now()}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('Workspace JSON export downloaded')
    } catch {
      toast.error('Failed to export workspace data')
    } finally {
      setIsExporting(false)
    }
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    toast.success('Profile settings updated successfully')
  }

  const handleSaveWorkspace = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentWorkspace({
      ...currentWorkspace,
      name: workspaceName
    })
    toast.success('Workspace details saved')
  }

  const allTabs: { id: SettingsTab; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'profile', label: 'My Profile', icon: <User className="w-4 h-4" /> },
    { id: 'workspace', label: 'Workspace', icon: <Building2 className="w-4 h-4" />, adminOnly: true },
    { id: 'appearance', label: 'Appearance', icon: <Sliders className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'api', label: 'API & Services', icon: <Database className="w-4 h-4" />, adminOnly: true },
    { id: 'security', label: 'Security & Audit', icon: <ShieldCheck className="w-4 h-4" />, adminOnly: true }
  ]
  const tabs = allTabs.filter((tab) => !tab.adminOnly || isAdmin)

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title="Settings & Platform Configuration"
        description="Configure user profile, appearance, workspace parameters, notification preferences, and centralized API services."
      />

      {/* Modern Navigation Tabs */}
      <div className="flex border-b border-border overflow-x-auto pb-px gap-1">
        {tabs.map((tab) => {
          const isActive = visibleTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg transition-all border-b-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/60'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* TAB 1: Profile & Account */}
      {visibleTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">
                User Profile & Credentials
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar name={currentUser.name} src={currentUser.avatar} size="lg" />
                <div>
                  <h4 className="text-sm font-bold text-foreground">{profileName}</h4>
                  <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-primary/10 text-primary">
                    {profileRole}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <Label>Full Name *</Label>
                  <Input
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Corporate Email (Managed by SSO)</Label>
                  <Input value={currentUser.email} disabled />
                </div>

                <div className="space-y-1.5">
                  <Label>Role / Title</Label>
                  <Input
                    value={profileRole}
                    onChange={(e) => setProfileRole(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <NativeSelect
                    value={profileDept}
                    onChange={(e) => setProfileDept(e.target.value)}
                    className="w-full"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Software Architecture">Software Architecture</option>
                    <option value="Production Control">Production Control</option>
                    <option value="Hardware & Firmware">Hardware & Firmware</option>
                    <option value="Quality Engineering">Quality Engineering</option>
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label>Local Timezone</Label>
                  <NativeSelect
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full"
                  >
                    <option value="UTC (Coordinated Universal Time)">UTC (Coordinated Universal Time)</option>
                    <option value="America/New_York (EST / UTC-5)">America/New_York (EST / UTC-5)</option>
                    <option value="America/Los_Angeles (PST / UTC-8)">America/Los_Angeles (PST / UTC-8)</option>
                    <option value="Europe/London (BST / UTC+1)">Europe/London (BST / UTC+1)</option>
                    <option value="Europe/Berlin (CET / UTC+1)">Europe/Berlin (CET / UTC+1)</option>
                    <option value="Asia/Kolkata (IST / UTC+5:30)">Asia/Kolkata (IST / UTC+5:30)</option>
                    <option value="Asia/Tokyo (JST / UTC+9)">Asia/Tokyo (JST / UTC+9)</option>
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label>Interface Language</Label>
                  <NativeSelect
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full"
                  >
                    <option value="en-US (English)">en-US (English)</option>
                    <option value="de-DE (Deutsch)">de-DE (Deutsch)</option>
                    <option value="ja-JP (日本語)">ja-JP (日本語)</option>
                  </NativeSelect>
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <Button type="submit">Save Profile Changes</Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* TAB 2: Workspace & Subscription */}
      {isAdmin && visibleTab === 'workspace' && (
        <form onSubmit={handleSaveWorkspace} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>Workspace Details</span>
                <span className="text-xs font-mono font-normal text-muted-foreground">
                  ID: {currentWorkspace.id}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Workspace Name</Label>
                  <Input
                    value={workspaceName}
                    onChange={(e) => setWorkspaceName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Workspace Code</Label>
                  <Input value={currentWorkspace.code} disabled />
                </div>

                <div className="space-y-1.5">
                  <Label>Primary Data Residency Region</Label>
                  <NativeSelect
                    value={workspaceRegion}
                    onChange={(e) => setWorkspaceRegion(e.target.value)}
                    className="w-full"
                  >
                    <option value="us-east-1 (N. Virginia, USA)">us-east-1 (N. Virginia, USA)</option>
                    <option value="eu-central-1 (Frankfurt, EU)">eu-central-1 (Frankfurt, EU)</option>
                    <option value="ap-northeast-1 (Tokyo, Japan)">ap-northeast-1 (Tokyo, Japan)</option>
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label>Active Membership Seats</Label>
                  <Input
                    value={`${teamMembers.length} active member${teamMembers.length === 1 ? '' : 's'}`}
                    disabled
                  />
                </div>
              </div>

              {/* Workspace Plan Info (shown only when plan is populated by backend) */}
              {currentWorkspace.plan && (
                <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span className="font-bold text-foreground">
                        Tier: {currentWorkspace.plan}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded">
                        Active
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-1">
                      Includes telemetry processing, production lines, and root cause diagnostic models.
                    </p>
                  </div>
                </div>
              )}

              {/* Data Export */}
              <div className="pt-2 border-t border-border flex items-center justify-between">
                <div>
                  <h5 className="text-xs font-bold text-foreground">
                    Export Workspace Snapshot
                  </h5>
                  <p className="text-[11px] text-muted-foreground">
                    Download full JSON repository backup including tasks, projects, telemetry logs, and users.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportWorkspace}
                  disabled={isExporting}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  {isExporting ? 'Exporting...' : 'Export JSON'}
                </Button>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit">Update Workspace</Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}

      {/* TAB 3: Appearance & Display */}
      {visibleTab === 'appearance' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold">
              Appearance & Interface Controls
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Color Theme Mode */}
            <div>
              <h5 className="text-xs font-bold text-foreground mb-1">
                Color Mode
              </h5>
              <p className="text-xs text-muted-foreground mb-3">
                Choose Light, Dark, or match your operating system appearance automatically.
              </p>

              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
                    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
                    { id: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> }
                  ] as { id: ThemeMode; label: string; icon: React.ReactNode }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setThemeMode(mode.id)
                      toast.success(`Theme set to ${mode.label}`)
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition-all cursor-pointer ${
                      themeMode === mode.id
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/10 text-primary font-semibold'
                        : 'border-border bg-card text-foreground hover:bg-accent'
                    }`}
                  >
                    {mode.icon}
                    <span>{mode.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Layout Density */}
            <div className="pt-4 border-t border-border flex items-center justify-between gap-4">
              <div>
                <h5 className="text-xs font-bold text-foreground">Layout Density</h5>
                <p className="text-xs text-muted-foreground">
                  Control padding and row spacing in task lists and Kanban cards.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDensity('comfortable')
                    toast.success('Density set to Comfortable')
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all cursor-pointer ${
                    density === 'comfortable'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Comfortable
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDensity('compact')
                    toast.success('Density set to Compact')
                  }}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium border transition-all cursor-pointer ${
                    density === 'compact'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Compact
                </button>
              </div>
            </div>

            {/* Accent Theme */}
            <div className="pt-4 border-t border-border">
              <h5 className="text-xs font-bold text-foreground mb-1">
                Accent Theme
              </h5>
              <p className="text-xs text-muted-foreground mb-3">
                Curated palette applied to primary actions, active states, and focus rings.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { id: 'blue', label: 'Pulse Blue', color: 'bg-blue-600' },
                    { id: 'indigo', label: 'Indigo Electric', color: 'bg-indigo-600' },
                    { id: 'emerald', label: 'Industrial Mint', color: 'bg-emerald-600' },
                    { id: 'amber', label: 'Telemetry Amber', color: 'bg-amber-600' }
                  ] as { id: AccentTheme; label: string; color: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAccentColor(item.id)
                      toast.success(`Theme accent set to ${item.label}`)
                    }}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium transition-all cursor-pointer ${
                      accentColor === item.id
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/10 text-foreground font-semibold'
                        : 'border-border bg-card text-foreground hover:bg-accent'
                    }`}
                  >
                    <span className={`w-4 h-4 rounded-full ${item.color} shrink-0`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: Notifications & Alert Routing */}
      {visibleTab === 'notifications' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold">
              Notification Preferences & Critical Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {[
                {
                  id: 'ai-alerts',
                  title: 'AI Anomaly & Path Delay Warnings',
                  desc: 'Immediate dispatch when diagnostic rules detect variance in milestone delivery dates.',
                  checked: notifyAiRisks,
                  onChange: setNotifyAiRisks
                },
                {
                  id: 'prod-holds',
                  title: 'Production Plant Holds & Equipment Alarms',
                  desc: 'Notifications when sensor vibration or thermal limits breach operational tolerances.',
                  checked: notifyProductionHolds,
                  onChange: setNotifyProductionHolds
                },
                {
                  id: 'task-mentions',
                  title: 'Task Assignment & Direct Mentions',
                  desc: 'Alerts when team members tag you in task discussions or reassign deliverable items.',
                  checked: notifyTaskMentions,
                  onChange: setNotifyTaskMentions
                },
                {
                  id: 'digest',
                  title: 'Weekly Executive Summary Digest',
                  desc: 'Aggregated progress report sent every Monday at 08:00 AM.',
                  checked: notifyWeeklyDigest,
                  onChange: setNotifyWeeklyDigest
                },
                {
                  id: 'sound',
                  title: 'Interactive Audible Tone',
                  desc: 'Play subtle micro-audio cue when urgent telemetry notifications arrive.',
                  checked: desktopSound,
                  onChange: setDesktopSound
                }
              ].map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-3.5 rounded-lg border border-border hover:bg-accent/40 transition-colors gap-4"
                >
                  <div>
                    <h5 className="text-xs font-bold text-foreground">
                      {item.title}
                    </h5>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>

                  <Switch
                    checked={item.checked}
                    onCheckedChange={(checked) => {
                      item.onChange(checked)
                      toast.success('Notification preference saved')
                    }}
                    aria-label={item.title}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 5: Centralized API & Service Configuration */}
      {isAdmin && visibleTab === 'api' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Database className="w-4 h-4 text-primary" />
                  <span>Centralized API & Service Layer Configuration</span>
                </CardTitle>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1.5 w-fit">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {apiState.mode === 'mock' ? 'Mock Repository Active' : 'Live Gateway Active'}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              <div className="p-3.5 rounded-xl bg-muted/50 border border-border space-y-1">
                <span className="font-semibold text-foreground">
                  Architectural Separation:
                </span>
                <p className="text-muted-foreground leading-relaxed">
                  The Cloves features access data through strongly-typed repository contracts (
                  <code className="text-primary font-mono">IProjectService</code>,{' '}
                  <code className="text-primary font-mono">ITaskService</code>,{' '}
                  <code className="text-primary font-mono">IProductionService</code>). Switching to a live backend requires only updating the configuration below without touching any UI code.
                </p>
              </div>

              {/* Mode Selection */}
              <div className="space-y-2">
                <Label>Data Connection Mode</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleUpdateApiConfig({ mode: 'mock' })}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      apiState.mode === 'mock'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">Mock Repositories</span>
                      {apiState.mode === 'mock' && <Check className="w-4 h-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Local in-memory datasets with full CRUD simulation.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleUpdateApiConfig({ mode: 'live' })}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      apiState.mode === 'live'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border bg-card hover:bg-accent'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-foreground">Live Remote Backend</span>
                      {apiState.mode === 'live' && <Check className="w-4 h-4 text-primary" />}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Connect to real REST API gateway with OAuth or Bearer token.
                    </p>
                  </button>
                </div>
              </div>

              {/* API Base URL */}
              <div className="space-y-1.5">
                <Label>API Gateway Base URL</Label>
                <div className="flex gap-2">
                  <Input
                    value={apiState.baseUrl}
                    onChange={(e) => handleUpdateApiConfig({ baseUrl: e.target.value })}
                    placeholder="https://api.example.com/v1"
                    className="font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetApiConfig}
                    leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                  >
                    Reset
                  </Button>
                </div>
              </div>

              {/* Simulated Latency Slider */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <Label>Simulated Network Latency (Mock Pipeline)</Label>
                  <span className="font-mono font-bold text-primary">
                    {apiState.mockLatencyMs} ms
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mb-2">
                  Add artificial delay to test asynchronous loading skeletons and user experience under realistic network conditions.
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 300, 800, 1500].map((ms) => (
                    <button
                      key={ms}
                      type="button"
                      onClick={() => handleUpdateApiConfig({ mockLatencyMs: ms })}
                      className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        apiState.mockLatencyMs === ms
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {ms === 0 ? '0ms (Instant)' : `${ms}ms`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Simulation Toggle */}
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Error Simulation Toggle (Resilience Testing)</span>
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                    Forces simulated network faults (HTTP 503) to test ErrorState fallbacks and retry buttons.
                  </p>
                </div>

                <Switch
                  checked={apiState.simulateErrors}
                  onCheckedChange={(checked) => handleUpdateApiConfig({ simulateErrors: checked })}
                  aria-label="Simulate network errors"
                />
              </div>

              {/* API Token Preview */}
              <div className="space-y-1.5">
                <Label>Active Client Authorization Key</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={apiState.apiKey || ''}
                    readOnly
                    type="password"
                    className="font-mono text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCopyKey}
                    leftIcon={
                      copiedKey ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {copiedKey ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 6: Security & Audit Logs */}
      {isAdmin && visibleTab === 'security' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">
                Security & Authentication Controls
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5 text-xs">
              <div className="flex items-center justify-between p-3.5 rounded-xl border border-border">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="font-bold text-foreground">
                      Two-Factor Authentication (2FA)
                    </h5>
                    <p className="text-[11px] text-muted-foreground">
                      Mandatory hardware security key or TOTP token required for plant telemetry overrides.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Enforced
                </span>
              </div>

              <div className="space-y-2">
                <h5 className="font-bold text-foreground">
                  Active Workspace Sessions
                </h5>
                <div className="border border-border rounded-xl p-4 text-center text-[11px] text-muted-foreground">
                  No remote sessions recorded. Connect a backend authentication provider to track active sessions.
                </div>
              </div>

              <div className="space-y-2">
                <h5 className="font-bold text-foreground">
                  Security Audit Events
                </h5>
                <div className="border border-border rounded-xl overflow-hidden divide-y divide-border text-[11px]">
                  {activities.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">
                      No audit events recorded yet.
                    </div>
                  ) : (
                    activities.slice(0, 10).map((evt) => (
                      <div key={evt.id} className="p-2.5 flex items-center justify-between">
                        <div>
                          <span className="font-semibold text-foreground block">
                            {evt.action} {evt.targetTitle}
                          </span>
                          <span className="text-muted-foreground">{evt.user.email || evt.user.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-muted-foreground block">
                            {new Date(evt.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
