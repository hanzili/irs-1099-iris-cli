# irs-1099-iris-cli

A zero-dependency, 100% offline Node.js CLI & ESM library (`irs-1099-iris`) for bookkeepers, controllers, accounting engineers, and payroll/AP teams preparing 2026 Form 1099 filings — with **zero PII / TIN network upload**.

> **Try it Free in Your Browser (100% Local, Zero Upload):** Reconcile 2026 Form 1099-NEC & 1099-MISC vendor ledgers ($2,000 P.L. 119-21 threshold, Boxes 1a–1d), validate W-9 SSN/EIN/ITIN structure offline, and export auto-chunked IRS IRIS Pub. 5717 250-record CSV batches completely inside browser RAM — zero contractor TINs ever leave your device. Launch **[Form1099Sheet (`https://form1099.hanzilla.co`)](https://form1099.hanzilla.co)**

> **Need Excel/PDF workpapers for your team?** This CLI is **100% free & MIT-licensed forever**.
> For teammates wanting browser-local IRS IRIS batch ZIPs, 4-tab CPA audit `.xlsx` workbooks & clean Copy B PDFs (0 bytes uploaded): **[Form1099Sheet Free Demo](https://form1099.hanzilla.co)** · **[Request Free 7-Day Team Key](https://form1099.hanzilla.co/?trial=1)** · **[One-Time Pack ($29, 25 exports, No Subscription)](https://buy.stripe.com/dRm9AV5HX5Eh9Dm7KrgQE0k)** · **[Firm Annual Unlimited ($299/yr, Stripe PDF Invoice)](https://buy.stripe.com/aFa8wR6M1d6JcPy0hZgQE0l)** · Use code **`FIRM20`** at checkout for **20% off**.

**More Local-First Finance Tools:** [All Tools (`tools.hanzilla.co`)](https://tools.hanzilla.co) · [StatementSheet (Bank PDF → Excel)](https://statements.hanzilla.co) · [BookBridge (CSV → QuickBooks `.qbo`)](https://qboconvert.hanzilla.co) · [SuperbillLocal (Zero-PHI Superbills)](https://superbill.hanzilla.co) · [RentRollSheet](https://rentroll.hanzilla.co) · [ASC842Sheet](https://asc842.hanzilla.co) · [CashFlow13Week](https://cashflow13.hanzilla.co) · [CapSheet](https://capsheet.hanzilla.co) · [CostSegSheet](https://costseg.hanzilla.co)

### What It Does

1. **2026 P.L. 119-21 Vendor Eligibility Classifier (`classify`):** Applies the **2026 `$2,000`** reporting threshold (or legacy `--year 2025` **`$600`** rule) to any local vendor payment CSV:
   - Handles Sole Prop, Individual, Single-Member LLC, Partnership, LLC-Partnership, and Trust/Estate reporting.
   - Applies C-Corp / S-Corp / LLC-C / LLC-S exemptions — while enforcing mandatory **Attorney / Legal Services** (`1099-NEC` / `1099-MISC Box 10`) and **Medical / Healthcare** (`1099-MISC Box 6`) exceptions.
   - Enforces the **Box 4 Federal Backup Withholding** exception (`< $2,000` is still reportable whenever federal tax was withheld).
   - Excludes **Form 1099-K** payment channels (`Credit Card`, `Debit Card`, `PayPal`, `Stripe`, `Venmo Business`) and **Foreign W-8BEN** non-U.S. contractors.
   - Flags **mandatory IRS electronic filing** (`Treas. Reg. § 301.6011-2`) when aggregate reportable returns reach `>= 10`.
2. **Offline TIN Structural Validator & TTIN Masker (`validate-tin`):** Checks **EIN** IRS campus prefixes (Pub. 1635), **SSN** structural rules (`000`, `666`, `9xx`, `00` group, `0000` serial, sequential/repeating dummies), and **ITIN** IRS middle ranges (`9xx`), and formats IRS-compliant truncated TINs (`***-**-1234` / `**-***1234`).
3. **IRS IRIS Pub. 5717 Rev. 9-2026 CSV Batch Formatter (`format-iris`):** Formats reportable 2026 `1099-NEC` returns into IRS IRIS Taxpayer Portal CSV templates:
   - Auto-chunks at **`<= 250` records per file** per IRS Pub. 5717.
   - Strips `$` and commas (`1234.56`), uses UTF-8 without BOM + CRLF (`\r\n`).
   - Preserves **Northeast leading-zero ZIP codes** (`02108`, `07030`, `06106`) — and repairs Excel-stripped 4-digit ZIPs (`2108` → `02108`).
   - Maps 2026 Form 1099-NEC Boxes **`1a`** (Nonemployee Compensation), **`1b`** (Cash Tips), **`1c`** (TTOC), **`1d`** (Qualified Overtime), **`Box 4`** (Federal Tax Withheld), separated Payer & Recipient address columns, and CF/SF state indicators.

## Quick Usage

Requires Node.js `>= 18.0.0` (zero dependencies — no `npm install` needed).

```bash
# 1. Classify a local vendor CSV under 2026 P.L. 119-21 ($2,000) rules
node bin/cli.mjs classify samples/vendors_2026.csv

# Compare against 2025 ($600) rules or export JSON / CSV
node bin/cli.mjs classify samples/vendors_2026.csv --year 2025 --format json
node bin/cli.mjs classify samples/vendors_2026.csv --format csv -o out/classified_2026.csv

# 2. Offline EIN / SSN / ITIN structural check + masked TTIN formatter
node bin/cli.mjs validate-tin 46-3829104 666-12-3456 912-74-3318
node bin/cli.mjs validate-tin samples/vendors_2026.csv --format json

# 3. Format reportable 2026 1099-NEC rows into IRS IRIS Pub. 5717 CSV batches (<= 250/file)
node bin/cli.mjs format-iris samples/vendors_2026.csv \
  --out-dir out/iris \
  --payer-name "Northstar Creative Operations LLC" \
  --payer-tin 84-2918472 \
  --payer-address "225 Franklin St Suite 1400" \
  --payer-city Boston \
  --payer-state MA \
  --payer-zip 02110
```

### Sample Output (`classify`)

```markdown
# Form 1099 Classification Report (Tax Year 2026)

- **Reporting Threshold:** $2,000 (P.L. 119-21) | **Filing Deadline:** Feb 1, 2027
- **Total Vendors:** 19 | **Reportable:** 12 (**1099-NEC:** 9, **1099-MISC:** 3)
- **Reportable Dollars:** $88,765.00 (NEC: $66,080.00 | MISC: $22,685.00)
- **Mandatory IRS E-File (>= 10 returns):** **YES (12 returns — Treas. Reg. § 301.6011-2)**
- **W-9 / TIN Blockers:** 2 | **Excluded 1099-K:** 3 | **Exempt Corp:** 2 | **Exempt Foreign:** 1
- **Saved by 2026 $2,000 Rule ($600–$1,999.99):** 1 vendor(s) ($1,450.00)
```

## Programmatic Library API

```js
import fs from 'node:fs';
import {
  classifyVendorsCsv,
  validateTin,
  formatMaskedTtin,
  buildIrisBatchChunks,
  runIrisPreflightChecks,
} from './src/index.mjs';

const csvText = fs.readFileSync('samples/vendors_2026.csv', 'utf8');

// 1. Classify vendors under 2026 P.L. 119-21 ($2,000) rules
const { results, summary } = classifyVendorsCsv(csvText, 2026);
console.log(summary.mandatoryEfileTriggered); // true (12 reportable returns >= 10)
console.log(summary.savedBy2026RuleCount);    // 1 vendor between $600 and $1,999.99

// 2. Offline TIN structural validation & TTIN masking
console.log(validateTin('46-3829104', 'EIN').valid);   // true
console.log(validateTin('666-12-3456', 'SSN').valid);  // false (impossible SSA area 666)
console.log(formatMaskedTtin('412-58-9201'));          // "***-**-9201"

// 3. Build IRS IRIS Pub. 5717 Rev. 9-2026 CSV batches (auto-chunked <= 250 records/file)
const payer = {
  legalName: 'Northstar Creative Operations LLC',
  tin: '84-2918472',
  address1: '225 Franklin St Suite 1400',
  city: 'Boston',
  state: 'MA',
  zip: '02110',
  participateCfsf: true,
};
const batches = buildIrisBatchChunks(results, payer, 2026);
const preflight = runIrisPreflightChecks(results, payer, 2026);
console.log(batches.map((b) => ({ file: b.filename, rows: b.recordCount })));
console.log(preflight);
```

## Important Preparation & Non-Tax-Advice Notice

`irs-1099-iris-cli` is an **offline data-preparation, structural validation, and CSV formatting utility** — it is **not** legal, accounting, or tax advice, and it does **not** transmit returns to the IRS or perform live IRS TIN Matching (which requires an authorized IRS e-Services account).

- Always collect and retain signed **Form W-9** (or **Form W-8BEN / W-8BEN-E**) documentation from each vendor.
- Always verify final filing obligations, state direct-filing rules, and the latest **IRS Publication 5717** / **IRS IRIS Taxpayer Portal** specifications with a qualified CPA or tax advisor before submitting returns.
- All sample records in `samples/vendors_2026.csv` are 100% synthetic fictional test data.

## Running Tests

```bash
npm test
# or
node --test
```

## License

MIT — see [LICENSE](LICENSE).
