"use client"

import { Button } from "macbetter/button"
import { HomeBackdrop } from "macbetter/home-backdrop"
import { NavigationBar, NavigationBarTrailing, NavigationStack } from "macbetter/navigation-bar"
import { Tab, TabSection, TabView } from "macbetter/tab-view"
import { Armchair } from "@phosphor-icons/react/dist/ssr/Armchair"
import { Bed } from "@phosphor-icons/react/dist/ssr/Bed"
import { Car } from "@phosphor-icons/react/dist/ssr/Car"
import { Clock } from "@phosphor-icons/react/dist/ssr/Clock"
import { CookingPot } from "@phosphor-icons/react/dist/ssr/CookingPot"
import { Door } from "@phosphor-icons/react/dist/ssr/Door"
import { House } from "@phosphor-icons/react/dist/ssr/House"
import { Tree } from "@phosphor-icons/react/dist/ssr/Tree"
import { PlusIcon, XIcon } from "lucide-react"
import * as React from "react"
import { ScreenSheet } from "../screen-sheet"
import { Pad } from "../shell"
import { AutomationEditor, AutomationList } from "./automation"
import { AccessoryControls, ConfirmContext, ControlsHeader, type Confirm } from "./controls"
import { homes, type RoomId } from "./data"
import { AddMenu, HomeMenu, InScreenConfirm, newAutomation, type Pending } from "./phone"
import { SetupFlow } from "./setup"
import { rooms, useHome } from "./store"
import { HomeOverview, OpenerContext, RoomView, wallpaperFor } from "./views"

const roomIcons: Record<RoomId, React.ReactNode> = {
  kitchen: <CookingPot weight="fill" />,
  living: <Armchair weight="fill" />,
  entry: <Door weight="fill" />,
  bedroom: <Bed weight="fill" />,
  garage: <Car weight="fill" />,
  backyard: <Tree weight="fill" />,
}

/** One place in the sidebar, over its own wallpaper, with a large title that collapses as it scrolls. */
function Place({ title, room, trailing, children }: { title: string; room: RoomId | null; trailing?: React.ReactNode; children: React.ReactNode }) {
  const { homeId } = useHome()
  return (
    <HomeBackdrop className="ex-home-pad-place" aspect={1} {...wallpaperFor(homeId, room)}>
      <NavigationStack className="ex-home-stack">
        <NavigationBar title={title} largeTitle>
          {trailing ? <NavigationBarTrailing>{trailing}</NavigationBarTrailing> : null}
        </NavigationBar>
        {children}
      </NavigationStack>
    </HomeBackdrop>
  )
}

/** The Home app on iPad: a sidebar of the home, its automations and its rooms, and the place you chose beside it. */
function PadHome() {
  const { homeId } = useHome()
  const [place, setPlace] = React.useState("home")
  const [control, setControl] = React.useState<string | null>(null)
  const [editing, setEditing] = React.useState<string | null>(null)
  const [adding, setAdding] = React.useState(false)
  const [pending, setPending] = React.useState<Pending>(null)
  const confirm = React.useCallback<Confirm>((options) => setPending(options), [])
  const opener = React.useMemo(() => ({ kind: "sheet" as const, open: setControl }), [])
  const homeName = homes.find((h) => h.id === homeId)?.name ?? "Home"
  const addAutomation = () => {
    setPlace("automation")
    setEditing(newAutomation())
  }

  return (
    <OpenerContext.Provider value={opener}>
      <div className="ex-app-root ex-home-pad">
        <TabView aria-label="Home" value={place} onValueChange={setPlace} className="ex-home-pad-tabs">
          <Tab value="home" label={homeName} icon={<House weight="fill" />}>
            <Place title={homeName} room={null} trailing={<><AddMenu onAccessory={() => setAdding(true)} onAutomation={addAutomation} /><HomeMenu /></>}>
              <HomeOverview onRoom={setPlace} />
            </Place>
          </Tab>
          <Tab value="automation" label="Automation" icon={<Clock weight="fill" />}>
            <Place
              title="Automation"
              room={null}
              trailing={
                <Button variant="plain" shape="circle" aria-label="Add Automation" onClick={addAutomation}>
                  <PlusIcon aria-hidden="true" />
                </Button>
              }
            >
              <div className="ex-home-pad-automation">
                <AutomationList onOpen={setEditing} onAdd={addAutomation} />
              </div>
            </Place>
          </Tab>
          <TabSection title="Rooms">
            {rooms.map((room) => (
              <Tab key={room.id} value={room.id} label={room.name} icon={roomIcons[room.id]}>
                <Place title={room.name} room={room.id}>
                  <RoomView room={room.id} />
                </Place>
              </Tab>
            ))}
          </TabSection>
        </TabView>

        <ScreenSheet open={control !== null} onOpenChange={(open) => !open && setControl(null)} title={control ? "Accessory controls" : ""} className="ex-home-sheet">
          {control ? (
            <ConfirmContext.Provider value={confirm}>
              <ControlsHeader
                id={control}
                action={
                  <Button variant="bezeled" tone="neutral" shape="circle" size="sm" aria-label="Close" onClick={() => setControl(null)}>
                    <XIcon aria-hidden="true" />
                  </Button>
                }
              />
              <AccessoryControls id={control} />
              <InScreenConfirm pending={pending} onClose={() => setPending(null)} />
            </ConfirmContext.Provider>
          ) : null}
        </ScreenSheet>

        <ScreenSheet open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title="Edit Automation" hideTitle={false} className="ex-home-sheet">
          {editing ? (
            <>
              <div className="ex-home-sheet-done">
                <Button variant="plain" onClick={() => setEditing(null)}>
                  Done
                </Button>
              </div>
              <AutomationEditor id={editing} onDone={() => setEditing(null)} />
            </>
          ) : null}
        </ScreenSheet>

        <ScreenSheet open={adding} onOpenChange={setAdding} title="Add Accessory" className="ex-home-sheet">
          {adding ? <SetupFlow onClose={() => setAdding(false)} /> : null}
        </ScreenSheet>
      </div>
    </OpenerContext.Provider>
  )
}

function PadApp() {
  return (
    <Pad label="Home on iPad">
      <PadHome />
    </Pad>
  )
}

export { PadApp }
