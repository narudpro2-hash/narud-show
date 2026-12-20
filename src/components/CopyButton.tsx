"use client";

import { useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";
import { CheckIcon, CopyIcon } from "./icons";

export function CopyButton({
  text,
  label = "Copiar",
  copiedLabel = "Copiado!",
  className = "btn btn-secondary btn-sm",
  ariaLabel,
}: {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<number | undefined>(undefined);

  async function handleCopy() {
    const ok = await copyText(text);
    setState(ok ? "copied" : "error");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={className}
      aria-label={ariaLabel}
    >
      {state === "copied" ? (
        <CheckIcon className="h-4 w-4" />
      ) : (
        <CopyIcon className="h-4 w-4" />
      )}
      <span aria-live="polite">
        {state === "copied"
          ? copiedLabel
          : state === "error"
            ? "Não foi possível copiar"
            : label}
      </span>
    </button>
  );
}
