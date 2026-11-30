#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PAYER,
  IRIS_MAX_RECORDS_PER_CSV,
  buildIrisBatchChunks,
  classifyVendorsCsv,
  formatClassificationCsv,
  formatClassificationMarkdown,
  formatIrisSummaryMarkdown,
  formatTinCheckMarkdown,
  parseVendorCsv,
  runIrisPreflightChecks,
  validateTin,
} from '../src/index.mjs';

const VERSION = '1.0.0';

function printHelp() {
  console.log(`irs-1099-iris v${VERSION}
Zero-dependency, 100% offline CLI for 2026 P.L. 119-21 ($2,000) 1099-NEC/MISC classification,
offline EIN/SSN/ITIN structural validation & TTIN masking, and IRS IRIS Pub. 5717 Rev. 9-2026 CSV batching.

USAGE:
  irs-1099-iris <command> <input> [options]

COMMANDS:
  classify      Classify a vendor payment CSV under 2026 ($2,000) or 2025 ($600) 1099 rules
  validate-tin  Offline EIN campus prefix & SSN/ITIN structural check + masked TTIN formatter
  format-iris   Format reportable 1099-NEC rows into IRS IRIS Pub. 5717 Rev. 9-2026 CSV batches (<= 250/file)

CLASSIFY OPTIONS:
  --year <2026|2025>            Tax year rules (default: 2026 -> $2,000 P.L. 119-21; 2025 -> $600)
  --format <markdown|json|csv>  Output format (default: "markdown")
  --strict                      Exit with code 2 if any reportable vendor needs W-9/TIN or TTOC action

VALIDATE-TIN OPTIONS:
  <tin-or-csv>                  One or more raw TIN strings (e.g. 46-3829104) OR a path to a vendor CSV
  --type <EIN|SSN|ITIN|UNKNOWN> Declared TIN type when checking raw TIN strings (default: "UNKNOWN")
  --format <markdown|json>      Output format (default: "markdown")
  --strict                      Exit with code 2 if any checked TIN is invalid

FORMAT-IRIS OPTIONS:
  --year <2026|2025>            Tax year (default: 2026)
  --batch-size <1-250>          Max records per IRS IRIS CSV chunk (default: ${IRIS_MAX_RECORDS_PER_CSV})
  --out-dir <dir>               Write all chunked IRS IRIS CSV files into <dir>
  --payer-name <name>           Payer legal name
  --payer-tin <ein>             Payer 9-digit EIN
  --payer-address <street>      Payer street address
  --payer-city <city>           Payer city
  --payer-state <ST>            Payer 2-letter state code
  --payer-zip <zip>             Payer ZIP code (leading zeros preserved)
  --iris-tcc <tcc>              IRS IRIS Transmitter Control Code (optional)
  --no-cfsf                     Disable Combined Federal/State Filing (CF/SF) indicator
  --mask-tin                    Mask TINs as TTINs in generated CSV (for review copies only)
  --format <csv|json|markdown>  Stdout format (default: "csv" without --out-dir, "markdown" with --out-dir)
  --strict                      Exit with code 2 if any IRS IRIS preflight error is detected

COMMON OPTIONS:
  -o, --output <path>           Write output to file (or base path for format-iris)
  -h, --help                    Show help
  -v, --version                 Show version

EXAMPLES:
  irs-1099-iris classify samples/vendors_2026.csv
  irs-1099-iris classify samples/vendors_2026.csv --year 2025 --format json
  irs-1099-iris validate-tin 46-3829104 666-12-3456 912-74-3318
  irs-1099-iris validate-tin samples/vendors_2026.csv --format json
  irs-1099-iris format-iris samples/vendors_2026.csv --out-dir out/iris --payer-name "Acme LLC" --payer-tin 84-2918472`);
}

function parseFlags(argv) {
  const flags = {};
  const positionals = [];
  const booleanKeys = new Set(['strict', 'help', 'version', 'no-cfsf', 'cfsf', 'mask-tin']);

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '-h' || token === '--help') {
      flags.help = true;
    } else if (token === '-v' || token === '--version') {
      flags.version = true;
    } else if (token === '-o' || token === '--output') {
      flags.output = argv[++i];
    } else if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (booleanKeys.has(key) || next === undefined || next.startsWith('-')) {
          flags[key] = true;
        } else {
          flags[key] = next;
          i += 1;
        }
      }
    } else {
      positionals.push(token);
    }
  }
  return { flags, positionals };
}

