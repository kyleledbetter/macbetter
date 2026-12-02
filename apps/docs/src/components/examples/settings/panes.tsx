"use client"

import type { Platform } from "macbetter"
import { Avatar } from "macbetter/avatar"
import { Badge } from "macbetter/badge"
import { Button } from "macbetter/button"
import {
  List,
  ListRow,
  ListRowAccessory,
  ListRowIcon,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { Progress } from "macbetter/progress"
import { Radio, RadioGroup } from "macbetter/radio"
import { SegmentedControl, SegmentedControlItem } from "macbetter/segmented-control"
import { Slider } from "macbetter/slider"
import {
  AccessibilityIcon,
  AppWindowIcon,
  ArchiveRestoreIcon,
  AudioLinesIcon,
  BellIcon,
  BriefcaseIcon,
  CalendarClockIcon,
  CarIcon,
  CloudIcon,
  CreditCardIcon,
  DownloadIcon,
  EyeIcon,
  HardDriveIcon,
  InfoIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LaptopIcon,
  LockIcon,
  MoonIcon,
  MoveIcon,
  PowerIcon,
  RefreshCwIcon,
  ShareIcon,
  ShieldCheckIcon,
  SunDimIcon,
  SunIcon,
  TextIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
  Volume1Icon,
  Volume2Icon,
  WifiIcon,
  ZoomInIcon,
} from "lucide-react"
import type * as React from "react"
import { SelectRow, SliderRow, ToggleRow, ValueRow } from "../rows"
import {
  accents,
  apps,
  devices,
  languages,
  networks,
  outputs,
  pickers,
  type PaneId,
  type PickerKey,
  type ScreenId,
  type SettingsState,
} from "./data"

type Set = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void

type PaneProps = {
  s: SettingsState
  set: Set
  platform: Platform
  /** Pushes a screen on top of this one. */
  open: (id: ScreenId) => void
}

const deviceNames: Record<Platform, string> = { macos: "MacBook Pro", ipados: "iPad", ios: "iPhone" }

/**
 * A choice from a short list. The Mac shows a pop-up button in the row; iPhone and iPad show the
 * value with a chevron and push the options onto the stack, as their Settings apps do.
 */
function Choice({ name, s, set, platform, open, title }: PaneProps & { name: PickerKey; title?: string }) {
  const picker = pickers[name]
  const value = s[name]
  const options = picker.options as readonly { value: string; label: string }[]
  if (platform === "macos") {
    return (
      <SelectRow
        title={title ?? picker.title}
        value={value}
        onValueChange={(next) => set(name, next)}
        options={[...options]}
      />
    )
  }
  return (
    <ValueRow
      title={title ?? picker.title}
      value={options.find((option) => option.value === value)?.label}
      disclosure
      onClick={() => open(`pick:${name}`)}
    />
  )
}

/** The pushed list behind a Choice on iPhone and iPad. */
function PickerPane({ name, s, set }: PaneProps & { name: PickerKey }) {
  const picker = pickers[name]
  const options = picker.options as readonly { value: string; label: string }[]
  return (
    <ListSection footer={"footer" in picker ? picker.footer : undefined}>
      {options.map((option) => (
        <ValueRow
          key={option.value}
          title={option.label}
          checked={s[name] === option.value}
          onClick={() => set(name, option.value)}
        />
      ))}
    </ListSection>
  )
}

function Signal({ secure = true }: { secure?: boolean }) {
  return (
    <span className="ex-net-glyphs">
      {secure ? <LockIcon aria-label="Secured" /> : null}
      <WifiIcon aria-label="Strong signal" />
    </span>
  )
}

function WifiPane(props: PaneProps) {
  const { s, set, platform } = props
  const mac = platform === "macos"
  const known = s.knownNetworks.filter((name) => name !== s.network)
  return (
    <>
      <ListSection footer={s.wifi ? undefined : "Wi-Fi is off. Turn it on to see networks nearby and join one."}>
        <ToggleRow title="Wi-Fi" icon={WifiIcon} color="blue" checked={s.wifi} onCheckedChange={(v) => set("wifi", v)} />
        {s.wifi ? (
          <ListRow>
            <ListRowTitle>{s.network}</ListRowTitle>
            <ListRowSubtitle>Connected</ListRowSubtitle>
            <ListRowValue>
              <Signal />
            </ListRowValue>
            {mac ? (
              <ListRowAccessory>
                <Button size="sm">Details…</Button>
              </ListRowAccessory>
            ) : (
              <ListRowAccessory type="checkmark" />
            )}
          </ListRow>
        ) : null}
      </ListSection>
      {s.wifi ? (
        <>
          <ListSection header={mac ? "Known networks" : "My networks"}>
            {known.map((name) => (
              <ListRow key={name} onClick={() => set("network", name)}>
                <ListRowTitle>{name}</ListRowTitle>
                <ListRowValue>
                  <Signal secure={!name.includes("Guest")} />
                </ListRowValue>
                <ListRowSwipeActions side="trailing" allowsFullSwipe>
                  <ListRowSwipeAction
                    role="destructive"
                    icon={<Trash2Icon />}
                    onAction={() => set("knownNetworks", s.knownNetworks.filter((other) => other !== name))}
                  >
                    Forget
                  </ListRowSwipeAction>
                </ListRowSwipeActions>
              </ListRow>
            ))}
            {known.length ? null : (
              <ListRow>
                <ListRowTitle className="mb-label-secondary">No other known networks</ListRowTitle>
              </ListRow>
            )}
          </ListSection>
          <ListSection header="Other networks">
            {networks.other.map((name) => (
              <ListRow
                key={name}
                onClick={() => {
                  set("network", name)
                  if (!s.knownNetworks.includes(name)) set("knownNetworks", [...s.knownNetworks, name])
                }}
              >
                <ListRowTitle>{name}</ListRowTitle>
                <ListRowValue>
                  <Signal secure={!name.includes("Public")} />
                </ListRowValue>
              </ListRow>
            ))}
          </ListSection>
          <ListSection footer={mac ? pickers.askToJoin.footer : undefined}>
            <Choice {...props} name="askToJoin" />
            <Choice {...props} name="askHotspots" />
          </ListSection>
        </>
      ) : null}
    </>
  )
}

function BluetoothPane({ s, set, platform }: PaneProps) {
  const mac = platform === "macos"
  return (
    <>
      <ListSection
        footer={
          s.bluetooth
            ? `This ${deviceNames[platform]} is discoverable as “Avery’s ${deviceNames[platform]}” while Bluetooth settings are open.`
            : "Turn Bluetooth on to use headphones, keyboards and other accessories."
        }
      >
        <ToggleRow
          title="Bluetooth"
          icon={BluetoothGlyph}
          color="blue"
          checked={s.bluetooth}
          onCheckedChange={(v) => set("bluetooth", v)}
        />
      </ListSection>
      {s.bluetooth ? (
        <ListSection header="My devices">
          {devices.map((device) => {
            const on = s.connected[device.id]
            const toggle = () => set("connected", { ...s.connected, [device.id]: !on })
            return mac ? (
              <ListRow key={device.id}>
                <ListRowTitle>{device.name}</ListRowTitle>
                <ListRowSubtitle>
                  {on ? `Connected${device.battery ? ` · ${device.battery}% battery` : ""}` : "Not connected"}
                </ListRowSubtitle>
                <ListRowAccessory>
                  <Button size="sm" onClick={toggle} aria-label={`${on ? "Disconnect" : "Connect"} ${device.name}`}>
                    {on ? "Disconnect" : "Connect"}
                  </Button>
                </ListRowAccessory>
              </ListRow>
            ) : (
              <ListRow key={device.id} onClick={toggle}>
                <ListRowTitle>{device.name}</ListRowTitle>
                <ListRowValue>{on ? "Connected" : "Not Connected"}</ListRowValue>
                <ListRowAccessory type="info" />
              </ListRow>
            )
          })}
        </ListSection>
      ) : null}
    </>
  )
}

function BluetoothGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m7 7 10 10-5 5V2l5 5L7 17" />
    </svg>
  )
}

