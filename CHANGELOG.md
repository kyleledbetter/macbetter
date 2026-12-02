# Changelog

Changes to the `macbetter` package. The docs site and examples change more often and aren't listed here.

## 0.1.0-beta.5

Fixes and small additions found while rebuilding the example apps on beta.4. Existing code keeps working, with the behavior changes listed below.

### Lists

- **Row context menus.** `ListRowContextMenu` gives a row a menu of your own, and `ListRowContextMenuActions` lists the row's swipe actions inside it. A row with a menu and no swipe actions works too.
- The context menu made from swipe actions lists them in reading order, with destructive actions last after a separator.
- Rows whose swipe actions come from a component of your own no longer remount their content on first render.
- Grouped and inset-grouped lists fill a navigation screen with their grouped background.
- `AutomationRow` passes its children into its row, so it can have swipe actions and a context menu.

### Tab view and window

- A hidden tab's navigation stack no longer shows through the selected tab. Hidden tabs keep their scroll positions.
- `TabView` takes `bottomAccessory`, for a mini player or similar. It sits above the tab bar in compact width and at the bottom of the content beside a sidebar, and content scrolls clear of it. A standalone `TabBarList` takes it too.
- `TabViewToolbar` gives each tab its own title-bar toolbar in a Mac window.
- Hiding a window sidebar or an inspector while it has focus moves focus to its toggle, so Control-Command-S keeps working. Reopening from the keyboard restores focus. The shortcut also works with nothing focused when the page has one window.
- The overlay sidebar in a narrow window closes when you choose a row, press Escape, press outside it or move focus out.

### Navigation

- `NavigationSplitViewDetail` takes `path`, `defaultPath` and `onPathChange` with `NavigationScreen` children. Deeper screens push inside the detail column in regular width and continue the stack on a phone.
- On iPad, the sidebar and content columns of a `NavigationSplitView` show a large title that collapses into the bar as they scroll.
- The detail's inspector can be opened from code with `inspectorOpen`, `defaultInspectorOpen` and `onInspectorOpenChange`, or `setInspectorOpen` and `toggleInspector` from `useNavigationSplitView()`.
- `NavigationScreen` takes `scroll={false}` for content that scrolls itself, and `background` for a backdrop that stays put.
- `disclosureIndicators={false}` on a split-view column, or `data-chevron="none"` on a row, removes the compact-width chevron.
- In a narrow Mac window, the traffic lights stay on every screen of a split view's compact stack.

### Controls

- `Checkbox` takes `shape="circle"`, `color` and `variant="ring"`.
- `SearchField` takes `cancelButton`, `cancelLabel` and `onCancel` on iOS, and `scopeBar`.
- `Suggestions` takes `wrap`.

### Changes to existing behavior

