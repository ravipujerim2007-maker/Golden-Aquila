import type { Shelter } from '../types'

export interface EmergencyContact {
  id: string
  name: string
  phone: string
  type: 'police' | 'fire' | 'ambulance' | 'disaster'
}

export interface CachedShelterDirectory {
  shelters: Shelter[]
  synchronizedAt: string
}

const databaseName = 'disaster-relief-offline'
const databaseVersion = 1
const shelterStore = 'shelter-directory'
const contactStore = 'emergency-contacts'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available'))
      return
    }

    const request = indexedDB.open(databaseName, databaseVersion)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(shelterStore)) {
        database.createObjectStore(shelterStore)
      }
      if (!database.objectStoreNames.contains(contactStore)) {
        database.createObjectStore(contactStore)
      }
    }
    request.onerror = () => reject(request.error ?? new Error('Cannot open offline database'))
    request.onsuccess = () => resolve(request.result)
  })
}

async function readValue<T>(storeName: string, key: string): Promise<T | null> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly')
    const request = transaction.objectStore(storeName).get(key)
    request.onerror = () => reject(request.error ?? new Error('Cannot read offline data'))
    request.onsuccess = () => resolve((request.result as T | undefined) ?? null)
    transaction.oncomplete = () => database.close()
  })
}

async function writeValue(storeName: string, key: string, value: unknown): Promise<void> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite')
    transaction.objectStore(storeName).put(value, key)
    transaction.onerror = () => reject(transaction.error ?? new Error('Cannot write offline data'))
    transaction.oncomplete = () => {
      database.close()
      resolve()
    }
  })
}

export async function cacheShelterDirectory(shelters: Shelter[]): Promise<string> {
  const synchronizedAt = new Date().toISOString()
  await writeValue(shelterStore, 'latest', {
    shelters,
    synchronizedAt,
  } satisfies CachedShelterDirectory)
  window.dispatchEvent(
    new CustomEvent<CachedShelterDirectory>('shelter-directory-cached', {
      detail: { shelters, synchronizedAt },
    }),
  )
  return synchronizedAt
}

export async function readCachedShelterDirectory(): Promise<CachedShelterDirectory | null> {
  return readValue<CachedShelterDirectory>(shelterStore, 'latest')
}

export async function cacheEmergencyContacts(contacts: EmergencyContact[]): Promise<void> {
  await writeValue(contactStore, 'latest', contacts)
}

export async function readEmergencyContacts(): Promise<EmergencyContact[]> {
  return (
    (await readValue<EmergencyContact[]>(contactStore, 'latest')) ?? [
      { id: 'police', name: 'Police', phone: '100', type: 'police' },
      { id: 'fire', name: 'Fire Service', phone: '101', type: 'fire' },
      { id: 'ambulance', name: 'Ambulance', phone: '108', type: 'ambulance' },
    ]
  )
}
