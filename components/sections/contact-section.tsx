"use client"

import { RevealText } from "@/components/ui/reveal-text"

const links = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/rahul-raghunath-bodanki/",
  },
  { label: "GitHub", href: "https://github.com/rahulraghunathb" },
  { label: "Email", href: "mailto:rahulraghunathb2.0@gmail.com" },
  { label: "Phone", href: "tel:+917477575111" },
]

export function ContactSection() {
  return (
    <section id="contact" className="section-shell pb-10">
      <div className="section-wrap">
        <RevealText>
          <div className="band-shell bg-[linear-gradient(135deg,rgba(255,243,233,0.95),rgba(217,243,239,0.92))]">
            <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-end">
              <div>
                <p className="section-kicker">Contact</p>
                <h2 className="mt-4 text-4xl font-semibold tracking-[-0.045em] md:text-6xl">
                  Product strategy, orchestration, and execution with real
                  delivery depth.
                </h2>
                <p className="mt-5 max-w-2xl text-[color:var(--muted)]">
                  Relevant for AI products, workflow platforms,
                  commercialization-focused roles, and teams that need strong
                  prioritization across complex technical groups.
                </p>
              </div>
              <div className="grid gap-3 text-sm text-[color:var(--foreground)]">
                {links.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    className="border-b border-[color:var(--border)] pb-3 hover:text-[color:var(--accent)]"
                    {...(link.href.startsWith("http")
                      ? { target: "_blank", rel: "noopener noreferrer" }
                      : {})}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </RevealText>
      </div>
    </section>
  )
}
