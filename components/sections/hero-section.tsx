"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { RevealText } from "@/components/ui/reveal-text"

const navItems = [
  { label: "Work", href: "#impact" },
  { label: "Process", href: "#summary" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
]

const metrics = [
  "B2B and B2B2C SaaS",
  "Predictive analytics",
  "AI and LLM products",
  "Product strategy",
]

const details = [
  ["Location", "Bangalore, Karnataka"],
  ["Email", "rahulraghunathb2.0@gmail.com"],
  ["Phone", "+91 74775 75111"],
  ["Languages", "English, Hindi, Telugu"],
]

export function HeroSection() {
  return (
    <section className="section-shell pt-6 md:pt-10">
      <div className="section-wrap space-y-6">
        <RevealText>
          <div className="glass-strip flex flex-col gap-4 px-6 py-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-3">
              <span className="eyebrow-pill">Rahul Raghunath Bodanki</span>
              <span className="eyebrow-pill">Product Management</span>
              <span className="eyebrow-pill">
                AI, SaaS, Predictive Analytics
              </span>
            </div>
            <nav className="flex flex-wrap gap-4 text-sm text-[color:var(--muted)]">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hover:text-[color:var(--foreground)]"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>
        </RevealText>

        <div className="grid gap-8 lg:grid-cols-[1.04fr_0.96fr] lg:items-center">
          <RevealText>
            <div className="space-y-8">
              <div className="space-y-5">
                <p className="section-kicker">
                  Impact-driven product leadership
                </p>
                <h1 className="max-w-4xl font-display text-5xl font-semibold leading-[0.92] tracking-[-0.055em] md:text-7xl lg:text-[6.1rem]">
                  Product strategy with
                  <br />
                  AI fluency and
                  <br />
                  execution depth.
                </h1>
                <p className="max-w-2xl text-lg text-[color:var(--muted)] md:text-xl">
                  Product manager focused on B2B and B2B2C SaaS, predictive
                  analytics, AI and LLM systems, and the prioritization and
                  orchestration needed to move complex products through sprint
                  planning across data science, engineering, and R&amp;D teams.
                </p>
              </div>

              <div className="flex flex-wrap gap-4">
                <a
                  href="#impact"
                  className="inline-flex items-center gap-2 rounded-full bg-[color:var(--ink)] px-6 py-3 text-sm font-medium text-white hover:-translate-y-0.5"
                >
                  View flagship work
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="#summary"
                  className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-white/72 px-6 py-3 text-sm font-medium text-[color:var(--foreground)] hover:border-[color:var(--accent)]"
                >
                  See product process
                </a>
              </div>

              <div className="flex flex-wrap gap-3 text-sm text-[color:var(--muted)]">
                {metrics.map((metric) => (
                  <span
                    key={metric}
                    className="rounded-full bg-[color:var(--accent-soft)]/85 px-4 py-2"
                  >
                    {metric}
                  </span>
                ))}
              </div>
            </div>
          </RevealText>

          <RevealText delay={0.08}>
            <div className="luxe-panel relative overflow-hidden p-6 md:p-8">
              <div className="absolute -right-10 top-10 h-36 w-36 rounded-full bg-[color:var(--accent)]/14 blur-3xl" />
              <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-[color:var(--copper)]/16 blur-3xl" />

              <div className="relative grid gap-5">
                <div className="grid gap-5 md:grid-cols-[0.88fr_1.12fr] md:items-end">
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{
                      duration: 7,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="soft-panel relative aspect-[4/5] overflow-hidden"
                  >
                    <Image
                      src="/profile-pic.jpg"
                      alt="Rahul Raghunath Bodanki"
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 28vw"
                    />
                  </motion.div>

                  <div className="space-y-4">
                    <motion.div
                      animate={{ x: [0, 10, 0], y: [0, -6, 0] }}
                      transition={{
                        duration: 6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="soft-panel overflow-hidden p-3"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden rounded-[24px]">
                        <Image
                          src="/excel-extension-1.png"
                          alt="Excel Lite screenshot"
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 24vw"
                        />
                      </div>
                    </motion.div>
                    <motion.div
                      animate={{ x: [0, -8, 0], y: [0, 8, 0] }}
                      transition={{
                        duration: 5.5,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.3,
                      }}
                      className="soft-panel overflow-hidden p-5"
                    >
                      <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                        Profile
                      </p>
                      <div className="mt-4 space-y-3 text-sm text-[color:var(--foreground)]">
                        {details.map(([label, value]) => (
                          <div
                            key={label}
                            className="grid grid-cols-[92px_1fr] gap-3 border-b border-[color:var(--border)]/70 pb-3 last:border-b-0 last:pb-0"
                          >
                            <span className="text-[color:var(--muted)]">
                              {label}
                            </span>
                            <span>{value}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </div>
                </div>

                <div className="soft-panel bg-[linear-gradient(135deg,rgba(214,242,238,0.9),rgba(255,244,233,0.88))] p-5">
                  <p className="text-xs font-mono uppercase tracking-[0.18em] text-[color:var(--accent)]">
                    Operating focus
                  </p>
                  <p className="mt-3 text-base text-[color:var(--foreground)]">
                    B2B and B2B2C SaaS products, predictive analytics, AI and
                    LLM initiatives, and product strategy anchored in strong
                    prioritization and sprint orchestration across technical
                    teams.
                  </p>
                </div>
              </div>
            </div>
          </RevealText>
        </div>
      </div>
    </section>
  )
}
