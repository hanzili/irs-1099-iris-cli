import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_PAYER,
  IRIS_2026_1099NEC_HEADERS,
  IRIS_MAX_RECORDS_PER_CSV,
  buildIrisBatchChunks,
  buildIrisNecRows,
  classifyVendor,
  classifyVendorsCsv,
  formatMaskedTtin,
  normalizeZip,
  parseCsvRows,
  runIrisPreflightChecks,
  summarizeClassification,
  validateTin,
} from '../src/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLI_PATH = path.join(ROOT, 'bin', 'cli.mjs');
const SAMPLE_CSV_PATH = path.join(ROOT, 'samples', 'vendors_2026.csv');

function makeVendor(overrides = {}) {
  return {
    id: 'v-test',
    vendorName: 'Jordan Lee',
    businessName: 'Lee Advisory',
    entityType: 'Sole Prop',
    serviceCategory: 'services',
    paymentMethod: 'ACH',
    box1aAmount: 3500,
    box1bCashTips: 0,
    box1cTtoc: '',
    box1dOvertime: 0,
    box4BackupWithholding: 0,
    stateTaxWithheld: 0,
    tin: '46-3829104',
    tinType: 'EIN',
    w9OnFile: true,
    isForeignW8Ben: false,
    address1: '84 Beacon St',
    city: 'Boston',
    state: 'MA',
    zip: '02108',
    email: 'jordan@example.com',
    accountNumber: 'ACCT-100',
    notes: '',
    ...overrides,
  };
}

test('1. 2026 P.L. 119-21 ($2,000) vs 2025 ($600) threshold rules', () => {
  const vendor = makeVendor({ box1aAmount: 1450, entityType: 'Individual', tin: '412-58-9201', tinType: 'SSN' });

  const res2026 = classifyVendor(vendor, 2026);
  assert.equal(res2026.isReportable, false);
  assert.equal(res2026.status, 'BELOW_THRESHOLD');
  assert.equal(res2026.savedBy2026Threshold, true);

  const res2025 = classifyVendor(vendor, 2025);
  assert.equal(res2025.isReportable, true);
  assert.equal(res2025.status, 'FILE_1099_NEC');
  assert.equal(res2025.targetForm, '1099-NEC');
  assert.equal(res2025.targetBox, 'Box 1');
});

test('2. Exact 2026 $2,000.00 threshold boundary ($1,999.99 vs $2,000.00)', () => {
  const justBelow = classifyVendor(makeVendor({ box1aAmount: 1999.99 }), 2026);
  assert.equal(justBelow.isReportable, false);
  assert.equal(justBelow.savedBy2026Threshold, true);

  const atThreshold = classifyVendor(makeVendor({ box1aAmount: 2000 }), 2026);
  assert.equal(atThreshold.isReportable, true);
  assert.equal(atThreshold.status, 'FILE_1099_NEC');
  assert.equal(atThreshold.targetBox, 'Box 1a');
});

test('3. Corporate exemptions (C-Corp, S-Corp, LLC-C, LLC-S) vs reportable LLC/Partnership', () => {
  for (const corpType of ['C-Corp', 'S-Corp', 'LLC-C', 'LLC-S']) {
    const res = classifyVendor(makeVendor({ entityType: corpType, box1aAmount: 25000 }), 2026);
    assert.equal(res.isReportable, false, `${corpType} should be exempt for general services`);
    assert.equal(res.status, 'EXEMPT_CORP');
  }

  for (const nonCorp of ['Sole Prop', 'Single-Member LLC', 'Partnership', 'LLC-Partnership']) {
    const res = classifyVendor(makeVendor({ entityType: nonCorp, box1aAmount: 2500 }), 2026);
    assert.equal(res.isReportable, true, `${nonCorp} should be reportable`);
    assert.equal(res.status, 'FILE_1099_NEC');
  }
});

test('4. Attorney / legal services exception overrides C-Corp and S-Corp exemptions', () => {
  const legalFees = classifyVendor(
    makeVendor({ entityType: 'C-Corp', serviceCategory: 'legal', box1aAmount: 14200 }),
    2026,
  );
  assert.equal(legalFees.isReportable, true);
  assert.equal(legalFees.status, 'FILE_ATTORNEY_EXCEPTION');
  assert.equal(legalFees.targetForm, '1099-NEC');

  const legalProceeds = classifyVendor(
    makeVendor({ entityType: 'S-Corp', serviceCategory: 'legal_proceeds', box1aAmount: 8500 }),
    2026,
  );
  assert.equal(legalProceeds.isReportable, true);
  assert.equal(legalProceeds.status, 'FILE_ATTORNEY_EXCEPTION');
  assert.equal(legalProceeds.targetForm, '1099-MISC');
  assert.equal(legalProceeds.targetBox, 'Box 10 (Gross Proceeds)');
});

