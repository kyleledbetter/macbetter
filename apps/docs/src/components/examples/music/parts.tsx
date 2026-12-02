"use client"

import { Artwork } from "macbetter/artwork"
import { Button } from "macbetter/button"
import {
  ContentUnavailable,
  ContentUnavailableActions,
  ContentUnavailableDescription,
  ContentUnavailableIcon,
  ContentUnavailableTitle,
} from "macbetter/content-unavailable"
import {
  List,
  ListRow,
  ListRowSubtitle,
  ListRowSwipeAction,
  ListRowSwipeActions,
  ListRowTitle,
  ListRowValue,
  ListSection,
} from "macbetter/list"
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuTrigger } from "macbetter/menu"
import { usePlatform } from "macbetter/platform"
import { Slider } from "macbetter/slider"
import { toast } from "macbetter/toast"
import {
  AirplayIcon,
  EllipsisIcon,
  FastForwardIcon,
  HeartIcon,
  ListEndIcon,
  ListMusicIcon,
  ListOrderedIcon,
  ListPlusIcon,
  ListStartIcon,
  MessageSquareQuoteIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  RewindIcon,
  ShareIcon,
  ShuffleIcon,
  Trash2Icon,
  Volume1Icon,
  Volume2Icon,
} from "lucide-react"
import * as React from "react"
import { minutes, songOf, time, type Album, type Playlist } from "./data"
import type { Player } from "./player"

function Cover({
  album,
  size,
  radius,
  className,
  animated,
}: {
  album: Album
  size?: number
  radius?: number
  className?: string
  animated?: boolean
}) {
  return (
    <Artwork
      seed={album.id}
      variant={album.art.variant}
      palette={album.art.palette}
      finish={album.art.finish}
      size={size}
      radius={radius}
      animated={animated}
      className={["ex-art", className].filter(Boolean).join(" ")}
    />
  )
}

function PlaylistCover({ playlist, size, radius, className }: { playlist: Playlist; size?: number; radius?: number; className?: string }) {
  return (
    <Artwork
      seed={playlist.name}
      variant={playlist.art.variant}
      palette={playlist.art.palette}
      size={size}
      radius={radius}
      className={["ex-art", className].filter(Boolean).join(" ")}
    />
  )
}

function PlayGlyph({ playing }: { playing: boolean }) {
  return playing ? <PauseIcon aria-hidden="true" fill="currentColor" /> : <PlayIcon aria-hidden="true" fill="currentColor" />
}

/** The bars Music draws in place of a playing song's number. They hold still while paused. */
function PlayingBars({ playing }: { playing: boolean }) {
  return (
    <span className="ex-bars" data-playing={playing ? "" : undefined} role="img" aria-label={playing ? "Playing" : "Paused"}>
      <span />
      <span />
      <span />
      <span />
    </span>
  )
}

/** An album's or playlist's title block: cover, names, and Play and Shuffle. */
function CollectionHeader({
  cover,
  title,
  subtitle,
  meta,
  onPlay,
  onShuffle,
  disabled,
}: {
  cover: React.ReactNode
  title: string
  subtitle: string
  meta: string
  onPlay: () => void
  onShuffle: () => void
  disabled?: boolean
}) {
  return (
    <header className="ex-collection">
      {cover}
      <div className="ex-collection-text">
        <h2 className="ex-collection-title">{title}</h2>
        <p className="ex-collection-subtitle">{subtitle}</p>
        <p className="ex-collection-meta">{meta}</p>
        <div className="ex-collection-actions">
          <Button variant="tinted" className="ex-collection-button" onClick={onPlay} disabled={disabled}>
            <PlayIcon aria-hidden="true" fill="currentColor" />
            Play
          </Button>
          <Button variant="tinted" className="ex-collection-button" onClick={onShuffle} disabled={disabled}>
            <ShuffleIcon aria-hidden="true" />
            Shuffle
          </Button>
        </div>
      </div>
    </header>
  )
}

function AlbumHeader({ album, player }: { album: Album; player: Player }) {
  return (
    <CollectionHeader
      cover={<Cover album={album} radius={10} className="ex-collection-art" />}
      title={album.title}
      subtitle={album.artist}
      meta={`${album.genre} · ${album.year}`}
      onPlay={() => player.play(album)}
      onShuffle={() => player.playShuffled(album)}
    />
  )
}

/** An album's songs on iPhone and iPad: numbers, and the playing bars on the song that's playing. */
function AlbumTracks({ album, player }: { album: Album; player: Player }) {
  return (
    <List variant="plain" className="ex-tracks" aria-label={`${album.title} songs`}>
      <ListSection
        footer={`${album.tracks.length} songs, ${minutes(album)} minutes`}
      >
        {album.tracks.map((track, i) => {
          const current = player.isCurrent(`${album.id}:${i}`)
          return (
            <ListRow key={track.title} onClick={() => (current ? player.toggle() : player.play(album, i))} data-playing={current ? "" : undefined}>
              <span className="ex-track-lead">{current ? <PlayingBars playing={player.playing} /> : i + 1}</span>
              <ListRowTitle>{track.title}</ListRowTitle>
              <ListRowValue className="ex-tabular ex-track-time">{time(track.length)}</ListRowValue>
            </ListRow>
          )
        })}
      </ListSection>
    </List>
  )
}

