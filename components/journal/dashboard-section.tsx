"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "motion/react"
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from "recharts"
import { Flame, ShieldAlert, TrendingUp, Wallet, Target, Percent, Zap } from "lucide-react"
import { C, CARD_SHADOW, EASE_OUT, SectionPanel, SectionHeader, KpiCard, ChartTooltipContent, GlowOrb } from "./shared"
import type { Trade, TradingAccount } from "@/lib/trade-types"
import {
  computeAggregateStats, computeEquityCurve, computeCalendarData,
  computeTradingProfile, computeTradingScore,
} from "@/lib/trade-calculations"

export function DashboardSection({ trades, account }: { trades: Trade[]; account: TradingAccount }) {
  const stats = useMemo(() => computeAggregateStats(trades, account.initialBalance), [trades, account])
  const equityCurve = useMemo(() => computeEquityCurve(trades, account.initialBalance), [trades, account])
  const calendar = useMemo(() => computeCalendarData(trades), [trades])
  const profile = useMemo(() => computeTradingProfile(trades), [trades])
  const score = useMemo(() => computeTradingScore(profile, stats), [profile, stats])

  const todayTrades = trades.filter((t) => t.createdAt.slice(0, 10) === new Date().toISOString().slice(0, 10))
  const todayResult = todayTrades.reduce((sum, t) => sum + t.resultAmount, 0)
  const riskBreached = todayResult <= -Math.abs(account.maxDailyLoss)

  const balance = account.initialBalance + stats.totalResult
  const balanceChangePercent = account.initialBalance > 0 ? Number(((stats.totalResult / account.initialBalance) * 100).toFixed(1)) : 0

  const radarData = [
    { subject: "Disciplina", value: profile.discipline },
    { subject: "Gestão de Risco", value: profile.riskManagement },
    { subject: "Consistência", value: profile.consistency },
    { subject: "Paciência", value: profile.patience },
    { subject: "Execução", value: profile.execution },
  ]

  return (
    <div className="space-y-5">
      {/* Alerta de risco do dia */}
      {riskBreached && (
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-fin-loss/40 bg-fin-loss/8 p-4 flex items-center gap-3 relative overflow-hidden"
        >
          <div className="absolute inset-0 rounded-2xl border border-fin-loss/50 animate-pulse-soft pointer-events-none" />
          <ShieldAlert className="size-5 text-fin-loss shrink-0" />
          <div>
            <p className="text-sm font-bold text-fin-loss font-sans">Meta de perda diária atingida</p>
            <p className="text-[11px] text-muted-foreground font-sans">Considere parar de operar por hoje e revisar os trades no Histórico.</p>
          </div>
        </motion.div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Saldo total" value={balance.toFixed(2)} prefix="$" change={balanceChangePercent} icon={Wallet} delay={0} />
        <KpiCard label="P&L hoje" value={Math.abs(todayResult).toFixed(2)} prefix={todayResult >= 0 ? "+$" : "-$"} icon={TrendingUp} delay={0.05} />
        <KpiCard label="Win rate" value={stats.winRate.toString()} suffix="%" icon={Percent} delay={0.1} />
        <KpiCard label="Trading Score" value={score.toString()} suffix="/100" icon={Zap} delay={0.15} pulse={score >= 75} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Equity curve */}
        <SectionPanel className="xl:col-span-2 relative overflow-hidden" delay={0.2}>
          <GlowOrb className="w-64 h-64 -top-20 -right-20" style={{ background: C.teal, opacity: 0.04 }} />
          <SectionHeader title="Curva de capital" subtitle="Evolução do saldo trade a trade" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurve} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.teal} stopOpacity={0.35} />
                    <stop offset="100%" stopColor={C.teal} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={C.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: C.tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: C.tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltipContent />} />
                <Area type="monotone" dataKey="value" name="Saldo" stroke={C.teal} strokeWidth={2.5} fill="url(#equityFill)"
                  isAnimationActive animationDuration={1200} animationEasing="ease-out"
                  style={{ filter: "drop-shadow(0 0 6px oklch(0.78 0.16 158 / 0.35))" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionPanel>

        {/* Radar de perfil */}
        <SectionPanel delay={0.25}>
          <SectionHeader title="Perfil de trading" subtitle="Baseado nos seus últimos trades" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke={C.grid} />
                <PolarAngleAxis dataKey="subject" tick={{ fill: C.tick, fontSize: 9.5 }} />
                <Radar dataKey="value" stroke={C.teal} fill={C.teal} fillOpacity={0.28} strokeWidth={2}
                  isAnimationActive animationDuration={1000} animationEasing="ease-out" />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SectionPanel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Calendário heatmap */}
        <SectionPanel className="xl:col-span-2" delay={0.3}>
          <SectionHeader title="Calendário de trades" subtitle="Resultado por dia do mês atual" />
          <CalendarHeatmap calendar={calendar} />
        </SectionPanel>

        {/* Streak + foco da semana */}
        <div className="space-y-5">
          <SectionPanel delay={0.35} className="relative overflow-hidden">
            <div className="flex items-center gap-3">
              <div className="size-11 rounded-xl bg-chart-3/12 flex items-center justify-center shrink-0">
                <Flame className="size-5 text-chart-3" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-sans">Streak atual</p>
                <p className="text-xl font-bold font-mono text-foreground">
                  {stats.currentStreak.count} {stats.currentStreak.type === "win" ? "wins" : stats.currentStreak.type === "loss" ? "losses" : ""}
                </p>
              </div>
            </div>
          </SectionPanel>

          <SectionPanel delay={0.4}>
            <div className="flex items-center gap-2 mb-2">
              <Target className="size-4 text-primary" />
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-sans font-semibold">Foco da semana</p>
            </div>
            <p className="text-[13px] text-foreground font-sans leading-relaxed">{buildWeeklyFocus(trades, stats)}</p>
          </SectionPanel>
        </div>
      </div>
    </div>
  )
}

