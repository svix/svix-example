import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info, Play } from "lucide-react";
import { getSvixPlayViewUrl, isSvixPlayUrl } from "./play";
import { inlineLinkClass } from "./ui";

export function SvixPlayHelper({ onUsePlay }: { onUsePlay: () => void }) {
  return (
    <p className="text-sm text-muted-foreground">
      <button type="button" className={inlineLinkClass} onClick={onUsePlay}>
        Use Svix Play
      </button>{" "}
      for a test URL that records incoming webhooks.
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="ml-1 inline-flex align-text-bottom text-muted-foreground"
            aria-label="About Svix Play"
          >
            <Info className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>
          Svix Play gives you a unique URL. Requests sent to it show up in the inbox.
        </TooltipContent>
      </Tooltip>
    </p>
  );
}

export function SvixPlayViewLink({ url }: { url: string }) {
  const viewUrl = isSvixPlayUrl(url) ? getSvixPlayViewUrl(url) : null;
  if (!viewUrl) {
    return null;
  }

  return (
    <Button variant="outline" size="sm" asChild>
      <a href={viewUrl} target="_blank" rel="noopener noreferrer">
        <Play />
        View in Svix Play
      </a>
    </Button>
  );
}
