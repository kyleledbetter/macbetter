"use client"

import { Artwork } from "macbetter/artwork"
import {
  ContentUnavailable,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import { Sidebar, SidebarItem, SidebarSection } from "macbetter/sidebar"
import { Slider } from "macbetter/slider"
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "macbetter/table"
import {
  Toolbar,
  ToolbarButton,
  ToolbarSearchField,
  ToolbarSpacer,
  ToolbarTitle,
  ToolbarToggle,
} from "macbetter/toolbar"
import {
  Window,
  WindowBody,
  WindowSidebar,
  WindowSidebarHeader,
  WindowSidebarToggle,
  WindowTitlebar,
  WindowTrafficLights,
} from "macbetter/window"
import {
  AirplayIcon,
  ChevronLeftIcon,
  ClockIcon,
  DiscIcon,
  FastForwardIcon,
  HouseIcon,
  LayoutGridIcon,
  ListOrderedIcon,
  MusicIcon,
  RadioIcon,
  RepeatIcon,
  RewindIcon,
  SearchIcon,
  ShuffleIcon,
  SquareLibraryIcon,
  UserRoundIcon,
  Volume1Icon,
  Volume2Icon,
} from "lucide-react"
import * as React from "react"
import { ExampleShell, MacFrame, Pad, Phone, useStage } from "../shell"
import { albumById, albums, minutes, songs, time, type Album } from "./data"
import { CollectionHeader, Cover, PlayGlyph, PlayingBars, PlaylistCover, PlaylistSongs } from "./parts"
import { usePlayer, type Player } from "./player"
import { TouchMusic } from "./touch"
import "./music.css"

/* ── macOS ─────────────────────────────────────────────────────── */

const places = [
  { name: "Home", icon: HouseIcon },
  { name: "New", icon: LayoutGridIcon },
  { name: "Radio", icon: RadioIcon },
]

const libraryPlaces = [
  { name: "Recently Added", icon: ClockIcon },
  { name: "Artists", icon: UserRoundIcon },
  { name: "Albums", icon: DiscIcon },
  { name: "Songs", icon: MusicIcon },
]

/** A Mac album's songs: a table you double-click to play, with a play button on hover and bars on the song that's playing. */
function AlbumTable({ album, player }: { album: Album; player: Player }) {
  const [selected, setSelected] = React.useState<string[]>([])
  return (
    <Table
      aria-label={`${album.title} songs`}
      selectionMode="single"
      value={selected}
      onValueChange={(value) => setSelected(value as string[])}
      onAction={(value) => player.play(album, Number(value))}
      className="ex-mac-tracks"
    >
      <TableHeader>
        <TableColumn align="end" className="ex-col-number" priority="hidden">
          #
        </TableColumn>
        <TableColumn>Title</TableColumn>
        <TableColumn align="end" className="ex-col-time">
          Time
        </TableColumn>
      </TableHeader>
      <TableBody>
        {album.tracks.map((track, i) => {
          const current = player.isCurrent(`${album.id}:${i}`)
          return (
            <TableRow key={track.title} value={String(i)} data-playing={current ? "" : undefined}>
              <TableCell align="end" className="ex-col-number">
                {current ? <PlayingBars playing={player.playing} /> : <span className="ex-track-number">{i + 1}</span>}
                <button
                  type="button"
                  tabIndex={-1}
                  className="ex-row-play"
                  aria-label={current && player.playing ? `Pause ${track.title}` : `Play ${track.title}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (current) player.toggle()
                    else player.play(album, i)
                  }}
                >
                  <PlayGlyph playing={current && player.playing} />
                </button>
              </TableCell>
              <TableCell>{track.title}</TableCell>
              <TableCell align="end" secondary className="ex-tabular">
                {time(track.length)}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function AlbumGrid({
  items,
  player,
  titles,
  onOpen,
}: {
  items: Album[]
  player: Player
  titles: boolean
  onOpen: (album: Album) => void
}) {
  return (
    <div className="ex-album-grid" data-titles={titles ? "" : undefined}>
      {items.map((item) => {
        const current = item.id === player.album.id
        return (
          <div key={item.id} className="ex-album" data-current={current ? "" : undefined}>
            <span className="ex-album-art-wrap">
              <button type="button" className="ex-album-open" onClick={() => onOpen(item)} aria-label={`${item.title} by ${item.artist}`}>
                <Cover album={item} radius={8} />
              </button>
              <button
                type="button"
                className="ex-album-play"
                aria-label={current && player.playing ? `Pause ${item.title}` : `Play ${item.title} by ${item.artist}`}
                onClick={() => (current ? player.toggle() : player.play(item))}
              >
                <PlayGlyph playing={current && player.playing} />
              </button>
            </span>
            <span className="ex-album-title">{item.title}</span>
            <span className="ex-album-artist">{item.artist}</span>
          </div>
        )
      })}
    </div>
  )
}

function SongsTable({ items, player }: { items: typeof songs; player: Player }) {
  return (
    <Table
      aria-label="Songs"
      selectionMode="single"
      onAction={(value) => player.playSong(value as (typeof songs)[number]["id"])}
      className="ex-mac-tracks ex-mac-songs"
    >
      <TableHeader>
        <TableColumn>Title</TableColumn>
        <TableColumn priority="secondary">Artist</TableColumn>
        <TableColumn>Album</TableColumn>
        <TableColumn align="end" className="ex-col-time">
          Time
        </TableColumn>
      </TableHeader>
      <TableBody>
        {items.map((song) => {
          const current = player.isCurrent(song.id)
          return (
            <TableRow key={song.id} value={song.id} data-playing={current ? "" : undefined}>
              <TableCell>
                <span className="ex-song-cell">
                  {current ? <PlayingBars playing={player.playing} /> : null}
                  {song.track.title}
                </span>
              </TableCell>
              <TableCell secondary>{song.album.artist}</TableCell>
              <TableCell secondary>{song.album.title}</TableCell>
              <TableCell align="end" secondary className="ex-tabular">
                {time(song.track.length)}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function Transport({ player }: { player: Player }) {
  const { album, track } = player
  return (
    <div className="ex-transport mb-glass" role="region" aria-label="Playback">
      <div className="ex-transport-controls">
        <button type="button" className="ex-t-button" aria-label="Shuffle" aria-pressed={player.shuffle} onClick={() => player.setShuffle(!player.shuffle)}>
          <ShuffleIcon aria-hidden="true" />
        </button>
        <button type="button" className="ex-t-button" aria-label="Previous" onClick={player.previous}>
          <RewindIcon aria-hidden="true" fill="currentColor" />
        </button>
        <button type="button" className="ex-t-button ex-t-play" aria-label={player.playing ? "Pause" : "Play"} onClick={player.toggle}>
          <PlayGlyph playing={player.playing} />
        </button>
        <button type="button" className="ex-t-button" aria-label="Next" onClick={player.next}>
          <FastForwardIcon aria-hidden="true" fill="currentColor" />
        </button>
        <button type="button" className="ex-t-button" aria-label="Repeat" aria-pressed={player.repeat} onClick={() => player.setRepeat(!player.repeat)}>
          <RepeatIcon aria-hidden="true" />
        </button>
      </div>
      <div className="ex-transport-now">
        <Cover album={album} size={40} radius={6} />
        <div className="ex-transport-info">
          <div className="ex-transport-line">
            <span className="ex-transport-title">{track.title}</span>
            <span className="ex-transport-artist">
              {album.artist} — {album.title}
            </span>
          </div>
          <div className="ex-transport-scrub">
            <span className="ex-tabular">{time(player.position)}</span>
            <Slider
              size="sm"
              min={0}
              max={track.length}
              value={player.position}
              onValueChange={(v) => player.setPosition(v as number)}
              thumbLabel="Playback position"
              format={(v: number) => `${time(v)} of ${time(track.length)}`}
            />
            <span className="ex-tabular">−{time(track.length - player.position)}</span>
          </div>
        </div>
      </div>
      <div className="ex-transport-volume">
        <Volume1Icon aria-hidden="true" />
        <Slider size="sm" value={player.volume} onValueChange={(v) => player.setVolume(v as number)} thumbLabel="Volume" />
        <Volume2Icon aria-hidden="true" />
        <button type="button" className="ex-t-button" aria-label="AirPlay">
          <AirplayIcon aria-hidden="true" />
        </button>
        <button type="button" className="ex-t-button" aria-label="Up Next">
          <ListOrderedIcon aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function MacMusic({ player }: { player: Player }) {
  const [place, setPlace] = React.useState("Recently Added")
  const [albumId, setAlbumId] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState("")
  const [titles, setTitles] = React.useState(true)
  const q = query.trim().toLowerCase()
  const shown = albums.filter((a) => `${a.title} ${a.artist} ${a.genre}`.toLowerCase().includes(q))
  const playlist = player.library.find((item) => item.id === place)
  const album = albumId ? albumById(albumId) : undefined
  const choose = (next: string) => {
    setPlace(next)
    setAlbumId(null)
  }
  const placeTitle = playlist?.name ?? place
  const shownSongs = songs.filter((song) => `${song.track.title} ${song.album.artist} ${song.album.title}`.toLowerCase().includes(q))

  let body: React.ReactNode
  if (album) {
    body = (
      <div className="ex-mac-detail">
        <CollectionHeader
          cover={<Cover album={album} radius={8} className="ex-collection-art" />}
          title={album.title}
          subtitle={album.artist}
          meta={`${album.genre} · ${album.year} · ${album.tracks.length} songs, ${minutes(album)} minutes`}
          onPlay={() => player.play(album)}
          onShuffle={() => player.playShuffled(album)}
        />
        <AlbumTable album={album} player={player} />
      </div>
    )
  } else if (playlist) {
    body = (
      <div className="ex-mac-detail">
        <CollectionHeader
          cover={<PlaylistCover playlist={playlist} radius={8} className="ex-collection-art" />}
          title={playlist.name}
          subtitle={playlist.curator}
          meta={`Playlist · ${playlist.songs.length} songs`}
          onPlay={() => playlist.songs[0] && player.playSong(playlist.songs[0])}
          onShuffle={() => playlist.songs.length && player.playSong(playlist.songs[Math.floor(Math.random() * playlist.songs.length)])}
          disabled={!playlist.songs.length}
        />
        <PlaylistSongs playlist={playlist} player={player} />
      </div>
    )
  } else if (place === "Songs") {
    body = shownSongs.length ? (
      <div className="ex-mac-detail">
        <SongsTable items={shownSongs} player={player} />
      </div>
    ) : null
  } else {
    body = shown.length ? <AlbumGrid items={shown} player={player} titles={titles} onOpen={(item) => setAlbumId(item.id)} /> : null
  }

  return (
    <MacFrame>
      <Window aria-label="Music">
        <WindowSidebar resizable defaultWidth={220} minWidth={180} maxWidth={320} autoSaveId="example-music-sidebar">
          <WindowSidebarHeader>
            <WindowTrafficLights />
            <WindowSidebarToggle />
          </WindowSidebarHeader>
          <Sidebar aria-label="Music">
            <SidebarSection>
              {places.map((item) => (
                <SidebarItem key={item.name} icon={<item.icon />} current={place === item.name} onClick={() => choose(item.name)}>
                  {item.name}
                </SidebarItem>
              ))}
            </SidebarSection>
            <SidebarSection title="Library" collapsible>
              {libraryPlaces.map((item) => (
                <SidebarItem key={item.name} icon={<item.icon />} current={place === item.name} onClick={() => choose(item.name)}>
                  {item.name}
                </SidebarItem>
              ))}
            </SidebarSection>
            <SidebarSection title="Playlists" collapsible>
              {player.library.map((item) => (
                <SidebarItem
                  key={item.id}
                  icon={<Artwork seed={item.name} variant={item.art.variant} palette={item.art.palette} finish="flat" size={18} radius={4} />}
                  current={place === item.id}
                  onClick={() => choose(item.id)}
                >
                  {item.name}
                </SidebarItem>
              ))}
            </SidebarSection>
          </Sidebar>
        </WindowSidebar>
        <WindowTitlebar>
          <Toolbar aria-label="Music">
            {album ? (
              <ToolbarButton aria-label={`Back to ${placeTitle}`} aria-keyshortcuts="Meta+[" onClick={() => setAlbumId(null)}>
                <ChevronLeftIcon aria-hidden="true" />
              </ToolbarButton>
            ) : null}
            <ToolbarTitle
              subtitle={
                album || playlist
                  ? undefined
                  : place === "Songs"
                    ? `${shownSongs.length} songs`
                    : `${shown.length} albums`
              }
            >
              {album ? album.title : placeTitle}
            </ToolbarTitle>
            <ToolbarSpacer />
            {album || playlist || place === "Songs" ? null : (
              <ToolbarToggle aria-label="Show album titles" pressed={titles} onPressedChange={setTitles}>
                <SquareLibraryIcon aria-hidden="true" />
              </ToolbarToggle>
            )}
            <ToolbarSearchField
              aria-label="Search your library"
              value={query}
              onChange={(e) => {
                setQuery(e.currentTarget.value)
                setAlbumId(null)
              }}
            />
          </Toolbar>
        </WindowTitlebar>
        <WindowBody
          className="ex-music-body"
          onKeyDown={(event) => {
            if (album && event.metaKey && event.key === "[") {
              event.preventDefault()
              setAlbumId(null)
            }
          }}
        >
          <div className="ex-scroll ex-music-scroll" key={album?.id ?? place}>
            {body ?? (
              <ContentUnavailable className="ex-music-empty">
                <ContentUnavailableIcon>
                  <SearchIcon />
                </ContentUnavailableIcon>
                <ContentUnavailableTitle>No results for “{query.trim()}”</ContentUnavailableTitle>
                <ContentUnavailableDescription>Nothing in your library matches. Check the spelling or try a new search.</ContentUnavailableDescription>
              </ContentUnavailable>
            )}
          </div>
          <Transport player={player} />
        </WindowBody>
      </Window>
    </MacFrame>
  )
}

/* ── App ───────────────────────────────────────────────────────── */

function MusicApp() {
  const player = usePlayer()
  const { platform } = useStage()
  if (platform === "ios") {
    return (
      <Phone label="Music on iPhone">
        <TouchMusic player={player} />
      </Phone>
    )
  }
  if (platform === "ipados") {
    return (
      <Pad label="Music on iPad">
        <TouchMusic player={player} pad />
      </Pad>
    )
  }
  return <MacMusic player={player} />
}

function MusicExample() {
  return (
    <ExampleShell title="Music" platforms={["macos", "ipados", "ios"]}>
      <MusicApp />
    </ExampleShell>
  )
}

export { MusicApp, MusicExample }
