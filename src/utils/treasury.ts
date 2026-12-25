import type {
  CorridorId,
  FxCorridor,
  FxPoint,
  HedgingRule,
  Iso20022Payload,
  LedgerTransaction,
  PortfolioBalances,
  RailComparison,
  SettlementRail,
  TaxBracketId,
  TaxBracketSpec,
  VolatilityBand,
  VolatilityMetrics,
} from '../types/treasury.ts';

export const TAX_BRACKETS: Record<TaxBracketId, TaxBracketSpec> = {
  pseb_154a_1: {
    id: 'pseb_154a_1',
    label: 'Section 154A — PSEB Standard IT Export (1.0%)',
    shortLabel: '1.0% PSEB',
    rate: 0.01,
    statute: 'ITO 2001 Sec 154A',
  },
  pseb_concessional_025: {
    id: 'pseb_concessional_025',
    label: 'Section 154A(2) — PSEB Registered Concessional (0.25%)',
    shortLabel: '0.25% PSEB',
    rate: 0.0025,
    statute: 'ITO 2001 Sec 154A(2)',
  },
  non_filer_2: {
    id: 'non_filer_2',
    label: 'Unregistered / Non-Filer Export Deduction (2.0%)',
    shortLabel: '2.0% Non-Filer',
    rate: 0.02,
    statute: 'ITO 2001 10th Sch.',
  },
  standard_4: {
    id: 'standard_4',
    label: 'Standard Cross-Border Service Bracket (4.0%)',
    shortLabel: '4.0% Standard',
    rate: 0.04,
    statute: 'ITO 2001 Sec 153',
  },
};

export const TAX_BRACKET_LIST: TaxBracketSpec[] = [
  TAX_BRACKETS.pseb_154a_1,
  TAX_BRACKETS.pseb_concessional_025,
  TAX_BRACKETS.non_filer_2,
  TAX_BRACKETS.standard_4,
];

export const SEED_PORTFOLIO_BALANCES: PortfolioBalances = {
  usdCash: 142800.0,
  usdcPolygon: 68450.0,
  eurCash: 28500.0,
  gbpCash: 14200.0,
  pkrOperating: 6420000.0,
};

