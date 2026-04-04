"use client"

import { RevealText } from "@/components/ui/reveal-text"

const pillars = [
  {
    title: "Prioritization",
    body: "Make tradeoffs visible, rank opportunities clearly, and keep the roadmap grounded in value rather than noise.",
  },
  {
    title: "Orchestration",
    body: "Coordinate data science, engineering, and R&D so execution feels aligned instead of stitched together late.",
  },
  {
    title: "Commercial thinking",
    body: "Bring pricing, market research, packaging, and adoption into the same decision loop as product delivery.",
  },
]

export function CapabilitiesSection() {
  return (
    <section className="section-shell">
      <div className="section-wrap band-shell bg-[linear-gradient(135deg,rgba(216,242,238,0.92),rgba(255,244,233,0.9))]">
        <RevealText>
          <div className="max-w-3xl">
            <p className="section-kicker">What drives the work</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              Impactful product work comes from clarity, taste, and disciplined
              delivery.
            </h2>
          </div>
        </RevealText>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {pillars.map((pillar, index) => (
            <RevealText key={pillar.title} delay={index * 0.06}>
              <div className="border-t border-[color:var(--border)] pt-5">
                <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                  0{index + 1}
                </p>
                <h3 className="mt-3 text-2xl font-semibold tracking-[-0.02em]">
                  {pillar.title}
                </h3>
                <p className="mt-3 text-[color:var(--foreground)]/90">
                  {pillar.body}
                </p>
              </div>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}
