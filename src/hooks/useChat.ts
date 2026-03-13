"use client";

import { create } from "zustand";
import type { ModelId, ModelResult, SSEMessage } from "@/types";

interface ChatState {
  // 状态
  isLoading: boolean;
  results: Map<ModelId, ModelResult>;
  error: string | null;

  // Actions
  startChat: (modelIds: ModelId[]) => void;
  updateFromSSE: (message: SSEMessage) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  isLoading: false,
  results: new Map(),
  error: null,

  startChat: (modelIds) => {
    const newResults = new Map<ModelId, ModelResult>();
    modelIds.forEach((id) => {
      newResults.set(id, {
        modelId: id,
        status: "pending",
        content: "",
        thinking: "",
        toolCalls: [],
      });
    });
    set({
      isLoading: true,
      results: newResults,
      error: null,
    });
  },

  updateFromSSE: (message) => {
    const { results } = get();
    const currentResult = results.get(message.modelId);

    if (!currentResult) return;

    const updatedResult = { ...currentResult };

    switch (message.type) {
      case "thinking":
        updatedResult.thinking += message.content || "";
        updatedResult.status = "streaming";
        break;

      case "content":
        updatedResult.content += message.content || "";
        updatedResult.status = "streaming";
        break;

      case "tool_call":
        if (message.toolCall) {
          updatedResult.toolCalls = [
            ...updatedResult.toolCalls,
            {
              id: message.toolCall.id,
              name: message.toolCall.name,
              args: message.toolCall.args,
              result: message.toolCall.result,
            },
          ];
        }
        break;

      case "error":
        updatedResult.status = "error";
        updatedResult.error = message.error;
        break;

      case "done":
        updatedResult.status = "completed";
        if (message.stats) {
          updatedResult.stats = message.stats;
        }
        break;
    }

    const newResults = new Map(results);
    newResults.set(message.modelId, updatedResult);

    // 检查是否所有模型都完成
    let allDone = true;
    newResults.forEach((result) => {
      if (result.status !== "completed" && result.status !== "error") {
        allDone = false;
      }
    });

    set({
      results: newResults,
      isLoading: !allDone,
    });
  },

  setError: (error) => {
    set({ error, isLoading: false });
  },

  reset: () => {
    set({
      isLoading: false,
      results: new Map(),
      error: null,
    });
  },
}));

// Hook for SSE connection
export function useChat() {
  const { isLoading, results, error, startChat, updateFromSSE, setError, reset } = useChatStore();

  const sendChat = async (prompt: string, modelIds: ModelId[]) => {
    if (!prompt.trim() || modelIds.length === 0) return;

    startChat(modelIds);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          modelIds,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        setError(errorData.error || `HTTP ${response.status}`);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setError("No response body");
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6)) as SSEMessage;
              updateFromSSE(data);
            } catch {
              // Ignore parse errors for incomplete JSON
            }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    }
  };

  return {
    isLoading,
    results,
    error,
    sendChat,
    reset,
  };
}