test('5. Medical / healthcare exception overrides corporate exemption (1099-MISC Box 6)', () => {
  const res = classifyVendor(
    makeVendor({ entityType: 'S-Corp', serviceCategory: 'medical', box1aAmount: 4600 }),
    2026,
  );
  assert.equal(res.isReportable, true);
  assert.equal(res.status, 'FILE_MEDICAL_EXCEPTION');
  assert.equal(res.targetForm, '1099-MISC');
  assert.equal(res.targetBox, 'Box 6 (Medical/Health)');
});

test('6. Box 4 Backup Withholding exception forces reporting even below $2,000', () => {
  const res = classifyVendor(
    makeVendor({
      entityType: 'Sole Prop',
      box1aAmount: 450,
      box4BackupWithholding: 108,
      tin: '318-44-7029',
      tinType: 'SSN',
    }),
    2026,
  );
  assert.equal(res.isReportable, true);
  assert.equal(res.status, 'FILE_BACKUP_WITHHOLDING');
  assert.equal(res.targetForm, '1099-NEC');
  assert.equal(res.targetBox, 'Box 1a + Box 4');
});

test('7. Form 1099-K payment method exclusions (Credit Card, Debit Card, PayPal, Stripe, Venmo Business)', () => {
  for (const method of ['Credit Card', 'Debit Card', 'PayPal', 'Stripe', 'Venmo Business']) {
    const res = classifyVendor(makeVendor({ paymentMethod: method, box1aAmount: 12000 }), 2026);
    assert.equal(res.isReportable, false, `${method} must be excluded`);
    assert.equal(res.status, 'EXCLUDED_1099K');
    assert.equal(res.targetForm, 'NONE');
  }
});

test('8. Foreign W-8BEN exemption excludes non-U.S. vendor', () => {
  const res = classifyVendor(
    makeVendor({ isForeignW8Ben: true, box1aAmount: 11000, tin: '', w9OnFile: false }),
    2026,
  );
  assert.equal(res.isReportable, false);
  assert.equal(res.status, 'EXEMPT_FOREIGN_W8BEN');
  assert.equal(res.needsW9Action, false);
});

test('9. 1099-MISC Royalties retain $10 threshold in 2026 while Rent uses $2,000', () => {
  const royalty = classifyVendor(makeVendor({ serviceCategory: 'royalties', box1aAmount: 25 }), 2026);
  assert.equal(royalty.isReportable, true);
  assert.equal(royalty.targetForm, '1099-MISC');
  assert.equal(royalty.targetBox, 'Box 2 (Royalties)');

  const rentBelow = classifyVendor(makeVendor({ serviceCategory: 'rent', box1aAmount: 1500 }), 2026);
  assert.equal(rentBelow.isReportable, false);
  assert.equal(rentBelow.savedBy2026Threshold, true);
});

test('10. Mandatory IRS e-file threshold triggers at >= 10 aggregate reportable returns', () => {
  const nineRows = Array.from({ length: 9 }, (_, i) =>
    classifyVendor(makeVendor({ id: `v-${i}`, box1aAmount: 3000 }), 2026),
  );
  assert.equal(summarizeClassification(nineRows, 2026).mandatoryEfileTriggered, false);

  const tenRows = Array.from({ length: 10 }, (_, i) =>
    classifyVendor(makeVendor({ id: `v-${i}`, box1aAmount: 3000 }), 2026),
  );
  assert.equal(summarizeClassification(tenRows, 2026).mandatoryEfileTriggered, true);
});

test('11. Offline EIN IRS campus prefix validation (valid vs unassigned prefixes)', () => {
  const validEin = validateTin('46-3829104', 'EIN');
  assert.equal(validEin.valid, true);
  assert.equal(validEin.detectedType, 'EIN');
  assert.equal(validEin.cleanDigits, '463829104');
  assert.equal(validEin.masked, '**-***9104');

  for (const badEin of ['00-1234567', '07-1234567', '49-1234567', '70-1234567', '96-1234567']) {
    const res = validateTin(badEin, 'EIN');
    assert.equal(res.valid, false, `EIN ${badEin} has unassigned IRS campus prefix`);
    assert.match(res.error, /Invalid IRS EIN prefix/);
  }
});

