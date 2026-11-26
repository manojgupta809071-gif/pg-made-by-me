import { Db, MongoClient } from 'mongodb'

const uri = process.env.DATABASE_URL || process.env.MONGODB_URI || ''
const options = {}

let client: MongoClient | null = null
let clientPromise: Promise<MongoClient> | null = null

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined
}

export function isMongoUri(url: string | undefined): boolean {
  if (!url) return false
  return url.startsWith('mongodb://') || url.startsWith('mongodb+srv://')
}

if (isMongoUri(uri)) {
  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri, options)
      global._mongoClientPromise = client.connect()
    }
    clientPromise = global._mongoClientPromise
  } else {
    client = new MongoClient(uri, options)
    clientPromise = client.connect()
  }
}

export async function getMongoDb(dbName = 'pghelp'): Promise<Db | null> {
  if (!clientPromise) {
    if (!isMongoUri(uri)) {
      return null
    }
    client = new MongoClient(uri, options)
    clientPromise = client.connect()
  }
  const connectedClient = await clientPromise
  return connectedClient.db(dbName)
}

export default clientPromise
