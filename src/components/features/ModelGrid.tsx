"use client";

import { StreamingOutput } from "./StreamingOutput";
import { ThinkingPanel } from "./ThinkingPanel";
import { MODELS } from "@/lib/models/config";
import type { ModelId, ModelResult } from "@/types";
import { cn } from "@/lib/utils";

interface ModelColumnProps {
  modelId: ModelId;
  result: ModelResult;
}

function ModelColumn({ modelId, result }: ModelColumnProps) {
  const model = MODELS.find(m => m.id === modelId);
  
  if (!model) return null;

  return (
    <div className="flex flex-col h-full border border-border rounded-lg overflow-hidden bg-card">
      {/* 模型标题 */}
      <div className="px-4 py-3 bg-muted/50 border-b border-border">
        <h3 className="font-semibold text-foreground">{model.name}</h3>
        <p className="text-xs text-muted-foreground">{model.provider}</p>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 p-4 space-y-4 overflow-auto">
        {/* Thinking 面板 */}
        {model.capabilities.thinking && (
          <ThinkingPanel
            thinking={result.thinking}
            isStreaming={result.status === "streaming" && !result.content && !!result.thinking}
            supported={model.capabilities.thinking}
          />
        )}

        {/* 流式输出 */}
        <StreamingOutput
          content={result.content}
          status={result.status}
          error={result.error}
        />
      </div>

      {/* Token 统计 */}
      {result.stats && result.status === "completed" && (
        <div className="px-4 py-3 bg-muted/30 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>In: {result.stats.inputTokens.toLocaleString()}</span>
              <span>Out: {result.stats.outputTokens.toLocaleString()}</span>
            </div>
            <span className="font-medium text-foreground">
              ${result.stats.cost.toFixed(4)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

interface ModelGridProps {
  modelIds: ModelId[];
  results: Map<ModelId, ModelResult>;
}

export function ModelGrid({ modelIds, results }: ModelGridProps) {
  if (modelIds.length === 0) {
    return (
      <div className="flex items-center justify-center h-[400px] text-muted-foreground border border-dashed border-muted rounded-lg">
        请选择至少一个模型
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid gap-4",
        modelIds.length === 1 && "grid-cols-1",
        modelIds.length === 2 && "grid-cols-1 md:grid-cols-2",
        modelIds.length === 3 && "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
        modelIds.length >= 4 && "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
      )}
    >
      {modelIds.map(modelId => (
        <ModelColumn
          key={modelId}
          modelId={modelId}
          result={results.get(modelId) || {
            modelId,
            status: "pending" as const,
            content: "",
            thinking: "",
            toolCalls: [],
          }}
        />
      ))}
    </div>
  );
}