test('12. Offline SSN & ITIN structural rules (000, 666, 9xx, 00 group, 0000 serial, dummy sequences)', () => {
  assert.equal(validateTin('412-58-9201', 'SSN').valid, true);
  assert.equal(validateTin('000-12-3456', 'SSN').valid, false);
  assert.equal(validateTin('666-12-3456', 'SSN').valid, false);
  assert.equal(validateTin('912-74-3318', 'SSN').valid, false);
  assert.equal(validateTin('412-00-9201', 'SSN').valid, false);
  assert.equal(validateTin('412-58-0000', 'SSN').valid, false);
  assert.equal(validateTin('123-45-6789', 'SSN').valid, false);
  assert.equal(validateTin('111-11-1111', 'SSN').valid, false);

  const validItin = validateTin('912-74-3318', 'ITIN');
  assert.equal(validItin.valid, true);
  assert.equal(validItin.detectedType, 'ITIN');
  assert.equal(validItin.masked, '***-**-3318');

  // Auto-detect ITIN from 9xx-xx-xxxx hyphenated pattern
  const autoItin = validateTin('912-74-3318');
  assert.equal(autoItin.valid, true);
  assert.equal(autoItin.detectedType, 'ITIN');

  // Invalid ITIN middle range (66 is not valid)
  assert.equal(validateTin('912-66-3318', 'ITIN').valid, false);
});

test('13. Masked TTIN formatter produces IRS-compliant truncated TINs', () => {
  assert.equal(formatMaskedTtin('412-58-9201'), '***-**-9201');
  assert.equal(formatMaskedTtin('412-58-9201', 'SSN', { char: 'X' }), 'XXX-XX-9201');
  assert.equal(formatMaskedTtin('46-3829104'), '**-***9104');
  assert.equal(formatMaskedTtin('46-3829104', 'EIN', { char: 'X' }), 'XX-XXX9104');
  assert.equal(formatMaskedTtin(''), 'Missing TIN');
});

test('14. Leading-zero ZIP preservation (5-digit, Excel-stripped 4-digit, ZIP+4)', () => {
  assert.deepEqual(normalizeZip('02108'), { normalized: '02108', valid: true });
  assert.deepEqual(normalizeZip('2108'), { normalized: '02108', valid: true });
  assert.deepEqual(normalizeZip('07030-1234'), { normalized: '07030-1234', valid: true });
  assert.deepEqual(normalizeZip('21081234'), { normalized: '02108-1234', valid: true });
  assert.equal(normalizeZip('123').valid, false);
});

test('15. IRS IRIS Pub. 5717 Rev. 9-2026 CSV maps Boxes 1a/1b/1c/1d/4, strips $/commas, preserves leading-zero ZIP', () => {
  const vendor = makeVendor({
    vendorName: 'Beacon Hill Catering Crew',
    businessName: 'Beacon Hill Catering LLC',
    entityType: 'Partnership',
    box1aAmount: '$6,400.00',
    box1bCashTips: '$1,250.00',
    box1cTtoc: '35-3031',
    box1dOvertime: '$480.00',
    box4BackupWithholding: '$120.50',
    tin: '04-2817364',
    tinType: 'EIN',
    address1: '19 Charles St',
    city: 'Boston',
    state: 'MA',
    zip: '2108',
  });

  const classified = [classifyVendor(vendor, 2026)];
  const rows = buildIrisNecRows(classified, DEFAULT_PAYER, 2026, false);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].payerZip, '02110');
  assert.equal(rows[0].recipientZip, '02108');
  assert.equal(rows[0].box1aNonemployeeComp, '6400.00');
  assert.equal(rows[0].box1bCashTips, '1250.00');
  assert.equal(rows[0].box1cTtoc, '35-3031');
  assert.equal(rows[0].box1dQualifiedOvertime, '480.00');
  assert.equal(rows[0].box4FederalTaxWithheld, '120.50');
  assert.equal(rows[0].cfsfIndicator, 'Y');
  assert.equal(rows[0].stateIncome, '8130.00');

  const chunks = buildIrisBatchChunks(classified, DEFAULT_PAYER, 2026);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].csvContent.startsWith('\uFEFF'), false, 'IRIS CSV must not start with UTF-8 BOM');
  assert.ok(chunks[0].csvContent.includes('\r\n'), 'IRIS CSV uses CRLF line endings');
  assert.equal(chunks[0].csvContent.includes('$'), false, 'IRIS CSV strips dollar signs');

  const parsed = parseCsvRows(chunks[0].csvContent);
  assert.deepEqual(parsed[0], IRIS_2026_1099NEC_HEADERS);
  assert.equal(parsed[1][15], '02108');
  assert.equal(parsed[1][17], '6400.00');
  assert.equal(parsed[1][18], '1250.00');
  assert.equal(parsed[1][19], '35-3031');
  assert.equal(parsed[1][20], '480.00');
  assert.equal(parsed[1][21], '120.50');
});