function NetworkPane({ s, set }: PaneProps) {
  const services = [
    { name: "Wi-Fi", status: s.wifi ? "Connected" : "Off", on: s.wifi },
    { name: "Thunderbolt Bridge", status: "Not connected", on: false },
    { name: "USB 10/100/1000 LAN", status: "Cable unplugged", on: false },
  ]
  return (
    <>
      <ListSection>
        {services.map((service) => (
          <ListRow key={service.name}>
            <span aria-hidden="true" className="ex-status-dot" data-on={service.on ? "" : undefined} />
            <ListRowTitle>{service.name}</ListRowTitle>
            <ListRowSubtitle>{service.status}</ListRowSubtitle>
          </ListRow>
        ))}
      </ListSection>
      <ListSection header="VPN" footer="macbetter VPN routes traffic for internal dashboards through the office network.">
        <ToggleRow title="macbetter VPN" subtitle={s.vpn ? "Connected · 00:12:48" : "Not connected"} checked={s.vpn} onCheckedChange={(v) => set("vpn", v)} />
      </ListSection>
      <ListSection>
        <ToggleRow
          title="Firewall"
          icon={ShieldCheckIcon}
          color="blue"
          subtitle="Blocks incoming connections to apps you haven’t allowed"
          checked={s.firewall}
          onCheckedChange={(v) => set("firewall", v)}
        />
      </ListSection>
    </>
  )
}