- Escape no longer goes back in a compact `NavigationSplitView`. Command-[ goes back, as in `NavigationStack`.
- A split view's inspector closes when the view narrows to compact width; it used to become a sheet.
- List-layout `Suggestions` wrap long text in compact width by default.
- A turned-off `AutomationRow` dims even when its switch is uncontrolled.

### Fixes

- Column widths saved with `autoSaveId` on a `NavigationSplitView` restore to the pixel.
- A `SafeArea` inside a `NavigationScreen` or a split-view column no longer pads twice, and split-view columns pad for the home indicator.

## 0.1.0-beta.4

Gestures, layouts that follow width, and resizable window panes ([#5](https://github.com/kyleledbetter/macbetter/issues/5), [#6](https://github.com/kyleledbetter/macbetter/issues/6), [#7](https://github.com/kyleledbetter/macbetter/issues/7)). Everything here adds props and parts; existing code keeps working.

### Gestures

- **Swipe back.** `NavigationStack` takes `path` and `onPathChange`, with `NavigationScreen` children, as in SwiftUI's `NavigationStack(path:)`. Pushes and pops animate. On iOS and iPadOS, a drag from the leading edge of a pushed screen goes back, with parallax, dimming and a title cross-fade. Turn it off with `swipeBack={false}` on the stack or on a screen. Command-[ goes back from the keyboard.
- **Swipe actions.** List rows take `ListRowSwipeActions` and `ListRowSwipeAction` on either edge, with tints, icons, full swipe and destructive row removal. The same actions are in a context menu and reachable from the keyboard. On the Mac, a two-finger trackpad swipe opens them.
- **Pull to refresh.** `List` and `ScrollView` take `onRefresh` on iOS and iPadOS, with a keyboard shortcut (`refreshShortcut`, Command-R by default) everywhere. `PullToRefresh` wraps any other scrolling content.

### Layouts that follow width

- **Size classes.** `useSizeClass()`, `SizeClassBoundary` and breakpoint tokens (`--mb-breakpoint-regular` 744px, `--mb-breakpoint-wide` 1080px, `--mb-breakpoint-regular-height` 480px), so a layout can be compact or regular per window or per pane. New entry `macbetter/size-class`.
- **Platform.** New entry `macbetter/platform`, and a `usePlatform()` hook that returns the nearest platform, including inside a nested preview.
- **`NavigationSplitView`.** Sidebar, content and detail columns that sit side by side in regular width and become a push stack below 744px of the view's own width. One selection per column drives both layouts. Mac columns resize and save their widths. Content and detail with no sidebar makes a list-and-detail view. `preferredCompactColumn` chooses the column a compact view opens on. `NavigationSplitViewDetail` takes `inspector`: a resizable pane in regular width and a sheet in compact width.
- **`TabView`.** One list of sections (`Tab`, `TabSection`) that shows as a sidebar in regular width and a tab bar with a More tab in compact width. `sidebarProps` makes its window sidebar resizable and collapsible.
- **Tab bar.** `TabBarList` works on its own as a navigation bar over your own content or router and sets `--mb-content-inset-bottom`. `TabBarItem` takes `badge` and `badgeLabel`. `SidebarItem` takes `badgeLabel`.
- **Toolbar overflow.** Toolbar items take `overflow` and `priority`, and a More menu collects what doesn't fit. New `ToolbarMenu` and `ToolbarItem`.
- **Label visibility.** `labelVisibility` on `Button`, `MenuTrigger` and toolbar items hides a label down to its icon and keeps it as the accessible name and a tooltip. An icon-only `MenuTrigger` is square on the Mac and round on touch.
- **`FilterMenu`.** A filter button with groups, an active count, Clear Filters, a summary line (`FilterMenuSummary`), and chips in regular width.
- **`LargeTitle`.** A large title with a wrapping subtitle for any scroll view. A toolbar or window title can take over once it scrolls away. `NavigationBar` takes `subtitle`.
- **`Table`.** Rows stack in a narrow container (`compact="auto"`, the default), with per-column `priority`, column names on each value and a Sort by menu. `compact="scroll"` keeps the previous layout. Rows, cells and headers carry explicit ARIA roles.
- **`SafeArea`** pads content clear of the notch and home indicator, on a device and inside `DeviceFrame`.
- **`ViewThatFits`** shows the first of several layouts that fits the available width.
- **`Disclosure`** takes `defaultOpen="regular"`: open in regular width, closed in compact.
- **`DeviceFrame`** provides its platform and size class to what's inside it.
- **Segmented Control** is never wider than its container: segments shrink in proportion and labels truncate.
- **Tabs** truncate long labels. On iOS and iPadOS, plain tabs scroll sideways when they don't fit.
- **Prompt Input**'s toolbar always fits its box: the model picker shortens first, and the add and send buttons keep their size.
- **Dock** draws its icons smaller to fit a narrow container. **Carousel** shows one wide card when it's narrower than 500 points.

### Resizable window panes

- **`WindowSidebar`** takes `resizable`, `defaultWidth`, `minWidth`, `maxWidth`, `collapsible`, `width`/`onWidthChange`, `collapsed`/`onCollapsedChange` and `autoSaveId`. Drag its edge to resize, drag past the minimum to collapse, double-click to reset, or resize from the keyboard.
- **`Inspector`** takes the same props when it sits at the edge of a window.
- **Toggles.** New `WindowSidebarToggle` (Show or Hide Sidebar, Control-Command-S) and `InspectorToggle`, plus a `useWindowSidebar()` hook. In a window narrower than 540pt, Show Sidebar opens the sidebar over the content.

### Changes to existing behavior

- `Window`, `ScrollView` and `Disclosure` are now client components. They still render from Server Components.
- A long toolbar title truncates instead of pushing items out of the bar.
- A `Table` narrower than 560px now stacks its rows by default. Pass `compact="scroll"` for the old layout.
- A collapsed window sidebar keeps its traffic lights in place.
- `DeviceFrame` is now a client component.
- Plain tabs on iOS and iPadOS scroll sideways when they don't fit; they used to squeeze together.

### Fixes

- A `NavigationBar` outside a `NavigationStack` shows its material.
- A back button inside `NavigationBarLeading` no longer truncates its label early.
- The initials on an `Avatar` with an automatic color meet 4.5:1 contrast.

## 0.1.0-beta.3

- **Per-component stylesheets.** `macbetter/styles/*` exports every file of the stylesheet, so you can import the foundation and only the components you use. `macbetter/styles/components/dependencies.json` lists the components that also need another component's stylesheet. The installation page has the layer order.
- **`MacbetterScript` in client-rendered apps.** It now sets `data-platform` when it mounts, for apps like Vite's where the browser doesn't run a script React inserts. `platformScript()` returns the same script as a string for `index.html`.
- **`SidebarItem`** takes `render`, for a router's link.
- **`ListRowContent`** is a new part that spans the whole row, for a text field or a small form.

## 0.1.0-beta.2

- **AI and chat.** Thirteen new components: `chat`, `message`, `prompt-input`, `suggestion`, `model-picker`, `response`, `reasoning`, `tool-call`, `plan`, `confirmation`, `sources`, `artifact-card` and `generated-image`.
- **Core.** Six new components: `inspector`, `description-list`, `code-block`, `attachment`, `content-unavailable` and `shimmer`.
- **Compiled build.** The package ships JavaScript and type declarations, one file per component. `transpilePackages` is no longer needed in Next.js.
- **Table.** `TableRowProps` is exported. The `table` primitive is no longer exported.
- **Navigation bar.** A long title truncates before the bar's buttons.
- **Device frame.** A navigation bar's material follows the screen's corners.
- **Window.** The body is placed correctly when a sidebar and an edge inspector are both open.

## 0.1.0-beta.1

- First release: 74 components for macOS, iPadOS and iOS, four themes, and the theme helpers.
