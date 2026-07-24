import type { NewTradeInput, Trade, TradingAccount } from "./trade-types"
import { computeTrade } from "./trade-calculations"

// ───────────────────────────────────────────────────────────────────
// Camada de persistência local. Hoje usa localStorage para você já
// conseguir testar tudo sem depender de backend. Quando o Supabase
// for conectado, só trocamos a implementação destas funções — o
// resto do app (formulários, dashboard) não muda, porque tudo
// conversa só com estas funções.
// ───────────────────────────────────────────────────────────────────

const TRADES_KEY = "journalbull:trades"
const ACCOUNTS_KEY = "journalbull:accounts"
const ACTIVE_ACCOUNT_KEY = "journalbull:activeAccount"

function isBrowser() {
  return typeof window !== "undefined"
}

function readJSON<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJSON<T>(key: string, value: T) {
  if (!isBrowser()) return
  window.localStorage.setItem(key, JSON.stringify(value))
}

// ─── Contas ───────────────────────────────────────────────────────

export function getAccounts(): TradingAccount[] {
  return readJSON<TradingAccount[]>(ACCOUNTS_KEY, [])
}

export function saveAccount(account: TradingAccount) {
  const accounts = getAccounts()
  const idx = accounts.findIndex((a) => a.id === account.id)
  if (idx >= 0) accounts[idx] = account
  else accounts.push(account)
  writeJSON(ACCOUNTS_KEY, accounts)
}

export function getActiveAccountId(): string | null {
  return readJSON<string | null>(ACTIVE_ACCOUNT_KEY, null)
}

export function setActiveAccountId(id: string) {
  writeJSON(ACTIVE_ACCOUNT_KEY, id)
}

export function ensureDefaultAccount(): TradingAccount {
  const accounts = getAccounts()
  if (accounts.length > 0) {
    if (!getActiveAccountId()) setActiveAccountId(accounts[0].id)
    return accounts[0]
  }
  const defaultAccount: TradingAccount = {
    id: crypto.randomUUID(),
    name: "Conta Principal",
    initialBalance: 10000,
    currency: "USD",
    maxRiskPerTrade: 1,
    maxDailyLoss: 300,
    dailyGoal: 200,
    createdAt: new Date().toISOString(),
  }
  saveAccount(defaultAccount)
  setActiveAccountId(defaultAccount.id)
  return defaultAccount
}

// ─── Trades ───────────────────────────────────────────────────────

export function getTrades(accountId?: string): Trade[] {
  const all = readJSON<Trade[]>(TRADES_KEY, [])
  return accountId ? all.filter((t) => t.accountId === accountId) : all
}

export function addTrade(input: NewTradeInput): Trade {
  const trade = computeTrade(input)
  const all = readJSON<Trade[]>(TRADES_KEY, [])
  all.push(trade)
  writeJSON(TRADES_KEY, all)
  return trade
}

export function deleteTrade(id: string) {
  const all = readJSON<Trade[]>(TRADES_KEY, [])
  writeJSON(TRADES_KEY, all.filter((t) => t.id !== id))
}

export function getTradesForToday(accountId: string): Trade[] {
  const todayStr = new Date().toISOString().slice(0, 10)
  return getTrades(accountId).filter((t) => t.createdAt.slice(0, 10) === todayStr)
}

// ─── Seed opcional (dados de exemplo, usado só no onboarding) ─────

export function seedExampleTrades(accountId: string) {
  const existing = getTrades(accountId)
  if (existing.length > 0) return

  const examples: NewTradeInput[] = [
    { accountId, asset: "XAUUSD", direction: "buy", entryPrice: 2385.5, stopLoss: 2380.0, takeProfit: 2398.0, exitPrice: 2397.2, lotSize: 0.5, setup: "Rompimento de estrutura", followedPlan: true, emotionBefore: "confident" },
    { accountId, asset: "XAUUSD", direction: "sell", entryPrice: 2410.0, stopLoss: 2415.0, takeProfit: 2398.0, exitPrice: 2415.0, lotSize: 0.3, setup: "Reversão em topo/fundo", followedPlan: false, emotionBefore: "revenge", mistakes: ["Entrada sem confirmação"] },
    { accountId, asset: "EURUSD", direction: "buy", entryPrice: 1.0820, stopLoss: 1.0800, takeProfit: 1.0870, exitPrice: 1.0865, lotSize: 1, setup: "Pullback em zona", followedPlan: true, emotionBefore: "neutral" },
    { accountId, asset: "XAUUSD", direction: "buy", entryPrice: 2402.0, stopLoss: 2396.0, takeProfit: 2416.0, exitPrice: 2396.0, lotSize: 0.4, setup: "Order Block", followedPlan: true, emotionBefore: "confident", mistakes: [] },
    { accountId, asset: "GBPUSD", direction: "sell", entryPrice: 1.2650, stopLoss: 1.2680, takeProfit: 1.2580, exitPrice: 1.2585, lotSize: 0.6, setup: "Continuação de tendência", followedPlan: true, emotionBefore: "confident" },
  ]

  const now = Date.now()
  examples.forEach((ex, i) => {
    const daysAgo = (examples.length - i) * 1.5
    const date = new Date(now - daysAgo * 86400000)
    const trade = computeTrade(ex, date)
    const all = readJSON<Trade[]>(TRADES_KEY, [])
    all.push(trade)
    writeJSON(TRADES_KEY, all)
  })
}
