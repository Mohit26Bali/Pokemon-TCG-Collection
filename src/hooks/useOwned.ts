import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'

/** Map of cardId -> number owned, live from IndexedDB. Undefined while loading. */
export function useOwned(): Map<string, number> | undefined {
  return useLiveQuery(async () => new Map((await db.collection.toArray()).map((o) => [o.cardId, o.count])), [])
}
