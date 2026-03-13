"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface ThinkingPanelProps {
  thinking: string;
  isStreaming?: boolean;
  defaultExpanded?: boolean;
  supported?: boolean;
}

export function ThinkingPanel({
  thinking,
  isStreaming = false,
  defaultExpanded = false,
  supported = true,
}: ThinkingPanelProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggleExpanded = useCallback(() => {
    setIsExpanded(prev => !prev);
  }, []);

  if (!supported) {
    return (
      <div className="px-3 py-2 text-sm text-muted-foreground italic border border-dashed border-muted rounded-md">
        该模型不支持 Thinking
      </div>
    );
  }

  if (!thinking && !isStreaming) {
    return null;
  }

  return (
    <div className="border border-border rounded-md overflow-hidden">
      {/* 折叠头部 */}
      <button
        onClick={toggleExpanded}
        className={cn(
          "w-full flex items-center justify-between px-3 py-2",
          "bg-muted/50 hover:bg-muted transition-colors",
          "text-sm font-medium text-muted-foreground"
        )}
      >
        <span className="flex items-center gap-2">
          <span className="text-base">💭</span>
          Thinking
          {isStreaming && (
            <span className="inline-flex items-center gap-1">
              <span className="animate-pulse">●</span>
              <span className="text-xs">生成中...</span>
            </span>
          )}
        </span>
        <span className="text-lg transition-transform" style={{ transform: isExpanded ? "rotate(180deg)" : "" }}>
          ▼
        </span>
      </button>

      {/* 折叠内容 */}
      {isExpanded && (
        <div className="px-3 py-3 bg-muted/30 border-t border-border">
          <div className="text-sm text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
            {thinking}
            {isStreaming && (
              <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
