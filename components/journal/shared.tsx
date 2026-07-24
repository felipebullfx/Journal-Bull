"use client"

import type React from "react"
import { motion, AnimatePresence } from "motion/react"

// ─── Design tokens (mesmos do projeto original) ────────────────────

export const CARD_SHADOW =
  "rgba(14, 63, 126, 0.04) 0px 0px 0px 1px, rgba(42, 51, 69, 0.04) 0px 1px 1px -0.5px, rgba(42, 51, 70, 0.04) 0px 3px 3px -1.5px, rgba(42, 51, 70, 0.04) 0px 6px 6px -3px, rgba(14, 63, 126, 0.04) 0px 12px 12px -6px, rgba(14, 63, 126, 0.04) 0px 24px 24px -12px"

export const C = {
  teal: "oklch(0.78 0.16 158)",
  tealMuted: "oklch(0.78 0.16 158 / 0.3)",
  azure: "oklch(0.68 0.14 245)",
  amber: "oklch(0.76 0.14 75)",
  rose: "oklch(0.62 0.22 18)",
  slate: "oklch(0.50 0.02 260)",
  gain: "oklch(0.76 0.16 162)",
  loss: "oklch(0.62 0.22 18)",
  grid: "oklch(0.24 0.01 260)",
  tick: "oklch(0.50 0.015 260)",
  surface: "oklch(0.175 0.01 260)",
}

export const SPRING = { type: "spring" as const, stiffness: 400, damping: 32 }
export const EASE_OUT = [0.16, 1, 0.3, 1] as const

// ─── Componentes de UI compartilhados ───────────────────────────────

export function GlowOrb({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`absolute rounded-full blur-3xl pointer-events-none ${className}`} style={style} />
}

export function SectionPanel({ children, className = "", delay = 0.15 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE_OUT }}
      className={`rounded-2xl surface-card p-5 lg:p-6 ${className}`}
      style={{ boxShadow: CARD_SHADOW }}
    >
      {children}
    </motion.div>
  )
}

export function SectionHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <div>
        <h3 className="text-sm font-bold text-foreground tracking-tight font-display">{title}</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5 font-sans">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export function KpiCard({
  label, value, change, prefix = "", suffix = "", delay = 0, icon: Icon, pulse = false,
}: {
  label: string; value: string; change?: number; prefix?: string; suffix?: string; delay?: number; icon?: React.ElementType; pulse?: boolean
}) {
  const isPositive = (change ?? 0) >= 0
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className={`relative overflow-hidden rounded-2xl surface-card p-4 lg:p-5 group hover:scale-[1.01] transition-transform duration-300 ${pulse ? "glow-teal" : ""}`}
      style={{ boxShadow: CARD_SHADOW }}
    >
      <div className="absolute top-0 right-0 w-24 h-24 opacity-[0.03] pointer-events-none">
        {Icon && <Icon className="size-24 -translate-y-4 translate-x-4" />}
      </div>
      <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-muted-foreground mb-2.5 font-sans">{label}</p>
      <CountUpValue prefix={prefix} value={value} suffix={suffix} />
      {change !== undefined && (
        <div className="flex items-center gap-1.5 mt-3">
          <div className={`flex items-center gap-0.5 text-xs font-semibold font-mono px-1.5 py-0.5 rounded-md ${
            isPositive ? "bg-fin-gain/10 text-fin-gain" : "bg-fin-loss/10 text-fin-loss"
          }`}>
            {isPositive ? "↑" : "↓"} {isPositive ? "+" : ""}{change}%
          </div>
          <span className="text-[10px] text-muted-foreground/70 font-sans">vs. período anterior</span>
        </div>
      )}
    </motion.div>
  )
}

// ─── Count-up animado para números de KPI ──────────────────────────

import { useEffect, useRef, useState } from "react"

export function CountUpValue({ value, prefix = "", suffix = "" }: { value: string; prefix?: string; suffix?: string }) {
  const numeric = Number.parseFloat(value.replace(/[^0-9.-]/g, ""))
  const isNumeric = !Number.isNaN(numeric)
  const [display, setDisplay] = useState(isNumeric ? 0 : value)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isNumeric) { setDisplay(value); return }
    startRef.current = null
    const duration = 800
    let raf: number
    function step(ts: number) {
      if (startRef.current === null) startRef.current = ts
      const progress = Math.min(1, (ts - startRef.current) / duration)
      const eased = 1 - (1 - progress) ** 3
      setDisplay(numeric * eased)
      if (progress < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const formatted = isNumeric
    ? (Number.isInteger(numeric) ? Math.round(display as number).toLocaleString("pt-BR") : (display as number).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    : display

  return (
    <p className="text-2xl lg:text-3xl font-bold text-foreground font-mono tracking-tighter leading-none">
      {prefix}{formatted}{suffix}
    </p>
  )
}

export function MiniSparkline({ data, color, height = 32 }: { data: number[]; color: string; height?: number }) {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - ((v - min) / range) * 80 - 10}`).join(" ")
  const fillPoints = `0,100 ${points} 100,100`
  const gradId = `spark-fill-${color.replace(/[^a-z0-9]/g, "")}`
  return (
    <svg viewBox="0 0 100 100" className="w-full" style={{ height }} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.2} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={fillPoints} fill={`url(#${gradId})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function ChartTooltipContent({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl surface-elevated p-3 text-xs backdrop-blur-md" style={{ boxShadow: CARD_SHADOW }}>
      <p className="text-muted-foreground mb-2 font-semibold text-[11px] uppercase tracking-wider font-sans">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 py-0.5">
          <div className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground capitalize font-sans">{entry.name}:</span>
          <span className="font-mono font-bold text-foreground">{typeof entry.value === "number" ? entry.value.toLocaleString("pt-BR") : entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export { motion, AnimatePresence }
