"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ExternalLink, Play } from "lucide-react"
import { cn } from "@/lib/utils"

interface BentoProjectCardProps {
  title: string
  description: string[]
  year: number | string
  tech: string[]
  link?: string
  images: string[]
  className?: string
}

export function BentoProjectCard({
  title,
  description,
  year,
  tech,
  link,
  images,
  className,
}: BentoProjectCardProps) {
  const [currentImage, setCurrentImage] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  useEffect(() => {
    if (!isHovered || images.length <= 1) {
      return
    }

    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % images.length)
    }, 2000)

    return () => clearInterval(interval)
  }, [isHovered, images.length])

  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border/50 bg-surface/30 transition-all duration-500 hover:border-neon/30 hover:shadow-[0_0_30px_rgba(var(--neon-rgb),0.05)]",
        className,
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false)
        setCurrentImage(0)
      }}
    >
      <div className="relative h-48 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.img
            key={currentImage}
            src={images[currentImage]}
            alt={title}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.6, ease: "circOut" }}
            className="h-full w-full object-cover grayscale transition-all duration-700 group-hover:grayscale-0"
          />
        </AnimatePresence>

        {images.length > 1 && (
          <div className="absolute right-3 top-3 rounded-full border border-white/10 bg-background/60 p-1.5 opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
            <Play className="h-2.5 w-2.5 fill-white text-white" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent opacity-60" />
      </div>

      <div className="flex flex-grow flex-col p-6">
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-full border border-neon/20 bg-neon/5 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-neon">
            {year}
          </span>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-white/10 bg-white/5 p-1.5 text-muted transition-all hover:bg-white/10 hover:text-accent"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <h3 className="mb-3 text-xl font-bold tracking-tight text-foreground transition-colors group-hover:text-neon">
          {title}
        </h3>

        <div className="mb-6 flex-grow space-y-2">
          {description.map((line, i) => (
            <p key={i} className="font-sans text-sm leading-relaxed text-muted/80">
              {line}
            </p>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap gap-1.5 border-t border-border/30 pt-4">
          {tech.map((t) => (
            <span
              key={t}
              className="rounded-sm border border-border/50 bg-surface-lighter px-2 py-0.5 text-[9px] font-mono uppercase text-muted-foreground"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute right-0 top-0 h-16 w-16">
        <div className="absolute right-0 top-0 h-4 w-[1px] bg-neon/30" />
        <div className="absolute right-0 top-0 h-[1px] w-4 bg-neon/30" />
      </div>
    </div>
  )
}
