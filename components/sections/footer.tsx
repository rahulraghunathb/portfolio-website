"use client"

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="px-5 pb-10 md:px-10 lg:px-16">
      <div className="section-wrap flex flex-col gap-3 border-t border-[color:var(--border)] pt-6 text-sm text-[color:var(--muted)] md:flex-row md:items-center md:justify-between">
        <p>Rahul Raghunath Bodanki | Product Manager | Bangalore</p>
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="text-left font-medium text-[color:var(--foreground)] hover:text-[color:var(--accent)] md:text-right"
        >
          Back to top
        </button>
        <p>{year}</p>
      </div>
    </footer>
  )
}
