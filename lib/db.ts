import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

let connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set in environment variables.");
}

// Decode and extract the raw PostgreSQL connection URL if DATABASE_URL is a prisma+postgres URL
if (connectionString.startsWith("prisma+postgres://")) {
  try {
    const urlObj = new URL(connectionString);
    const apiKey = urlObj.searchParams.get("api_key");
    if (apiKey) {
      const decoded = Buffer.from(apiKey, 'base64').toString('utf-8');
      const json = JSON.parse(decoded);
      if (json.databaseUrl) {
        connectionString = json.databaseUrl;
      }
    }
  } catch (e) {
    console.warn("Failed to decode prisma+postgres API key, using original connection string:", e);
  }
}

let prismaInstance: PrismaClient;

if (process.env.NODE_ENV === 'production') {
  const pool = new Pool({ 
    connectionString,
    max: 10, 
    idleTimeoutMillis: 100 
  });
  pool.on('error', (err) => {
    console.warn('Production database pool idle client error:', err.message);
  });
  const adapter = new PrismaPg(pool);
  prismaInstance = new PrismaClient({ adapter });
} else {
  if (!globalForPrisma.prisma) {
    const pool = new Pool({ 
      connectionString,
      max: 10, 
      idleTimeoutMillis: 100 
    });
    pool.on('error', (err) => {
      console.warn('Database pool idle client error:', err.message);
    });
    const adapter = new PrismaPg(pool);
    globalForPrisma.prisma = new PrismaClient({ adapter });
  }
  prismaInstance = globalForPrisma.prisma;
}

export const prisma = prismaInstance;
export default prisma;
