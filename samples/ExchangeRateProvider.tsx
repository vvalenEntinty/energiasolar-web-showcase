'use client'

import { createContext, useContext } from 'react'
import { formatPrice, formatUSD } from '@/lib/utils'

type ExchangeRateContextValue = {
  rate: number | null  // null = API no disponible
  updatedAt: string
  /** Convierte un monto USD al display correcto: ARS si hay cotización, USD si no */
  displayPrice: (usd: number) => string
  /** Convierte USD → ARS numérico (solo si rate disponible, sino devuelve el USD tal cual) */
  toArs: (usd: number) => number
}

const ExchangeRateContext = createContext<ExchangeRateContextValue>({
  rate: null,
  updatedAt: '',
  displayPrice: (usd) => formatUSD(usd),
  toArs: (usd) => usd,
})

export function ExchangeRateProvider({
  children,
  rate,
  updatedAt,
}: {
  children: React.ReactNode
  rate: number | null
  updatedAt: string
}) {
  const toArs = (usd: number) => (rate !== null ? usd * rate : usd)

  const displayPrice = (usd: number) =>
    rate !== null ? formatPrice(usd * rate) : formatUSD(usd)

  return (
    <ExchangeRateContext.Provider value={{ rate, updatedAt, displayPrice, toArs }}>
      {children}
    </ExchangeRateContext.Provider>
  )
}

export function useExchangeRate() {
  return useContext(ExchangeRateContext)
}

// Mantener compatibilidad con el helper anterior (ya no necesario fuera del provider)
export function usdToArs(usd: number, rate: number | null): number {
  return rate !== null ? usd * rate : usd
}
