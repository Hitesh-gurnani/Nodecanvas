/**
 * Script to create the DynamoDB table for AI Mindmap
 *
 * Usage:
 *   For AWS DynamoDB: npx tsx scripts/create-dynamodb-table.ts
 *   For DynamoDB Local: npx tsx scripts/create-dynamodb-table.ts --local
 *
 * Loads .env.local (and .env) so AWS_ACCESS_KEY_ID etc. are available when run from the project root.
 */

import { config } from 'dotenv';

config({ path: '.env.local' });
config();

import { DynamoDBClient, CreateTableCommand, DescribeTableCommand } from '@aws-sdk/client-dynamodb';

const isLocal = process.argv.includes('--local');

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  ...(isLocal && {
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:8000',
    credentials: { accessKeyId: 'local', secretAccessKey: 'local' }
  })
});

const TABLE_NAME = process.env.DYNAMODB_TABLE || 'AIMindmapNodes';

async function createTable() {
  console.log(`Creating table "${TABLE_NAME}"...`);
  console.log(`Mode: ${isLocal ? 'DynamoDB Local' : 'AWS DynamoDB'}`);
  
  try {
    // Check if table already exists
    try {
      await client.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
      console.log(`Table "${TABLE_NAME}" already exists.`);
      return;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'name' in error && error.name !== 'ResourceNotFoundException') {
        throw error;
      }
    }

    // Create the table
    await client.send(new CreateTableCommand({
      TableName: TABLE_NAME,
      AttributeDefinitions: [
        { AttributeName: 'PK', AttributeType: 'S' },
        { AttributeName: 'SK', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'PK', KeyType: 'HASH' },
        { AttributeName: 'SK', KeyType: 'RANGE' },
      ],
      BillingMode: 'PAY_PER_REQUEST', // On-demand capacity (scales automatically)
    }));

    console.log(`Table "${TABLE_NAME}" created successfully!`);
    console.log('\nTable Schema:');
    console.log('  Partition Key (PK): String - Always "MINDMAP" for this app');
    console.log('  Sort Key (SK): String - "NODE#<nodeId>"');
    console.log('\nNext steps:');
    console.log('  1. Copy .env.example to .env.local');
    console.log('  2. Fill in your AWS credentials and region');
    console.log('  3. Run the app with: npm run dev');

  } catch (error) {
    console.error('Error creating table:', error);
    process.exit(1);
  }
}

createTable();
