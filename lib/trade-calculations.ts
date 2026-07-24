import type { NewTradeInput, Trade, TradeResult, TradeSession } from "./trade-types"

// ─── Cálculos de um trade individual ───────────────────────────────

export function detectSession(date: Date): TradeSession {
  const hourUTC = date.getUTCHours()
  // Ásia: 00-07 UTC | Londres: 07-13 UTC | NY: 13-21 UTC (aprox.)
  if (hourUTC >= 0 && hourUTC < 7) return "asia"
  if (hourUTC >= 7 && hourUTC < 13) return "london"
  return "ny"
}

export function computeTrade(input: NewTradeInput, now: Date = new Date()): Trade {
  const { direction, entryPrice, stopLoss, takeProfit, exitPrice, lotSize } = input

  const riskDistance = Math.abs(entryPrice - stopLoss)
  const rewardDistance = Math.abs(takeProfit - entryPrice)
  const plannedRR = riskDistance > 0 ? Number((rewardDistance / riskDistance).toFixed(2)) : 0

  const priceDelta = direction === "buy" ? exitPrice - entryPrice : entryPrice - exitPrice
  const realizedRR = riskDistance > 0 ? Number((priceDelta / riskDistance).toFixed(2)) : 0

  // Valor monetário aproximado: delta de preço * tamanho do lote * fator de contrato (100 para XAU/forex padrão simplificado)
  const contractFactor = 100
  const resultAmount = Number((priceDelta * lotSize * contractFactor).toFixed(2))
  const resultPercent = entryPrice > 0 ? Number(((priceDelta / entryPrice) * 100).toFixed(2)) : 0

  let result: TradeResult = "breakeven"
  if (resultAmount > 0.5) result = "win"
  else if (resultAmount < -0.5) result = "loss"

  return {
    id: crypto.randomUUID(),
    createdAt: now.toISOString(),
    accountId: input.accountId,
    asset: input.asset,
    direction,
    entryPrice,
    stopLoss,
    takeProfit,
    exitPrice,
    lotSize,
    session: detectSession(now),
    plannedRR,
    realizedRR,
    resultAmount,
    resultR: realizedRR,
    resultPercent,
    result,
    setup: input.setup,
    confluences: input.confluences,
    followedPlan: input.followedPlan,
    emotionBefore: input.emotionBefore,
    movedStopDuring: input.movedStopDuring,
    exitedEarlyDuring: input.exitedEarlyDuring,
    increasedLotDuring: input.increasedLotDuring,
    mistakes: input.mistakes,
    screenshotUrl: input.screenshotUrl,
    lesson: input.lesson,
  }
}

// ─── Métricas agregadas ────────────────────────────────────────────

export interface AggregateStats {
  totalTrades: number
  wins: number
  losses: number
  breakevens: number
  winRate: number
  totalResult: number
  profitFactor: number
  expectancy: number
  maxDrawdown: number
  maxDrawdownPercent: number
  bestTrade: number
  worstTrade: number
  avgWin: number
  avgLoss: number
  payoffRatio: number
  currentStreak: { type: "win" | "loss" | "none"; count: number }
}

export function computeAggregateStats(trades: Trade[], initialBalance: number): AggregateStats {
  if (trades.length === 0) {
    return {
      totalTrades: 0, wins: 0, losses: 0, breakevens: 0, winRate: 0, totalResult: 0,
      profitFactor: 0, expectancy: 0, maxDrawdown: 0, maxDrawdownPercent: 0,
      bestTrade: 0, worstTrade: 0, avgWin: 0, avgLoss: 0, payoffRatio: 0,
      currentStreak: { type: "none", count: 0 },
    }
  }

  const sorted = [...trades].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  const wins = sorted.filter((t) => t.result === "win")
  const losses = sorted.filter((t) => t.result === "loss")
  const breakevens = sorted.filter((t) => t.result === "breakeven")

  const grossProfit = wins.reduce((sum, t) => sum + t.resultAmount, 0)
  const grossLoss = Math.abs(losses.reduce((sum, t) => sum + t.resultAmount, 0))
  const totalResult = sorted.reduce((sum, t) => sum + t.resultAmount, 0)

  const profitFactor = grossLoss > 0 ? Number((grossProfit / grossLoss).toFixed(2)) : grossProfit > 0 ? Infinity : 0
  const expectancy = Number((totalResult / sorted.length).toFixed(2))

  const avgWin = wins.length > 0 ? Number((grossProfit / wins.length).toFixed(2)) : 0
  const avgLoss = losses.length > 0 ? Number((grossLoss / losses.length).toFixed(2)) : 0
  const payoffRatio = avgLoss > 0 ? Number((avgWin / avgLoss).toFixed(2)) : 0

  // Drawdown máximo sobre a curva de equity
  let runningBalance = initialBalance
  let peak = initialBalance
  let maxDrawdown = 0
  for (const t of sorted) {
    runningBalance += t.resultAmount
    if (runningBalance > peak) peak = runningBalance
    const dd = peak - runningBalance
    if (dd > maxDrawdown) maxDrawdown = dd
  }
  const maxDrawdownPercent = peak > 0 ? Number(((maxDrawdown / peak) * 100).toFixed(2)) : 0

  const bestTrade = Math.max(...sorted.map((t) => t.resultAmount))
  const worstTrade = Math.min(...sorted.map((t) => t.resultAmount))

  // Streak atual
  let streakType: "win" | "loss" | "none" = "none"
  let streakCount = 0
  for (let i = sorted.length - 1; i >= 0; i--) {
    const r = sorted[i].result
    if (r === "breakeven") break
    if (streakType === "none") { streakType = r; streakCount = 1 }
    else if (r === streakType) streakCount++
    else break
  }

  return {
    totalTrades: sorted.length,
    wins: wins.length,
    losses: losses.length,
    breakevens: breakevens.length,
    winRate: Number(((wins.length / sorted.length) * 100).toFixed(1)),
    totalResult: Number(totalResult.toFixed(2)),
    profitFactor: profitFactor === Infinity ? 99 : profitFactor,
    expectancy,
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    maxDrawdownPercent,
    bestTrade: Number(bestTrade.toFixed(2)),
    worstTrade: Number(worstTrade.toFixed(2)),
    avgWin, avgLoss, payoffRatio,
    currentStreak: { type: streakType, count: streakCount },
  }
}

