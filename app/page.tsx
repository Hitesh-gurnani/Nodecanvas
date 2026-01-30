"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Canvas from "./components/Canvas";
import Node from "./components/Node";
import QueryBar from "./components/QueryBar";
import ThemeToggle from "./components/ThemeToggle";
import { useTheme } from "./contexts/ThemeContext";
import { v4 as uuidv4 } from "uuid";
import { NodeData } from "./lib/types";

const NODE_WIDTH = 400;
const NODE_HEIGHT = 300;
const GAP_X = 100;
const GAP_Y = 150;
const START_X = 400; // Leave space for timeline
const START_Y = 200; // Start a bit lower
const TIMELINE_X = 100;

export default function Home() {
  const { theme } = useTheme();
  const router = useRouter();
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  // Virtualization state
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  // Update viewport on resize
  useEffect(() => {
    // Initial size
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Fetch all nodes from database on initial load
  const fetchNodes = useCallback(async () => {
    try {
      const response = await fetch("/api/nodes");
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        throw new Error("Failed to fetch nodes");
      }
      const data = await response.json();
      setNodes(data.nodes || []);
    } catch (error) {
      console.error("Error loading nodes:", error);
    } finally {
      setIsInitialLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchNodes();
  }, [fetchNodes]);

  // Create a new node in the database
  const createNodeInDB = async (nodeData: NodeData): Promise<NodeData | null> => {
    try {
      const response = await fetch("/api/nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nodeData),
      });
      if (!response.ok) {
        throw new Error("Failed to create node");
      }
      const data = await response.json();
      return data.node;
    } catch (error) {
      console.error("Error creating node:", error);
      return null;
    }
  };

  // Update a node in the database
  const updateNodeInDB = async (nodeId: string, updates: Partial<NodeData>): Promise<void> => {
    try {
      const response = await fetch(`/api/nodes/${nodeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) {
        throw new Error("Failed to update node");
      }
    } catch (error) {
      console.error("Error updating node:", error);
    }
  };

  // Format timestamp for display
  const formatTimestamp = (): string => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateString = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dateString} ${timeString}`;
  };

  const handleQuerySubmit = async (query: string) => {
    setIsLoading(true);

    let newX = START_X;
    let newY = START_Y;
    let parentId: string | undefined = undefined;
    let chainId: string;

    // Generate unique ID
    const nodeId = uuidv4();
    const now = new Date().toISOString();
    const displayTimestamp = formatTimestamp();

    if (selectedNodeId) {
      const parentNode = nodes.find((n) => n.id === selectedNodeId);
      if (parentNode) {
        newX = parentNode.x + NODE_WIDTH + GAP_X;
        newY = parentNode.y;
        parentId = selectedNodeId;
        chainId = parentNode.chainId; // Continue the same chain
      } else {
        // Fallback if parent not found, treat as new chain
        const maxY = nodes.length > 0 ? Math.max(...nodes.map((n) => n.y)) : START_Y - GAP_Y - NODE_HEIGHT;
        newY = maxY + NODE_HEIGHT + GAP_Y;
        chainId = nodeId; // New chain
      }
    } else {
      // New chain - position below existing nodes
      const maxY = nodes.length > 0 ? Math.max(...nodes.map((n) => n.y)) : START_Y - GAP_Y - NODE_HEIGHT;
      newY = maxY + NODE_HEIGHT + GAP_Y;
      chainId = nodeId; // New chain (chainId = own id)
    }

    const newNode: NodeData = {
      id: nodeId,
      query,
      response: "Loading...",
      x: newX,
      y: newY,
      parentId,
      timestamp: displayTimestamp,
      chainId,
      createdAt: now,
    };

    // Optimistically add to local state
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(nodeId);

    // Persist to database
    await createNodeInDB(newNode);

    // Fetch AI response
    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();
      const aiResponse = data.response || "No response received";

      // Update local state
      setNodes((prev) =>
        prev.map((node) =>
          node.id === nodeId
            ? { ...node, response: aiResponse }
            : node
        )
      );

      // Update in database
      await updateNodeInDB(nodeId, { response: aiResponse });
    } catch (error) {
      console.error("Error fetching Gemini response:", error);
      const errorResponse = "Error: Failed to get response";

      setNodes((prev) =>
        prev.map((node) =>
          node.id === nodeId
            ? { ...node, response: errorResponse }
            : node
        )
      );

      await updateNodeInDB(nodeId, { response: errorResponse });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNodeClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSelectedNodeId(id);
  };

  const handleCanvasClick = () => {
    setSelectedNodeId(null);
  };

  const gridColor = theme === "dark" ? "#1f1f1f" : "#e5e7eb";
  const bgColor = theme === "dark" ? "#000000" : "#ffffff";
  const timelineColor = theme === "dark" ? "#4a4a4a" : "#9ca3af";
  const edgeColor = theme === "dark" ? "#ffffff" : "#000000";
  const dotColor = theme === "dark" ? "#ffffff" : "#000000";
  const timestampColor = theme === "dark" ? "#9ca3af" : "#4b5563";

  // Virtualization: Filter nodes based on viewport
  const BUFFER = 600; // Increased buffer for smoother scrolling
  const visibleNodes = nodes.filter((node) => {
    const screenX = node.x + offset.x;
    const screenY = node.y + offset.y;

    return (
      screenX + NODE_WIDTH > -BUFFER &&
      screenX < viewport.width + BUFFER &&
      screenY + NODE_HEIGHT > -BUFFER &&
      screenY < viewport.height + BUFFER
    );
  });

  if (isInitialLoading) {
    return (
      <div
        className="relative w-screen h-screen overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: bgColor }}
      >
        <div className="text-center">
          <div
            className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4"
            style={{ borderColor: theme === "dark" ? "#fff" : "#000" }}
          />
          <p style={{ color: theme === "dark" ? "#9ca3af" : "#4b5563" }}>
            Loading your mindmap...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-screen h-screen overflow-hidden"
      style={{
        backgroundColor: bgColor,
        backgroundImage: `linear-gradient(${gridColor} 1px, transparent 1px), linear-gradient(90deg, ${gridColor} 1px, transparent 1px)`,
        backgroundSize: '20px 20px'
      }}
    >
      <ThemeToggle />
      <Canvas onClick={handleCanvasClick} offset={offset} onOffsetChange={setOffset}>
        <div ref={canvasContainerRef} className="absolute inset-0">
          <div
            className="absolute top-0 bottom-0 w-0.5 h-[10000px]"
            style={{
              left: `${TIMELINE_X}px`,
              zIndex: 0,
              backgroundColor: timelineColor
            }}
          />
          <svg className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ width: '10000px', height: '10000px', zIndex: 0 }}>
            {nodes.map((node) => {
              if (!node.parentId) return null;
              const parent = nodes.find((n) => n.id === node.parentId);
              if (!parent) return null;
              return (
                <line
                  key={`edge-${node.id}`}
                  x1={parent.x + NODE_WIDTH / 2}
                  y1={parent.y}
                  x2={node.x - NODE_WIDTH / 2}
                  y2={node.y}
                  stroke={edgeColor}
                  strokeWidth="2"
                />
              );
            })}
          </svg>

          {visibleNodes.map((node) => (
            <div key={node.id} onClick={(e) => handleNodeClick(e, node.id)}>
              {!node.parentId && (
                <div
                  className="absolute rounded-full"
                  style={{
                    left: `${TIMELINE_X}px`,
                    top: `${node.y}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 1,
                    width: '12px',
                    height: '12px',
                    backgroundColor: dotColor
                  }}
                >
                  <div
                    className="absolute left-6 top-1/2 -translate-y-1/2 whitespace-nowrap text-xs font-bold font-mono"
                    style={{ color: timestampColor }}
                  >
                    {node.timestamp}
                  </div>
                </div>
              )}

              <Node
                id={node.id}
                query={node.query}
                response={node.response}
                x={node.x}
                y={node.y}
                isSelected={selectedNodeId === node.id}
              />
            </div>
          ))}
        </div>
      </Canvas>
      <QueryBar onSubmit={handleQuerySubmit} isLoading={isLoading} />
    </div>
  );
}
