const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const suits = [
  { name: 'clubs', symbol: '♣', red: false },
  { name: 'diamonds', symbol: '♦', red: true },
  { name: 'hearts', symbol: '♥', red: true },
  { name: 'spades', symbol: '♠', red: false },
]
const faces: Record<string, string> = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }

export const standardDeck = suits.flatMap((suit) => ranks.map((rank) => ({
  rank, suit, name: `${faces[rank] ?? rank} of ${suit.name}`,
})))

export function shuffleDeck(random = Math.random) {
  const deck = [...standardDeck]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const card = deck[i]
    deck[i] = deck[j]
    deck[j] = card
  }
  return deck
}

export function factorial(n: bigint) {
  if (n < 0n) throw new RangeError('Factorial requires a nonnegative integer')
  let result = 1n
  for (let i = 2n; i <= n; i++) result *= i
  return result
}
