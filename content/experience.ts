// Work history for "The path" section, taken from the resume.
// Logos come from each company's own website (verdantis.com, macrocosmoscreations.com).
// A company with several roles lists them newest first.

export const PATH = {
  eyebrow: "Three years",
  blurb:
    "An internship, a founding engineer's seat, a product lead role, and now AI for manufacturing and oil & gas. The titles change. The habit of shipping doesn't.",
}

export type Role = { title: string; summary: string; period: string; current?: boolean }
export type Company = {
  name: string
  place: string
  /** Path under /public. Without one, a monogram tile is shown instead. */
  logo?: { src: string; width: number; height: number }
  roles: Role[]
}

export const EXPERIENCE: Company[] = [
  {
    name: "Verdantis",
    place: "Mumbai",
    logo: { src: "/verdantis.png", width: 929, height: 178 },
    roles: [
      {
        title: "AI Associate Product Manager",
        summary:
          "I turn data, maintenance and procurement problems into AI products that run on top of SAP. I gather the requirements from clients in the US, the Middle East and Europe, write the specs, run the demos, train the users and check that the KPI moved.",
        period: "May 2026 – now",
        current: true,
      },
    ],
  },
  {
    name: "MacroCosmos Creations",
    place: "Bangalore",
    logo: { src: "/macrocosmos.svg", width: 330, height: 198 },
    roles: [
      {
        title: "Lead Product Engineer",
        summary:
          "Enterprise software for agri-processing companies. I led a voice agent in 8 Indian languages that takes 12,000+ calls a month, and took satellite analytics products from 0 to 1.",
        period: "Apr 2025 – Apr 2026",
      },
      {
        title: "Founding Engineer",
        summary:
          "Satellite geofencing, event-driven notifications at about 300,000 a day, and payments and OTP sign-in for customer workflows.",
        period: "May 2024 – Apr 2025",
      },
      {
        title: "Backend Developer Intern",
        summary:
          "WhatsApp crop advisories and weather alerts, APIs for dashboards and mobile apps, and a chatbot with response caching.",
        period: "Jun 2023 – May 2024",
      },
    ],
  },
]
