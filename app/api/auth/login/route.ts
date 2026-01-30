import { NextResponse } from 'next/server';
import { docClient, USERS_TABLE_NAME } from '@/app/lib/dynamodb';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { comparePassword, signToken } from '@/app/lib/auth-utils';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Missing email or password' }, { status: 400 });
    }

    // Get user
    const getUser = new GetCommand({
      TableName: USERS_TABLE_NAME,
      Key: { email },
    });
    const userResult = await docClient.send(getUser);
    const user = userResult.Item;

    if (!user || !(await comparePassword(password, user.password))) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    // Create session
    const token = signToken({ email });
    const cookieStore = await cookies();
    cookieStore.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 1 week
      path: '/',
    });

    return NextResponse.json({ success: true, user: { email: user.email } });
  } catch (error: unknown) {
    console.error('Login error:', error);
    const err = error as { name?: string };
    if (err?.name === 'ResourceNotFoundException') {
      return NextResponse.json(
        { error: 'Users table not set up. Run: npx tsx scripts/create-users-table.ts (or add --local for DynamoDB Local)' },
        { status: 503 }
      );
    }
    if (err?.name === 'ValidationException') {
      return NextResponse.json(
        {
          error:
            'Wrong table for users. Ensure DYNAMODB_USERS_TABLE is not set to the nodes table. ' +
            'Use a separate table with partition key "email" (run: npx tsx scripts/create-users-table.ts).',
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
