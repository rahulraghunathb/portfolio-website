"use client"

import Image from "next/image"
import { ArrowUpRight } from "lucide-react"
import { RevealText } from "@/components/ui/reveal-text"

const sideProjects = [
  {
    title: "RAG AI Tutor",
    year: "2025",
    note: "Retrieval, semantic search, quiz generation, and automated grading.",
    image: "/rag-ai-tutor.png",
    href: "https://github.com/rahulraghunathb/rag-tutor",
  },
  {
    title: "vibe.hiring",
    year: "2026",
    note: "LLM-native hiring flow with evaluation prompts and product-led UX.",
    image: "/vibe-hiring-preview.svg",
    href: "https://vibe-hiring.vercel.app/",
  },
  {
    title: "IoT Air Quality Monitoring App",
    year: "2023",
    note: "Real-time monitoring, onboarding, and QR workflows for IoT operations.",
    href: "https://drive.google.com/file/d/1-jwPyeO3nHEpa4lLhP9MCF6bZ8z10bB8/view?usp=drive_link",
  },
]

export function ProjectsSection() {
  return (
    <section className="section-shell">
      <div className="section-wrap grid gap-8 lg:grid-cols-[1.03fr_0.97fr] lg:items-start">
        <RevealText>
          <div className="luxe-panel overflow-hidden p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="section-kicker">Selected build</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-[-0.03em] md:text-4xl">
                  Excel Lite for VS Code
                </h2>
              </div>
              <span className="rounded-full bg-[color:var(--accent-soft)] px-4 py-2 text-sm text-[color:var(--foreground)]">
                1300+ downloads
              </span>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="soft-panel overflow-hidden p-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
                  <Image
                    src="/excel-extension-1.png"
                    alt="Excel Lite screenshot 1"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 28vw"
                  />
                </div>
              </div>
              <div className="soft-panel overflow-hidden p-3">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
                  <Image
                    src="/excel-extension-2.png"
                    alt="Excel Lite screenshot 2"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 28vw"
                  />
                </div>
              </div>
            </div>

            <p className="mt-6 max-w-2xl text-[color:var(--muted)]">
              A product-led utility built for spreadsheet workflows inside VS
              Code, with strong usability signal, self-serve adoption, and clear
              attention to interface quality.
            </p>
          </div>
        </RevealText>

        <div className="space-y-6">
          {sideProjects.map((project, index) => (
            <RevealText key={project.title} delay={index * 0.05}>
              <div className="grid gap-4 border-b border-[color:var(--border)] pb-6 last:border-b-0 last:pb-0">
                {project.image ? (
                  <div className="soft-panel overflow-hidden p-3">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[22px] bg-[color:var(--surface-strong)]">
                      <Image
                        src={project.image}
                        alt={project.title}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 32vw"
                      />
                    </div>
                  </div>
                ) : null}
                <div>
                  <p className="text-sm font-mono uppercase tracking-[0.16em] text-[color:var(--accent)]">
                    {project.year}
                  </p>
                  <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">
                    {project.title}
                  </h3>
                  <p className="mt-3 text-[color:var(--muted)]">
                    {project.note}
                  </p>
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[color:var(--foreground)] hover:text-[color:var(--accent)]"
                  >
                    Open project
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </RevealText>
          ))}
        </div>
      </div>
    </section>
  )
}
