import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTaxWithholding,
  compareSettlementRails,
  computeVolatilityMetrics,
  escapeXml,
  generateIso20022Pacs008,
  generateIso20022Camt053,
  validateTransferInput,
  SEED_CORRIDORS,
  SEED_TRANSACTIONS,
} from './treasury.ts';

test('calculateTaxWithholding computes PSEB Section 154A 1.0% accurately', () => {
  const result = calculateTaxWithholding(10000, 'pseb_154a_1', 278.42);
  assert.equal(result.taxWithheldUsd, 100);
  assert.equal(result.netAfterTaxUsd, 9900);
  assert.equal(result.taxWithheldQuote, 27842);
  assert.equal(result.netAfterTaxQuote, 2756358);
});

test('calculateTaxWithholding handles concessional 0.25% and non-filer 2.0%', () => {
  const concessional = calculateTaxWithholding(20000, 'pseb_concessional_025', 278.4);
  assert.equal(concessional.taxWithheldUsd, 50);
  assert.equal(concessional.netAfterTaxUsd, 19950);

  const nonFiler = calculateTaxWithholding(5000, 'non_filer_2', 278.4);
  assert.equal(nonFiler.taxWithheldUsd, 100);
  assert.equal(nonFiler.netAfterTaxUsd, 4900);
});

test('compareSettlementRails favors Polygon USDC over SWIFT for $15,000 transfer', () => {
  const cmp = compareSettlementRails(15000, 278.42);
  assert.equal(cmp.recommendedRail, 'Polygon USDC');
  // SWIFT: $28 + 1.35% ($202.50) = $230.50
  assert.equal(cmp.swift.totalCostUsd, 230.5);
  // Polygon: $0.08 + 0.28% ($42.00) = $42.08
  assert.equal(cmp.polygon.totalCostUsd, 42.08);
  assert.equal(cmp.savingsUsd, 188.42);
});

test('computeVolatilityMetrics detects triggered Convert threshold and bands', () => {
  const usdPkr = SEED_CORRIDORS['USD/PKR'];
  const aboveTarget = computeVolatilityMetrics(usdPkr.series, 278.0, 'USD/PKR');
  assert.equal(aboveTarget.recommendation, 'Convert');
  assert.ok(aboveTarget.volatilityIndexPct > 0);
  assert.ok(aboveTarget.min <= aboveTarget.mean && aboveTarget.mean <= aboveTarget.max);

  const belowTarget = computeVolatilityMetrics(usdPkr.series, 285.0, 'USD/PKR');
  assert.notEqual(belowTarget.recommendation, 'Convert');
});

test('validateTransferInput rejects empty recipient, negative amount, and bad rate', () => {
  const bad = validateTransferInput({
    recipient: ' ',
    grossAmountUsd: -500,
    targetRate: 0,
    rail: 'Polygon USDC',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.recipient);
  assert.ok(bad.errors.grossAmountUsd);
  assert.ok(bad.errors.targetRate);

  const good = validateTransferInput({
    recipient: 'Lahore Dev Team',
    grossAmountUsd: 2000,
    targetRate: 280.0,
    rail: 'Polygon USDC',
  });
  assert.equal(good.valid, true);
});

test('ISO 20022 generators escape XML special characters safely', () => {
  assert.equal(escapeXml('<Script & "Quote">'), '&lt;Script &amp; &quot;Quote&quot;&gt;');
  const injectedTx = {
    ...SEED_TRANSACTIONS[0],
    recipient: 'Acme <Ops> & "Dev"',
  };
  const pacs = generateIso20022Pacs008(injectedTx);
  assert.ok(pacs.includes('urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08'));
  assert.ok(pacs.includes('<Nm>Acme &lt;Ops&gt; &amp; &quot;Dev&quot;</Nm>'));
  assert.ok(!pacs.includes('<Ops>'));

  const camt = generateIso20022Camt053(injectedTx, 142800);
  assert.ok(camt.includes('urn:iso:std:iso:20022:tech:xsd:camt.053.001.08'));
  assert.ok(camt.includes('124300.00'));
});
