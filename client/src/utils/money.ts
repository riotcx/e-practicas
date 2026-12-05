// ============================================================================
// WORK OS — MOTOR MONETARIO Y ARITMÉTICA FINANCIERA SEGURA
// Prevención de errores de punto flotante, formateo estricto CLP / USD / EUR
// ============================================================================

export type Currency = "CLP" | "USD" | "EUR";

/**
 * Formatea un monto con símbolo y separadores de miles/decimales según la divisa.
 * CLP: sin decimales (ej. $1.500.000)
 * USD / EUR: con 2 decimales (ej. US$1,500.00 / €1.500,00)
 */
export function formatMoney(amount: number | null | undefined, currency: Currency = "CLP"): string {
  const value = typeof amount === "number" && !isNaN(amount) ? amount : 0;

  if (currency === "CLP") {
    // Redondear a entero para CLP
    const rounded = Math.round(value);
    const parts = new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(rounded);
    return parts;
  }

  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(value);
  }

  if (currency === "EUR") {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      maximumFractionDigits: 2,
      minimumFractionDigits: 2,
    }).format(value);
  }

  return `$${value.toLocaleString()}`;
}

/**
 * Formato compacto para dashboards y tarjetas KPI (ej: $1.2M, $450K).
 */
export function formatMoneyCompact(amount: number | null | undefined, currency: Currency = "CLP"): string {
  const value = typeof amount === "number" && !isNaN(amount) ? amount : 0;
  const absVal = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (currency === "CLP") {
    if (absVal >= 1_000_000_000) {
      return `${sign}${(absVal / 1_000_000_000).toFixed(1)}B CLP`;
    }
    if (absVal >= 1_000_000) {
      return `${sign}$${(absVal / 1_000_000).toFixed(1)}M`;
    }
    if (absVal >= 1_000) {
      return `${sign}$${(absVal / 1_000).toFixed(0)}K`;
    }
    return formatMoney(value, "CLP");
  }

  if (currency === "USD") {
    if (absVal >= 1_000_000) {
      return `${sign}$${(absVal / 1_000_000).toFixed(1)}M USD`;
    }
    if (absVal >= 1_000) {
      return `${sign}$${(absVal / 1_000).toFixed(1)}K USD`;
    }
    return formatMoney(value, "USD");
  }

  return formatMoney(value, currency);
}

/**
 * Convierte un monto a unidades menores (centavos para USD/EUR, unidad entera para CLP)
 * para evitar imprecisiones de punto flotante en cálculos.
 */
export function toMinorUnits(amount: number, currency: Currency): number {
  if (currency === "CLP") {
    return Math.round(amount);
  }
  return Math.round((amount + Number.EPSILON) * 100);
}

/**
 * Convierte de unidades menores de vuelta al valor principal.
 */
export function fromMinorUnits(minorUnits: number, currency: Currency): number {
  if (currency === "CLP") {
    return minorUnits;
  }
  return minorUnits / 100;
}

/**
 * División segura para ratios y porcentajes (evita división por cero y NaN).
 */
export function safeDivide(numerator: number, denominator: number, fallback: number = 0): number {
  if (!denominator || isNaN(denominator) || denominator === 0) {
    return fallback;
  }
  const result = numerator / denominator;
  return isNaN(result) || !isFinite(result) ? fallback : result;
}

/**
 * Saldo pendiente seguro con invariante: nunca menor a cero ni superior al total.
 */
export function calculateRemaining(total: number, paid: number): number {
  const safeTotal = Math.max(0, total || 0);
  const safePaid = Math.max(0, paid || 0);
  const diff = safeTotal - safePaid;
  return Math.max(0, diff);
}

/**
 * Calcula margen de ganancia neto en porcentaje.
 * Margen = ((Ingresos - Gastos) / Ingresos) * 100
 */
export function calculateMarginPct(income: number, expenses: number): number {
  if (!income || income <= 0) return 0;
  const net = income - expenses;
  return Math.round(safeDivide(net, income, 0) * 100);
}

/**
 * Cálculo de varianza presupuestaria:
 * Varianza absoluta = Presupuestado - Ejecutado (positivo significa ahorro, negativo significa sobrecosto)
 * Varianza % = (Ejecutado / Presupuestado) * 100
 */
export function calculateBudgetVariance(budgeted: number, executed: number): {
  variance: number;
  variancePct: number;
  isOverBudget: boolean;
} {
  const safeBudgeted = Math.max(0, budgeted || 0);
  const safeExecuted = Math.max(0, executed || 0);
  const variance = safeBudgeted - safeExecuted;
  const variancePct = safeBudgeted > 0 ? Math.round((safeExecuted / safeBudgeted) * 100) : 0;
  const isOverBudget = safeExecuted > safeBudgeted;

  return {
    variance,
    variancePct,
    isOverBudget,
  };
}

/**
 * Agrupa sumas de montos por divisa de forma segura.
 */
export function groupTotalsByCurrency<T>(
  items: T[],
  getAmount: (item: T) => number,
  getCurrency: (item: T) => Currency
): Record<Currency, number> {
  const totals: Record<Currency, number> = {
    CLP: 0,
    USD: 0,
    EUR: 0,
  };

  for (const item of items) {
    const curr = getCurrency(item) || "CLP";
    const amt = getAmount(item) || 0;
    if (totals[curr] !== undefined) {
      totals[curr] += amt;
    }
  }

  return totals;
}