// ─── Trading Score (0-100) — métrica proprietária ──────────────────

export interface TradingProfile {
  discipline: number
  riskManagement: number
  consistency: number
  patience: number
  execution: number
}

export function computeTradingProfile(trades: Trade[]): TradingProfile {
  if (trades.length === 0) {
    return { discipline: 50, riskManagement: 50, consistency: 50, patience: 50, execution: 50 }
  }

  const withOptional = trades.filter((t) => t.followedPlan !== undefined)
  const discipline = withOptional.length > 0
    ? Math.round((withOptional.filter((t) => t.followedPlan).length / withOptional.length) * 100)
    : 60

  const stopViolations = trades.filter((t) => t.mistakes?.includes("Moveu o stop") || t.mistakes?.includes("Sem stop")).length
  const riskManagement = Math.max(0, Math.round(100 - (stopViolations / trades.length) * 150))

  const rrValues = trades.map((t) => t.realizedRR)
  const avgRR = rrValues.reduce((a, b) => a + b, 0) / rrValues.length
  const variance = rrValues.reduce((sum, v) => sum + Math.abs(v - avgRR), 0) / rrValues.length
  const consistency = Math.max(0, Math.min(100, Math.round(100 - variance * 15)))

  const revengeOrEarly = trades.filter((t) => t.mistakes?.includes("Revenge trade") || t.exitedEarlyDuring).length
  const patience = Math.max(0, Math.round(100 - (revengeOrEarly / trades.length) * 150))

  const lotViolations = trades.filter((t) => t.mistakes?.includes("Lote acima do planejado") || t.increasedLotDuring).length
  const execution = Math.max(0, Math.round(100 - (lotViolations / trades.length) * 150))

  return { discipline, riskManagement, consistency, patience, execution }
}

export function computeTradingScore(profile: TradingProfile, stats: AggregateStats): number {
  const profileAvg = (profile.discipline + profile.riskManagement + profile.consistency + profile.patience + profile.execution) / 5
  const winRateScore = Math.min(100, stats.winRate * 1.4)
  const pfScore = Math.min(100, stats.profitFactor * 40)
  const score = profileAvg * 0.5 + winRateScore * 0.25 + pfScore * 0.25
  return Math.round(Math.max(0, Math.min(100, score)))
}

// ─── Equity curve para gráfico ──────────────────────────────────────

export function computeEquityCurve(trades: Trade[], initialBalance: number) {
  const sorted = [...trades].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  let running = initialBalance
  const points = [{ date: "Início", value: running }]
  for (const t of sorted) {
    running += t.resultAmount
    points.push({
      date: new Date(t.createdAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      value: Number(running.toFixed(2)),
    })
  }
  return points
}

// ─── Heatmap do calendário ──────────────────────────────────────────

export function computeCalendarData(trades: Trade[]) {
  const map = new Map<string, { result: number; count: number }>()
  for (const t of trades) {
    const day = new Date(t.createdAt).toISOString().slice(0, 10)
    const existing = map.get(day) ?? { result: 0, count: 0 }
    existing.result += t.resultAmount
    existing.count += 1
    map.set(day, existing)
  }
  return map
}
