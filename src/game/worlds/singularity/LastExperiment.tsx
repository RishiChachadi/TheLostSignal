import { useEffect, useReducer, useRef } from 'react'
import type { FinalExperiment } from './finalExperiment'

export function LastExperiment({ experiment, close, production = false }: { experiment: FinalExperiment; close: () => void; production?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [, refresh] = useReducer((i: number) => i + 1, 0)
  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    experiment.onChange = refresh
    refresh()
    return () => {
      experiment.onChange = undefined
      panel.close()
    }
  }, [experiment])
  return (
    <dialog
      className="lab-panel last-experiment"
      aria-label="The Last Experiment"
      ref={dialog}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header>Meridian transit</header>
      <h2>The Last Experiment</h2>
      <p role="status">
        {experiment.phase === 'aligning'
          ? 'Aligning the optical axis…'
          : experiment.phase === 'ready'
            ? (production ? 'The transit is ready. Step away to keep exploring.' : 'Ready. The development preview ends here. You can keep exploring.')
            : 'The scale ended. The measurement continued.'}
      </p>
      {experiment.phase === 'measured' && (
        <button onClick={() => experiment.activate()}>Begin the last experiment</button>
      )}
      <button onClick={close}>Step away</button>
    </dialog>
  )
}
