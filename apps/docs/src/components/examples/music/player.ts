"use client"

import { toast } from "macbetter/toast"
import * as React from "react"
import { albums, playlists, songOf, type Album, type Playlist, type SongId } from "./data"

/** Playback and the library: what's playing, what's up next, and the playlists people edit. */
function usePlayer() {
  const [album, setAlbum] = React.useState<Album>(albums[0])
  const [index, setIndex] = React.useState(1)
  const [position, setPosition] = React.useState(74)
  const [playing, setPlaying] = React.useState(false)
  const [volume, setVolume] = React.useState(64)
  const [shuffle, setShuffle] = React.useState(false)
  const [repeat, setRepeat] = React.useState(false)
  /** Songs someone took out of Up Next. */
  const [skipped, setSkipped] = React.useState<SongId[]>([])
  const [library, setLibrary] = React.useState<Playlist[]>(playlists)
  const track = album.tracks[index]

  const upNext = album.tracks
    .map((_, i) => `${album.id}:${i}` as SongId)
    .filter((id, i) => i > index && !skipped.includes(id))
    .map(songOf)

  const next = React.useCallback(() => {
    setIndex((i) => {
      for (let step = 1; step <= album.tracks.length; step++) {
        const candidate = (i + step) % album.tracks.length
        if (!skipped.includes(`${album.id}:${candidate}`)) return candidate
      }
      return (i + 1) % album.tracks.length
    })
    setPosition(0)
  }, [album, skipped])

  const previous = () => {
    if (position > 3) return setPosition(0)
    setIndex((i) => (i - 1 + album.tracks.length) % album.tracks.length)
    setPosition(0)
  }

  React.useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      setPosition((p) => {
        if (p + 1 >= track.length) {
          window.setTimeout(next, 0)
          return p
        }
        return p + 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [playing, track.length, next])

  const play = (target: Album, at = 0) => {
    setAlbum(target)
    setIndex(at)
    setPosition(0)
    setSkipped([])
    setPlaying(true)
  }

  const isCurrent = (id: SongId) => id === `${album.id}:${index}`

  return {
    album,
    track,
    index,
    position,
    setPosition,
    playing,
    toggle: () => setPlaying((p) => !p),
    next,
    previous,
    play,
    playSong: (id: SongId) => {
      const song = songOf(id)
      play(song.album, song.index)
    },
    playShuffled: (target: Album) => {
      setShuffle(true)
      play(target, Math.floor(Math.random() * target.tracks.length))
    },
    isCurrent,
    volume,
    setVolume,
    shuffle,
    setShuffle,
    repeat,
    setRepeat,
    upNext,
    removeFromQueue: (id: SongId) => setSkipped((ids) => [...ids, id]),
    playNext: (id: SongId) => toast(`“${songOf(id).track.title}” will play next`),
    playLast: (id: SongId) => toast(`“${songOf(id).track.title}” will play last`),
    library,
    removeFromPlaylist: (playlistId: string, id: SongId) =>
      setLibrary((list) =>
        list.map((playlist) =>
          playlist.id === playlistId ? { ...playlist, songs: playlist.songs.filter((song) => song !== id) } : playlist
        )
      ),
  }
}

type Player = ReturnType<typeof usePlayer>

export { usePlayer }
export type { Player }
