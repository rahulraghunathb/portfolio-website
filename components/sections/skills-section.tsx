"use client"

import Image from "next/image"
import { RevealText } from "@/components/ui/reveal-text"

const skillColumns = [
  {
    title: "Product management",
    items: [
      "Product lifecycle management",
      "Strategic roadmapping",
      "Market analysis",
      "Pricing",
      "Customer journey mapping",
      "Stakeholder engagement",
    ],
  },
  {
    title: "Program orchestration",
    items: [
      "Prioritization",
      "Sprint planning",
      "Cross-functional delivery",
      "Data science coordination",
      "Engineering alignment",
      "R&D collaboration",
    ],
  },
  {
    title: "AI and platforms",
    items: [
      "Applied GenAI",
      "Agentic RAG",
      "LLM assistants",
      "Multimodal AI",
      "Predictive analytics",
      "API monetization",
    ],
  },
]

const toolLogos = [
  { src: "/figma.svg", name: "Figma" },
  { src: "/miro.svg", name: "Miro" },
  { src: "/notion.svg", name: "Notion" },
  { src: "/asana.svg", name: "Asana" },
  { src: "/powerbi.svg", name: "Power BI" },
  { src: "/mixpanel.svg", name: "Mixpanel" },
  { src: "/gemini-color.svg", name: "Gemini" },
  { src: "/langchain.svg", name: "LangChain" },
  { src: "/livekit.svg", name: "LiveKit" },
  { src: "/SageMaker.svg", name: "SageMaker" },
  { src: "/CloudWatch.svg", name: "CloudWatch" },
  { src: "/RDS.svg", name: "RDS" },
]

export function SkillsSection() {
  return (
    <section id="skills" className="section-shell">
      <div className="section-wrap grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <RevealText>
          <div>
            <p className="section-kicker">Skills & stack</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              Product depth, orchestration discipline, and tool fluency in one
              system.
            </h2>
          </div>
        </RevealText>

        <div className="space-y-8">
          <RevealText delay={0.05}>
            <div className="grid gap-8 md:grid-cols-3">
              {skillColumns.map((column) => (
                <div key={column.title}>
                  <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                    {column.title}
                  </p>
                  <ul className="mt-4 space-y-3 text-[color:var(--foreground)]">
                    {column.items.map((item) => (
                      <li
                        key={item}
                        className="border-b border-[color:var(--border)]/75 pb-3 last:border-b-0 last:pb-0"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </RevealText>

          <RevealText delay={0.1}>
            <div className="luxe-panel p-6 md:p-8">
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                Tools and platforms
              </p>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {toolLogos.map((tool) => (
                  <div
                    key={tool.name}
                    className="soft-panel flex items-center gap-4 p-4"
                  >
                    <div className="relative h-10 w-16 flex-none">
                      <Image
                        src={tool.src}
                        alt={tool.name}
                        fill
                        className="object-contain object-left"
                        sizes="64px"
                      />
                    </div>
                    <span className="text-sm font-medium text-[color:var(--foreground)]">
                      {tool.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </RevealText>
        </div>
      </div>
    </section>
  )
}
