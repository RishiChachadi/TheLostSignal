export interface Transmission {
  id: string
  lines: readonly string[]
}

export const receiverTransmission: Transmission = {
  id: '001',
  lines: ['TRANSMISSION: 001', 'ORIGIN: EARTH', 'YEAR: 2026', '',
    'RECORD INCOMPLETE', 'SUBJECT UNCLASSIFIED', '', 'SIGNAL STILL ACTIVE'],
}

export const transmissions: readonly Transmission[] = [receiverTransmission]
export const TRANSMISSION_KEY = 'lost-signal:transmissions:v1'

export type SignalRecovered = { type: 'signal-recovered'; transmission: Transmission }

export function readTransmissions(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const data: unknown = JSON.parse(storage.getItem(TRANSMISSION_KEY) ?? '[]')
    if (Array.isArray(data)) return transmissions.map(({ id }) => id).filter((id) => data.includes(id))
  } catch { /* Storage is optional. */ }
  return []
}

export function recoverTransmission(
  storage: Pick<Storage, 'getItem' | 'setItem'>, ids: readonly string[], event: SignalRecovered,
) {
  if (ids.includes(event.transmission.id)) return ids
  const next = Array.from(new Set([...readTransmissions(storage), ...ids, event.transmission.id]))
  try { storage.setItem(TRANSMISSION_KEY, JSON.stringify(next)) } catch { /* Keep the session record. */ }
  return next
}