function NotificationsPane(props: PaneProps) {
  const { s, set } = props
  return (
    <>
      <ListSection header="Notification center">
        <Choice {...props} name="previews" />
        <ToggleRow title="Allow notifications when the display is sleeping" checked={s.notifySleeping} onCheckedChange={(v) => set("notifySleeping", v)} />
        <ToggleRow title="Allow notifications when the screen is locked" checked={s.notifyLocked} onCheckedChange={(v) => set("notifyLocked", v)} />
        <ToggleRow title="Allow notifications when mirroring or sharing" checked={s.notifyMirroring} onCheckedChange={(v) => set("notifyMirroring", v)} />
      </ListSection>
      <ListSection header="Application notifications">
        {apps.map((app) => (
          <ToggleRow
            key={app.id}
            title={app.name}
            subtitle={s.appNotifications[app.id] ? "Banners, Sounds, Badges" : "Off"}
            icon={BellIcon}
            color={app.color}
            checked={s.appNotifications[app.id]}
            onCheckedChange={(v) => set("appNotifications", { ...s.appNotifications, [app.id]: v })}
          />
        ))}
      </ListSection>
    </>
  )
}

function SoundPane(props: PaneProps) {
  const { s, set, platform } = props
  const mac = platform === "macos"
  return (
    <>
      <ListSection header="Sound effects">
        <Choice {...props} name="alertSound" />
        <SliderRow label="Alert volume" value={s.alertVolume} onValueChange={(v) => set("alertVolume", v)} min={Volume1Icon} max={Volume2Icon} showLabel={mac} />
        <ToggleRow title="Play sound on startup" checked={s.startupSound} onCheckedChange={(v) => set("startupSound", v)} />
        <ToggleRow title="Play user interface sound effects" checked={s.uiSounds} onCheckedChange={(v) => set("uiSounds", v)} />
        <ToggleRow title="Play feedback when volume is changed" checked={s.volumeFeedback} onCheckedChange={(v) => set("volumeFeedback", v)} />
      </ListSection>
      <ListSection header="Output">
        <SliderRow
          label="Output volume"
          value={s.muted ? 0 : s.outputVolume}
          onValueChange={(v) => {
            set("outputVolume", v)
            if (s.muted) set("muted", false)
          }}
          min={Volume1Icon}
          max={Volume2Icon}
          showLabel={mac}
        />
        <ToggleRow title="Mute" checked={s.muted} onCheckedChange={(v) => set("muted", v)} />
      </ListSection>
      <ListSection header="Output device">
        {outputs.map((output) => (
          <ValueRow
            key={output.id}
            title={output.name}
            subtitle={output.kind}
            checked={s.output === output.id}
            onClick={() => set("output", output.id)}
          />
        ))}
      </ListSection>
    </>
  )
}

