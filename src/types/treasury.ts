export type CorridorId = 'USD/PKR' | 'EUR/USD' | 'GBP/PKR';

export type TaxBracketId =
  | 'pseb_154a_1'
  | 'pseb_concessional_025'
  | 'non_filer_2'
  | 'standard_4';

export type SettlementRail = 'ISO 20022 pacs.008' | 'Polygon USDC';

export type TxStatus = 'Settled' | 'Escrowed' | 'Pending' | 'Failed';

export type RuleStatus = 'Armed' | 'Paused' | 'Triggered';

export type VolatilityBand = 'Low' | 'Moderate' | 'High';

export interface TaxBracketSpec {
  id: TaxBracketId;
  label: string;
  shortLabel: string;
  rate: number;
  statute: string;
}

export interface FxPoint {
  date: string;
  label: string;
  rate: number;
}

export interface FxCorridor {
  id: CorridorId;
  displayLabel: string;
  base: string;
  quote: string;
  spotRate: number;
  defaultThreshold: number;
  change24hPct: number;
  decimals: number;
  series: FxPoint[];
}

export interface LedgerTransaction {
  id: string;
  createdAt: string;
  recipient: string;
  location: string;
  ibanOrWallet: string;
  purposeCode: string;
  corridor: CorridorId;
  grossAmountUsd: number;
  fxRate: number;
  rail: SettlementRail;
  taxBracket: TaxBracketId;
  taxWithheldUsd: number;
  railFeeUsd: number;
  netDisbursementUsd: number;
  netQuoteAmount: number;
  quoteCurrency: string;
  status: TxStatus;
  uetr: string;
  txHash: string;
  digestSha256: string;
  note?: string;
}

export interface HedgingRule {
  id: string;
  recipient: string;
  corridor: CorridorId;
  amountUsd: number;
  operator: '>=' | '<=';
  targetRate: number;
  rail: SettlementRail;
  taxBracket: TaxBracketId;
  status: RuleStatus;
  createdAt: string;
}

export interface PortfolioBalances {
  usdCash: number;
  usdcPolygon: number;
  eurCash: number;
  gbpCash: number;
  pkrOperating: number;
}

export interface PortfolioSnapshot {
  balances: PortfolioBalances;
  totalLiquidityUsd: number;
  totalLiquidityPkrEquiv: number;
  reservedTaxUsd: number;
  armedRulesCount: number;
  transactions: LedgerTransaction[];
  rules: HedgingRule[];
  mode: 'api' | 'simulation';
  updatedAt: string;
}

export interface AgentToolTrace {
  id: string;
  name: string;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
}

export interface AgentMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  timestamp: string;
  traces?: AgentToolTrace[];
  error?: string;
  stateMutated?: boolean;
}

export interface Iso20022Payload {
  txId: string;
  pacs008Xml: string;
  camt053Xml: string;
  uetr: string;
  txHash: string;
  digestSha256: string;
}

export interface RailComparison {
  grossAmountUsd: number;
  spotRate: number;
  swift: {
    fixedFeeUsd: number;
    spreadPct: number;
    slippageUsd: number;
    totalCostUsd: number;
    effectiveRate: number;
    netUsd: number;
    netQuote: number;
    settlementWindow: string;
  };
  polygon: {
    gasFeeUsd: number;
    spreadPct: number;
    slippageUsd: number;
    totalCostUsd: number;
    effectiveRate: number;
    netUsd: number;
    netQuote: number;
    settlementWindow: string;
  };
  savingsUsd: number;
  recommendedRail: SettlementRail;
}

export interface VolatilityMetrics {
  mean: number;
  min: number;
  max: number;
  rangePct: number;
  volatilityIndexPct: number;
  band: VolatilityBand;
  deltaFromMeanPct: number;
  recommendation: 'Convert' | 'Hold' | 'Stage Limit Order';
  rationale: string;
}
