"use client"

import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import {
  ArrowUpRight, ArrowDownRight, ChevronDown, Check, Upload, Smile, Frown,
  Meh, Flame, BatteryLow, X, TrendingUp, TrendingDown, Target, Sparkles,
} from "lucide-react"
import { C, CARD_SHADOW, EASE_OUT, SectionPanel, SectionHeader } from "./shared"
import {
  ASSETS, SETUPS, CONFLUENCES, MISTAKES,
  type Asset, type Setup, type EmotionBefore, type NewTradeInput,
} from "@/lib/trade-types"
import { computeTrade, detectSession } from "@/lib/trade-calculations"
import { addTrade } from "@/lib/trade-storage"

const EMOTIONS: { id: EmotionBefore; label: string; icon: React.ElementType }[] = [
  { id: "confident", label: "Confiante", icon: Smile },
  { id: "neutral", label: "Neutro", icon: Meh },
  { id: "anxious", label: "Ansioso", icon: Frown },
  { id: "revenge", label: "Revenge", icon: Flame },
  { id: "tired", label: "Cansado", icon: BatteryLow },
]

const SESSION_LABEL: Record<string, string> = { asia: "Ásia", london: "Londres", ny: "Nova York" }

function FieldShell({ label, children, mono = false }: { label: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <label className="text-[11px] font-semibold tracking-[0.06em] uppercase text-muted-foreground mb-1.5 block font-sans">
        {label}
      </label>
      {children}
    </div>
  )
}

const inputClass =
  "w-full rounded-xl bg-input/60 border border-border/60 px-3.5 py-2.5 text-sm text-foreground font-mono placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 transition-all duration-200"

