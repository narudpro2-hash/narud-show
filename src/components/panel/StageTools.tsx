"use client";

import { useState } from "react";
import { MicIcon, ScrollIcon } from "@/components/icons";
import { Teleprompter, type StageSong } from "./Teleprompter";
import { Tuner } from "./Tuner";

type Tool = "teleprompter" | "tuner";

export function StageTools({
  songs,
  initialSongId,
  initialTool = "teleprompter",
}: {
  songs: StageSong[];
  initialSongId?: string;
  initialTool?: Tool;
}) {
  const [tool, setTool] = useState<Tool>(initialTool);

  const tabs: { id: Tool; label: string; icon: typeof ScrollIcon }[] = [
    { id: "teleprompter", label: "Teleprompter", icon: ScrollIcon },
    { id: "tuner", label: "Afinador", icon: MicIcon },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Ferramentas de palco
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-400">
          Teleprompter com as letras e cifras do seu repertório e afinador
          cromático para o instrumento ou voz.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Ferramentas de palco"
        className="inline-flex rounded-2xl border border-white/10 bg-white/[0.03] p-1"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tool-tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`tool-panel-${tab.id}`}
              onClick={() => setTool(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-brand-400/15 text-brand-200"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`tool-panel-${tool}`}
        aria-labelledby={`tool-tab-${tool}`}
        className="scroll-mt-4"
      >
        {tool === "teleprompter" ? (
          <Teleprompter songs={songs} initialSongId={initialSongId} />
        ) : (
          <Tuner />
        )}
      </div>
    </div>
  );
}
