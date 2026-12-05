import * as z from 'zod'

export const Instrument = z.object({
  id: z.string(),
  name: z.string(),
})
export type Instrument = z.infer<typeof Instrument>

export const MuseScore = z.object({
  file: z.string(),
  subtitle: z.string(),
  tempo: z.int(),
  pages: z.int(),
  measures: z.int(),
  time_signature: z.string(),
  lyrics: z.string().nullable(),
  instruments: z.array(Instrument),
  composers: z.array(z.string()),
  lyricists: z.array(z.string()),
})
export type MuseScore = z.infer<typeof MuseScore>

export const Score = z.object({
  title: z.string(),
  source: z.string().optional(),
  tags: z.array(z.string()),
  details: MuseScore.optional(),
})
export type Score = z.infer<typeof Score>

export const ScoreMap = z.record(z.string(), Score)
export type ScoreMap = z.infer<typeof ScoreMap>

export interface CreateScoreRequest {
  title: string
  source: string | null
  tags: string[]
}

export interface UpdateScoreRequest {
  title?: string
  source?: string | null
  tags?: string[]
}
