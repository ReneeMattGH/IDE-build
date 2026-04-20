import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[80px] w-full rounded-md border border-input bg-[hsl(var(--background))/0.65] px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground transition-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-[hsl(var(--primary))]/55 hover:border-[hsl(var(--primary))]/35 disabled:cursor-not-allowed disabled:opacity-50 shadow-[0_10px_30px_rgba(15,23,42,0.18)]",
        className,
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
