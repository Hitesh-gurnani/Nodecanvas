import { NextRequest, NextResponse } from "next/server";
import { QueryCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { docClient, TABLE_NAME } from "@/app/lib/dynamodb";
import { NodeItem, NodeData, toNodeData, toNodeItem, keys } from "@/app/lib/types";
import { cookies } from "next/headers";
import { verifyToken } from "@/app/lib/auth-utils";

async function getUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth_token')?.value;
  if (!token) return null;
  return verifyToken(token);
}

// GET /api/nodes - Fetch all nodes
export async function GET() {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { PK, SKPrefix } = keys.allNodes(user.email);

    const result = await docClient.send(new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': PK,
        ':sk': SKPrefix
      }
    }));

    const nodes: NodeData[] = (result.Items as NodeItem[] || []).map(toNodeData);
    
    // Sort by createdAt to maintain order
    nodes.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    return NextResponse.json({ nodes });
  } catch (error) {
    console.error("Error fetching nodes:", error);
    return NextResponse.json(
      { error: "Failed to fetch nodes" },
      { status: 500 }
    );
  }
}

// POST /api/nodes - Create a new node
export async function POST(request: NextRequest) {
  try {
    const user = await getUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, query, response, x, y, parentId, timestamp, chainId, createdAt } = body;

    if (!id || !query || x === undefined || y === undefined) {
      return NextResponse.json(
        { error: "Missing required fields: id, query, x, y" },
        { status: 400 }
      );
    }

    const nodeData: NodeData = {
      id,
      query,
      response: response || "Loading...",
      x,
      y,
      parentId,
      timestamp: timestamp || new Date().toLocaleString(),
      chainId: chainId || id, // If no chainId, this is a new chain (use node's own id)
      createdAt: createdAt || new Date().toISOString()
    };

    const item = toNodeItem(nodeData, user.email);

    await docClient.send(new PutCommand({
      TableName: TABLE_NAME,
      Item: item
    }));

    return NextResponse.json({ node: nodeData });
  } catch (error) {
    console.error("Error creating node:", error);
    return NextResponse.json(
      { error: "Failed to create node" },
      { status: 500 }
    );
  }
}