function FocusPane({ s, set }: PaneProps) {
  return (
    <>
      <ListSection footer="Focus lets you silence notifications and calls, and tells people and apps you’re busy.">
        <ToggleRow title="Do Not Disturb" icon={MoonIcon} color="indigo" subtitle={s.doNotDisturb ? "On until 7:00 AM" : undefined} checked={s.doNotDisturb} onCheckedChange={(v) => set("doNotDisturb", v)} />
        <ValueRow title="Personal" icon={UserIcon} color="purple" value="Off" />
        <ValueRow title="Work" icon={BriefcaseIcon} color="teal" value="9:00 AM – 5:30 PM" />
        <ValueRow title="Sleep" icon={MoonIcon} color="mint" value="10:30 PM – 7:00 AM" />
        <ValueRow title="Driving" icon={CarIcon} color="blue" value="While driving" />
      </ListSection>
      <ListSection>
        <ToggleRow title="Share across devices" subtitle="Turning on a Focus here turns it on for your other devices" checked={s.shareFocus} onCheckedChange={(v) => set("shareFocus", v)} />
        <ToggleRow title="Focus status" subtitle="Lets apps say you have notifications silenced" checked={s.focusStatus} onCheckedChange={(v) => set("focusStatus", v)} />
      </ListSection>
    </>
  )
}

function GeneralPane({ platform, open }: PaneProps) {
  const mac = platform === "macos"
  return (
    <>
      <ListSection>
        <ValueRow title="About" icon={InfoIcon} color="gray" disclosure onClick={() => open("about")} />
        <ListRow onClick={() => open("software-update")}>
          <ListRowIcon color="gray">
            <RefreshCwIcon aria-hidden="true" />
          </ListRowIcon>
          <ListRowTitle>Software Update</ListRowTitle>
          <ListRowValue>
            <Badge color="red" variant="filled" size="sm" aria-label="1 update available">
              1
            </Badge>
          </ListRowValue>
          <ListRowAccessory type="disclosure" />
        </ListRow>
        <ValueRow title="Storage" icon={HardDriveIcon} color="gray" value={mac ? "312 GB available" : "88 GB available"} />
      </ListSection>
      <ListSection>
        <ValueRow title="AirDrop & Handoff" icon={ShareIcon} color="blue" />
        {mac ? <ValueRow title="Login Items & Extensions" icon={AppWindowIcon} color="gray" /> : null}
        <ValueRow title="Language & Region" icon={LanguagesIcon} color="blue" disclosure onClick={() => open("language-region")} />
        <ValueRow title="Date & Time" icon={CalendarClockIcon} color="blue" disclosure onClick={() => open("date-time")} />
      </ListSection>
      <ListSection>
        {mac ? <ValueRow title="Time Machine" icon={ArchiveRestoreIcon} color="green" value="Last backup 8:12 AM" /> : null}
        <ValueRow title={`Transfer or Reset ${deviceNames[platform].replace("MacBook Pro", "Mac")}`} icon={DownloadIcon} color="gray" />
        {mac ? <ValueRow title="Startup Disk" icon={PowerIcon} color="gray" value="Macintosh HD" /> : null}
      </ListSection>
    </>
  )
}

function AboutPane({ platform }: PaneProps) {
  const mac = platform === "macos"
  const rows = mac
    ? [
        ["Name", "Avery’s MacBook Pro"],
        ["Chip", "12-core processor"],
        ["Memory", "24 GB"],
        ["Serial number", "C02XK1ZQMD6T"],
        ["Coverage", "Expires Oct 14, 2027"],
      ]
    : [
        ["Name", `Avery’s ${deviceNames[platform]}`],
        [platform === "ios" ? "iOS Version" : "iPadOS Version", "27.0"],
        ["Model Name", deviceNames[platform]],
        ["Serial Number", "F2LZ81QKN7"],
      ]
  return (
    <>
      {mac ? (
        <div className="ex-about-hero">
          <span className="ex-about-device" aria-hidden="true">
            <LaptopIcon />
          </span>
          <div className="mb-text-title-2">MacBook Pro</div>
          <div className="mb-text-subheadline mb-label-secondary">14-inch, 2026</div>
        </div>
      ) : null}
      <ListSection>
        {rows.map(([title, value]) => (
          <ListRow key={title}>
            <ListRowTitle>{title}</ListRowTitle>
            <ListRowValue className="ex-selectable">{value}</ListRowValue>
          </ListRow>
        ))}
      </ListSection>
      <ListSection>
        {[
          [mac ? "macOS" : "Capacity", mac ? "27.0" : "256 GB"],
          ["Available", mac ? "312 GB" : "88.4 GB"],
          ["Songs", "1,204"],
          ["Photos", "18,532"],
          ["Apps", mac ? "64" : "87"],
        ].map(([title, value]) => (
          <ListRow key={title}>
            <ListRowTitle>{title}</ListRowTitle>
            <ListRowValue>{value}</ListRowValue>
          </ListRow>
        ))}
      </ListSection>
    </>
  )
}

