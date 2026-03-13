"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { estimateTokens } from "@/lib/models/config";
import type { ModelId } from "@/types";
import { MODELS } from "@/lib/models/config";
import { cn } from "@/lib/utils";

interface PromptInputProps {
  onSubmit: (prompt: string, modelIds: ModelId[]) => void;
  isLoading?: boolean;
  disabled?: boolean;
}

export function PromptInput({ onSubmit, isLoading = false, disabled = false }: PromptInputProps) {
  const [prompt, setPrompt] = useState("");
  const [selectedModels, setSelectedModels] = useState<ModelId[]>(() => 
    MODELS.map(m => m.id)
  );

  const tokenEstimate = estimateTokens(prompt);

  const toggleModel = useCallback((modelId: ModelId) => {
    setSelectedModels(prev => 
      prev.includes(modelId)
        ? prev.filter(id => id !== modelId)
        : [...prev, modelId]
    );
  }, []);

  const handleSubmit = useCallback(() => {
    if (!prompt.trim() || selectedModels.length === 0 || isLoading) return;
    onSubmit(prompt.trim(), selectedModels);
  }, [prompt, selectedModels, isLoading, onSubmit]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);

  return (
    <div className="space-y-4">
      {/* 多行文本输入 */}
      <div className="relative">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入你的 Prompt... (Ctrl/Cmd + Enter 发送)"
          disabled={disabled || isLoading}
          className={cn(
            "w-full min-h-[120px] p-4 rounded-lg border border-input bg-background",
            "text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-2 focus:ring-ring/50",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "resize-y font-mono text-sm"
          )}
          rows={5}
        />
        {/* Token 预估显示 */}
        <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
          ~{tokenEstimate} tokens
        </div>
      </div>

      {/* 模型选择器 */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">模型选择:</span>
        {MODELS.map((model) => (
          <label
            key={model.id}
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer",
              "border border-input transition-colors",
              selectedModels.includes(model.id)
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-background hover:bg-muted"
            )}
          >
            <input
              type="checkbox"
              checked={selectedModels.includes(model.id)}
              onChange={() => toggleModel(model.id)}
              disabled={disabled || isLoading}
              className="sr-only"
            />
            <span className="text-sm font-medium">{model.name}</span>
          </label>
        ))}
      </div>

      {/* 操作按钮 */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          已选择 {selectedModels.length} 个模型
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setPrompt("")}
            disabled={disabled || isLoading || !prompt}
          >
            清空
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={disabled || isLoading || !prompt.trim() || selectedModels.length === 0}
          >
            {isLoading ? "运行中..." : "运行对比"}
          </Button>
        </div>
      </div>
    </div>
  );
}
