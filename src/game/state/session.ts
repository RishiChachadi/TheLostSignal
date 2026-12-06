export type Phase = 'entry' | 'playing' | 'instrument' | 'paused' | 'settings' | 'archive'
type Action = 'play' | 'operate' | 'pause' | 'settings' | 'archive' | 'back' | 'home'

export interface Session {
  phase: Phase
  archiveReturn: 'entry' | 'paused'
}

export const initialSession: Session = { phase: 'entry', archiveReturn: 'entry' }

export function transition(state: Session, action: Action): Session {
  const { phase } = state
  switch (action) {
    case 'play':
      return phase === 'entry' || phase === 'paused' ? { ...state, phase: 'playing' } : state
    case 'operate':
      return phase === 'playing' ? { ...state, phase: 'instrument' } : state
    case 'pause':
      return phase === 'playing' || phase === 'instrument' ? { ...state, phase: 'paused' } : state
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