export function NewTradeForm({ accountId, onSaved }: { accountId: string; onSaved?: () => void }) {
  // Obrigatórios
  const [asset, setAsset] = useState<Asset>("XAUUSD")
  const [direction, setDirection] = useState<"buy" | "sell">("buy")
  const [entryPrice, setEntryPrice] = useState("")
  const [stopLoss, setStopLoss] = useState("")
  const [takeProfit, setTakeProfit] = useState("")
  const [exitPrice, setExitPrice] = useState("")
  const [lotSize, setLotSize] = useState("")

  // Opcionais
  const [showDetails, setShowDetails] = useState(false)
  const [setup, setSetup] = useState<Setup | undefined>(undefined)
  const [confluences, setConfluences] = useState<string[]>([])
  const [followedPlan, setFollowedPlan] = useState<boolean | undefined>(undefined)
  const [emotionBefore, setEmotionBefore] = useState<EmotionBefore | undefined>(undefined)
  const [movedStop, setMovedStop] = useState(false)
  const [exitedEarly, setExitedEarly] = useState(false)
  const [increasedLot, setIncreasedLot] = useState(false)
  const [mistakes, setMistakes] = useState<string[]>([])
  const [lesson, setLesson] = useState("")

  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  const numericValid = useMemo(() => {
    const n = [entryPrice, stopLoss, takeProfit, exitPrice, lotSize].map(Number)
    return n.every((v) => !Number.isNaN(v) && v > 0) && entryPrice !== "" && stopLoss !== "" && takeProfit !== "" && exitPrice !== "" && lotSize !== ""
  }, [entryPrice, stopLoss, takeProfit, exitPrice, lotSize])

  const preview = useMemo(() => {
    if (!numericValid) return null
    const input: NewTradeInput = {
      accountId, asset, direction,
      entryPrice: Number(entryPrice), stopLoss: Number(stopLoss),
      takeProfit: Number(takeProfit), exitPrice: Number(exitPrice), lotSize: Number(lotSize),
    }
    return computeTrade(input, new Date())
  }, [numericValid, accountId, asset, direction, entryPrice, stopLoss, takeProfit, exitPrice, lotSize])

  function toggleFrom(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item])
  }

  function resetForm() {
    setEntryPrice(""); setStopLoss(""); setTakeProfit(""); setExitPrice(""); setLotSize("")
    setSetup(undefined); setConfluences([]); setFollowedPlan(undefined)
    setEmotionBefore(undefined); setMovedStop(false); setExitedEarly(false); setIncreasedLot(false)
    setMistakes([]); setLesson(""); setShowDetails(false)
  }

  function handleSave() {
    if (!numericValid) return
    setSaving(true)
    const input: NewTradeInput = {
      accountId, asset, direction,
      entryPrice: Number(entryPrice), stopLoss: Number(stopLoss),
      takeProfit: Number(takeProfit), exitPrice: Number(exitPrice), lotSize: Number(lotSize),
      setup, confluences: confluences.length ? confluences : undefined,
      followedPlan, emotionBefore,
      movedStopDuring: movedStop || undefined,
      exitedEarlyDuring: exitedEarly || undefined,
      increasedLotDuring: increasedLot || undefined,
      mistakes: mistakes.length ? mistakes : undefined,
      lesson: lesson || undefined,
    }
    setTimeout(() => {
      addTrade(input)
      setSaving(false)
      setSaved(true)
      onSaved?.()
      setTimeout(() => { setSaved(false); resetForm() }, 1400)
    }, 400)
  }

  const isWin = preview && preview.resultAmount > 0.5
  const isLoss = preview && preview.resultAmount < -0.5

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
      {/* ─── Formulário principal ─── */}
      <SectionPanel className="xl:col-span-2 relative overflow-hidden">
        <SectionHeader title="Registrar novo trade" subtitle="Só o essencial é obrigatório — o resto é com você" />

        {/* Direção — toggle grande e visual */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          {(["buy", "sell"] as const).map((d) => {
            const active = direction === d
            const Icon = d === "buy" ? TrendingUp : TrendingDown
            return (
              <button
                key={d}
                onClick={() => setDirection(d)}
                className={`relative flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold font-sans transition-all duration-250 border overflow-hidden ${
                  active
                    ? d === "buy"
                      ? "text-fin-gain border-fin-gain/40 bg-fin-gain/10"
                      : "text-fin-loss border-fin-loss/40 bg-fin-loss/10"
                    : "text-muted-foreground border-border/50 hover:bg-accent/30"
                }`}
              >
                {active && (
                  <motion.div layoutId="direction-glow" className="absolute inset-0" style={{
                    boxShadow: d === "buy" ? "0 0 24px -6px oklch(0.76 0.16 162 / 0.35) inset" : "0 0 24px -6px oklch(0.62 0.22 18 / 0.35) inset",
                  }} />
                )}
                <Icon className="size-4 relative z-10" />
                <span className="relative z-10">{d === "buy" ? "Compra" : "Venda"}</span>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
          <FieldShell label="Ativo">
            <select value={asset} onChange={(e) => setAsset(e.target.value as Asset)} className={inputClass}>
              {ASSETS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </FieldShell>
          <FieldShell label="Tamanho (lote)">
            <input className={inputClass} type="number" step="0.01" placeholder="0.50" value={lotSize} onChange={(e) => setLotSize(e.target.value)} />
          </FieldShell>
          <FieldShell label="Sessão">
            <div className={`${inputClass} flex items-center text-muted-foreground/70`}>
              {SESSION_LABEL[detectSession(new Date())]} <span className="ml-1.5 text-[10px] opacity-60">(auto)</span>
            </div>
          </FieldShell>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
          <FieldShell label="Entrada">
            <input className={inputClass} type="number" step="0.01" placeholder="2385.50" value={entryPrice} onChange={(e) => setEntryPrice(e.target.value)} />
          </FieldShell>
          <FieldShell label="Stop loss">
            <input className={inputClass} type="number" step="0.01" placeholder="2380.00" value={stopLoss} onChange={(e) => setStopLoss(e.target.value)} />
          </FieldShell>
          <FieldShell label="Alvo (TP)">
            <input className={inputClass} type="number" step="0.01" placeholder="2398.00" value={takeProfit} onChange={(e) => setTakeProfit(e.target.value)} />
          </FieldShell>
          <FieldShell label="Saída real">
            <input className={inputClass} type="number" step="0.01" placeholder="2397.20" value={exitPrice} onChange={(e) => setExitPrice(e.target.value)} />
          </FieldShell>
        </div>

        {/* Botão expandir opcionais */}
        <button
          onClick={() => setShowDetails((v) => !v)}
          className="flex items-center gap-1.5 text-[12px] font-semibold text-primary hover:text-primary/80 transition-colors font-sans mb-2"
        >
          <Sparkles className="size-3.5" />
          {showDetails ? "Ocultar detalhes" : "+ Adicionar detalhes (opcional)"}
          <motion.div animate={{ rotate: showDetails ? 180 : 0 }} transition={{ duration: 0.25 }}>
            <ChevronDown className="size-3.5" />
          </motion.div>
        </button>

        <AnimatePresence initial={false}>
          {showDetails && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="overflow-hidden"
            >
              <div className="pt-4 space-y-5 border-t border-border/40 mt-3">
                {/* Setup + seguiu plano */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldShell label="Setup utilizado">
                    <select value={setup ?? ""} onChange={(e) => setSetup((e.target.value || undefined) as Setup | undefined)} className={inputClass}>
                      <option value="">Selecionar...</option>
                      {SETUPS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </FieldShell>
                  <FieldShell label="Seguiu o plano à risca?">
                    <div className="flex gap-2">
                      {[true, false].map((v) => (
                        <button key={String(v)} onClick={() => setFollowedPlan(v)}
                          className={`flex-1 rounded-xl py-2.5 text-xs font-semibold font-sans border transition-all ${
                            followedPlan === v ? (v ? "bg-fin-gain/10 border-fin-gain/40 text-fin-gain" : "bg-fin-loss/10 border-fin-loss/40 text-fin-loss") : "border-border/50 text-muted-foreground hover:bg-accent/30"
                          }`}>
                          {v ? "Sim" : "Não"}
                        </button>
                      ))}
                    </div>
                  </FieldShell>
                </div>

                {/* Confluências */}
                <FieldShell label="Confluências marcadas">
                  <div className="flex flex-wrap gap-2">
                    {CONFLUENCES.map((c) => (
                      <button key={c} onClick={() => toggleFrom(confluences, setConfluences, c)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold font-sans border transition-all ${
                          confluences.includes(c) ? "bg-primary/12 border-primary/40 text-primary" : "border-border/50 text-muted-foreground hover:bg-accent/30"
                        }`}>
                        {c}
                      </button>
                    ))}
                  </div>
                </FieldShell>

                {/* Estado emocional */}
                <FieldShell label="Como você estava antes de entrar?">
                  <div className="grid grid-cols-5 gap-2">
                    {EMOTIONS.map(({ id, label, icon: Icon }) => (
                      <button key={id} onClick={() => setEmotionBefore(id)}
                        className={`flex flex-col items-center gap-1.5 rounded-xl py-3 border transition-all ${
                          emotionBefore === id ? "bg-primary/10 border-primary/40 text-primary" : "border-border/50 text-muted-foreground hover:bg-accent/30"
                        }`}>
                        <Icon className="size-4" />
                        <span className="text-[9px] font-semibold font-sans">{label}</span>
                      </button>
                    ))}
                  </div>
                </FieldShell>

                {/* Durante o trade */}
                <FieldShell label="Durante o trade">
                  <div className="flex flex-wrap gap-2">
                    <ToggleChip active={movedStop} onClick={() => setMovedStop((v) => !v)} label="Mexi no stop" />
                    <ToggleChip active={exitedEarly} onClick={() => setExitedEarly((v) => !v)} label="Saí antes da hora" />
                    <ToggleChip active={increasedLot} onClick={() => setIncreasedLot((v) => !v)} label="Aumentei o lote no meio" />
                  </div>
                </FieldShell>

                {/* Erros comuns */}
                <FieldShell label="Erros cometidos (se houver)">
                  <div className="flex flex-wrap gap-2">
                    {MISTAKES.map((m) => (
                      <button key={m} onClick={() => toggleFrom(mistakes, setMistakes, m)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold font-sans border transition-all ${
                          mistakes.includes(m) ? "bg-fin-loss/10 border-fin-loss/40 text-fin-loss" : "border-border/50 text-muted-foreground hover:bg-accent/30"
                        }`}>
                        {m}
                      </button>
                    ))}
                  </div>
                </FieldShell>

                {/* Print + lição */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FieldShell label="Print do gráfico">
                    <div className="rounded-xl border border-dashed border-border/60 py-5 flex flex-col items-center justify-center gap-1.5 text-muted-foreground/70 hover:border-primary/40 hover:text-primary/80 transition-all cursor-pointer">
                      <Upload className="size-4" />
                      <span className="text-[11px] font-sans">Arraste ou clique para anexar</span>
                    </div>
                  </FieldShell>
                  <FieldShell label="Lição do dia (1 linha)">
                    <input className="w-full rounded-xl bg-input/60 border border-border/60 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all font-sans"
                      placeholder="Ex: esperar o candle fechar antes de entrar" value={lesson} onChange={(e) => setLesson(e.target.value)} />
                  </FieldShell>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Botão salvar */}
        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={!numericValid || saving}
            className="relative flex-1 md:flex-none md:px-8 rounded-xl bg-primary text-primary-foreground font-bold text-sm py-3.5 font-sans disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 hover:brightness-110 glow-teal-sm overflow-hidden"
          >
            <AnimatePresence mode="wait">
              {saved ? (
                <motion.span key="saved" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="flex items-center justify-center gap-2">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ duration: 0.4 }} className="flex items-center justify-center size-5 rounded-full bg-primary-foreground/20">
                    <Check className="size-3.5" />
                  </motion.span>
                  Trade salvo!
                </motion.span>
              ) : (
                <motion.span key="save" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {saving ? "Salvando..." : "Salvar trade"}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          {!numericValid && <span className="text-[11px] text-muted-foreground font-sans">Preencha os campos obrigatórios para salvar</span>}
        </div>
      </SectionPanel>

      {/* ─── Preview em tempo real ─── */}
      <SectionPanel delay={0.25} className="relative overflow-hidden">
        <SectionHeader title="Prévia do resultado" subtitle="Calculado automaticamente" />
        {preview ? (
          <motion.div key={`${entryPrice}-${stopLoss}-${takeProfit}-${exitPrice}-${lotSize}`} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="space-y-4">
            <div className={`rounded-2xl p-5 text-center border ${
              isWin ? "bg-fin-gain/8 border-fin-gain/30" : isLoss ? "bg-fin-loss/8 border-fin-loss/30" : "bg-muted/30 border-border/50"
            }`}>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-sans mb-1.5">Resultado projetado</p>
              <p className={`text-3xl font-bold font-mono tracking-tighter ${isWin ? "text-fin-gain" : isLoss ? "text-fin-loss" : "text-foreground"}`}>
                {preview.resultAmount >= 0 ? "+" : ""}{preview.resultAmount.toLocaleString("pt-BR", { style: "currency", currency: "USD" })}
              </p>
              <div className="flex items-center justify-center gap-1.5 mt-2">
                {isWin ? <ArrowUpRight className="size-3.5 text-fin-gain" /> : isLoss ? <ArrowDownRight className="size-3.5 text-fin-loss" /> : null}
                <span className={`text-xs font-semibold font-mono ${isWin ? "text-fin-gain" : isLoss ? "text-fin-loss" : "text-muted-foreground"}`}>
                  {preview.resultPercent >= 0 ? "+" : ""}{preview.resultPercent}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <MiniStat label="R:R planejado" value={`${preview.plannedRR}R`} icon={Target} />
              <MiniStat label="R:R realizado" value={`${preview.realizedRR >= 0 ? "+" : ""}${preview.realizedRR}R`} icon={preview.realizedRR >= 0 ? TrendingUp : TrendingDown} />
            </div>

            <div className="rounded-xl bg-muted/20 border border-border/40 p-3.5 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground font-sans">Classificação</span>
              <span className={`text-xs font-bold font-sans px-2.5 py-1 rounded-lg ${
                isWin ? "bg-fin-gain/15 text-fin-gain" : isLoss ? "bg-fin-loss/15 text-fin-loss" : "bg-muted text-muted-foreground"
              }`}>
                {isWin ? "WIN" : isLoss ? "LOSS" : "BREAKEVEN"}
              </span>
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-col items-center justify-center py-14 text-center gap-2 text-muted-foreground/50">
            <Target className="size-8" />
            <p className="text-xs font-sans">Preencha entrada, stop, alvo e saída<br />para ver o resultado calculado</p>
          </div>
        )}
      </SectionPanel>
    </div>
  )
}

function MiniStat({ label, value, icon: Icon }: { label: string; value: string; icon: React.ElementType }) {
  return (
    <div className="rounded-xl bg-muted/20 border border-border/40 p-3.5">
      <div className="flex items-center gap-1.5 text-muted-foreground mb-1.5">
        <Icon className="size-3" />
        <span className="text-[10px] uppercase tracking-wider font-sans">{label}</span>
      </div>
      <p className="text-base font-bold font-mono text-foreground">{value}</p>
    </div>
  )
}

function ToggleChip({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold font-sans border transition-all flex items-center gap-1.5 ${
      active ? "bg-chart-3/12 border-chart-3/40 text-chart-3" : "border-border/50 text-muted-foreground hover:bg-accent/30"
    }`}>
      {active && <X className="size-3" />}
      {label}
    </button>
  )
}
