// ─── Journal Bull — Modelo de Dados ────────────────────────────────

export type TradeDirection = "buy" | "sell"
export type TradeSession = "asia" | "london" | "ny"
export type TradeResult = "win" | "loss" | "breakeven"
export type EmotionBefore = "confident" | "anxious" | "neutral" | "revenge" | "tired"

export const ASSETS = ["XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "USDCAD", "AUDUSD", "GBPJPY", "US30", "NAS100"] as const
export type Asset = (typeof ASSETS)[number]

export const SETUPS = [
  "Rompimento de estrutura",
  "Pullback em zona",
  "Reversão em topo/fundo",
  "Continuação de tendência",
  "Order Block",
  "Fair Value Gap",
  "Outro",
] as const
export type Setup = (typeof SETUPS)[number]

export const CONFLUENCES = [
  "Tendência macro a favor",
  "Zona de suporte/resistência",
  "Candle de confirmação",
  "Notícia macro alinhada",
  "Volume confirmando",
] as const

export const MISTAKES = [
  "Sem stop",
  "Moveu o stop",
  "Entrada sem confirmação",
  "Revenge trade",
  "Lote acima do planejado",
  "Operou fora do horário",
  "Operou perto de notícia de alto impacto",
] as const

export interface Trade {
  id: string
  createdAt: string // ISO
  accountId: string

  // Obrigatórios
  asset: Asset
  direction: TradeDirection
  entryPrice: number
  stopLoss: number
  takeProfit: number
  exitPrice: number
  lotSize: number

  // Auto-calculados (persistidos para performance de leitura)
  session: TradeSession
  plannedRR: number
  realizedRR: number
  resultAmount: number
  resultR: number
  resultPercent: number
  result: TradeResult

  // Opcionais — contexto
  setup?: Setup
  confluences?: string[]
  followedPlan?: boolean

  // Opcionais — emocional
  emotionBefore?: EmotionBefore
  movedStopDuring?: boolean
  exitedEarlyDuring?: boolean
  increasedLotDuring?: boolean

  // Opcionais — erros
  mistakes?: string[]

  // Opcionais — outros
  screenshotUrl?: string
  lesson?: string
}

export interface TradingAccount {
  id: string
  name: string
  broker?: string
  initialBalance: number
  currency: string
  maxRiskPerTrade: number // %
  maxDailyLoss: number // valor absoluto
  dailyGoal: number // valor absoluto
  createdAt: string
}

export interface NewTradeInput {
  accountId: string
  asset: Asset
  direction: TradeDirection
  entryPrice: number
  stopLoss: number
  takeProfit: number
  exitPrice: number
  lotSize: number
  setup?: Setup
  confluences?: string[]
  followedPlan?: boolean
  emotionBefore?: EmotionBefore
  movedStopDuring?: boolean
  exitedEarlyDuring?: boolean
  increasedLotDuring?: boolean
  mistakes?: string[]
  screenshotUrl?: string
  lesson?: string
}
