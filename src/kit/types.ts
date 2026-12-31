/** Static description of a game, used by the selector. Lives in `src/games/<id>/meta.ts`. */
export interface GameMeta {
  /** Folder name, kebab-case. */
  id: string
  title: string
  /** What the voice says when the tile is tapped. Usually the title plus a tiny invitation. */
  say: string
  /** For grown-ups, in Turkish: what the game practises. One short phrase. */
  skill: string
  /** Tile background colour (hex). */
  color: string
  /** Inner SVG markup of the tile picture, viewBox `0 0 300 300`. It may bleed to the edges. */
  icon: string
  /** Inner SVG markup of the sticker, viewBox `0 0 200 200`. The kit adds the white sticker edge. */
  sticker: string
}

export interface Pt { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

/** The voices a game can cast. `tipi` is the host; everybody else is somebody in the game. */
export type VoiceName = 'tipi' | 'child' | 'woman' | 'man' | 'granny' | 'grandpa' | 'tiny' | 'giant'
/** Who speaks the lines under the key of the same name in `L`. `style` is an English acting note for the recording. */
export type Cast = Record<string, { voice: VoiceName; style: string }>