function SoftwareUpdatePane({ s, set, platform }: PaneProps) {
  const os = platform === "macos" ? "macOS" : platform === "ios" ? "iOS" : "iPadOS"
  return (
    <>
      <ListSection>
        <ToggleRow title="Automatic updates" checked={s.autoUpdate} onCheckedChange={(v) => set("autoUpdate", v)} />
      </ListSection>
      <ListSection footer="This update fixes bugs and improves battery life. It needs a restart to finish installing.">
        <ListRow>
          <ListRowIcon color="gray">
            <RefreshCwIcon aria-hidden="true" />
          </ListRowIcon>
          <ListRowTitle>{os} 27.0.1</ListRowTitle>
          <ListRowSubtitle>1.24 GB</ListRowSubtitle>
          <ListRowAccessory>
            <Button size="sm" variant={platform === "macos" ? "bezeled" : "filled"}>
              Update Now
            </Button>
          </ListRowAccessory>
        </ListRow>
      </ListSection>
    </>
  )
}

function LanguageRegionPane({ s, set, platform }: PaneProps) {
  const chosen = s.languages.map((id) => languages.find((language) => language.id === id)).filter((l) => l !== undefined)
  return (
    <>
      <ListSection
        header="Preferred languages"
        footer="Apps and websites use the first language in this list that they support."
      >
        {chosen.map((language, index) => (
          <ListRow key={language.id}>
            <ListRowTitle>{language.native}</ListRowTitle>
            <ListRowSubtitle>{index === 0 ? `${deviceNames[platform].replace("MacBook Pro", "Mac")} language` : language.name}</ListRowSubtitle>
            {index === 0 ? null : (
              <ListRowSwipeActions side="trailing" allowsFullSwipe>
                <ListRowSwipeAction
                  role="destructive"
                  icon={<Trash2Icon />}
                  onAction={() => set("languages", s.languages.filter((id) => id !== language.id))}
                >
                  Delete
                </ListRowSwipeAction>
              </ListRowSwipeActions>
            )}
          </ListRow>
        ))}
      </ListSection>
      <ListSection>
        <ValueRow title="Region" value="United States" />
        <ValueRow title="Calendar" value="Gregorian" />
        <ValueRow title="Temperature" value="°F" />
        <ValueRow title="Measurement system" value="US" />
        <ValueRow title="First day of week" value="Sunday" />
      </ListSection>
    </>
  )
}

function DateTimePane({ s, set }: PaneProps) {
  return (
    <>
      <ListSection>
        <ToggleRow title="24-hour time" checked={s.hour24} onCheckedChange={(v) => set("hour24", v)} />
      </ListSection>
      <ListSection footer={s.autoTime ? "The date and time come from the network, and the time zone from your location." : undefined}>
        <ToggleRow title="Set automatically" checked={s.autoTime} onCheckedChange={(v) => set("autoTime", v)} />
        <ValueRow title="Time zone" value="Los Angeles" />
        <ValueRow title="Date and time" value={s.hour24 ? "Dec 2, 2026 at 09:41" : "Dec 2, 2026 at 9:41 AM"} />
      </ListSection>
    </>
  )
}

