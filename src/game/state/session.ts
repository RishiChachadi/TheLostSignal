import type { Artifact } from '../../content/artifacts'

export type Phase =
  | 'entry'
  | 'playing'
  | 'instrument'
  | 'artifact'
  | 'transitioning'
  | 'paused'
  | 'settings'
  | 'archive'
type Action = { operateWorld: string } | 'leaveInstrument' | 'play' | 'operate' | 'transition' | 'pause' | 'settings' | 'archive' | 'back' | 'home' | { inspect: Artifact }

export interface Session {
  phase: Phase
  artifact?: Artifact
  worldInstrument?: string
  archiveReturn: 'entry' | 'paused'
}

export const initialSession: Session = { phase: 'entry', archiveReturn: 'entry' }

export function transition(state: Session, action: Action): Session {
  const { phase } = state
  if (typeof action === 'object') {
    if (phase !== 'playing') return state
    return 'operateWorld' in action ? { ...state, phase: 'instrument', worldInstrument: action.operateWorld }
      : { ...state, phase: 'artifact', artifact: action.inspect }
  }
  switch (action) {
    case 'play':
      return phase === 'entry' || phase === 'paused' || phase === 'artifact' || phase === 'transitioning'
        ? { phase: 'playing', archiveReturn: state.archiveReturn } : state
    case 'leaveInstrument':
      return phase === 'instrument' ? { phase: 'playing', archiveReturn: state.archiveReturn } : state
    case 'operate':
      return phase === 'playing' ? { ...state, phase: 'instrument' } : state
    case 'transition':
      return phase === 'playing' || phase === 'paused' ? { ...state, phase: 'transitioning' } : state
    case 'pause':
      return phase === 'playing' || phase === 'instrument' || phase === 'artifact' || phase === 'transitioning'
        ? { phase: 'paused', archiveReturn: state.archiveReturn } : state
    case 'settings':
      return phase === 'paused' ? { ...state, phase: 'settings' } : state
    case 'archive':
      return phase === 'entry' || phase === 'paused' ? { phase: 'archive', archiveReturn: phase } : state
    case 'back':
      if (phase === 'settings') return { ...state, phase: 'paused' }
      return phase === 'archive' ? { ...state, phase: state.archiveReturn } : state
    case 'home':
      return initialSession
  }
}