export const SEED_CORRIDORS: Record<CorridorId, FxCorridor> = {
  'USD/PKR': {
    id: 'USD/PKR',
    displayLabel: 'USD → PKR',
    base: 'USD',
    quote: 'PKR',
    spotRate: 278.42,
    defaultThreshold: 280.0,
    change24hPct: 0.24,
    decimals: 2,
    series: [
      { date: '2026-12-19', label: 'Dec 19', rate: 277.65 },
      { date: '2026-12-20', label: 'Dec 20', rate: 277.88 },
      { date: '2026-12-21', label: 'Dec 21', rate: 278.15 },
      { date: '2026-12-22', label: 'Dec 22', rate: 277.94 },
      { date: '2026-12-23', label: 'Dec 23', rate: 278.62 },
      { date: '2026-12-24', label: 'Dec 24', rate: 278.18 },
      { date: '2026-12-25', label: 'Dec 25', rate: 278.42 },
    ],
  },
  'EUR/USD': {
    id: 'EUR/USD',
    displayLabel: 'EUR → USD',
    base: 'EUR',
    quote: 'USD',
    spotRate: 1.0842,
    defaultThreshold: 1.092,
    change24hPct: -0.18,
    decimals: 4,
    series: [
      { date: '2026-12-19', label: 'Dec 19', rate: 1.0894 },
      { date: '2026-12-20', label: 'Dec 20', rate: 1.0872 },
      { date: '2026-12-21', label: 'Dec 21', rate: 1.0815 },
      { date: '2026-12-22', label: 'Dec 22', rate: 1.0836 },
      { date: '2026-12-23', label: 'Dec 23', rate: 1.0888 },
      { date: '2026-12-24', label: 'Dec 24', rate: 1.0861 },
      { date: '2026-12-25', label: 'Dec 25', rate: 1.0842 },
    ],
  },
  'GBP/PKR': {
    id: 'GBP/PKR',
    displayLabel: 'GBP → PKR',
    base: 'GBP',
    quote: 'PKR',
    spotRate: 352.18,
    defaultThreshold: 356.0,
    change24hPct: 0.41,
    decimals: 2,
    series: [
      { date: '2026-12-19', label: 'Dec 19', rate: 349.85 },
      { date: '2026-12-20', label: 'Dec 20', rate: 350.92 },
      { date: '2026-12-21', label: 'Dec 21', rate: 353.1 },
      { date: '2026-12-22', label: 'Dec 22', rate: 351.05 },
      { date: '2026-12-23', label: 'Dec 23', rate: 350.48 },
      { date: '2026-12-24', label: 'Dec 24', rate: 350.74 },
      { date: '2026-12-25', label: 'Dec 25', rate: 352.18 },
    ],
  },
};

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundRate(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function calculateTaxWithholding(
  grossAmountUsd: number,
  bracketId: TaxBracketId,
  spotRate: number
): {
  bracket: TaxBracketSpec;
  taxWithheldUsd: number;
  taxWithheldQuote: number;
  netAfterTaxUsd: number;
  netAfterTaxQuote: number;
} {
  const safeGross = Number.isFinite(grossAmountUsd) && grossAmountUsd > 0 ? grossAmountUsd : 0;
  const safeRate = Number.isFinite(spotRate) && spotRate > 0 ? spotRate : 1;
  const bracket = TAX_BRACKETS[bracketId] ?? TAX_BRACKETS.pseb_154a_1;
  const taxWithheldUsd = roundMoney(safeGross * bracket.rate);
  const netAfterTaxUsd = roundMoney(safeGross - taxWithheldUsd);
  return {
    bracket,
    taxWithheldUsd,
    taxWithheldQuote: roundMoney(taxWithheldUsd * safeRate),
    netAfterTaxUsd,
    netAfterTaxQuote: roundMoney(netAfterTaxUsd * safeRate),
  };
}

export function compareSettlementRails(
  grossAmountUsd: number,
  spotRate: number
): RailComparison {
  const safeGross = Number.isFinite(grossAmountUsd) && grossAmountUsd > 0 ? grossAmountUsd : 0;
  const safeRate = Number.isFinite(spotRate) && spotRate > 0 ? spotRate : 1;

  // Institutional baseline:
  // SWIFT ISO 20022 pacs.008: $28 correspondent wire fee + 1.35% FX spread slippage
  const swiftFixedFeeUsd = safeGross > 0 ? 28.0 : 0;
  const swiftSpreadPct = 1.35;
  const swiftSlippageUsd = roundMoney(safeGross * (swiftSpreadPct / 100));
  const swiftTotalCostUsd = roundMoney(swiftFixedFeeUsd + swiftSlippageUsd);
  const swiftNetUsd = roundMoney(Math.max(0, safeGross - swiftTotalCostUsd));
  const swiftEffectiveRate = roundRate(safeRate * (1 - swiftSpreadPct / 100), safeRate < 10 ? 4 : 2);

  // Polygon USDC rail: ~$0.08 gas + 0.28% local PKR/fiat off-ramp spread
  const polygonGasFeeUsd = safeGross > 0 ? 0.08 : 0;
  const polygonSpreadPct = 0.28;
  const polygonSlippageUsd = roundMoney(safeGross * (polygonSpreadPct / 100));
  const polygonTotalCostUsd = roundMoney(polygonGasFeeUsd + polygonSlippageUsd);
  const polygonNetUsd = roundMoney(Math.max(0, safeGross - polygonTotalCostUsd));
  const polygonEffectiveRate = roundRate(
    safeRate * (1 - polygonSpreadPct / 100),
    safeRate < 10 ? 4 : 2
  );

  const savingsUsd = roundMoney(swiftTotalCostUsd - polygonTotalCostUsd);
  const recommendedRail: SettlementRail =
    polygonTotalCostUsd <= swiftTotalCostUsd ? 'Polygon USDC' : 'ISO 20022 pacs.008';

  return {
    grossAmountUsd: roundMoney(safeGross),
    spotRate: safeRate,
    swift: {
      fixedFeeUsd: swiftFixedFeeUsd,
      spreadPct: swiftSpreadPct,
      slippageUsd: swiftSlippageUsd,
      totalCostUsd: swiftTotalCostUsd,
      effectiveRate: swiftEffectiveRate,
      netUsd: swiftNetUsd,
      netQuote: roundMoney(swiftNetUsd * safeRate),
      settlementWindow: 'T+2 to T+3 business days',
    },
    polygon: {
      gasFeeUsd: polygonGasFeeUsd,
      spreadPct: polygonSpreadPct,
      slippageUsd: polygonSlippageUsd,
      totalCostUsd: polygonTotalCostUsd,
      effectiveRate: polygonEffectiveRate,
      netUsd: polygonNetUsd,
      netQuote: roundMoney(polygonNetUsd * safeRate),
      settlementWindow: 'T+0 (~15 min finality)',
    },
    savingsUsd,
    recommendedRail,
  };
}

export function computeRailFee(grossAmountUsd: number, rail: SettlementRail): number {
  const safeGross = Number.isFinite(grossAmountUsd) && grossAmountUsd > 0 ? grossAmountUsd : 0;
  if (safeGross === 0) return 0;
  if (rail === 'Polygon USDC') {
    return roundMoney(0.08 + safeGross * 0.0028);
  }
  return roundMoney(28.0 + safeGross * 0.0135);
}

export function computeVolatilityMetrics(
  series: FxPoint[],
  targetThreshold: number,
  corridorId: CorridorId
): VolatilityMetrics {
  if (series.length === 0) {
    return {
      mean: 0,
      min: 0,
      max: 0,
      rangePct: 0,
      volatilityIndexPct: 0,
      band: 'Low',
      deltaFromMeanPct: 0,
      recommendation: 'Hold',
      rationale: 'Insufficient spot rate history to compute volatility index.',
    };
  }

  const rates = series.map((p) => p.rate);
  const mean = rates.reduce((acc, v) => acc + v, 0) / rates.length;
  const min = Math.min(...rates);
  const max = Math.max(...rates);
  const spot = rates[rates.length - 1];
  const rangePct = mean > 0 ? ((max - min) / mean) * 100 : 0;

  // Compute daily percentage log-like returns stdev over the 7-day window
  const returns: number[] = [];
  for (let i = 1; i < rates.length; i += 1) {
    if (rates[i - 1] > 0) {
      returns.push(((rates[i] - rates[i - 1]) / rates[i - 1]) * 100);
    }
  }
  const retMean = returns.length > 0 ? returns.reduce((a, b) => a + b, 0) / returns.length : 0;
  const variance =
    returns.length > 0
      ? returns.reduce((acc, r) => acc + Math.pow(r - retMean, 2), 0) / returns.length
      : 0;
  const dailyStdPct = Math.sqrt(variance);
  // 7-day realized volatility index (scaled sqrt(7))
  const volatilityIndexPct = roundMoney(dailyStdPct * Math.sqrt(7));
  const deltaFromMeanPct = mean > 0 ? roundMoney(((spot - mean) / mean) * 100) : 0;

  let band: VolatilityBand = 'Low';
  if (volatilityIndexPct >= 0.75) {
    band = 'High';
  } else if (volatilityIndexPct >= 0.35) {
    band = 'Moderate';
  }

  const decimals = corridorId === 'EUR/USD' ? 4 : 2;
  const gapToTarget = targetThreshold - spot;

  let recommendation: VolatilityMetrics['recommendation'] = 'Stage Limit Order';
  let rationale = '';

  if (spot >= targetThreshold) {
    recommendation = 'Convert';
    rationale = `${corridorId} spot (${spot.toFixed(decimals)}) has reached your armed threshold (${targetThreshold.toFixed(decimals)}). Execute tranche conversion now via Polygon USDC to minimize spread slippage.`;
  } else if (band === 'High') {
    recommendation = 'Hold';
    rationale = `7-day realized volatility is elevated at ${volatilityIndexPct.toFixed(2)}% across a ${rangePct.toFixed(2)}% band (${min.toFixed(decimals)}–${max.toFixed(decimals)}). Hold discretionary sweeps and keep limit triggers active at ${targetThreshold.toFixed(decimals)}.`;
  } else if (deltaFromMeanPct >= 0.08) {
    recommendation = 'Stage Limit Order';
    rationale = `Spot trades ${deltaFromMeanPct.toFixed(2)}% above its 7-day mean (${mean.toFixed(decimals)}), leaving ${gapToTarget.toFixed(decimals)} below target ${targetThreshold.toFixed(decimals)}. Convert mandatory payroll only and leave surplus armed.`;
  } else {
    recommendation = 'Hold';
    rationale = `Spot trades ${Math.abs(deltaFromMeanPct).toFixed(2)}% below its 7-day mean (${mean.toFixed(decimals)}) with ${band.toLowerCase()} volatility (${volatilityIndexPct.toFixed(2)}%). Maintain USD treasury reserves until ${targetThreshold.toFixed(decimals)}.`;
  }

  return {
    mean: roundRate(mean, decimals),
    min: roundRate(min, decimals),
    max: roundRate(max, decimals),
    rangePct: roundMoney(rangePct),
    volatilityIndexPct,
    band,
    deltaFromMeanPct,
    recommendation,
    rationale,
  };
}

export interface TransferValidationInput {
  recipient: string;
  grossAmountUsd: number;
  targetRate?: number;
  rail: SettlementRail;
}

export function validateTransferInput(input: TransferValidationInput): {
  valid: boolean;
  errors: Record<string, string>;
} {
  const errors: Record<string, string> = {};
  const trimmedRecipient = input.recipient.trim();

  if (trimmedRecipient.length < 2) {
    errors.recipient = 'Enter a beneficiary or contractor name (minimum 2 characters).';
  } else if (trimmedRecipient.length > 80) {
    errors.recipient = 'Beneficiary name must be 80 characters or fewer.';
  }

  if (!Number.isFinite(input.grossAmountUsd) || input.grossAmountUsd <= 0) {
    errors.grossAmountUsd = 'Enter a positive transfer amount greater than $0.00.';
  } else if (input.grossAmountUsd > 5000000) {
    errors.grossAmountUsd = 'Single transfer exceeds $5,000,000.00 treasury cap.';
  }

  if (input.targetRate !== undefined) {
    if (!Number.isFinite(input.targetRate) || input.targetRate <= 0) {
      errors.targetRate = 'Target FX threshold must be a positive exchange rate.';
    }
  }

  if (input.rail !== 'ISO 20022 pacs.008' && input.rail !== 'Polygon USDC') {
    errors.rail = 'Select a supported settlement rail.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function escapeXml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateIso20022Pacs008(tx: LedgerTransaction): string {
  const taxSpec = TAX_BRACKETS[tx.taxBracket] ?? TAX_BRACKETS.pseb_154a_1;
  const settlementDate = tx.createdAt.slice(0, 10);
  const bic =
    tx.rail === 'Polygon USDC'
      ? 'POLYUSDCXXX'
      : tx.location.includes('Karachi')
        ? 'MEZNPKKAXXX'
        : tx.location.includes('Lahore')
          ? 'HABBPKKAXXX'
          : 'UNILPKKAXXX';

  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08">
  <FIToFICstmrCdtTrf>
    <GrpHdr>
      <MsgId>${escapeXml(`OMNI-${tx.id}-${settlementDate.replace(/-/g, '')}`)}</MsgId>
      <CreDtTm>${escapeXml(tx.createdAt)}</CreDtTm>
      <NbOfTxs>1</NbOfTxs>
      <SttlmInf>
        <SttlmMtd>${tx.rail === 'Polygon USDC' ? 'CLRG' : 'INDA'}</SttlmMtd>
        <ClrSys>
          <Prtry>${escapeXml(tx.rail === 'Polygon USDC' ? 'POLYGON-USDC-POS' : 'SWIFT-GPI')}</Prtry>
        </ClrSys>
      </SttlmInf>
    </GrpHdr>
    <CdtTrfTxInf>
      <PmtId>
        <InstrId>${escapeXml(tx.id)}</InstrId>
        <EndToEndId>${escapeXml(`E2E-${tx.id}`)}</EndToEndId>
        <UETR>${escapeXml(tx.uetr)}</UETR>
      </PmtId>
      <PmtTpInf>
        <CtgyPurp>
          <Prtry>${escapeXml(tx.purposeCode)}</Prtry>
        </CtgyPurp>
      </PmtTpInf>
      <IntrBkSttlmAmt Ccy="USD">${tx.netDisbursementUsd.toFixed(2)}</IntrBkSttlmAmt>
      <IntrBkSttlmDt>${escapeXml(settlementDate)}</IntrBkSttlmDt>
      <InstdAmt Ccy="USD">${tx.grossAmountUsd.toFixed(2)}</InstdAmt>
      <XchgRate>${tx.fxRate.toFixed(tx.corridor === 'EUR/USD' ? 4 : 2)}</XchgRate>
      <ChrgBr>SLEV</ChrgBr>
      <Dbtr>
        <Nm>OmniFlow Treasury Holdings Ltd</Nm>
        <PstlAdr><Ctry>SG</Ctry></PstlAdr>
      </Dbtr>
      <DbtrAgt>
        <FinInstnId><BICFI>CITISGSGXXX</BICFI></FinInstnId>
      </DbtrAgt>
      <CdtrAgt>
        <FinInstnId><BICFI>${bic}</BICFI></FinInstnId>
      </CdtrAgt>
      <Cdtr>
        <Nm>${escapeXml(tx.recipient)}</Nm>
        <PstlAdr>
          <TwnNm>${escapeXml(tx.location)}</TwnNm>
          <Ctry>${tx.location.includes('Dubai') ? 'AE' : tx.location.includes('Bengaluru') ? 'IN' : 'PK'}</Ctry>
        </PstlAdr>
      </Cdtr>
      <CdtrAcct>
        <Id><IBAN>${escapeXml(tx.ibanOrWallet)}</IBAN></Id>
      </CdtrAcct>
      <RmtInf>
        <Ustrd>${escapeXml(`Net ${tx.quoteCurrency} ${tx.netQuoteAmount.toFixed(2)} | WHT USD ${tx.taxWithheldUsd.toFixed(2)} (${taxSpec.statute}) | Rail Fee USD ${tx.railFeeUsd.toFixed(2)}`)}</Ustrd>
      </RmtInf>
    </CdtTrfTxInf>
  </FIToFICstmrCdtTrf>
</Document>`;
}

export function generateIso20022Camt053(
  tx: LedgerTransaction,
  openingBalanceUsd: number
): string {
  const closingBalanceUsd = roundMoney(openingBalanceUsd - tx.grossAmountUsd);
  const settlementDate = tx.createdAt.slice(0, 10);
  const statusCode =
    tx.status === 'Settled' ? 'BOOK' : tx.status === 'Failed' ? 'INFO' : 'PDNG';

  return `<?xml version="1.0" encoding="UTF-8"?>
<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08">
  <BkToCstmrStmt>
    <GrpHdr>
      <MsgId>${escapeXml(`CAMT-${tx.id}-${settlementDate.replace(/-/g, '')}`)}</MsgId>
      <CreDtTm>${escapeXml(tx.createdAt)}</CreDtTm>
    </GrpHdr>
    <Stmt>
      <Id>${escapeXml(`STMT-${tx.id}`)}</Id>
      <ElctrncSeqNb>42</ElctrncSeqNb>
      <Acct>
        <Id><Othr><Id>OMNI-TREASURY-USD-01</Id></Othr></Id>
        <Ccy>USD</Ccy>
        <Ownr><Nm>OmniFlow Treasury Holdings Ltd</Nm></Ownr>
      </Acct>
      <Bal>
        <Tp><CdOrPrtry><Cd>OPBD</Cd></CdOrPrtry></Tp>
        <Amt Ccy="USD">${openingBalanceUsd.toFixed(2)}</Amt>
        <CdtDbtInd>CRDT</CdtDbtInd>
        <Dt><Dt>${escapeXml(settlementDate)}</Dt></Dt>
      </Bal>
      <Bal>
        <Tp><CdOrPrtry><Cd>CLBD</Cd></CdOrPrtry></Tp>
        <Amt Ccy="USD">${closingBalanceUsd.toFixed(2)}</Amt>
        <CdtDbtInd>CRDT</CdtDbtInd>
        <Dt><Dt>${escapeXml(settlementDate)}</Dt></Dt>
      </Bal>
      <Ntry>
        <Amt Ccy="USD">${tx.grossAmountUsd.toFixed(2)}</Amt>
        <CdtDbtInd>DBIT</CdtDbtInd>
        <Sts><Cd>${statusCode}</Cd></Sts>
        <BookgDt><Dt>${escapeXml(settlementDate)}</Dt></BookgDt>
        <ValDt><Dt>${escapeXml(settlementDate)}</Dt></ValDt>
        <NtryDtls>
          <TxDtls>
            <Refs>
              <EndToEndId>${escapeXml(`E2E-${tx.id}`)}</EndToEndId>
              <UETR>${escapeXml(tx.uetr)}</UETR>
            </Refs>
            <AmtDtls>
              <InstdAmt><Amt Ccy="USD">${tx.grossAmountUsd.toFixed(2)}</Amt></InstdAmt>
              <TxAmt><Amt Ccy="USD">${tx.netDisbursementUsd.toFixed(2)}</Amt></TxAmt>
            </AmtDtls>
            <RltdPties>
              <Cdtr><Nm>${escapeXml(tx.recipient)}</Nm></Cdtr>
            </RltdPties>
            <AddtlTxInf>${escapeXml(`${tx.rail} | Tax Escrowed USD ${tx.taxWithheldUsd.toFixed(2)} | Hash ${tx.txHash}`)}</AddtlTxInf>
          </TxDtls>
        </NtryDtls>
      </Ntry>
    </Stmt>
  </BkToCstmrStmt>
</Document>`;
}

export function buildCompliancePayload(
  tx: LedgerTransaction,
  openingBalanceUsd: number
): Iso20022Payload {
  return {
    txId: tx.id,
    pacs008Xml: generateIso20022Pacs008(tx),
    camt053Xml: generateIso20022Camt053(tx, openingBalanceUsd),
    uetr: tx.uetr,
    txHash: tx.txHash,
    digestSha256: tx.digestSha256,
  };
}

export function createTransactionRecord(params: {
  id: string;
  recipient: string;
  location: string;
  ibanOrWallet: string;
  corridor: CorridorId;
  grossAmountUsd: number;
  fxRate: number;
  rail: SettlementRail;
  taxBracket: TaxBracketId;
  status: LedgerTransaction['status'];
  createdAt?: string;
  purposeCode?: string;
  note?: string;
  uetr?: string;
  txHash?: string;
  digestSha256?: string;
}): LedgerTransaction {
  const tax = calculateTaxWithholding(params.grossAmountUsd, params.taxBracket, params.fxRate);
  const railFeeUsd = computeRailFee(params.grossAmountUsd, params.rail);
  const netDisbursementUsd = roundMoney(
    Math.max(0, params.grossAmountUsd - tax.taxWithheldUsd - railFeeUsd)
  );
  const quoteCurrency = params.corridor.split('/')[1];
  const netQuoteAmount = roundMoney(netDisbursementUsd * params.fxRate);

  return {
    id: params.id,
    createdAt: params.createdAt ?? new Date().toISOString(),
    recipient: params.recipient.trim(),
    location: params.location,
    ibanOrWallet: params.ibanOrWallet,
    purposeCode: params.purposeCode ?? 'ITEXPORT-9186',
    corridor: params.corridor,
    grossAmountUsd: roundMoney(params.grossAmountUsd),
    fxRate: params.fxRate,
    rail: params.rail,
    taxBracket: params.taxBracket,
    taxWithheldUsd: tax.taxWithheldUsd,
    railFeeUsd,
    netDisbursementUsd,
    netQuoteAmount,
    quoteCurrency,
    status: params.status,
    uetr: params.uetr ?? '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
    txHash: params.txHash ?? '0x4a7f...9c12',
    digestSha256:
      params.digestSha256 ??
      '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
    note: params.note,
  };
}

export const SEED_TRANSACTIONS: LedgerTransaction[] = [
  createTransactionRecord({
    id: 'TX-9041',
    createdAt: '2026-12-25T09:14:22Z',
    recipient: 'Lahore Engineering Pod LLC',
    location: 'Lahore, PK',
    ibanOrWallet: 'PK36HABB0000123456789012',
    purposeCode: 'ITEXPORT-9186',
    corridor: 'USD/PKR',
    grossAmountUsd: 18500.0,
    fxRate: 278.42,
    rail: 'ISO 20022 pacs.008',
    taxBracket: 'pseb_154a_1',
    status: 'Settled',
    uetr: 'e7c24a10-5c28-4f88-9b34-3f62c0b7a114',
    txHash: 'SWIFT-GPI-774829104',
    digestSha256: 'd1e8a74c9032f18a5b2e4490cd12a7e5c301b9f4e2a81104c55b6a0d99418f22',
    note: 'December core sprint payroll — SBP PRC auto-issued',
  }),
  createTransactionRecord({
    id: 'TX-9040',
    createdAt: '2026-12-24T17:40:05Z',
    recipient: 'Karachi Cloud Systems',
    location: 'Karachi, PK',
    ibanOrWallet: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    purposeCode: 'ITEXPORT-9186',
    corridor: 'USD/PKR',
    grossAmountUsd: 12400.0,
    fxRate: 278.18,
    rail: 'Polygon USDC',
    taxBracket: 'pseb_154a_1',
    status: 'Settled',
    uetr: '4a119d20-1b6e-4d19-8d0a-9201b5c3e401',
    txHash: '0x9b4f21c8e3d0a7f6b5c2e9d1a4f7b8c3e2d1a0f9',
    digestSha256: '7c29f48e1a30b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0',
    note: 'Infrastructure & DevOps retainer via Polygon PoS',
  }),
  createTransactionRecord({
    id: 'TX-9039',
    createdAt: '2026-12-23T14:22:18Z',
    recipient: 'Islamabad SecAudit Advisory',
    location: 'Islamabad, PK',
    ibanOrWallet: 'PK94MEZN0002110104829103',
    purposeCode: 'CYBERSEC-9187',
    corridor: 'USD/PKR',
    grossAmountUsd: 6800.0,
    fxRate: 278.62,
    rail: 'ISO 20022 pacs.008',
    taxBracket: 'non_filer_2',
    status: 'Escrowed',
    uetr: 'c92f88a1-8e0b-4a51-9f32-119b4c77e029',
    txHash: 'SWIFT-GPI-774820918',
    digestSha256: '2b8c4d9e0f1a3b5c7d9e1f3a5b7c9d1e3f5a7b9c1d3e5f7a9b1c3d5e7f9a1b3c',
    note: 'Pending ATL verification; 2% provisional withholding escrowed',
  }),
  createTransactionRecord({
    id: 'TX-9038',
    createdAt: '2026-12-22T11:05:49Z',
    recipient: 'Rawalpindi QA Collective',
    location: 'Rawalpindi, PK',
    ibanOrWallet: '0x3a91e8B2c417D9f0E123aB56C78D90E1f2A3b4C5',
    purposeCode: 'ITEXPORT-9186',
    corridor: 'USD/PKR',
    grossAmountUsd: 4200.0,
    fxRate: 277.94,
    rail: 'Polygon USDC',
    taxBracket: 'pseb_concessional_025',
    status: 'Pending',
    uetr: '6d8e1a22-4c93-4e05-b217-7a6c5d4e3f21',
    txHash: '0x3f8d12a9c4b7e6f0d1a2b3c4d5e6f7a8b9c0d1e2',
    digestSha256: '5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b',
    note: 'Awaiting treasury dual-signature release',
  }),
  createTransactionRecord({
    id: 'TX-9037',
    createdAt: '2026-12-21T08:51:10Z',
    recipient: 'EU SaaS Receivable Sweep',
    location: 'Frankfurt, DE',
    ibanOrWallet: 'DE89370400440532013000',
    purposeCode: 'TREASURY-SWP',
    corridor: 'EUR/USD',
    grossAmountUsd: 15000.0,
    fxRate: 1.0815,
    rail: 'ISO 20022 pacs.008',
    taxBracket: 'pseb_154a_1',
    status: 'Settled',
    uetr: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    txHash: 'SWIFT-GPI-774811205',
    digestSha256: '9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e',
    note: 'Monthly SEPA-to-USD liquidity consolidation',
  }),
  createTransactionRecord({
    id: 'TX-9036',
    createdAt: '2026-12-20T16:12:33Z',
    recipient: 'London Product Design Partner',
    location: 'Lahore, PK',
    ibanOrWallet: 'PK72UNIL0109000248102945',
    purposeCode: 'DESIGN-9188',
    corridor: 'GBP/PKR',
    grossAmountUsd: 9600.0,
    fxRate: 350.92,
    rail: 'ISO 20022 pacs.008',
    taxBracket: 'standard_4',
    status: 'Failed',
    uetr: '7e5d3c1b-9a8f-4e6d-b2c1-0f9e8d7c6b5a',
    txHash: 'SWIFT-REJ-55019284',
    digestSha256: '4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d3c',
    note: 'Correspondent intermediary rejected missing purpose code',
  }),
];

export const SEED_RULES: HedgingRule[] = [
  {
    id: 'RULE-101',
    recipient: 'Lahore Engineering Pod LLC',
    corridor: 'USD/PKR',
    amountUsd: 10000,
    operator: '>=',
    targetRate: 280.0,
    rail: 'Polygon USDC',
    taxBracket: 'pseb_154a_1',
    status: 'Armed',
    createdAt: '2026-12-23T10:00:00Z',
  },
  {
    id: 'RULE-102',
    recipient: 'UK Treasury Consolidation',
    corridor: 'GBP/PKR',
    amountUsd: 5500,
    operator: '>=',
    targetRate: 356.0,
    rail: 'ISO 20022 pacs.008',
    taxBracket: 'pseb_154a_1',
    status: 'Armed',
    createdAt: '2026-12-24T12:15:00Z',
  },
];

export function computeTotalLiquidityUsd(balances: PortfolioBalances): number {
  const eurUsd = SEED_CORRIDORS['EUR/USD'].spotRate;
  const gbpUsd = SEED_CORRIDORS['GBP/PKR'].spotRate / SEED_CORRIDORS['USD/PKR'].spotRate;
  const pkrUsd = balances.pkrOperating / SEED_CORRIDORS['USD/PKR'].spotRate;
  return roundMoney(
    balances.usdCash +
      balances.usdcPolygon +
      balances.eurCash * eurUsd +
      balances.gbpCash * gbpUsd +
      pkrUsd
  );
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatQuote(amount: number, currency: string): string {
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currency} ${formatted}`;
}

export function formatRate(rate: number, corridor: CorridorId): string {
  const decimals = corridor === 'EUR/USD' ? 4 : 2;
  return rate.toFixed(decimals);
}

export function formatShortTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  } catch {
    return iso;
  }
}