function AppearancePane(props: PaneProps) {
  const { s, set } = props
  return (
    <>
      <ListSection header="Appearance" footer="Auto follows the time of day: light by day, dark at night.">
        <ListRow className="ex-appearance-row">
          <ListRowTitle className="mb-visually-hidden">Appearance</ListRowTitle>
          <SegmentedControl
            aria-label="Appearance"
            value={s.appearance}
            onValueChange={(v) => v && set("appearance", v as SettingsState["appearance"])}
            block
          >
            <SegmentedControlItem value="light">
              <SunIcon aria-hidden="true" className="ex-seg-icon" />
              Light
            </SegmentedControlItem>
            <SegmentedControlItem value="dark">
              <MoonIcon aria-hidden="true" className="ex-seg-icon" />
              Dark
            </SegmentedControlItem>
            <SegmentedControlItem value="auto">
              <SunDimIcon aria-hidden="true" className="ex-seg-icon" />
              Auto
            </SegmentedControlItem>
          </SegmentedControl>
        </ListRow>
      </ListSection>
      <ListSection>
        <ListRow className="ex-accent-row">
          <ListRowTitle id="accent-label">Accent color</ListRowTitle>
          <ListRowSubtitle>{accents.find((a) => a.id === s.accent)?.label}</ListRowSubtitle>
          <ListRowAccessory>
            <RadioGroup
              aria-labelledby="accent-label"
              value={s.accent}
              onValueChange={(v) => v && set("accent", v as string)}
              className="ex-swatches"
            >
              {accents.map((accent) => (
                <Radio
                  key={accent.id}
                  value={accent.id}
                  aria-label={accent.label}
                  className="ex-swatch"
                  style={{ "--ex-swatch": accent.color || undefined } as React.CSSProperties}
                  data-multicolor={accent.id === "multicolor" ? "" : undefined}
                />
              ))}
            </RadioGroup>
          </ListRowAccessory>
        </ListRow>
        <Choice {...props} name="sidebarIcons" />
        <ToggleRow
          title="Allow wallpaper tinting in windows"
          checked={s.wallpaperTinting}
          onCheckedChange={(v) => set("wallpaperTinting", v)}
        />
      </ListSection>
      <ListSection>
        <Choice {...props} name="scrollBars" />
      </ListSection>
    </>
  )
}

function DisplaysPane(props: PaneProps) {
  const { s, set, platform } = props
  const mac = platform === "macos"
  return (
    <>
      <ListSection header={mac ? "Built-in display" : "Display"}>
        <ListRow className="ex-appearance-row">
          <ListRowTitle className="mb-visually-hidden">Resolution</ListRowTitle>
          <SegmentedControl
            aria-label="Resolution"
            value={s.resolution}
            onValueChange={(v) => v && set("resolution", v as string)}
            block
          >
            <SegmentedControlItem value="larger">Larger text</SegmentedControlItem>
            <SegmentedControlItem value="default">Default</SegmentedControlItem>
            <SegmentedControlItem value="space">More space</SegmentedControlItem>
          </SegmentedControl>
        </ListRow>
      </ListSection>
      <ListSection header="Brightness">
        <SliderRow label="Brightness" value={s.brightness} onValueChange={(v) => set("brightness", v)} min={SunDimIcon} max={SunIcon} showLabel={mac} />
        <ToggleRow title="Automatically adjust brightness" checked={s.autoBrightness} onCheckedChange={(v) => set("autoBrightness", v)} />
        <ToggleRow
          title="True Tone"
          subtitle="Adapts the display to the light around you"
          checked={s.trueTone}
          onCheckedChange={(v) => set("trueTone", v)}
        />
      </ListSection>
      <ListSection>
        <Choice {...props} name="nightShift" />
        <ValueRow title="Refresh rate" value="ProMotion" />
      </ListSection>
    </>
  )
}

function BatteryPane(props: PaneProps) {
  const { s, set, platform } = props
  return (
    <>
      <ListSection>
        <ListRow className="ex-battery-row">
          <ListRowTitle>Battery level</ListRowTitle>
          <ListRowValue className="ex-mono">82%</ListRowValue>
          <span className="ex-battery-bar">
            <Progress value={82} aria-label="Battery level" size="sm" />
          </span>
        </ListRow>
        <ValueRow title="Battery health" value="Normal" />
      </ListSection>
      <ListSection footer={platform === "macos" ? pickers.lowPower.footer : undefined}>
        <Choice {...props} name="lowPower" />
        <ToggleRow
          title="Optimized battery charging"
          subtitle="Learns your routine and finishes charging when you need it"
          checked={s.optimizedCharging}
          onCheckedChange={(v) => set("optimizedCharging", v)}
        />
      </ListSection>
    </>
  )
}