function EmptyPlaylist({ playlist }: { playlist: Playlist }) {
  return (
    <ContentUnavailable className="ex-music-empty">
      <ContentUnavailableIcon>
        <ListMusicIcon />
      </ContentUnavailableIcon>
      <ContentUnavailableTitle>{playlist.name} is empty</ContentUnavailableTitle>
      <ContentUnavailableDescription>Songs you add to this playlist show up here.</ContentUnavailableDescription>
      <ContentUnavailableActions>
        <Button variant="tinted" onClick={() => toast("Choose songs from your library to add")}>
          <PlusIcon aria-hidden="true" />
          Add Music
        </Button>
      </ContentUnavailableActions>
    </ContentUnavailable>
  )
}

/**
 * A playlist's songs. Swipe toward the trailing edge for Play Next and Play Last, toward the
 * leading edge to remove a song; the same actions are in each row's context menu.
 */
function PlaylistSongs({ playlist, player }: { playlist: Playlist; player: Player }) {
  const mac = usePlatform() === "macos"
  if (!playlist.songs.length) return <EmptyPlaylist playlist={playlist} />
  return (
    <List variant="plain" className="ex-tracks ex-playlist-songs" aria-label={`${playlist.name} songs`}>
      <ListSection footer={`${playlist.songs.length} songs`}>
        {playlist.songs.map((id) => {
          const song = songOf(id)
          const current = player.isCurrent(id)
          return (
            <ListRow key={id} onClick={() => (current ? player.toggle() : player.playSong(id))} data-playing={current ? "" : undefined}>
              <span className="ex-song-art">
                <Cover album={song.album} size={mac ? 32 : 44} radius={mac ? 4 : 6} />
                {current ? <PlayingBars playing={player.playing} /> : null}
              </span>
              <ListRowTitle>{song.track.title}</ListRowTitle>
              <ListRowSubtitle>{song.album.artist}</ListRowSubtitle>
              <ListRowValue className="ex-tabular ex-track-time">{time(song.track.length)}</ListRowValue>
              <ListRowSwipeActions side="leading" allowsFullSwipe>
                <ListRowSwipeAction tint="purple" icon={<ListStartIcon />} onAction={() => player.playNext(id)}>
                  Play Next
                </ListRowSwipeAction>
                <ListRowSwipeAction tint="orange" icon={<ListEndIcon />} onAction={() => player.playLast(id)}>
                  Play Last
                </ListRowSwipeAction>
              </ListRowSwipeActions>
              <ListRowSwipeActions side="trailing" allowsFullSwipe>
                <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => player.removeFromPlaylist(playlist.id, id)}>
                  Remove
                </ListRowSwipeAction>
              </ListRowSwipeActions>
            </ListRow>
          )
        })}
      </ListSection>
    </List>
  )
}

/* ── Now Playing (iPhone) ──────────────────────────────────────── */

function NowPlayingMenu() {
  return (
    <Menu onAction={(action) => toast(action === "love" ? "Loved" : action === "queue" ? "Added to Up Next" : "Link copied")}>
      <MenuTrigger variant="glass" tone="neutral" shape="circle" size="sm" indicator={false} aria-label="More options">
        <EllipsisIcon aria-hidden="true" />
      </MenuTrigger>
      <MenuContent>
        <MenuItem value="love">
          <MenuItemIcon>
            <HeartIcon />
          </MenuItemIcon>
          Love
        </MenuItem>
        <MenuItem value="queue">
          <MenuItemIcon>
            <ListPlusIcon />
          </MenuItemIcon>
          Play Last
        </MenuItem>
        <MenuItem value="share">
          <MenuItemIcon>
            <ShareIcon />
          </MenuItemIcon>
          Share Song…
        </MenuItem>
      </MenuContent>
    </Menu>
  )
}

/** Up Next inside Now Playing: swipe a song toward the leading edge to take it out of the queue. */
function Queue({ player }: { player: Player }) {
  return (
    <div className="ex-np-queue">
      <div className="ex-np-queue-head">
        <div>
          <h3 className="ex-np-queue-title">Playing Next</h3>
          <p className="ex-np-queue-from">From {player.album.title}</p>
        </div>
        <button type="button" className="ex-np-chip" aria-pressed={player.shuffle} onClick={() => player.setShuffle(!player.shuffle)} aria-label="Shuffle">
          <ShuffleIcon aria-hidden="true" />
        </button>
        <button type="button" className="ex-np-chip" aria-pressed={player.repeat} onClick={() => player.setRepeat(!player.repeat)} aria-label="Repeat">
          <RepeatIcon aria-hidden="true" />
        </button>
      </div>
      {player.upNext.length ? (
        <List variant="plain" className="ex-np-queue-list" aria-label="Playing next">
          <ListSection>
            {player.upNext.map((song) => (
              <ListRow key={song.id} onClick={() => player.playSong(song.id)}>
                <span className="ex-song-art">
                  <Cover album={song.album} size={40} radius={6} />
                </span>
                <ListRowTitle>{song.track.title}</ListRowTitle>
                <ListRowSubtitle>{song.album.artist}</ListRowSubtitle>
                <ListRowSwipeActions side="trailing" allowsFullSwipe>
                  <ListRowSwipeAction role="destructive" icon={<Trash2Icon />} onAction={() => player.removeFromQueue(song.id)}>
                    Remove
                  </ListRowSwipeAction>
                </ListRowSwipeActions>
              </ListRow>
            ))}
          </ListSection>
        </List>
      ) : (
        <p className="ex-np-queue-empty">Nothing else is queued from this album.</p>
      )}
    </div>
  )
}

