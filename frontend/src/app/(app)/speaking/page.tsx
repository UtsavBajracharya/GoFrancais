"use client";

import { Bot, ExternalLink, Info, Mic, Sparkles } from "lucide-react";
import { ModulePage } from "@/components/ModulePage";
import { Card } from "@/components/ui";
import { useAuth } from "@/lib/auth";

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.45.87-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.89 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06a.08.08 0 0 0 .03.06 19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.07 0a.07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.23 1.99a.08.08 0 0 0 .08.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.68-3.55-13.66a.06.06 0 0 0-.03-.03ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.96-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.96 2.42-2.16 2.42Zm7.97 0c-1.18 0-2.15-1.08-2.15-2.42 0-1.33.95-2.42 2.15-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z" />
    </svg>
  );
}

function SpeakingAside() {
  const { meta } = useAuth();
  const discord = meta?.discordInviteUrl;
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-2">
      <Card className="flex gap-4 p-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Bot className="size-5" />
        </div>
        <div className="text-sm">
          <p className="font-semibold text-slate-900">In-app voice partner</p>
          <p className="mt-1 text-slate-600">
            Speak into your microphone and the bot answers out loud in French. Each turn comes with an English translation and gentle corrections.
            Works best in Chrome or Edge.
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium">
            {meta?.ai ? (
              <span className="flex items-center gap-1 text-emerald-700">
                <Sparkles className="size-3.5" /> AI conversation partner is on
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-700">
                <Info className="size-3.5" /> Guided mode: the bot follows a script (add a Claude API key on the server for free conversation)
              </span>
            )}
          </p>
        </div>
      </Card>
      <Card className="flex gap-4 bg-gradient-to-br from-[#5865F2] to-[#4752c4] p-5 text-white ring-0">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
          <DiscordIcon className="size-6" />
        </div>
        <div className="text-sm">
          <p className="font-semibold">Practise on Discord with iTranslator</p>
          <p className="mt-1 text-white/85">
            Join voice channels with other learners. The iTranslator bot translates live French conversations into English so nobody gets lost.
          </p>
          {discord ? (
            <a
              href={discord}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-medium text-[#4752c4] hover:bg-white/90"
            >
              Join the Discord server <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/90">
              No Discord server is linked yet. An administrator can set <code className="font-mono">DISCORD_INVITE_URL</code> on the server.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

export default function SpeakingPage() {
  return (
    <ModulePage
      module="speaking"
      title="Speaking"
      fr="Expression orale"
      subtitle="Hold real spoken conversations with a voice bot that plays TCF/TEF examiners and everyday characters, and sharpen your accent with pronunciation drills."
      icon={Mic}
      aside={<SpeakingAside />}
    />
  );
}
