"use client";

import { useRef, useState, ReactNode } from "react";
import { useTheme } from "../contexts/ThemeContext";

interface CanvasProps {
  children: ReactNode;
  onClick?: () => void;
  offset: { x: number; y: number };
  onOffsetChange: (offset: { x: number; y: number }) => void;
}

export default function Canvas({ children, onClick, offset, onOffsetChange }: CanvasProps) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isDragging, setIsDragging] = useState(false); // To distinguish click from drag

  // Handle mouse down for panning
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      // Left mouse button
      setIsPanning(true);
      setIsDragging(false);
      setPanStart({
        x: e.clientX - offset.x,
        y: e.clientY - offset.y,
      });
    }
  };

  // Handle mouse move for panning
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setIsDragging(true);
      onOffsetChange({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y,
      });
    }
  };

  // Handle mouse up
  const handleMouseUp = () => {
    setIsPanning(false);
    if (!isDragging && onClick) {
      onClick();
    }
    setIsDragging(false);
  };

  // Handle mouse leave
  const handleMouseLeave = () => {
    setIsPanning(false);
  };

  // Handle wheel for scrolling/zooming
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    // Pan with shift+wheel, otherwise scroll vertically
    if (e.shiftKey) {
      onOffsetChange({
        x: offset.x - e.deltaY,
        y: offset.y,
      });
    } else {
      onOffsetChange({
        x: offset.x - e.deltaX,
        y: offset.y - e.deltaY,
      });
    }
  };

  return (
    <div
      ref={canvasRef}
      className={`absolute inset-0 overflow-hidden cursor-grab active:cursor-grabbing ${theme === "dark" ? "bg-black" : "bg-transparent"
        }`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
      onWheel={handleWheel}
      style={{
        userSelect: "none",
      }}
    >
      <div
        className="relative w-full h-full"
        style={{
          transform: `translate(${offset.x}px, ${offset.y}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