function AccessibilityPane({ s, open }: PaneProps) {
  return (
    <>
      <ListSection header="Vision">
        <ValueRow title="VoiceOver" icon={AudioLinesIcon} color="gray" value="Off" />
        <ValueRow title="Zoom" icon={ZoomInIcon} color="gray" value="Off" />
        <ValueRow
          title="Display & Text Size"
          icon={TextIcon}
          color="blue"
          value={s.boldText || s.largerSizes ? "On" : undefined}
          disclosure
          onClick={() => open("display-text")}
        />
        <ValueRow title="Motion" icon={MoveIcon} color="green" />
        <ValueRow title="Spoken Content" icon={EyeIcon} color="gray" />
      </ListSection>
      <ListSection footer="Accessibility features help you use your device in the way that works best for you.">
        <ValueRow title="Accessibility Shortcut" icon={AccessibilityIcon} color="blue" value="Off" />
      </ListSection>
    </>
  )
}

function DisplayTextPane({ s, set, open }: PaneProps) {
  return (
    <>
      <ListSection>
        <ToggleRow title="Bold text" checked={s.boldText} onCheckedChange={(v) => set("boldText", v)} />
        <ValueRow title="Larger Text" value={s.largerSizes ? "On" : "Off"} disclosure onClick={() => open("larger-text")} />
        <ToggleRow title="Button shapes" checked={s.buttonShapes} onCheckedChange={(v) => set("buttonShapes", v)} />
        <ToggleRow title="On/Off labels" checked={s.onOffLabels} onCheckedChange={(v) => set("onOffLabels", v)} />
      </ListSection>
      <ListSection footer="Reduce the transparency and blurs on some backgrounds to make text easier to read.">
        <ToggleRow title="Reduce transparency" checked={s.reduceTransparency} onCheckedChange={(v) => set("reduceTransparency", v)} />
      </ListSection>
      <ListSection footer="Increase the color contrast between app foreground and background colors.">
        <ToggleRow title="Increase contrast" checked={s.increaseContrast} onCheckedChange={(v) => set("increaseContrast", v)} />
      </ListSection>
    </>
  )
}

const textSizes = ["Extra small", "Small", "Medium", "Large", "Extra large", "Extra extra large", "Largest"]

function LargerTextPane({ s, set }: PaneProps) {
  return (
    <>
      <ListSection>
        <ToggleRow title="Larger accessibility sizes" checked={s.largerSizes} onCheckedChange={(v) => set("largerSizes", v)} />
      </ListSection>
      <ListSection footer="Apps that support Dynamic Type adjust to the reading size you choose here.">
        <ListRow className="ex-text-size-row">
          <ListRowTitle className="ex-text-size-sample" style={{ "--ex-text-step": s.textSize } as React.CSSProperties}>
            {textSizes[s.textSize]}
          </ListRowTitle>
        </ListRow>
        <ListRow className="ex-slider-row">
          <span className="ex-slider-row-control">
            <TextSmallGlyph aria-hidden="true" className="ex-slider-row-glyph" />
            <Slider
              min={0}
              max={textSizes.length - 1}
              step={1}
              ticks
              value={s.textSize}
              onValueChange={(v) => set("textSize", v as number)}
              thumbLabel="Text size"
              format={(v: number) => textSizes[v]}
            />
            <TextLargeGlyph aria-hidden="true" className="ex-slider-row-glyph" />
          </span>
        </ListRow>
      </ListSection>
    </>
  )
}

function TextSmallGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <text x="12" y="17" textAnchor="middle" fontSize="12" fontWeight="500" fill="currentColor">
        A
      </text>
    </svg>
  )
}

function TextLargeGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <text x="12" y="20" textAnchor="middle" fontSize="20" fontWeight="500" fill="currentColor">
        A
      </text>
    </svg>
  )
}

function AccountPane({ platform }: PaneProps) {
  return (
    <>
      <div className="ex-account-hero">
        <Avatar name="Avery Chen" size="xl" color="orange" />
        <div className="mb-text-title-2">Avery Chen</div>
        <div className="mb-text-subheadline mb-label-secondary">avery.chen@icloud.com</div>
      </div>
      <ListSection>
        <ValueRow title="Personal Information" icon={UserIcon} color="gray" />
        <ValueRow title="Sign-In & Security" icon={KeyRoundIcon} color="gray" />
        <ValueRow title="Payment & Shipping" icon={CreditCardIcon} color="gray" value="Visa" />
      </ListSection>
      <ListSection>
        <ValueRow title="iCloud" icon={CloudIcon} color="blue" value="200 GB" />
        <ValueRow title="Family" icon={UsersIcon} color="blue" value="Jordan, Sam" />
      </ListSection>
      <ListSection header="Devices">
        <ValueRow title={`This ${deviceNames[platform]}`} subtitle="Avery’s devices" />
        <ValueRow title={platform === "ipados" ? "Avery’s iPhone" : "Avery’s iPad"} subtitle={platform === "ipados" ? "iPhone" : "iPad"} />
      </ListSection>
    </>
  )
}

