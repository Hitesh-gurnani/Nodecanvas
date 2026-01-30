"use client";

import { useState, FormEvent, useEffect } from "react";
import { useTheme } from "../contexts/ThemeContext";

interface QueryBarProps {
  onSubmit: (query: string) => void;
  isLoading?: boolean;
}

export default function QueryBar({ onSubmit, isLoading }: QueryBarProps) {
  const { theme } = useTheme();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const styleId = "query-bar-placeholder-style";
    let styleElement = document.getElementById(styleId) as HTMLStyleElement;

    if (!styleElement) {
      styleElement = document.createElement("style");
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }

    styleElement.textContent = `
      .query-input::placeholder {
        color: #6b7280 !important;
      }
    `;
  }, [theme]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSubmit(query.trim());
      setQuery("");
    }
  };

  const bgColor = theme === "dark" ? "#1a1a1a" : "#ffffff";
  const borderColor = theme === "dark" ? "#ffffff" : "#000000";
  const textColor = theme === "dark" ? "#ffffff" : "#000000";
  const buttonBg = theme === "dark" ? "#ffffff" : "#000000";
  const buttonText = theme === "dark" ? "#000000" : "#ffffff";
  const buttonHover = theme === "dark" ? "#e5e5e5" : "#1f1f1f";

  return (
    <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-2 rounded-lg shadow-sm px-4 py-3 min-w-[400px] max-w-[600px]"
        style={{
          backgroundColor: bgColor,
          borderColor: borderColor,
        }}
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask anything..."
          disabled={isLoading}
          className="query-input flex-1 bg-transparent border-none outline-none text-sm"
          style={{
            color: textColor,
          }}
        />
        <button
          type="submit"
          disabled={isLoading || !query.trim()}
          className="px-4 py-1.5 rounded-md text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          style={{
            backgroundColor: buttonBg,
            color: buttonText,
          }}
          onMouseEnter={(e) => {
            if (!isLoading && query.trim()) {
              e.currentTarget.style.backgroundColor = buttonHover;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = buttonBg;
          }}
        >
          {isLoading ? "..." : "Ask"}
        </button>
      </form>
    </div>
  );
}
