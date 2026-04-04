"use client"

import Image from "next/image"
import { RevealText } from "@/components/ui/reveal-text"

const certifications = [
  "AI Agents for Product Leaders",
  "Product Management: Building a Product Roadmap",
  "LLMOps",
  "MLOps and Data Pipeline Orchestration",
  "Become a Product Manager",
]

export function EducationSection() {
  return (
    <section className="section-shell">
      <div className="section-wrap grid gap-8 lg:grid-cols-[0.94fr_1.06fr] lg:items-center">
        <RevealText>
          <div className="luxe-panel overflow-hidden p-6 md:p-8">
            <div className="grid gap-6 md:grid-cols-[0.7fr_1.3fr] md:items-center">
              <div className="soft-panel relative aspect-square overflow-hidden p-3">
                <div className="relative h-full w-full overflow-hidden rounded-[24px] bg-white">
                  <Image
                    src="/IITKGP-500x500.png"
                    alt="IIT Kharagpur"
                    fill
                    className="object-contain p-6"
                    sizes="220px"
                  />
                </div>
              </div>
              <div>
                <p className="section-kicker">Education</p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
                  IIT Kharagpur
                </h2>
                <p className="mt-3 text-[color:var(--foreground)]">
                  Dual Degree in Mechanical Engineering and Entrepreneurship
                  Engineering
                </p>
                <p className="mt-3 text-[color:var(--muted)]">
                  2019 to 2024 | CPI 7.55/10
                </p>
              </div>
            </div>
          </div>
        </RevealText>

        <RevealText delay={0.08}>
          <div className="space-y-4">
            <p className="section-kicker">Certifications</p>
            {certifications.map((item, index) => (
              <div
                key={item}
                className="flex items-start gap-4 border-b border-[color:var(--border)] pb-4 last:border-b-0 last:pb-0"
              >
                <span className="text-sm font-mono text-[color:var(--accent)]">
                  0{index + 1}
                </span>
                <p className="text-[color:var(--foreground)]">{item}</p>
              </div>
            ))}
          </div>
        </RevealText>
      </div>
    </section>
  )
}