const simpleRows: Partial<Record<PaneId, { header?: string; rows: { title: string; value?: string }[]; footer?: string }>> = {
  "screen-time": {
    header: "Today",
    rows: [
      { title: "App & Website Activity", value: "4h 12m" },
      { title: "Notifications", value: "86" },
      { title: "Pickups", value: "41" },
      { title: "Downtime", value: "Off" },
      { title: "App Limits", value: "2 limits" },
      { title: "Content & Privacy", value: "On" },
    ],
  },
  "control-center": {
    header: "Control Center modules",
    rows: [
      { title: "Wi-Fi", value: "Show in Menu Bar" },
      { title: "Bluetooth", value: "Show in Menu Bar" },
      { title: "Focus", value: "Show When Active" },
      { title: "Display", value: "Show When Active" },
      { title: "Sound", value: "Always Show" },
    ],
  },
  wallpaper: {
    rows: [
      { title: "Current wallpaper", value: "Racing Green" },
      { title: "Show on all Spaces", value: "On" },
      { title: "Screen saver", value: "Drift" },
    ],
    footer: "Wallpapers follow your appearance setting.",
  },
  privacy: {
    header: "Privacy",
    rows: [
      { title: "Location Services", value: "On" },
      { title: "Contacts", value: "3 apps" },
      { title: "Calendars", value: "2 apps" },
      { title: "Camera", value: "1 app" },
      { title: "Microphone", value: "2 apps" },
      { title: "Analytics & Improvements" },
    ],
  },
  passwords: {
    rows: [
      { title: "All", value: "214" },
      { title: "Passkeys", value: "18" },
      { title: "Codes", value: "9" },
      { title: "Wi-Fi", value: "26" },
      { title: "Security", value: "No issues" },
    ],
  },
}

function SimplePane({ id }: { id: PaneId }) {
  const content = simpleRows[id]
  if (!content) return null
  return (
    <ListSection header={content.header} footer={content.footer}>
      {content.rows.map((row) => (
        <ValueRow key={row.title} title={row.title} value={row.value} />
      ))}
    </ListSection>
  )
}

const paneComponents: Partial<Record<ScreenId, (props: PaneProps) => React.ReactNode>> = {
  account: AccountPane,
  wifi: WifiPane,
  bluetooth: BluetoothPane,
  network: NetworkPane,
  notifications: NotificationsPane,
  sound: SoundPane,
  focus: FocusPane,
  general: GeneralPane,
  appearance: AppearancePane,
  accessibility: AccessibilityPane,
  displays: DisplaysPane,
  battery: BatteryPane,
  about: AboutPane,
  "software-update": SoftwareUpdatePane,
  "language-region": LanguageRegionPane,
  "date-time": DateTimePane,
  "display-text": DisplayTextPane,
  "larger-text": LargerTextPane,
}

/** One settings screen, drawn with macbetter lists so it takes each platform's idiom on its own. */
function PaneContent({ id, ...props }: PaneProps & { id: ScreenId }) {
  const Component = paneComponents[id]
  return (
    <List className="ex-pane-list">
      {Component ? (
        <Component {...props} />
      ) : id.startsWith("pick:") ? (
        <PickerPane {...props} name={id.slice(5) as PickerKey} />
      ) : (
        <SimplePane id={id as PaneId} />
      )}
    </List>
  )
}

/** What the touch root list shows at the trailing edge of a row. */
function rowValue(id: PaneId, s: SettingsState) {
  if (id === "wifi") return s.wifi ? s.network : "Off"
  if (id === "bluetooth") return s.bluetooth ? "On" : "Off"
  if (id === "focus") return s.doNotDisturb ? "Do Not Disturb" : undefined
  if (id === "battery") return "82%"
  return undefined
}

export { PaneContent, rowValue }
export type { PaneProps, Set }
