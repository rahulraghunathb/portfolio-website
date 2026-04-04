"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import { RevealText } from "@/components/ui/reveal-text"

const prdLines = [
  "# PRD // product orchestration system",
  "",
  "## Objective",
  "Turn market signal, research, and delivery complexity into a clear roadmap.",
  "",
  "## Teams",
  "- Data science",
  "- Engineering",
  "- R&D",
  "",
  "## Program work",
  "- prioritization",
  "- sprint planning",
  "- decision orchestration",
  "- launch readiness",
]

const lanes = [
  {
    title: "Research and prioritization",
    teams: ["Data science", "Product", "Ops"],
  },
  { title: "Sprint orchestration", teams: ["Engineering", "R&D", "Design"] },
  {
    title: "Model and platform alignment",
    teams: ["OpenAI", "LangChain", "LiveKit"],
  },
]

const logos = [
  { src: "/gemini-color.svg", alt: "Gemini" },
  { src: "/langchain.svg", alt: "LangChain" },
  { src: "/livekit.svg", alt: "LiveKit" },
  { src: "/SageMaker.svg", alt: "SageMaker" },
]

export function SummarySection() {
  return (
    <section id="summary" className="section-shell">
      <div className="section-wrap grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
        <RevealText>
          <div className="doc-shell overflow-hidden">
            <div className="doc-toolbar">
              <div className="flex gap-2">
                <span className="doc-dot bg-[color:var(--copper)]" />
                <span className="doc-dot bg-[color:var(--accent)]" />
                <span className="doc-dot bg-[color:var(--sage)]" />
              </div>
              <span className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--muted)]">
                product-requirements.md
              </span>
            </div>
            <div className="terminal-copy space-y-2 px-6 py-6 text-[13px] md:px-8 md:py-8 md:text-sm">
              {prdLines.map((line, index) => (
                <motion.p
                  key={`${line}-${index}`}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(index * 0.04, 0.4),
                  }}
                  className={
                    line.startsWith("#")
                      ? "font-semibold text-[color:var(--foreground)]"
                      : "text-[color:var(--muted)]"
                  }
                >
                  {line || <span>&nbsp;</span>}
                </motion.p>
              ))}
            </div>
          </div>
        </RevealText>

        <RevealText delay={0.08}>
          <div className="luxe-panel p-8 md:p-10">
            <p className="section-kicker">Operating system</p>
            <h2 className="mt-4 max-w-2xl text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              Product leadership that looks good because the thinking underneath
              is structured.
            </h2>
            <p className="mt-5 max-w-2xl text-[color:var(--muted)]">
              A big part of the role has been prioritization and orchestration:
              turning research, delivery constraints, and competing stakeholder
              needs into sprint plans across data science, engineering, and
              R&amp;D teams.
            </p>

            <div className="mt-8 space-y-4">
              {lanes.map((lane, index) => (
                <div
                  key={lane.title}
                  className="border-b border-[color:var(--border)]/80 pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                        0{index + 1}
                      </p>
                      <p className="mt-2 text-lg font-medium text-[color:var(--foreground)]">
                        {lane.title}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm text-[color:var(--muted)]">
                      {lane.teams.map((team) => (
                        <span
                          key={team}
                          className="rounded-full bg-[color:var(--accent-soft)]/75 px-3 py-1.5"
                        >
                          {team}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              {logos.map((logo) => (
                <div
                  key={logo.alt}
                  className="relative h-8 w-28 opacity-85 grayscale transition-opacity hover:opacity-100 hover:grayscale-0"
                >
                  <Image
                    src={logo.src}
                    alt={logo.alt}
                    fill
                    className="object-contain object-left"
                    sizes="112px"
                  />
                </div>
              ))}
            </div>
          </div>
        </RevealText>
      </div>
    </section>
  )
}
