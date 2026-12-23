import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Copy } from "lucide-react";
import { copyText } from "./utils";

export function JsonBlock({ value, className }: { value: unknown; className?: string }) {
  const text = JSON.stringify(value, null, 2);

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 size-7 text-muted-foreground hover:text-foreground"
        aria-label="Copy JSON"
        onClick={() => copyText(text)}
      >
        <Copy className="size-3.5" />
      </Button>
      <pre
        className={cn(
          "max-h-96 overflow-auto rounded-lg border bg-muted/30 p-4 pr-12 font-mono text-xs leading-relaxed text-foreground/90",
          className
        )}
      >
        {text}
      </pre>
    </div>
  );
}
