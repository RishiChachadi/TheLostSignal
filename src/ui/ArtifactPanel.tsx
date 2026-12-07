import { useEffect, useRef, useState } from 'react'
import type { Artifact } from '../content/artifacts'
import { factorial, shuffleDeck } from '../game/artifacts/cards'

export function ArtifactRecord({ artifact }: { artifact: Artifact }) {
  return (
    <>
      {artifact.publication === 'awaiting-owner-approval' && (
        <p className="signal">LOCAL PREVIEW · AWAITING OWNER APPROVAL</p>
      )}
      {artifact.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {artifact.lines && <p className="artifact-lines">{artifact.lines.join('\n')}</p>}
      {artifact.groups && (
        <dl className="artifact-groups">
          {artifact.groups.map(({ label, items }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

export function ArtifactPanel({ artifact, leave, onShuffle, lockHelp }: {
  artifact: Artifact
  leave: () => void
  onShuffle: () => void
  lockHelp: React.ReactNode
}) {
  const [cards, setCards] = useState<ReturnType<typeof shuffleDeck>>([])
  const [shuffles, setShuffles] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  return (
    <div className="artifact-dock">
      <section className="artifact-panel" data-print={artifact.appearance} aria-labelledby="artifact-title">
        <header>
          <p className="signal">PERSONAL ARTIFACT / {artifact.id}</p>
          <h1 id="artifact-title" ref={heading} tabIndex={-1}>{artifact.name}</h1>
        </header>
        {artifact.appearance === 'postcard' &&
          <div className="shore-illustration" role="img" aria-label="Illustration of a pale sun over a calm shoreline" />}
        {artifact.appearance === 'interests' && (
          <div className="interest-sketches" aria-hidden="true">
            <span>∑ n = n(n+1)/2</span><span>♟</span><span className="telemetry-sketch" />
          </div>
        )}
        <ArtifactRecord artifact={artifact} />
        {artifact.behavior === 'shuffle' && (
          <>
            <details className="exact-factorial">
              <summary>Exact number of arrangements</summary>
              <p>{factorial(52n).toString()}</p>
            </details>
            <div className="deck-deal" role="status" aria-live="polite" aria-atomic="true">
              {cards.length ? <>
                <span className="visually-hidden">
                  Shuffle {shuffles}. First five cards. {cards.slice(0, 5).map(({ name }) => name).join(', ')}.
                </span>
                <ol aria-hidden="true">
                  {cards.slice(0, 5).map(({ rank, suit, name }) => (
                    <li key={name} className="playing-card" data-red={suit.red}>
                      <span>{rank}</span><span>{suit.symbol}</span>
                    </li>
                  ))}
                </ol>
              </> : <div className="deck-back" aria-hidden="true" />}
            </div>
          </>
        )}
        <div className="artifact-actions">
          {artifact.behavior === 'shuffle' && (
            <button type="button" onClick={() => {
              setCards(shuffleDeck())
              setShuffles((count) => count + 1)
              onShuffle()
            }}>{cards.length ? 'Reshuffle' : 'Shuffle deck'}</button>
          )}
          <button type="button" onClick={leave}>Return to exploration</button>
        </div>
        {lockHelp}
      </section>
    </div>
  )
}