function NowPlaying({ player, onClose }: { player: Player; onClose: () => void }) {
  const { album, track } = player
  const [queue, setQueue] = React.useState(false)
  return (
    <div
      className="ex-np"
      data-scheme="dark"
      data-view={queue ? "queue" : "art"}
      style={{ "--ex-art-from": album.from, "--ex-art-to": album.to } as React.CSSProperties}
    >
      <Button variant="plain" tone="neutral" size="sm" className="ex-np-close" onClick={onClose} aria-label="Close Now Playing">
        <span aria-hidden="true" className="ex-np-chevron" />
      </Button>
      {queue ? (
        <>
          <div className="ex-np-compact">
            <Cover album={album} size={64} radius={8} />
            <div className="ex-np-compact-text">
              <div className="ex-np-title">{track.title}</div>
              <div className="ex-np-artist">{album.artist}</div>
            </div>
            <NowPlayingMenu />
          </div>
          <Queue player={player} />
        </>
      ) : (
        <>
          <Cover album={album} className="ex-np-art" radius={14} animated />
          <div className="ex-np-meta">
            <div>
              <div className="ex-np-title">{track.title}</div>
              <div className="ex-np-artist">
                {album.artist} — {album.title}
              </div>
            </div>
            <NowPlayingMenu />
          </div>
        </>
      )}
      <div className="ex-np-scrub">
        <Slider
          size="sm"
          min={0}
          max={track.length}
          value={player.position}
          onValueChange={(v) => player.setPosition(v as number)}
          thumbLabel="Playback position"
          format={(v: number) => `${time(v)} of ${time(track.length)}`}
        />
        <div className="ex-np-times ex-tabular">
          <span>{time(player.position)}</span>
          <span>−{time(track.length - player.position)}</span>
        </div>
      </div>
      <div className="ex-np-transport">
        <button type="button" className="ex-np-button" aria-label="Previous" onClick={player.previous}>
          <RewindIcon aria-hidden="true" fill="currentColor" />
        </button>
        <button type="button" className="ex-np-button ex-np-play" aria-label={player.playing ? "Pause" : "Play"} onClick={player.toggle}>
          <PlayGlyph playing={player.playing} />
        </button>
        <button type="button" className="ex-np-button" aria-label="Next" onClick={player.next}>
          <FastForwardIcon aria-hidden="true" fill="currentColor" />
        </button>
      </div>
      <div className="ex-np-volume">
        <Volume1Icon aria-hidden="true" />
        <Slider size="sm" value={player.volume} onValueChange={(v) => player.setVolume(v as number)} thumbLabel="Volume" />
        <Volume2Icon aria-hidden="true" />
      </div>
      <div className="ex-np-extras">
        <button type="button" className="ex-np-button ex-np-small" aria-label="Lyrics">
          <MessageSquareQuoteIcon aria-hidden="true" />
        </button>
        <button type="button" className="ex-np-button ex-np-small" aria-label="AirPlay">
          <AirplayIcon aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ex-np-button ex-np-small"
          aria-label="Up Next"
          aria-pressed={queue}
          onClick={() => setQueue(!queue)}
        >
          <ListOrderedIcon aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function MiniPlayer({ player, onOpen }: { player: Player; onOpen: () => void }) {
  return (
    <div className="ex-mini mb-glass" data-shape="capsule">
      <button type="button" className="ex-mini-open" onClick={onOpen} aria-label={`Now Playing: ${player.track.title} by ${player.album.artist}`}>
        <Cover album={player.album} size={36} radius={8} />
        <span className="ex-mini-text">
          <span className="ex-mini-title">{player.track.title}</span>
          <span className="ex-mini-artist">{player.album.artist}</span>
        </span>
      </button>
      <button type="button" className="ex-mini-button" aria-label={player.playing ? "Pause" : "Play"} onClick={player.toggle}>
        <PlayGlyph playing={player.playing} />
      </button>
      <button type="button" className="ex-mini-button" aria-label="Next" onClick={player.next}>
        <FastForwardIcon aria-hidden="true" fill="currentColor" />
      </button>
    </div>
  )
}

export {
  AlbumHeader,
  AlbumTracks,
  CollectionHeader,
  Cover,
  EmptyPlaylist,
  MiniPlayer,
  NowPlaying,
  PlayGlyph,
  PlayingBars,
  PlaylistCover,
  PlaylistSongs,
}
