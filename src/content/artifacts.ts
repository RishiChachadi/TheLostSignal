export interface Artifact {
  id: string
  name: string
  appearance: 'deck' | 'postcard' | 'catalogue' | 'interests' | 'receipt' | 'letter'
  publication: 'public' | 'awaiting-owner-approval'
  paragraphs?: readonly string[]
  lines?: readonly string[]
  groups?: readonly { label: string; items: readonly string[] }[]
  behavior?: 'shuffle'
  cue?: 'paper' | 'ocean'
}

const publicArtifacts: readonly (Artifact & { publication: 'public' })[] = [
  {
    id: '001', name: 'The Impossible Deck', appearance: 'deck', publication: 'public',
    behavior: 'shuffle', cue: 'paper',
    paragraphs: ['Fifty-two ordinary cards. More arrangements than a person could explore in the lifetime of the universe.'],
    lines: ['Possible arrangements:', '52! ≈ 8.066 × 10^67'],
  },
  {
    id: '002', name: 'Somewhere by the Sea', appearance: 'postcard', publication: 'public', cue: 'ocean',
    lines: ['MEMORY FRAGMENT', 'CHILDHOOD', 'Somewhere by the sea.', 'Location unspecified.'],
  },
  {
    id: '004', name: 'The Cultural Archive', appearance: 'catalogue', publication: 'public', cue: 'paper',
    groups: [
      { label: 'Favourite film', items: ['Inception'] },
      { label: 'Favourite television series', items: ['How I Met Your Mother', 'Brooklyn Nine-Nine', 'The Office'] },
      { label: 'Current listening rotation', items: ['Tame Impala', 'The Weeknd', 'Ye', 'Don Toliver'] },
    ],
  },
  {
    id: '005', name: 'Things Worth Doing', appearance: 'interests', publication: 'public', cue: 'paper',
    groups: [{ label: 'Interests', items: ['Mathematics and numbers', 'Chess', 'Outdoor sports', 'Music', 'Formula 1'] }],
  },
  {
    id: '006', name: 'The Receipt', appearance: 'receipt', publication: 'public', cue: 'paper',
    paragraphs: ['Fictional receipt'],
    lines: [
      'INTERDIMENSIONAL TAKEAWAY', 'EARTH BRANCH · CONNECTION LOST', '',
      '01 × Shawarma', '01 × Corner House DBC', '', 'DELIVERY FAILED',
      'Destination outside serviceable spacetime.', '', 'ANOMALOUS RECORD 006',
    ],
  },
]

declare const __LOCAL_ARTIFACT_PREVIEW__: boolean
export const localArtifactPreview =
  typeof __LOCAL_ARTIFACT_PREVIEW__ !== 'undefined' && __LOCAL_ARTIFACT_PREVIEW__

const previewArtifacts: readonly (Artifact & { publication: 'awaiting-owner-approval' })[] = localArtifactPreview ? [
  {
    id: '007', name: 'The Letter', appearance: 'letter', publication: 'awaiting-owner-approval', cue: 'paper',
    paragraphs: [
      'To my future self,',
      "I hope you've found a peaceful place somewhere between the mountains and the sea. Somewhere you can grow your own food, have a loving family, keep pets and enjoy the ordinary things in life.",
      'Have no regrets.',
      'Somehow, make it all come together.',
      '2026',
    ],
  },
] : []

export const artifacts = [...publicArtifacts, ...previewArtifacts]
export const artifactById = new Map(artifacts.map((artifact) => [artifact.id, artifact]))
