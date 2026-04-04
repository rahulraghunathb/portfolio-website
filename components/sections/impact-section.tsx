"use client"

import Image from "next/image"
import { RevealText } from "@/components/ui/reveal-text"

const caseStudies = [
  {
    title: "Insurance automation for banks",
    subtitle: "Multimodal AI approval workflow",
    problem:
      "Manual livestock approval review slowed underwriting and created inconsistent decision quality.",
    move: "Defined a multimodal agentic workflow with vision and reasoning, then shaped it as a commercial API product.",
    outcome:
      "Turned a manual process into an automation product with clear enterprise and commercialization value.",
    logos: ["/SageMaker.svg", "/Lambda.svg", "/Simple Storage Service.svg"],
    tint: "bg-[color:var(--accent-soft)]/58",
  },
  {
    title: "Conversational AI voice assistant",
    subtitle: "Voice, sentiment, and escalation",
    problem:
      "Teams needed more than call handling; they needed signal extraction and tagging from important conversations.",
    move: "Built multilingual voice workflows with sentiment analysis, tagging, and escalation signals for critical interactions.",
    outcome:
      "Supported 12K+ monthly interactions while improving operational visibility and downstream action.",
    logos: ["/livekit.svg", "/langchain.svg", "/gemini-color.svg"],
    tint: "bg-white/74",
  },
  {
    title: "Sugarcane supply-chain platform",
    subtitle: "Fraud prevention through geotracking",
    problem:
      "Truck-load workflows and transaction validation were exposed to location mismatch and fraud risk.",
    move: "Shaped a geotagging and geotracking product workflow around trust, traceability, and field operations.",
    outcome:
      "Positioned the product around operational control instead of simple data logging.",
    logos: ["/EC2.svg", "/Route 53.svg", "/CloudWatch.svg"],
    tint: "bg-[color:var(--sage)]/52",
  },
  {
    title: "Crop advisory and disease identification",
    subtitle: "Agentic RAG and vision reasoning",
    problem:
      "Field users needed practical recommendations from fragmented crop, disease, and satellite-linked inputs.",
    move: "Led AI products using satellite intelligence, LLM vision reasoning, and agentic RAG for disease identification and advisory.",
    outcome:
      "Contributed to 20% productivity improvement and 32% irrigation reduction in applied product environments.",
    logos: ["/SageMaker.svg", "/gemini-color.svg", "/langchain.svg"],
    tint: "bg-[color:var(--accent-soft)]/48",
  },
]

export function ImpactSection() {
  return (
    <section id="impact" className="section-shell">
      <div className="section-wrap space-y-8">
        <RevealText>
          <div className="max-w-3xl">
            <p className="section-kicker">Flagship work</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              Product stories arranged like premium case-study spreads.
            </h2>
          </div>
        </RevealText>

        <div className="space-y-6">
          {caseStudies.map((study, index) => (
            <RevealText key={study.title} delay={index * 0.05}>
              <article className={`band-shell ${study.tint}`}>
                <div className="grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:items-start">
                  <div className="space-y-5">
                    <div>
                      <p className="section-kicker">Case study 0{index + 1}</p>
                      <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em]">
                        {study.title}
                      </h3>
                      <p className="mt-3 text-base text-[color:var(--muted)]">
                        {study.subtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-5 pt-3">
                      {study.logos.map((logo, logoIndex) => (
                        <div
                          key={`${study.title}-${logoIndex}`}
                          className="relative h-8 w-24 opacity-80"
                        >
                          <Image
                            src={logo}
                            alt="Technology logo"
                            fill
                            className="object-contain object-left"
                            sizes="96px"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-5 md:grid-cols-3">
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                        Problem
                      </p>
                      <p className="mt-3 text-[color:var(--foreground)]">
                        {study.problem}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                        Product move
                      </p>
                      <p className="mt-3 text-[color:var(--foreground)]">
                        {study.move}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                        Outcome
                      </p>
                      <p className="mt-3 text-[color:var(--foreground)]">
                        {study.outcome}
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}
