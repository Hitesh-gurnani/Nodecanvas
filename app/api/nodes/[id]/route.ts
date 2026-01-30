import { NextRequest, NextResponse } from "next/server";
import { UpdateCommand, DeleteCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, TABLE_NAME } from "@/app/lib/dynamodb";
import { keys, NodeItem, toNodeData } from "@/app/lib/types";
import { cookies } from "next/headers";
import { verifyToken } from "@/app/lib/auth-utils";

async function getUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

// GET /api/nodes/[id] - Get a single node
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const result = await docClient.send(new GetCommand({
      TableName: TABLE_NAME,
      Key: keys.node(user.email, id)
    }));

    if (!result.Item) {
      return NextResponse.json(
        { error: "Node not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ node: toNodeData(result.Item as NodeItem) });
  } catch (error) {
    console.error("Error fetching node:", error);
    return NextResponse.json(
      { error: "Failed to fetch node" },
      { status: 500 }
    );
  }
}

// PATCH /api/nodes/[id] - Update a node (typically for updating the response)
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();

    // Build update expression dynamically based on provided fields
    const allowedFields = ['query', 'response', 'x', 'y', 'parentId', 'timestamp'];
    const updateParts: string[] = ['#updatedAt = :updatedAt'];
    const names: Record<string, string> = { '#updatedAt': 'updatedAt' };
    const values: Record<string, unknown> = { ':updatedAt': new Date().toISOString() };

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateParts.push(`#${field} = :${field}`);
        names[`#${field}`] = field;
        values[`:${field}`] = body[field];
      }
    }

    const result = await docClient.send(new UpdateCommand({
      TableName: TABLE_NAME,
      Key: keys.node(user.email, id),
      UpdateExpression: `SET ${updateParts.join(', ')}`,
      ExpressionAttributeNames: names,
      ExpressionAttributeValues: values,
      ReturnValues: 'ALL_NEW',
      ConditionExpression: 'attribute_exists(PK)' // Must exist
    }));

    return NextResponse.json({ node: toNodeData(result.Attributes as NodeItem) });
  } catch (error: unknown) {
    console.error("Error updating node:", error);
    
    // Check if it's a condition check failure (node doesn't exist)
    if (error && typeof error === 'object' && 'name' in error && (error as any).name === 'ConditionalCheckFailedException') {
      return NextResponse.json(
        { error: "Node not found" },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to update node" },
      { status: 500 }
    );
  }
}

// DELETE /api/nodes/[id] - Delete a node
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    await docClient.send(new DeleteCommand({
      TableName: TABLE_NAME,
      Key: keys.node(user.email, id)
    }));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting node:", error);
    return NextResponse.json(
      { error: "Failed to delete node" },
      { status: 500 }
    );
  }
}
