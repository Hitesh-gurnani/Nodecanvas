/**
 * Loads .env.local (and .env) so AWS credentials are available when run from the project root.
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

const TABLE_NAME = process.env.DYNAMODB_USERS_TABLE || 'AIMindmapUsers';

async function createTable() {
  console.log(`Creating table "${TABLE_NAME}"...`);
  console.log(`Mode: ${isLocal ? 'DynamoDB Local' : 'AWS DynamoDB'}`);
  
  try {
    try {
      await client.send(new DescribeTableCommand({ TableName: TABLE_NAME }));
      console.log(`Table "${TABLE_NAME}" already exists.`);
      return;
    } catch (error: unknown) {
      if (error && typeof error === 'object' && 'name' in error && (error as any).name !== 'ResourceNotFoundException') {
        throw error;
      }
    }

    // Create the table
    await client.send(new CreateTableCommand({
      TableName: TABLE_NAME,
      AttributeDefinitions: [
        { AttributeName: 'email', AttributeType: 'S' },
      ],
      KeySchema: [
        { AttributeName: 'email', KeyType: 'HASH' },
      ],
      BillingMode: 'PAY_PER_REQUEST',
    }));

    console.log(`Table "${TABLE_NAME}" created successfully!`);
    console.log('\nTable Schema:');
    console.log('  Partition Key (PK): String - "email"');
    
  } catch (error) {
    console.error('Error creating table:', error);
    process.exit(1);
  }
}

createTable();
