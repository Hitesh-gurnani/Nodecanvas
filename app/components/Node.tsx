"use client";

import ReactMarkdown from "react-markdown";
import { useTheme } from "../contexts/ThemeContext";

interface NodeProps {
  id: string;
  query: string;
  response: string;
  x: number;
  y: number;
  isSelected?: boolean;
}

export default function Node({ id, query, response, x, y, isSelected }: NodeProps) {
  const { theme } = useTheme();
  const truncateQuery = (text: string, maxWords: number = 20): string => {
    const words = text.trim().split(/\s+/);
    if (words.length <= maxWords) return text;
    return words.slice(0, maxWords).join(" ") + "...";
  };

  const truncatedQuery = truncateQuery(query);
  const bgColor = theme === "dark" ? "#1a1a1a" : "#ffffff";
  const borderColor = theme === "dark" ? "#ffffff" : "#000000";
  const textColor = theme === "dark" ? "#ffffff" : "#000000";
  const selectedBorderColor = theme === "dark" ? "#60a5fa" : "#2563eb";
  const codeBg = theme === "dark" ? "#2a2a2a" : "#f3f4f6";
  const codeBorder = theme === "dark" ? "#404040" : "#d1d5db";

  return (
    <div
      className={`absolute border-2 rounded-lg shadow-sm overflow-hidden transition-all duration-200 ${isSelected ? "shadow-xl scale-[1.02] z-10" : "z-0"
        }`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        width: "400px",
        height: "300px",
        transform: "translate(-50%, -50%)",
        backgroundColor: bgColor,
        borderColor: isSelected ? selectedBorderColor : borderColor,
      }}
    >
      <div
        className="absolute right-0 top-6 translate-x-1/2 w-4 h-4 rotate-45 z-20"
        style={{
          backgroundColor: bgColor,
          borderTop: `2px solid ${borderColor}`,
          borderRight: `2px solid ${borderColor}`,
        }}
      ></div>
      <div
        className="px-4 py-3 border-b-2"
        style={{
          height: "auto",
          minHeight: "20%",
          borderBottomColor: borderColor,
          backgroundColor: bgColor,
        }}
      >
        <p
          className="text-sm font-bold line-clamp-3"
          style={{ color: textColor }}
        >
          {truncatedQuery}
        </p>
      </div>

      <div
        className="px-4 py-3 overflow-y-auto"
        style={{
          height: "calc(100% - 20%)",
          backgroundColor: bgColor,
        }}
      >
        <div className="prose prose-sm max-w-none">
          <ReactMarkdown
            components={{
              p: ({ children }) => (
                <p
                  className="text-sm mb-2"
                  style={{ color: textColor }}
                >
                  {children}
                </p>
              ),
              strong: ({ children }) => (
                <strong
                  className="font-bold"
                  style={{ color: textColor }}
                >
                  {children}
                </strong>
              ),
              code: ({ children, className }) => {
                const isInline = !className;
                return isInline ? (
                  <code
                    className="px-1 py-0.5 rounded text-xs font-mono border"
                    style={{
                      backgroundColor: codeBg,
                      color: textColor,
                      borderColor: codeBorder,
                    }}
                  >
                    {children}
                  </code>
                ) : (
                  <code
                    className="block px-2 py-1.5 rounded text-xs font-mono overflow-x-auto mb-2 border"
                    style={{
                      backgroundColor: codeBg,
                      color: textColor,
                      borderColor: codeBorder,
                    }}
                  >
                    {children}
                  </code>
                );
              },
              ul: ({ children }) => (
                <ul
                  className="list-disc pl-4 mb-2"
                  style={{ color: textColor }}
                >
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol
                  className="list-decimal pl-4 mb-2"
                  style={{ color: textColor }}
                >
                  {children}
                </ol>
              ),
              li: ({ children }) => (
                <li
                  className="mb-1"
                  style={{ color: textColor }}
                >
                  {children}
                </li>
              ),
            }}
          >
            {response}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
