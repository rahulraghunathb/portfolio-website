// Copy and cast for the hero. Each agent is one cursor; it places one piece of
// the hero, named by `slot`. Skill agents place the chip for their own skill.

export const HERO = {
  nameLines: ["Rahul", "Raghunath"],
  intro: "AI Associate Product Manager at Verdantis, building AI products for manufacturing and oil & gas.",
  photo: "/profile-linkedin.jpg",
  photoBehind: "/profile-dp.jpg",
  photoCaption: "Hi, I'm Rahul.",
  photoLabel: "Ships with agents",
  resume: "/Rahul-Raghunath-Resume.pdf",
  resumePreview: "/resume-page-1.png",
  resumeNote: "3 pages · Nov 2026",
  linkedin: "https://www.linkedin.com/in/rahul-raghunath-bodanki/",
  github: "https://github.com/rahulraghunathb",
}

export type Agent = { name: string; color: string; slot: string; skill?: string }

const SKILL_AGENTS: [string, string, string][] = [
  ["Orchestrator Agent", "#7C3AED", "Multi-agent orchestration"],
  ["Eval Agent", "#DC2626", "AI evaluations"],
  ["RAG Agent", "#0891B2", "Agentic RAG"],
  ["Forecast Agent", "#CA8A04", "Demand forecasting"],
  ["Inventory Agent", "#65A30D", "Inventory optimisation"],
  ["Procurement Agent", "#B45309", "Procurement agents"],
  ["Sourcing Agent", "#4F46E5", "Sourcing agents"],
  ["Vendor Agent", "#C026D3", "Vendor management"],
  ["Voice Agent", "#E11D48", "Voice AI"],
  ["Data Agent", "#0369A1", "SAP master data"],
  ["Discovery Agent", "#059669", "Product discovery"],
  ["Roadmap Agent", "#9333EA", "PRDs and roadmaps"],
  ["Analytics Agent", "#92400E", "Product analytics"],
]

export const AGENTS: Agent[] = [
  { name: "Layout Agent", color: "#475569", slot: "frame" },
  { name: "Copy Agent", color: "#D97757", slot: "name" },
  { name: "Positioning Agent", color: "#2563EB", slot: "headline" },
  { name: "Story Agent", color: "#0D9488", slot: "intro" },
  { name: "Photo Agent", color: "#DB2777", slot: "photo" },
  ...SKILL_AGENTS.map(([name, color, skill], i) => ({ name, color, skill, slot: "chip-" + i })),
  { name: "Resume Agent", color: "#18181B", slot: "resume" },
  { name: "Launch Agent", color: "#15803D", slot: "cta" },
]
