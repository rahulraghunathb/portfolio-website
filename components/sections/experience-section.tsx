"use client"

import { RevealText } from "@/components/ui/reveal-text"

const roles = [
  {
    period: "2025 - Present",
    title: "Lead Product Engineer",
    summary:
      "Expanded into product ownership across prioritization, sprint planning, packaging, commercialization, and orchestration with data science, engineering, and R&D teams.",
  },
  {
    period: "2024 - 2025",
    title: "Software Engineer",
    summary:
      "Moved from implementation-heavy work into product-shaping systems for adoption, communication, payments, and launch readiness.",
  },
  {
    period: "2023 - 2024",
    title: "Backend Developer Intern",
    summary:
      "Started in backend delivery and quickly moved into systems that became product-critical for communication, automation, and AI-assisted workflows.",
  },
]

export function ExperienceSection() {
  return (
    <section id="experience" className="section-shell">
      <div className="section-wrap grid gap-10 lg:grid-cols-[0.78fr_1.22fr]">
        <RevealText>
          <div>
            <p className="section-kicker">Experience</p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              A progression from technical execution into high-leverage product
              orchestration.
            </h2>
          </div>
        </RevealText>

        <div className="space-y-8">
          {roles.map((role, index) => (
            <RevealText key={role.title} delay={index * 0.05}>
              <div className="grid gap-3 border-b border-[color:var(--border)] pb-8 md:grid-cols-[170px_1fr]">
                <div>
                  <p className="text-sm font-mono uppercase tracking-[0.16em] text-[color:var(--accent)]">
                    {role.period}
                  </p>
                </div>
                <div>
                  <h3 className="text-2xl font-semibold tracking-[-0.02em]">
                    {role.title}
                  </h3>
                  <p className="mt-3 max-w-2xl text-[color:var(--muted)]">
                    {role.summary}
                  </p>
                </div>
              </div>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}
