"use client";

import { PromptInput } from "@/components/features/PromptInput";
import { ModelGrid } from "@/components/features/ModelGrid";
import { useChat } from "@/hooks/useChat";
import { DEFAULT_MODELS } from "@/lib/models/config";
import type { ModelId } from "@/types";
import { useState } from "react";

export default function Home() {
  const { isLoading, results, error, sendChat, reset } = useChat();
  const [selectedModels, setSelectedModels] = useState<ModelId[]>(DEFAULT_MODELS);

  const handleSubmit = async (prompt: string, modelIds: ModelId[]) => {
    setSelectedModels(modelIds);
    await sendChat(prompt, modelIds);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-foreground">AgentLab</h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI Agent 可视化实验室 - 多模型并行对比
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* 错误提示 */}
        {error && (
          <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-destructive font-medium">发生错误</p>
            <p className="text-destructive/80 text-sm mt-1">{error}</p>
          </div>
        )}

        {/* Prompt 输入区 */}
        <section className="p-6 rounded-lg border border-border bg-card">
          <h2 className="text-lg font-semibold text-foreground mb-4">Prompt 输入</h2>
          <PromptInput
            onSubmit={handleSubmit}
            isLoading={isLoading}
          />
        </section>

        {/* 模型对比面板 */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">模型对比</h2>
            {results.size > 0 && (
              <button
                onClick={reset}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                清空结果
              </button>
            )}
          </div>

          {results.size > 0 ? (
            <ModelGrid modelIds={selectedModels} results={results} />
          ) : (
            <div className="flex flex-col items-center justify-center h-[400px] border border-dashed border-muted rounded-lg text-muted-foreground">
              <p className="text-lg">输入 Prompt 开始对比</p>
              <p className="text-sm mt-2">支持同时对比最多 4 个模型</p>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <p className="text-xs text-muted-foreground text-center">
            AgentLab - Powered by Next.js, OpenAI, Anthropic, DeepSeek, GLM
          </p>
        </div>
      </footer>
    </div>
  );
}
