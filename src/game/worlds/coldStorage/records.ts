export type RestorationPhase = 'idle' | 'armed' | 'running'

export const restorationDurationMs = 6400
export const restorationDiscovery = 'cold-restoration-bench'

export const coldStorageRecords = {
  [restorationDiscovery]: {
    title: 'Recovered reel · take 04',
    text: 'Eleven seconds survived: a chair moves, a few notes sound, then the tape slips out of alignment. The sleeve marks the next bar with a pencilled question mark.',
  },
  'cold-tape-fragment': {
    title: 'Take sheet · side B',
    text: 'The deck is threaded to a splice marked in white pencil. Two attempts were wound onto the same reel. The space marked “ending” is blank.',
  },
  'cold-guitar-fragment': {
    title: 'Study in three voicings',
    text: 'Three open chords sit above a pencilled rhythm. One F-sharp has been rubbed out so often the paper has gone soft.',
  },
  'cold-blueprint-fragment': {
    title: 'Prototype 12 · drift bridge',
    text: 'The unpopulated socket matches a hand-drawn revision. A note beside it reads “test warm, then cold”. The second column is empty.',
  },
  'cold-vault-records': {
    title: 'Cold inventory · shelf C',
    text: 'The last row lists a spool, an unlabelled cassette and one set of measurements. The return dates were pencilled in.',
  },
} as const