test('16. IRS IRIS auto-chunking splits > 250 records into <= 250-record batch files', () => {
  const reconciled = Array.from({ length: 520 }, (_, i) =>
    classifyVendor(
      makeVendor({
        id: `v-${i + 1}`,
        vendorName: `Contractor ${i + 1}`,
        box1aAmount: 2500 + i,
        accountNumber: `ACCT-${String(i + 1).padStart(4, '0')}`,
      }),
      2026,
    ),
  );

  const chunks = buildIrisBatchChunks(reconciled, DEFAULT_PAYER, 2026);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].recordCount, IRIS_MAX_RECORDS_PER_CSV);
  assert.equal(chunks[1].recordCount, IRIS_MAX_RECORDS_PER_CSV);
  assert.equal(chunks[2].recordCount, 20);
  assert.equal(chunks[0].filename, 'IRS_IRIS_2026_1099NEC_Batch_01_of_03.csv');
  assert.equal(chunks[1].filename, 'IRS_IRIS_2026_1099NEC_Batch_02_of_03.csv');
  assert.equal(chunks[2].filename, 'IRS_IRIS_2026_1099NEC_Batch_03_of_03.csv');

  for (const chunk of chunks) {
    const csvRows = parseCsvRows(chunk.csvContent);
    // 1 header row + chunk.recordCount data rows
    assert.equal(csvRows.length, chunk.recordCount + 1);
  }

  assert.throws(
    () => buildIrisBatchChunks(reconciled, DEFAULT_PAYER, 2026, { maxPerBatch: 251 }),
    RangeError,
  );
});

test('17. IRS IRIS preflight flags missing Box 1c TTOC when Box 1b Cash Tips > $0', () => {
  const vendor = makeVendor({
    box1aAmount: 3000,
    box1bCashTips: 500,
    box1cTtoc: '',
  });
  const classified = [classifyVendor(vendor, 2026)];
  assert.equal(classified[0].missingTtocWarning, true);

  const issues = runIrisPreflightChecks(classified, DEFAULT_PAYER, 2026);
  const ttocIssue = issues.find((i) => i.id === 'missing-ttoc');
  assert.ok(ttocIssue);
  assert.equal(ttocIssue.severity, 'error');
});

test('18. Sample dataset & CLI integration (classify, validate-tin, format-iris --out-dir)', () => {
  const sampleCsv = fs.readFileSync(SAMPLE_CSV_PATH, 'utf8');
  const classified2026 = classifyVendorsCsv(sampleCsv, 2026);
  assert.equal(classified2026.summary.totalVendors, 19);
  assert.equal(classified2026.summary.reportableCount, 12);
  assert.equal(classified2026.summary.necCount, 9);
  assert.equal(classified2026.summary.miscCount, 3);
  assert.equal(classified2026.summary.mandatoryEfileTriggered, true);
  assert.equal(classified2026.summary.savedBy2026RuleCount, 1);
  assert.equal(classified2026.summary.excluded1099KCount, 3);
  assert.equal(classified2026.summary.exemptCorpCount, 2);
  assert.equal(classified2026.summary.exemptForeignCount, 1);

  const classified2025 = classifyVendorsCsv(sampleCsv, 2025);
  assert.equal(classified2025.summary.reportableCount, 13);
  assert.equal(classified2025.summary.necCount, 10);

  // CLI: classify --format json
  const classifyJsonOut = execFileSync(
    process.execPath,
    [CLI_PATH, 'classify', SAMPLE_CSV_PATH, '--format', 'json'],
    { encoding: 'utf8' },
  );
  const parsedClassify = JSON.parse(classifyJsonOut);
  assert.equal(parsedClassify.summary.reportableCount, 12);

  // CLI: validate-tin with raw TINs
  const tinJsonOut = execFileSync(
    process.execPath,
    [CLI_PATH, 'validate-tin', '46-3829104', '666-12-3456', '912-74-3318', '--format', 'json'],
    { encoding: 'utf8' },
  );
  const parsedTin = JSON.parse(tinJsonOut);
  assert.equal(parsedTin.validCount, 2);
  assert.equal(parsedTin.invalidCount, 1);

  // CLI: format-iris --out-dir with chunk size 5 (9 NEC rows -> 2 batch files: 5 + 4)
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'irs-1099-iris-test-'));
  try {
    const irisOut = execFileSync(
      process.execPath,
      [
        CLI_PATH,
        'format-iris',
        SAMPLE_CSV_PATH,
        '--out-dir',
        tmpDir,
        '--batch-size',
        '5',
        '--format',
        'json',
      ],
      { encoding: 'utf8' },
    );
    const parsedIris = JSON.parse(irisOut);
    assert.equal(parsedIris.writtenFiles.length, 2);
    assert.equal(parsedIris.writtenFiles[0].recordCount, 5);
    assert.equal(parsedIris.writtenFiles[1].recordCount, 4);

    const batch1Csv = fs.readFileSync(parsedIris.writtenFiles[0].path, 'utf8');
    assert.ok(batch1Csv.includes(',02108,'), 'Leading-zero Boston ZIP 02108 must be preserved in exported batch CSV');
    assert.equal(batch1Csv.includes('$'), false, 'Exported IRIS CSV must not contain $ signs');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
