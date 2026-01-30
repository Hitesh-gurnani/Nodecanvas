/**
 * Delete both DynamoDB tables (users + nodes). Use for a clean reset.
 * Loads .env.local so credentials/endpoint are used.
 *
 * Usage:
 *   AWS: npx tsx scripts/delete-tables.ts
 *   Local: npx tsx scripts/delete-tables.ts --local
 */

import { config } from 'dotenv';

config({ path: '.env.local' });
config();

import { DynamoDBClient, DeleteTableCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';

const isLocal = process.argv.includes('--local');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  ...(isLocal && {
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000',
    credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
  }),
});

const USERS_TABLE = process.env.DYNAMODB_USERS_TABLE || 'AIMindmapUsers';
const NODES_TABLE = process.env.DYNAMODB_TABLE || 'AIMindmapNodes';

async function deleteIfExists(tableName: string): Promise<void> {
  try {
    await client.send(new DescribeTableCommand({ TableName: tableName }));
    await client.send(new DeleteTableCommand({ TableName: tableName }));
    console.log(`Deleted table "${tableName}".`);
  } catch (err: unknown) {
    const e = err as { name?: string };
    if (e?.name === 'ResourceNotFoundException') {
      console.log(`Table "${tableName}" does not exist (skip).`);
    } else {
      throw err;
    }
  }
}

async function main() {
  console.log(`Mode: ${isLocal ? 'DynamoDB Local' : 'AWS DynamoDB'}\n`);
  await deleteIfExists(USERS_TABLE);
  await deleteIfExists(NODES_TABLE);
  console.log('\nDone. Re-create tables with: npm run db:create && npm run db:create:users');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
