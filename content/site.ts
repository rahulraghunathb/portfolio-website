// Copy for the sections below "The path". Facts and figures come from the resume.

export const NAV = [
  { label: "Desk", href: "#toolkit" },
  { label: "Path", href: "#experience" },
  { label: "Work", href: "#work" },
  { label: "Craft", href: "#craft" },
  { label: "Contact", href: "#contact" },
]

export const NUMBERS = [
  { value: "~90%", topic: "Master data", colour: "#0369A1", label: "Less time to onboard a master-data record, from 40–50 minutes to 5." },
  { value: "$4–5M", topic: "Inventory", colour: "#65A30D", label: "Inventory savings opportunities identified across 42 plants." },
  { value: "89%", topic: "Forecasting", colour: "#CA8A04", label: "Overall forecast accuracy on spare-parts demand." },
  { value: "95%", topic: "Asset data", colour: "#7C3AED", label: "Mapping accuracy on oil & gas asset data going into SAP S/4HANA." },
  { value: "12K+", topic: "Voice AI", colour: "#E11D48", label: "Calls a month handled by a voice agent in 8 Indic languages." },
  { value: "57K+", topic: "Side project", colour: "#D97757", label: "Installs of Excel Lite, my VS Code extension." },
]

export const PRODUCTS = [
  {
    name: "MRO360",
    where: "Verdantis",
    what: "AI-enabled plant maintenance: work order planning, scheduling, preventive maintenance and parts procurement, with photo-based fault diagnosis and a technician field app.",
    metric: "7 AI agents",
  },
  {
    name: "Inventory optimisation agents",
    where: "Verdantis",
    what: "Autonomous agents that find excess and dead stock, recommend interplant transfers, flag purchase orders to cancel and adjust reorder points.",
    metric: "$4–5M identified",
  },
  {
    name: "Spare-parts demand forecasting",
    where: "Verdantis",
    what: "A model router that picks between Timestral, TimesFM, Random Forest and XGBoost according to each part's consumption pattern.",
    metric: "89% accuracy",
  },
  {
    name: "Oil & gas asset data platform",
    where: "Verdantis",
    what: "Reads legacy data and P&ID drawings to cleanse equipment records and map functional-location hierarchies into SAP S/4HANA.",
    metric: "95% mapping accuracy",
  },
  {
    name: "Agentic MDM for customers and vendors",
    where: "Verdantis",
    what: "SAP-integrated master-data onboarding, taken from prototype and requirements through to UAT.",
    metric: "40–50 min → 5 min",
  },
  {
    name: "Multilingual voice agent",
    where: "MacroCosmos Creations",
    what: "A conversational voice agent in 8 Indic languages on Deepgram, ElevenLabs, LiveKit and WebRTC, with response guardrails.",
    metric: "12,000+ calls a month",
  },
]

export const SIDE_PROJECTS = [
  {
    name: "Excel Lite",
    kind: "VS Code extension",
    year: "2026",
    what: "View and edit Excel and CSV files inside VS Code, with formatting, sorting, filtering and quick totals.",
    stat: "57,000+ installs",
    image: { src: "/excel-extension-1.png", width: 1920, height: 1080 },
    href: "https://marketplace.visualstudio.com/items?itemName=rahulraghunathb.excel-lite",
  },
  {
    name: "RAG AI Tutor",
    kind: "FastAPI · ChromaDB · Ollama",
    year: "2025",
    what: "Cited answers over networking course material, plus a quiz engine that writes and grades its own questions.",
    stat: "Open source",
    image: { src: "/rag-ai-tutor.png", width: 1920, height: 1080 },
    href: "https://github.com/rahulraghunathb/rag-tutor",
  },
]

export const SKILLS = [
  {
    area: "AI product management",
    colour: "#9333EA",
    items: ["Product discovery", "PRDs and BRDs", "Roadmapping", "Prioritisation", "Prototyping", "Design systems", "User research", "Client demos", "UAT", "KPI definition", "Eval design", "Stakeholder management"],
  },
  {
    area: "Applied AI",
    colour: "#D97757",
    items: ["RAG", "Multi-agent orchestration", "Agentic workflows", "Tool calling", "Prompt engineering", "Guardrails and evals", "AI observability", "LLMOps", "LangChain", "LiteLLM", "Langfuse", "Ollama", "OpenRouter", "n8n"],
  },
  {
    area: "Data and domain",
    colour: "#0369A1",
    items: ["Master data management", "SAP MM/PM (ECC, S/4HANA)", "Enterprise asset management", "CMMS and maintenance planning", "Inventory optimisation", "Demand forecasting", "Time-series analysis", "SQL", "Data pipelines"],
  },
  {
    area: "Engineering fluency",
    colour: "#059669",
    items: ["Python", "JavaScript", "Node.js", "FastAPI", "Microservices", "WebSockets", "Redis", "Celery", "RBAC", "REST and webhooks"],
  },
  {
    area: "Voice AI",
    colour: "#E11D48",
    items: ["Deepgram", "ElevenLabs", "LiveKit", "WebRTC"],
  },
  {
    area: "Cloud and data stores",
    colour: "#CA8A04",
    items: ["AWS", "Docker", "GitHub Actions", "MySQL", "PostgreSQL", "ChromaDB", "Supabase", "WhatsApp Business API", "Firebase", "Razorpay"],
  },
]

export const EDUCATION = {
  school: "IIT Kharagpur",
  degree: "Dual Degree (B.Tech + M.Tech) in Mechanical Engineering and Entrepreneurship Engineering",
  years: "2019 to 2024",
  logo: "/IITKGP-500x500.png",
}

export const CERTIFICATIONS = [
  {
    name: "AI Agents for Product Leaders",
    by: "LinkedIn Learning",
    href: "https://www.linkedin.com/learning/certificates/f8da199c19210a09dbc3e216427f09c273cc2731ef69b788189f6892e7f62830",
  },
  {
    name: "LLMOps",
    by: "DeepLearning.AI",
    href: "https://learn.deeplearning.ai/accomplishments/1860940e-ab16-4a6b-86fe-3e76a54e665c?usp=sharing",
  },
  {
    name: "MLOps and Data Pipeline Orchestration for AI Systems",
    by: "LinkedIn Learning",
    href: "https://www.linkedin.com/learning/certificates/e0d13b77abe1f686084eb86732ad7c6d7f6510a29feaed0898a15e5b968809f3",
  },
  {
    name: "Product Management: Building a Product Roadmap",
    by: "LinkedIn Learning",
    href: "https://www.linkedin.com/learning/certificates/c0d1ddf7298bd879f600e18079d48ddea59aff9486df82a326f77ffc29fbc4b0",
  },
  {
    name: "Become a Product Manager",
    by: "Udemy",
    href: "https://www.udemy.com/certificate/UC-8685ee6d-e01f-409d-988b-2ba74c4356e4/",
  },
]

export const CONTACT = {
  blurb:
    "I'm an AI product manager working on agentic products for manufacturing and oil & gas, based in Mumbai. If you are building something in that space, I'd like to hear about it.",
  email: "rahulraghunathb2.0@gmail.com",
}