function CalendarHeatmap({ calendar }: { calendar: Map<string, { result: number; count: number }> }) {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startWeekday = firstDay.getDay()

  const cells: (number | null)[] = Array(startWeekday).fill(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
          <div key={i} className="text-center text-[10px] text-muted-foreground/60 font-sans font-semibold">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          if (day === null) return <div key={i} />
          const dateKey = new Date(year, month, day).toISOString().slice(0, 10)
          const data = calendar.get(dateKey)
          const isToday = day === now.getDate()

          let bg = "bg-muted/20"
          let textColor = "text-muted-foreground/50"
          if (data) {
            if (data.result > 0) { bg = "bg-fin-gain/25 hover:bg-fin-gain/40"; textColor = "text-fin-gain" }
            else if (data.result < 0) { bg = "bg-fin-loss/25 hover:bg-fin-loss/40"; textColor = "text-fin-loss" }
            else { bg = "bg-muted/40"; textColor = "text-foreground" }
          }

          return (
            <motion.div
              key={i}
              whileHover={{ scale: 1.08 }}
              className={`relative aspect-square rounded-lg flex flex-col items-center justify-center ${bg} ${isToday ? "ring-1 ring-primary/60" : ""} transition-colors cursor-default group`}
            >
              <span className={`text-[11px] font-semibold font-mono ${textColor}`}>{day}</span>
              {data && (
                <span className={`text-[8px] font-mono ${textColor} opacity-80`}>
                  {data.result >= 0 ? "+" : ""}{Math.round(data.result)}
                </span>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

function buildWeeklyFocus(trades: Trade[], stats: ReturnType<typeof computeAggregateStats>): string {
  if (trades.length === 0) return "Registre seus primeiros trades para receber recomendações personalizadas aqui."

  const mistakeCounts = new Map<string, number>()
  trades.forEach((t) => t.mistakes?.forEach((m) => mistakeCounts.set(m, (mistakeCounts.get(m) ?? 0) + 1)))
  const topMistake = [...mistakeCounts.entries()].sort((a, b) => b[1] - a[1])[0]

  if (topMistake && topMistake[1] >= 2) {
    const pct = Math.round((topMistake[1] / trades.length) * 100)
    return `Você registrou "${topMistake[0]}" em ${pct}% dos seus trades recentes. Vale revisar esse ponto antes da próxima operação.`
  }

  if (stats.winRate < 40 && trades.length >= 3) {
    return "Seu win rate está abaixo de 40% nos últimos trades. Reavalie se as entradas estão alinhadas com o setup que você mais domina."
  }

  if (stats.currentStreak.type === "win" && stats.currentStreak.count >= 3) {
    return `Você está em uma sequência de ${stats.currentStreak.count} wins. Mantenha o mesmo processo — não aumente o risco por confiança.`
  }

  return "Sem padrões de risco detectados nos últimos trades. Continue registrando para refinar essa análise."
}
