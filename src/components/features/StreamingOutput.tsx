"use client";

interface StreamingOutputProps {
  content: string;
  status: "pending" | "streaming" | "completed" | "error";
  error?: string;
}

export function StreamingOutput({ content, status, error }: StreamingOutputProps) {
  return (
    <div className="relative min-h-[200px]">
      {/* 状态指示 */}
      <div className="absolute top-0 right-0 flex items-center gap-1.5 text-xs">
        {status === "pending" && (
          <span className="flex items-center gap-1 text-muted-foreground">
            <span className="w-2 h-2 rounded-full bg-muted-foreground/50" />
            等待中
          </span>
        )}
        {status === "streaming" && (
          <span className="flex items-center gap-1 text-primary">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            生成中
          </span>
        )}
        {status === "completed" && (
          <span className="flex items-center gap-1 text-green-600">
            <span className="w-2 h-2 rounded-full bg-green-600" />
            完成
          </span>
        )}
        {status === "error" && (
          <span className="flex items-center gap-1 text-destructive">
            <span className="w-2 h-2 rounded-full bg-destructive" />
            错误
          </span>
        )}
      </div>

      {/* 内容区域 */}
      <div className="pt-6">
        {status === "pending" && (
          <div className="flex items-center justify-center h-[150px] text-muted-foreground">
            <span className="animate-pulse">等待响应...</span>
          </div>
        )}

        {status === "error" && error && (
          <div className="p-4 rounded-md bg-destructive/10 text-destructive text-sm">
            <p className="font-medium">发生错误</p>
            <p className="mt-1 text-destructive/80">{error}</p>
          </div>
        )}

        {(status === "streaming" || status === "completed") && (
          <div className="text-sm leading-relaxed whitespace-pre-wrap font-mono">
            {content}
            {status === "streaming" && (
              <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
            )}
          </div>
        )}

        {status === "completed" && !content && !error && (
          <div className="text-muted-foreground text-sm italic">
            模型未返回内容
          </div>
        )}
      </div>
    </div>
  );
}
