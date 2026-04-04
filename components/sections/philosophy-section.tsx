"use client"

import { RevealText } from "@/components/ui/reveal-text"

const beliefs = [
  { id: "OBS_001", text: "If it can't be observed, it's broken." },
  {
    id: "ABS_002",
    text: "Abstractions should reduce cognitive load, not hide complexity.",
  },
  { id: "SYS_003", text: "The best systems feel inevitable in hindsight." },
]

export function PhilosophySection() {
  return (
    <section className="relative overflow-hidden px-6 py-32 md:px-12 lg:px-16">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <RevealText>
          <div className="mb-12 flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-sm border border-neon/30 bg-surface px-3 py-1.5">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-neon" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-neon">
                Core Principles
              </span>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-border to-transparent" />
            <span className="text-[10px] font-mono text-muted/50">01</span>
          </div>
        </RevealText>

        <RevealText delay={0.1}>
          <h2 className="mb-12 font-display text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl lg:text-6xl">
            <span className="text-foreground">Product intent</span>
            <br />
            <span className="text-foreground">meets</span>{" "}
            <span className="text-neon">system reality.</span>
          </h2>
        </RevealText>

        <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <RevealText delay={0.2}>
            <div className="space-y-4">
              <p className="mb-4 text-[10px] font-mono uppercase tracking-wider text-muted">
                {"// BELIEF_SYSTEM.log"}
              </p>
              <div className="space-y-3 rounded-sm border border-border bg-surface/50 p-4">
                {beliefs.map((belief, idx) => (
                  <div key={belief.id} className="flex gap-3 text-sm font-mono">
                    <span className="text-muted/50">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="text-cyan">[{belief.id}]</span>
                    <span className="text-muted">{belief.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </RevealText>

          <RevealText delay={0.3}>
            <div className="space-y-6">
              <div className="group rounded-sm border border-border bg-surface/30 p-5 transition-all hover:border-neon/30">
                <div className="mb-3 flex items-start gap-3">
                  <span className="text-lg text-neon">?</span>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-amber">
                    Infrastructure Philosophy
                  </p>
                </div>
                <p className="pl-7 text-sm leading-relaxed text-muted">
                  Infrastructure is a product decision. APIs are contracts, not
                  endpoints. Event-driven systems age better than
                  request-response ones.
                </p>
              </div>

              <div className="group rounded-sm border border-border bg-surface/30 p-5 transition-all hover:border-neon/30">
                <div className="mb-3 flex items-start gap-3">
                  <span className="text-lg text-neon">?</span>
                  <p className="text-[10px] font-mono uppercase tracking-wider text-amber">
                    Chaos Engineering
                  </p>
                </div>
                <p className="pl-7 text-sm leading-relaxed text-muted">
                  Every pipeline I build is designed for failure. Every platform
                  I architect assumes chaos. Shipping is the only strategy that
                  matters.
                </p>
              </div>
            </div>
          </RevealText>
        </div>

        <RevealText delay={0.4}>
          <div className="mt-16 flex items-center justify-between border-t border-border/50 pt-8">
            <div className="flex items-center gap-2 text-[10px] font-mono text-muted/50">
              <span className="text-neon">?</span> philosophy.config loaded
            </div>
            <div className="text-[10px] font-mono text-muted/30">
              SYSTEMS_THINKING // ENABLED
            </div>
          </div>
        </RevealText>
      </div>
    </section>
  )
}
