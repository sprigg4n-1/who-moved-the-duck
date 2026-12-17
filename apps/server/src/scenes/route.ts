import { PLACE_IDS, type PlaceChoice, type PlaceId } from '@duck/shared'

/**
 * Повертає місце кожного наступного раунду. Випадкові місця йдуть по колу в
 * перемішаному порядку, щоб два раунди поспіль не були в тому самому.
 */
export function createRoute(
  choice: PlaceChoice,
  shuffle: (places: PlaceId[]) => PlaceId[],
): () => PlaceId {
  const places = choice === 'random' ? shuffle([...PLACE_IDS]) : [choice]
  let round = 0
  return () => places[round++ % places.length]
}