function writeOut(content, outputPath) {
  if (outputPath) {
    const resolved = path.resolve(outputPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, content, 'utf8');
  } else {
    process.stdout.write(content);
  }
}

export function runCli(argv = process.argv.slice(2)) {
  if (argv.length === 0 || argv[0] === '-h' || argv[0] === '--help' || argv[0] === 'help') {
    printHelp();
    return 0;
  }
  if (argv[0] === '-v' || argv[0] === '--version') {
    console.log(VERSION);
    return 0;
  }

  const command = argv[0].toLowerCase();
  const { flags, positionals } = parseFlags(argv.slice(1));
  if (flags.help) {
    printHelp();
    return 0;
  }

  try {
    if (command === 'classify') {
      const inputPath = positionals[0] || flags.input;
      if (!inputPath) {
        throw new Error('Provide a vendor payment CSV file. Run "irs-1099-iris --help" for usage.');
      }
      const taxYear = flags.year ? Number(flags.year) : 2026;
      const format = String(flags.format || 'markdown').toLowerCase();
      if (!['markdown', 'json', 'csv'].includes(format)) {
        throw new RangeError(`Invalid --format "${format}". Expected "markdown", "json", or "csv".`);
      }

      const csvText = fs.readFileSync(path.resolve(inputPath), 'utf8');
      const classified = classifyVendorsCsv(csvText, taxYear);

      let content;
      if (format === 'json') {
        content = `${JSON.stringify(classified, null, 2)}\n`;
      } else if (format === 'csv') {
        content = formatClassificationCsv(classified.results);
      } else {
        content = `${formatClassificationMarkdown(classified.results, classified.summary)}\n`;
      }
      writeOut(content, flags.output);

      if (flags.strict) {
        const hasBlockers =
          classified.summary.missingW9OrInvalidTinCount > 0 ||
          classified.results.some((r) => r.isReportable && r.missingTtocWarning);
        if (hasBlockers) return 2;
      }
      return 0;
    }

    if (command === 'validate-tin') {
      if (positionals.length === 0) {
        throw new Error('Provide one or more TIN strings or a vendor CSV file.');
      }
      const format = String(flags.format || 'markdown').toLowerCase();
      if (format !== 'markdown' && format !== 'json') {
        throw new RangeError(`Invalid --format "${format}". Expected "markdown" or "json".`);
      }
      const declaredType = String(flags.type || 'UNKNOWN').toUpperCase();

      const entries = [];
      const firstCandidate = path.resolve(positionals[0]);
      const isCsvFile =
        positionals.length === 1 &&
        fs.existsSync(firstCandidate) &&
        fs.statSync(firstCandidate).isFile();

      if (isCsvFile) {
        const csvText = fs.readFileSync(firstCandidate, 'utf8');
        const { vendors } = parseVendorCsv(csvText);
        for (const v of vendors) {
          const tType =
            declaredType !== 'UNKNOWN'
              ? declaredType
              : v.tinType !== 'UNKNOWN'
                ? v.tinType
                : v.entityType === 'Individual' || v.entityType === 'Sole Prop'
                  ? 'SSN'
                  : 'EIN';
          entries.push({
            label: v.vendorName,
            result: validateTin(v.tin, tType),
          });
        }
      } else {
        for (const rawTin of positionals) {
          entries.push({
            label: rawTin,
            result: validateTin(rawTin, declaredType),
          });
        }
      }

      const validCount = entries.filter((e) => e.result.valid).length;
      const invalidCount = entries.length - validCount;
      const content =
        format === 'json'
          ? `${JSON.stringify({ total: entries.length, validCount, invalidCount, entries }, null, 2)}\n`
          : `${formatTinCheckMarkdown(entries)}\n`;

      writeOut(content, flags.output);

      if (flags.strict && invalidCount > 0) {
        return 2;
      }
      return 0;
    }

    if (command === 'format-iris') {
      const inputPath = positionals[0] || flags.input;
      if (!inputPath) {
        throw new Error('Provide a vendor payment CSV file. Run "irs-1099-iris --help" for usage.');
      }

      const taxYear = flags.year ? Number(flags.year) : 2026;
      const batchSize = flags['batch-size'] ? Number(flags['batch-size']) : IRIS_MAX_RECORDS_PER_CSV;
      const maskTin = Boolean(flags['mask-tin']);

      const payer = {
        legalName: flags['payer-name'] || DEFAULT_PAYER.legalName,
        tin: flags['payer-tin'] || DEFAULT_PAYER.tin,
        address1: flags['payer-address'] || DEFAULT_PAYER.address1,
        city: flags['payer-city'] || DEFAULT_PAYER.city,
        state: flags['payer-state'] || DEFAULT_PAYER.state,
        zip: flags['payer-zip'] || DEFAULT_PAYER.zip,
        irisTcc: flags['iris-tcc'] || DEFAULT_PAYER.irisTcc,
        participateCfsf: flags['no-cfsf'] ? false : DEFAULT_PAYER.participateCfsf,
      };

      const csvText = fs.readFileSync(path.resolve(inputPath), 'utf8');
      const { results, summary } = classifyVendorsCsv(csvText, taxYear);
      const chunks = buildIrisBatchChunks(results, payer, taxYear, {
        maxPerBatch: batchSize,
        maskTin,
      });
      const preflightIssues = runIrisPreflightChecks(results, payer, taxYear);
      const hasErrors = preflightIssues.some((i) => i.severity === 'error');

      const outDir = flags['out-dir'];
      const defaultFormat = outDir ? 'markdown' : 'csv';
      const format = String(flags.format || defaultFormat).toLowerCase();
      if (!['csv', 'json', 'markdown'].includes(format)) {
        throw new RangeError(`Invalid --format "${format}". Expected "csv", "json", or "markdown".`);
      }

      const writtenFiles = [];
      if (outDir) {
        const resolvedDir = path.resolve(outDir);
        fs.mkdirSync(resolvedDir, { recursive: true });
        for (const chunk of chunks) {
          const filePath = path.join(resolvedDir, chunk.filename);
          fs.writeFileSync(filePath, chunk.csvContent, 'utf8');
          writtenFiles.push({
            batchIndex: chunk.batchIndex,
            filename: chunk.filename,
            path: filePath,
            recordCount: chunk.recordCount,
          });
        }
        const summaryOut =
          format === 'json'
            ? `${JSON.stringify({ taxYear, summary, preflightIssues, writtenFiles }, null, 2)}\n`
            : `${formatIrisSummaryMarkdown(chunks, preflightIssues, summary, writtenFiles)}\n`;
        writeOut(summaryOut, flags.output);
      } else if (format === 'json') {
        writeOut(
          `${JSON.stringify({ taxYear, summary, preflightIssues, batches: chunks }, null, 2)}\n`,
          flags.output,
        );
      } else if (format === 'markdown') {
        writeOut(
          `${formatIrisSummaryMarkdown(chunks, preflightIssues, summary, writtenFiles)}\n`,
          flags.output,
        );
      } else {
        // format === 'csv'
        if (chunks.length === 0) {
          writeOut('', flags.output);
        } else if (chunks.length === 1) {
          writeOut(chunks[0].csvContent, flags.output);
        } else if (flags.output) {
          const parsedPath = path.parse(path.resolve(flags.output));
          fs.mkdirSync(parsedPath.dir, { recursive: true });
          for (const chunk of chunks) {
            const padIdx = String(chunk.batchIndex).padStart(2, '0');
            const padTot = String(chunk.totalBatches).padStart(2, '0');
            const ext = parsedPath.ext || '.csv';
            const outFile = path.join(parsedPath.dir, `${parsedPath.name}_Batch_${padIdx}_of_${padTot}${ext}`);
            fs.writeFileSync(outFile, chunk.csvContent, 'utf8');
            writtenFiles.push({ path: outFile, recordCount: chunk.recordCount });
          }
          console.log(
            `Wrote ${chunks.length} IRS IRIS CSV batch files (${chunks.reduce((s, c) => s + c.recordCount, 0)} records total).`,
          );
        } else {
          throw new Error(
            `Output spans ${chunks.length} IRS IRIS CSV batches (> ${batchSize} records). Pass --out-dir <dir> or --format json to export all batches.`,
          );
        }
      }

      if (flags.strict && hasErrors) {
        return 2;
      }
      return 0;
    }

    throw new Error(`Unknown command "${command}". Run "irs-1099-iris --help" for usage.`);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 1;
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isDirectRun) {
  process.exitCode = runCli();
}
