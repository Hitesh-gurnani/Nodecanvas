// Database entity types for DynamoDB single-table design

export interface BaseItem {
  PK: string;       // Partition Key
  SK: string;       // Sort Key
  EntityType: string;
  createdAt: string;
  updatedAt: string;
}

// Node stored in DynamoDB
export interface NodeItem extends BaseItem {
  EntityType: 'Node';
  nodeId: string;
  chainId: string;      // ID of the first node in the chain (for grouping)
  query: string;
  response: string;
  x: number;
  y: number;
  parentId?: string;    // undefined for chain heads
  timestamp: string;    // Display timestamp ("Jan 27 10:30")
}

// Frontend node representation
export interface NodeData {
  id: string;
  query: string;
  response: string;
  x: number;
  y: number;
  parentId?: string;
  timestamp: string;
  chainId: string;
  createdAt: string;
}

// Key builders for consistent key structure
export const keys = {
  // All nodes share the same PK for easy querying
  node: (userEmail: string, nodeId: string) => ({
    PK: `USER#${userEmail}`,
    SK: `NODE#${nodeId}`
  }),
  
  // Prefix for querying all nodes
  allNodes: (userEmail: string) => ({
    PK: `USER#${userEmail}`,
    SKPrefix: 'NODE#'
  })
};

// Convert DynamoDB item to frontend NodeData
export function toNodeData(item: NodeItem): NodeData {
  return {
    id: item.nodeId,
    query: item.query,
    response: item.response,
    x: item.x,
    y: item.y,
    parentId: item.parentId,
    timestamp: item.timestamp,
    chainId: item.chainId,
    createdAt: item.createdAt
  };
}

// Convert frontend NodeData to DynamoDB item
export function toNodeItem(node: NodeData, userEmail: string): NodeItem {
  const now = new Date().toISOString();
  return {
    ...keys.node(userEmail, node.id),
    EntityType: 'Node',
    nodeId: node.id,
    chainId: node.chainId,
    query: node.query,
    response: node.response,
    x: node.x,
    y: node.y,
    parentId: node.parentId,
    timestamp: node.timestamp,
    createdAt: node.createdAt || now,
    updatedAt: now
  };
}
