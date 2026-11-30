// Official valid IRS EIN Campus Prefixes (IRS Pub. 1635 / IRS.gov)
export const VALID_EIN_PREFIXES = new Set([
  '01', '02', '03', '04', '05', '06',
  '10', '11', '12', '13', '14', '15', '16',
  '20', '21', '22', '23', '24', '25', '26', '27',
  '30', '31', '32', '33', '34', '35', '36', '37', '38', '39',
  '40', '41', '42', '43', '44', '45', '46', '47', '48',
  '50', '51', '52', '53', '54', '55', '56', '57', '58', '59',
  '60', '61', '62', '63', '64', '65', '66', '67', '68',
  '71', '72', '73', '74', '75', '76', '77',
  '80', '81', '82', '83', '84', '85', '86', '87', '88',
  '90', '91', '92', '93', '94', '95', '98', '99',
]);

// States participating in IRS CF/SF (Combined Federal/State Filing) for 1099-NEC / 1099-MISC
export const CFSF_PARTICIPATING_STATES = new Set([
  'AL', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'GA', 'HI',
  'ID', 'IN', 'KS', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS',
  'MO', 'MT', 'NE', 'NJ', 'NM', 'NC', 'ND', 'OH', 'OK', 'PA',
  'RI', 'SC', 'WI',
]);

// States with NO state income tax
export const NO_INCOME_TAX_STATES = new Set([
  'AK', 'FL', 'NV', 'NH', 'SD', 'TN', 'TX', 'WA', 'WY',
]);

// States requiring direct filing or supplemental reconciliation even when CF/SF is enabled
export const DIRECT_STATE_FILING_NOTES = {
  CA: 'California FTB participates in CF/SF for 1099-MISC/NEC, but direct FTB filing is required if CA state tax was withheld or Form 592-B applies.',
  NY: 'New York does NOT participate in IRS CF/SF. No routine 1099-NEC filing unless NY tax was withheld (NYS-45).',
  IL: 'Illinois does NOT participate in IRS CF/SF. File directly with IDOR only if IL income tax was withheld.',
  PA: 'Pennsylvania participates in CF/SF for 1099-NEC, but PA-1099-NEC direct upload via myPATH is required if PA tax was withheld or non-resident rules apply.',
  MA: 'Massachusetts participates in CF/SF, but MassTaxConnect direct filing is required if MA tax is withheld or payer has 50+ returns.',
  VA: 'Virginia does NOT participate in IRS CF/SF. Direct VA Web Upload required only if VA tax was withheld.',
  OR: 'Oregon does NOT participate in IRS CF/SF; direct iWire filing is mandatory for all Oregon 1099-NECs.',
  VT: 'Vermont does NOT participate in IRS CF/SF; direct myVTax filing is required.',
  IA: 'Iowa does NOT participate in IRS CF/SF; direct GovConnectIowa filing required when IA tax is withheld.',
};

export const PAYMENT_METHODS_1099K = new Set([
  'Credit Card',
  'Debit Card',
  'PayPal',
  'Stripe',
  'Venmo Business',
]);

export const EXEMPT_CORPORATE_ENTITIES = new Set([
  'C-Corp',
  'S-Corp',
  'LLC-C',
  'LLC-S',
]);

export const IRIS_MAX_RECORDS_PER_CSV = 250;

export const IRIS_2026_1099NEC_HEADERS = [
  'Tax Year',
  'Form Type',
  'Payer TIN',
  'Payer Name',
  'Payer Street Address',
  'Payer City',
  'Payer State',
  'Payer ZIP Code',
  'Recipient TIN Type',
  'Recipient TIN',
  'Recipient Name',
  'Recipient Business Name',
  'Recipient Street Address',
  'Recipient City',
  'Recipient State',
  'Recipient ZIP Code',
  'Account Number',
  'Box 1a Nonemployee Compensation',
  'Box 1b Cash Tips',
  'Box 1c TTOC',
  'Box 1d Qualified Overtime',
  'Box 4 Federal Income Tax Withheld',
  'CF/SF Indicator',
  'State Code',
  'State Tax Withheld',
  'State Income',
];

export const DEFAULT_PAYER = {
  legalName: 'Northstar Creative Operations LLC',
  tin: '84-2918472',
  address1: '225 Franklin St Suite 1400',
  city: 'Boston',
  state: 'MA',
  zip: '02110',
  irisTcc: '',
  participateCfsf: true,
};

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(n) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
}

export function parseMoney(raw) {
  if (raw === null || raw === undefined || raw === '') return 0;
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.max(0, round2(raw)) : 0;
  const cleaned = String(raw).replace(/[$,\s]/g, '').replace(/^\((.*)\)$/, '-$1');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, round2(n)) : 0;
}

export function normalizeZip(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { normalized: '', valid: false };
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 4) {
    // Common Excel stripped leading zero (e.g. "2108" -> "02108")
    return { normalized: `0${digits}`, valid: true };
  }
  if (digits.length === 5) {
    return { normalized: digits, valid: true };
  }
  if (digits.length === 8) {
    // Excel stripped leading zero on ZIP+4
    return { normalized: `0${digits.slice(0, 4)}-${digits.slice(4)}`, valid: true };
  }
  if (digits.length === 9) {
    return { normalized: `${digits.slice(0, 5)}-${digits.slice(5)}`, valid: true };
  }
  return { normalized: trimmed, valid: false };
}

export function splitSingleLineAddress(raw) {
  const cleaned = String(raw ?? '').trim();
  if (!cleaned) return { address1: '', city: '', state: '', zip: '' };
  const parts = cleaned.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const stateZipMatch = parts[parts.length - 1].match(/^([A-Za-z]{2})\s+([\d-]+)$/);
    if (stateZipMatch) {
      return {
        address1: parts.slice(0, parts.length - 2).join(', '),
        city: parts[parts.length - 2],
        state: stateZipMatch[1].toUpperCase(),
        zip: normalizeZip(stateZipMatch[2]).normalized,
      };
    }
  }
  const tailMatch = cleaned.match(/^(.*),\s*([^,]+),\s*([A-Za-z]{2})\s+([\d-]+)$/);
  if (tailMatch) {
    return {
      address1: tailMatch[1].trim(),
      city: tailMatch[2].trim(),
      state: tailMatch[3].toUpperCase(),
      zip: normalizeZip(tailMatch[4]).normalized,
    };
  }
  return { address1: cleaned, city: '', state: '', zip: '' };
}

/**
 * Formats a Truncated Taxpayer Identification Number (TTIN) per Treas. Reg. § 301.6109-4.
 * SSN/ITIN: ***-**-1234 (or XXX-XX-1234 with char='X')
 * EIN:      **-***1234  (or XX-XXX1234 with char='X')
 */
export function formatMaskedTtin(rawTin, declaredType = 'UNKNOWN', { char = '*' } = {}) {
  const raw = String(rawTin ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 'Missing TIN';
  const last4 = digits.slice(-4);
  const c = char === 'X' || char === 'x' ? 'X' : '*';

  let type = String(declaredType || 'UNKNOWN').toUpperCase();
  if (type === 'UNKNOWN') {
    if (/^\d{2}-\d{7}$/.test(raw)) {
      type = 'EIN';
    } else if (/^\d{3}-\d{2}-\d{4}$/.test(raw)) {
      type = digits.startsWith('9') ? 'ITIN' : 'SSN';
    } else {
      type = 'SSN';
    }
  }

  if (digits.length !== 9) {
    return `${c.repeat(3)}-${last4}`;
  }
  if (type === 'EIN') {
    return `${c.repeat(2)}-${c.repeat(3)}${last4}`;
  }
  return `${c.repeat(3)}-${c.repeat(2)}-${last4}`;
}

export function validateTin(rawTin, declaredType = 'UNKNOWN') {
  const raw = String(rawTin ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  const normalizedDeclared = ['EIN', 'SSN', 'ITIN', 'UNKNOWN'].includes(String(declaredType).toUpperCase())
    ? String(declaredType).toUpperCase()
    : 'UNKNOWN';

  if (!digits) {
    return {
      valid: false,
      missing: true,
      detectedType: normalizedDeclared,
      cleanDigits: '',
      formatted: '',
      masked: 'Missing TIN',
      maskedTtin: 'Missing TIN',
      error: 'Missing W-9 TIN — request Form W-9 before filing (24% backup withholding risk)',
    };
  }

  if (digits.length !== 9) {
    const masked = `***-${digits.slice(-4)}`;
    return {
      valid: false,
      missing: false,
      detectedType: normalizedDeclared,
      cleanDigits: digits,
      formatted: raw,
      masked,
      maskedTtin: masked,
      error: `Must be exactly 9 digits (found ${digits.length})`,
    };
  }

  // Detect obvious dummy / sequential patterns
  if (/^(\d)\1{8}$/.test(digits) || digits === '123456789' || digits === '987654321') {
    const masked = `***-**-${digits.slice(-4)}`;
    return {
      valid: false,
      missing: false,
      detectedType: normalizedDeclared,
      cleanDigits: digits,
      formatted: raw,
      masked,
      maskedTtin: masked,
      error: 'Invalid placeholder sequence (all identical or sequential digits)',
    };
  }

  // Determine EIN vs SSN/ITIN based on declaredType or hyphen pattern
  let detectedType = normalizedDeclared;
  if (detectedType === 'UNKNOWN') {
    if (/^\d{2}-\d{7}$/.test(raw)) {
      detectedType = 'EIN';
    } else if (/^\d{3}-\d{2}-\d{4}$/.test(raw)) {
      detectedType = digits.startsWith('9') ? 'ITIN' : 'SSN';
    } else {
      detectedType = 'EIN';
    }
  }

  if (detectedType === 'EIN') {
    const prefix = digits.slice(0, 2);
    const formatted = `${prefix}-${digits.slice(2)}`;
    const masked = `**-***${digits.slice(-4)}`;
    if (!VALID_EIN_PREFIXES.has(prefix)) {
      return {
        valid: false,
        missing: false,
        detectedType: 'EIN',
        cleanDigits: digits,
        formatted,
        masked,
        maskedTtin: masked,
        error: `Invalid IRS EIN prefix "${prefix}" (not assigned by any IRS campus)`,
      };
    }
    return {
      valid: true,
      missing: false,
      detectedType: 'EIN',
      cleanDigits: digits,
      formatted,
      masked,
      maskedTtin: masked,
      error: null,
    };
  }

  // SSN or ITIN check
  const area = Number(digits.slice(0, 3));
  const group = Number(digits.slice(3, 5));
  const serial = Number(digits.slice(5, 9));
  const formatted = `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
  const masked = `***-**-${digits.slice(-4)}`;

  if (detectedType === 'ITIN') {
    // IRS ITINs start with 9 and middle 2 digits (group) in valid IRS ranges (50-65, 70-88, 90-92, 94-99)
    const validItinGroup =
      (group >= 50 && group <= 65) ||
      (group >= 70 && group <= 88) ||
      (group >= 90 && group <= 92) ||
      (group >= 94 && group <= 99);
    if (area < 900 || !validItinGroup || serial === 0) {
      return {
        valid: false,
        missing: false,
        detectedType: 'ITIN',
        cleanDigits: digits,
        formatted,
        masked,
        maskedTtin: masked,
        error: 'Invalid ITIN format (must begin with 9 and use a valid IRS ITIN middle range)',
      };
    }
    return {
      valid: true,
      missing: false,
      detectedType: 'ITIN',
      cleanDigits: digits,
      formatted,
      masked,
      maskedTtin: masked,
      error: null,
    };
  }

  // SSN validation rules
  if (area === 0 || area === 666 || area >= 900) {
    return {
      valid: false,
      missing: false,
      detectedType: 'SSN',
      cleanDigits: digits,
      formatted,
      masked,
      maskedTtin: masked,
      error:
        area >= 900
          ? `Area "${digits.slice(0, 3)}" cannot be an SSN (9xx is reserved for ITINs — switch TIN type to ITIN if applicable)`
          : `Impossible SSN area number "${digits.slice(0, 3)}" (000 and 666 are never issued by SSA)`,
    };
  }
  if (group === 0 || serial === 0) {
    return {
      valid: false,
      missing: false,
      detectedType: 'SSN',
      cleanDigits: digits,
      formatted,
      masked,
      maskedTtin: masked,
      error: 'Impossible SSN group (00) or serial (0000) segment',
    };
  }

  return {
    valid: true,
    missing: false,
    detectedType: 'SSN',
    cleanDigits: digits,
    formatted,
    masked,
    maskedTtin: masked,
    error: null,
  };
}

export function getThresholdForYear(taxYear = 2026) {
  const yr = Number(taxYear);
  if (yr !== 2025 && yr !== 2026) {
    throw new RangeError(`Unsupported tax year "${taxYear}". Expected 2025 or 2026.`);
  }
  return yr === 2026 ? 2000 : 600;
}

export function normalizeEntityType(raw) {
  const v = String(raw ?? '').toLowerCase().trim();
  if (v.includes('llc-s') || v.includes('llc s')) return 'LLC-S';
  if (v.includes('llc-c') || v.includes('llc c')) return 'LLC-C';
  if (v.includes('s-corp') || v.includes('s corp') || v === 'scorp') return 'S-Corp';
  if (v.includes('c-corp') || v.includes('c corp') || v === 'ccorp' || v === 'corp' || v === 'corporation') {
    return 'C-Corp';
  }
  if (v.includes('llc-p') || v.includes('llc partnership') || v.includes('multi-member')) {
    return 'LLC-Partnership';
  }
  if (v.includes('partnership') || v === 'lp' || v === 'llp') return 'Partnership';
  if (v.includes('llc')) return 'Single-Member LLC';
  if (v.includes('sole')) return 'Sole Prop';
  if (v.includes('trust') || v.includes('estate')) return 'Trust/Estate';
  return 'Individual';
}

export function normalizePaymentMethod(raw) {
  const v = String(raw ?? '').toLowerCase().trim();
  if (v.includes('credit')) return 'Credit Card';
  if (v.includes('debit')) return 'Debit Card';
  if (v.includes('paypal')) return 'PayPal';
  if (v.includes('stripe')) return 'Stripe';
  if (v.includes('venmo')) return 'Venmo Business';
  if (v.includes('wire')) return 'Wire';
  if (v.includes('check') || v.includes('cheque')) return 'Check';
  if (v.includes('cash')) return 'Cash';
  return 'ACH';
}

export function normalizeServiceCategory(raw) {
  const v = String(raw ?? '').toLowerCase().trim();
  if (v.includes('proceed')) return 'legal_proceeds';
  if (v.includes('legal') || v.includes('attorney') || v.includes('law')) return 'legal';
  if (v.includes('med') || v.includes('health') || v.includes('clinic') || v.includes('doctor')) {
    return 'medical';
  }
  if (v.includes('rent') || v.includes('lease')) return 'rent';
  if (v.includes('royalt')) return 'royalties';
  if (v.includes('misc') || v.includes('prize') || v.includes('award')) return 'other_misc';
  return 'services';
}

// RFC-4180 aware lightweight CSV parser (strips UTF-8 BOM)
export function parseCsvRows(text) {
  const cleanText = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }
  return rows;
}

export function parseVendorCsv(csvText) {
  const matrix = parseCsvRows(csvText);
  if (matrix.length < 2) {
    return { vendors: [], detectedColumns: [] };
  }

  const rawHeaders = matrix[0];
  const headers = rawHeaders.map((h) => h.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim());

  const findCol = (exactMatches, substringMatches = [], excludeSubstrings = []) => {
    const isExcluded = (h) => excludeSubstrings.some((ex) => h.includes(ex));
    for (const pat of exactMatches) {
      const idx = headers.findIndex((h) => h === pat && !isExcluded(h));
      if (idx !== -1) return idx;
    }
    for (const pat of substringMatches) {
      const idx = headers.findIndex((h) => h.includes(pat) && !isExcluded(h));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxName = findCol(
    ['vendor name', 'contractor name', 'payee name', 'recipient name', 'vendor', 'name'],
    ['vendor name', 'contractor', 'payee', 'recipient'],
    ['business', 'company', 'id', 'number'],
  );
  const idxBiz = findCol(
    ['business name', 'legal name', 'company name', 'company', 'dba'],
    ['business', 'dba', 'company'],
  );
  const idxEntity = findCol(
    ['entity type', 'tax class', 'tax classification', 'w 9 class', 'w9 class', 'entity'],
    ['entity', 'classification', 'tax class'],
  );
  const idxMethod = findCol(
    ['payment method', 'method', 'channel', 'paid via', 'tender'],
    ['payment method', 'method', 'paid via'],
  );
  const idxCategory = findCol(
    ['service category', 'category', 'service', 'expense type', 'box type'],
    ['category', 'service', 'expense type'],
  );
  const idxAmount = findCol(
    ['box 1a amount', 'box 1a', 'box1a amount', 'box1a', 'amount', 'total paid', 'compensation', 'nec'],
    ['box 1a', 'box1a', 'amount', 'total paid', 'compensation'],
    ['withholding', 'withheld', 'tips', 'overtime'],
  );
  const idxTips = findCol(
    ['box 1b cash tips', 'box 1b', 'box1b cash tips', 'box1b', 'cash tips', 'tips'],
    ['box 1b', 'box1b', 'cash tips', 'tips'],
  );
  const idxTtoc = findCol(
    ['box 1c ttoc', 'box 1c', 'box1c ttoc', 'box1c', 'ttoc', 'occupation code'],
    ['box 1c', 'box1c', 'ttoc', 'occupation'],
  );
  const idxOt = findCol(
    ['box 1d overtime', 'box 1d qualified overtime', 'box 1d', 'box1d overtime', 'box1d', 'overtime'],
    ['box 1d', 'box1d', 'overtime'],
  );
  const idxBox4 = findCol(
    ['box 4 backup withholding', 'box 4 federal income tax withheld', 'box 4', 'box4 backup withholding', 'box4', 'backup withholding'],
    ['box 4', 'box4', 'backup', 'federal income tax withheld', 'fed tax'],
    ['state'],
  );
  const idxStateWithheld = findCol(
    ['state tax withheld', 'state withholding'],
    ['state tax withheld', 'state withheld', 'state withholding'],
  );
  const idxTinType = findCol(
    ['tin type', 'tax id type', 'recipient tin type'],
    ['tin type', 'tax id type'],
  );
  const idxTin = findCol(
    ['tin', 'ssn', 'ein', 'tax id', 'recipient tin', 'taxpayer id'],
    ['tin', 'ssn', 'ein', 'tax id', 'taxpayer'],
    ['type'],
  );
  const idxW9 = findCol(
    ['w 9 on file', 'w9 on file', 'w 9', 'w9'],
    ['w 9', 'w9'],
    ['class'],
  );
  const idxForeign = findCol(
    ['foreign w 8ben', 'foreign w8ben', 'is foreign w8ben', 'w 8ben', 'w8ben', 'foreign'],
    ['w 8', 'w8', 'foreign'],
  );
  const idxAddr = findCol(
    ['address1', 'address 1', 'street address', 'street', 'address', 'recipient street address'],
    ['street', 'address1', 'address 1', 'address'],
    ['email'],
  );
  const idxCity = findCol(['city', 'recipient city'], ['city']);
  const idxState = findCol(
    ['state', 'st', 'state code', 'recipient state'],
    ['state'],
    ['tax', 'withheld', 'withholding', 'income'],
  );
  const idxZip = findCol(['zip', 'zip code', 'postal', 'postal code', 'recipient zip code'], ['zip', 'postal']);
  const idxEmail = findCol(['email', 'e mail'], ['email', 'e mail']);
  const idxAcct = findCol(['account number', 'account', 'vendor id'], ['account', 'vendor id']);
  const idxNotes = findCol(['notes', 'note', 'memo'], ['note', 'memo']);

  const vendors = [];
  for (let i = 1; i < matrix.length; i += 1) {
    const r = matrix[i];
    const name = (idxName >= 0 ? r[idxName] : r[0]) || '';
    const biz = idxBiz >= 0 ? r[idxBiz] || '' : '';
    if (!name && !biz) continue;

    const rawAddr = idxAddr >= 0 ? r[idxAddr] || '' : '';
    const rawCity = idxCity >= 0 ? r[idxCity] || '' : '';
    const rawState = idxState >= 0 ? r[idxState] || '' : '';
    const rawZip = idxZip >= 0 ? r[idxZip] || '' : '';

    let address1 = rawAddr;
    let city = rawCity;
    let state = rawState.toUpperCase().slice(0, 2);
    let zip = rawZip ? normalizeZip(rawZip).normalized : '';

    if (rawAddr && !rawCity && !rawState) {
      const split = splitSingleLineAddress(rawAddr);
      address1 = split.address1;
      city = split.city;
      state = split.state;
      zip = split.zip;
    }

    const rawTin = idxTin >= 0 ? r[idxTin] || '' : '';
    const rawTinType = idxTinType >= 0 ? (r[idxTinType] || '').toUpperCase().trim() : '';
    const tinType =
      rawTinType === 'SSN' || rawTinType === 'EIN' || rawTinType === 'ITIN'
        ? rawTinType
        : /^\d{2}-\d{7}$/.test(rawTin)
          ? 'EIN'
          : /^\d{3}-\d{2}-\d{4}$/.test(rawTin)
            ? rawTin.startsWith('9') ? 'ITIN' : 'SSN'
            : 'UNKNOWN';

    const w9Cell = idxW9 >= 0 ? (r[idxW9] || '').toLowerCase().trim() : '';
    const w9OnFile =
      idxW9 >= 0
        ? w9Cell === 'yes' || w9Cell === 'true' || w9Cell === '1' || w9Cell === 'y'
        : rawTin.replace(/\D/g, '').length === 9;

    const foreignCell = idxForeign >= 0 ? (r[idxForeign] || '').toLowerCase().trim() : '';
    const isForeignW8Ben =
      foreignCell === 'yes' ||
      foreignCell === 'true' ||
      foreignCell === '1' ||
      foreignCell === 'y' ||
      foreignCell.includes('w-8') ||
      foreignCell.includes('w8');

    vendors.push({
      id: `vendor-${String(i).padStart(3, '0')}`,
      vendorName: name || biz,
      businessName: biz || name,
      entityType: idxEntity >= 0 ? normalizeEntityType(r[idxEntity] || '') : 'Individual',
      serviceCategory: idxCategory >= 0 ? normalizeServiceCategory(r[idxCategory] || '') : 'services',
      paymentMethod: idxMethod >= 0 ? normalizePaymentMethod(r[idxMethod] || '') : 'ACH',
      box1aAmount: idxAmount >= 0 ? parseMoney(r[idxAmount] || '') : 0,
      box1bCashTips: idxTips >= 0 ? parseMoney(r[idxTips] || '') : 0,
      box1cTtoc: idxTtoc >= 0 ? (r[idxTtoc] || '').trim() : '',
      box1dOvertime: idxOt >= 0 ? parseMoney(r[idxOt] || '') : 0,
      box4BackupWithholding: idxBox4 >= 0 ? parseMoney(r[idxBox4] || '') : 0,
      stateTaxWithheld: idxStateWithheld >= 0 ? parseMoney(r[idxStateWithheld] || '') : 0,
      tin: rawTin,
      tinType,
      w9OnFile,
      isForeignW8Ben,
      address1,
      city,
      state,
      zip,
      email: idxEmail >= 0 ? r[idxEmail] || '' : '',
      accountNumber: idxAcct >= 0 ? r[idxAcct] || '' : '',
      notes: idxNotes >= 0 ? r[idxNotes] || '' : '',
    });
  }

  return { vendors, detectedColumns: rawHeaders };
}

export function classifyVendor(rawVendor, taxYear = 2026) {
  const yr = Number(taxYear);
  const threshold = getThresholdForYear(yr);

  const vendor = {
    id: rawVendor.id || 'vendor-1',
    vendorName: String(rawVendor.vendorName || rawVendor.businessName || '').trim(),
    businessName: String(rawVendor.businessName || rawVendor.vendorName || '').trim(),
    entityType: rawVendor.entityType ? normalizeEntityType(rawVendor.entityType) : 'Individual',
    serviceCategory: rawVendor.serviceCategory
      ? normalizeServiceCategory(rawVendor.serviceCategory)
      : 'services',
    paymentMethod: rawVendor.paymentMethod
      ? normalizePaymentMethod(rawVendor.paymentMethod)
      : 'ACH',
    box1aAmount: parseMoney(rawVendor.box1aAmount),
    box1bCashTips: parseMoney(rawVendor.box1bCashTips),
    box1cTtoc: String(rawVendor.box1cTtoc || '').trim(),
    box1dOvertime: parseMoney(rawVendor.box1dOvertime),
    box4BackupWithholding: parseMoney(rawVendor.box4BackupWithholding),
    stateTaxWithheld: parseMoney(rawVendor.stateTaxWithheld),
    tin: String(rawVendor.tin || '').trim(),
    tinType: rawVendor.tinType ? String(rawVendor.tinType).toUpperCase() : 'UNKNOWN',
    w9OnFile: Boolean(rawVendor.w9OnFile),
    isForeignW8Ben: Boolean(rawVendor.isForeignW8Ben),
    address1: String(rawVendor.address1 || '').trim(),
    city: String(rawVendor.city || '').trim(),
    state: String(rawVendor.state || '').trim().toUpperCase().slice(0, 2),
    zip: String(rawVendor.zip || '').trim(),
    email: String(rawVendor.email || '').trim(),
    accountNumber: String(rawVendor.accountNumber || '').trim(),
    notes: String(rawVendor.notes || '').trim(),
  };

  const box1a = vendor.box1aAmount;
  const box1b = vendor.box1bCashTips;
  const box1d = vendor.box1dOvertime;
  const box4 = vendor.box4BackupWithholding;

  // Total reportable compensation across Box 1a (plus 2026 Box 1b/1d when NEC)
  const totalAmount = round2(
    vendor.serviceCategory === 'services' || vendor.serviceCategory === 'legal'
      ? box1a + (yr === 2026 ? box1b + box1d : 0)
      : box1a,
  );

  const inferredTinType =
    vendor.tinType && vendor.tinType !== 'UNKNOWN'
      ? vendor.tinType
      : /^\d{2}-\d{7}$/.test(vendor.tin)
        ? 'EIN'
        : /^\d{3}-\d{2}-\d{4}$/.test(vendor.tin)
          ? vendor.tin.startsWith('9') ? 'ITIN' : 'SSN'
          : vendor.entityType === 'Individual' || vendor.entityType === 'Sole Prop'
            ? 'SSN'
            : 'EIN';

  const tinCheck = validateTin(vendor.tin, inferredTinType);
  const zipCheck = normalizeZip(vendor.zip);
  const missingTtocWarning = yr === 2026 && box1b > 0 && !vendor.box1cTtoc;

  // Rule 1: Backup Withholding ALWAYS triggers mandatory filing regardless of threshold, entity, or method
  if (box4 > 0) {
    const isMisc =
      vendor.serviceCategory === 'medical' ||
      vendor.serviceCategory === 'rent' ||
      vendor.serviceCategory === 'royalties' ||
      vendor.serviceCategory === 'legal_proceeds' ||
      vendor.serviceCategory === 'other_misc';
    return {
      vendor,
      totalAmount,
      status: 'FILE_BACKUP_WITHHOLDING',
      isReportable: true,
      targetForm: isMisc ? '1099-MISC' : '1099-NEC',
      targetBox: isMisc ? 'Box 4 + MISC' : yr === 2026 ? 'Box 1a + Box 4' : 'Box 1 + Box 4',
      badgeLabel: 'FILE — BACKUP WITHHOLDING',
      reasonDetail: `Federal tax withheld (${formatCurrency(box4)} in Box 4) requires filing regardless of the $${threshold.toLocaleString()} threshold or entity type.`,
      statutoryRef: 'IRC § 3406 / Form 1099-NEC Box 4',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: !vendor.w9OnFile || !tinCheck.valid,
      savedBy2026Threshold: false,
      missingTtocWarning,
    };
  }

  // Rule 2: Foreign contractor with W-8BEN (services performed outside US)
  if (vendor.isForeignW8Ben) {
    return {
      vendor,
      totalAmount,
      status: 'EXEMPT_FOREIGN_W8BEN',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: 'W-8BEN',
      badgeLabel: 'EXEMPT — FOREIGN W-8BEN',
      reasonDetail:
        'Non-U.S. vendor with Form W-8BEN on file for services performed outside the U.S. Do not issue 1099-NEC (verify Form 1042-S if U.S.-sourced).',
      statutoryRef: 'IRC § 1441 / Form W-8BEN',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: true,
      needsW9Action: false,
      savedBy2026Threshold: false,
      missingTtocWarning: false,
    };
  }

  // Rule 3: 1099-K payment method exclusion (IRC § 6050W)
  if (PAYMENT_METHODS_1099K.has(vendor.paymentMethod)) {
    return {
      vendor,
      totalAmount,
      status: 'EXCLUDED_1099K',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: '1099-K',
      badgeLabel: 'EXCLUDED — 1099-K METHOD',
      reasonDetail: `Paid via ${vendor.paymentMethod}. Payment settlement entities report card & third-party network transactions on Form 1099-K — exclude to prevent double reporting.`,
      statutoryRef: 'IRC § 6050W / Treas. Reg. § 1.6041-1(a)(1)(iv)',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: false,
      savedBy2026Threshold: false,
      missingTtocWarning: false,
    };
  }

  // Rule 4: Attorney / Legal Services Exception (Even C-Corp & S-Corp MUST be reported!)
  if (vendor.serviceCategory === 'legal' || vendor.serviceCategory === 'legal_proceeds') {
    const isProceeds = vendor.serviceCategory === 'legal_proceeds';
    if (totalAmount >= threshold) {
      return {
        vendor,
        totalAmount,
        status: 'FILE_ATTORNEY_EXCEPTION',
        isReportable: true,
        targetForm: isProceeds ? '1099-MISC' : '1099-NEC',
        targetBox: isProceeds
          ? 'Box 10 (Gross Proceeds)'
          : yr === 2026
            ? 'Box 1a (Legal Fees)'
            : 'Box 1 (Legal Fees)',
        badgeLabel: 'FILE — ATTORNEY EXCEPTION',
        reasonDetail: `Legal services paid to ${vendor.entityType} (${formatCurrency(totalAmount)}) MUST be reported even if incorporated. Corporate exemption does not apply to attorneys.`,
        statutoryRef: 'IRC § 6045(f) / Treas. Reg. § 1.6041-3(p)(1)',
        tinCheck,
        zipNormalized: zipCheck.normalized,
        zipValid: zipCheck.valid,
        needsW9Action: !vendor.w9OnFile || !tinCheck.valid,
        savedBy2026Threshold: false,
        missingTtocWarning,
      };
    }
    const savedBy2026 = yr === 2026 && totalAmount >= 600 && totalAmount < 2000;
    return {
      vendor,
      totalAmount,
      status: 'BELOW_THRESHOLD',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: '—',
      badgeLabel: `BELOW $${threshold.toLocaleString()} THRESHOLD`,
      reasonDetail: savedBy2026
        ? `Legal payment of ${formatCurrency(totalAmount)} is below the 2026 P.L. 119-21 $2,000 threshold (filing avoided vs. prior $600 rule).`
        : `Total legal payment (${formatCurrency(totalAmount)}) is below the $${threshold.toLocaleString()} threshold.`,
      statutoryRef: yr === 2026 ? 'P.L. 119-21 ($2,000 Threshold)' : 'IRC § 6041A ($600 Threshold)',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: false,
      savedBy2026Threshold: savedBy2026,
      missingTtocWarning: false,
    };
  }

  // Rule 5: Medical & Healthcare Payments Exception (1099-MISC Box 6 even if C-Corp/S-Corp)
  if (vendor.serviceCategory === 'medical') {
    if (totalAmount >= threshold) {
      return {
        vendor,
        totalAmount,
        status: 'FILE_MEDICAL_EXCEPTION',
        isReportable: true,
        targetForm: '1099-MISC',
        targetBox: 'Box 6 (Medical/Health)',
        badgeLabel: 'FILE — MEDICAL EXCEPTION',
        reasonDetail: `Medical/healthcare payments (${formatCurrency(totalAmount)}) to ${vendor.entityType} MUST be filed on Form 1099-MISC Box 6 even for corporations.`,
        statutoryRef: 'IRC § 6041(a) / Form 1099-MISC Box 6',
        tinCheck,
        zipNormalized: zipCheck.normalized,
        zipValid: zipCheck.valid,
        needsW9Action: !vendor.w9OnFile || !tinCheck.valid,
        savedBy2026Threshold: false,
        missingTtocWarning: false,
      };
    }
    const savedBy2026 = yr === 2026 && totalAmount >= 600 && totalAmount < 2000;
    return {
      vendor,
      totalAmount,
      status: 'BELOW_THRESHOLD',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: '—',
      badgeLabel: `BELOW $${threshold.toLocaleString()} THRESHOLD`,
      reasonDetail: savedBy2026
        ? `Medical payment of ${formatCurrency(totalAmount)} is below the 2026 $2,000 threshold (avoided vs. old $600 rule).`
        : `Total medical payment (${formatCurrency(totalAmount)}) is below $${threshold.toLocaleString()}.`,
      statutoryRef: yr === 2026 ? 'P.L. 119-21 ($2,000 Threshold)' : 'IRC § 6041 ($600 Threshold)',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: false,
      savedBy2026Threshold: savedBy2026,
      missingTtocWarning: false,
    };
  }

  // Rule 6: Corporate Exemption (C-Corp, S-Corp, LLC-C, LLC-S for non-legal/non-medical)
  if (EXEMPT_CORPORATE_ENTITIES.has(vendor.entityType)) {
    return {
      vendor,
      totalAmount,
      status: 'EXEMPT_CORP',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: 'Exempt',
      badgeLabel: `EXEMPT — ${vendor.entityType.toUpperCase()}`,
      reasonDetail: `${vendor.entityType} vendors are exempt from 1099-NEC/1099-MISC reporting for non-legal, non-medical payments. Retain W-9 confirming corporate tax classification.`,
      statutoryRef: 'Treas. Reg. § 1.6041-3(p)(1)',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: false,
      savedBy2026Threshold: false,
      missingTtocWarning: false,
    };
  }

  // Rule 7: 1099-MISC categories (Rent Box 1, Royalties Box 2 [$10 threshold], Other Box 3)
  if (
    vendor.serviceCategory === 'rent' ||
    vendor.serviceCategory === 'royalties' ||
    vendor.serviceCategory === 'other_misc'
  ) {
    const applicableThreshold = vendor.serviceCategory === 'royalties' ? 10 : threshold;
    const miscBox =
      vendor.serviceCategory === 'rent'
        ? 'Box 1 (Rents)'
        : vendor.serviceCategory === 'royalties'
          ? 'Box 2 (Royalties)'
          : 'Box 3 (Other Income)';

    if (totalAmount >= applicableThreshold) {
      return {
        vendor,
        totalAmount,
        status: 'FILE_1099_MISC',
        isReportable: true,
        targetForm: '1099-MISC',
        targetBox: miscBox,
        badgeLabel: 'FILE 1099-MISC',
        reasonDetail: `${miscBox} payment of ${formatCurrency(totalAmount)} to ${vendor.entityType} meets the $${applicableThreshold.toLocaleString()} Form 1099-MISC threshold.`,
        statutoryRef: 'IRC § 6041 / Form 1099-MISC',
        tinCheck,
        zipNormalized: zipCheck.normalized,
        zipValid: zipCheck.valid,
        needsW9Action: !vendor.w9OnFile || !tinCheck.valid,
        savedBy2026Threshold: false,
        missingTtocWarning: false,
      };
    }

    const savedBy2026 =
      vendor.serviceCategory !== 'royalties' &&
      yr === 2026 &&
      totalAmount >= 600 &&
      totalAmount < 2000;
    return {
      vendor,
      totalAmount,
      status: 'BELOW_THRESHOLD',
      isReportable: false,
      targetForm: 'NONE',
      targetBox: '—',
      badgeLabel: `BELOW $${applicableThreshold.toLocaleString()} THRESHOLD`,
      reasonDetail: savedBy2026
        ? `${miscBox} payment of ${formatCurrency(totalAmount)} is below the 2026 $2,000 threshold (filing avoided vs. old $600 rule).`
        : `${miscBox} payment (${formatCurrency(totalAmount)}) is below the $${applicableThreshold.toLocaleString()} threshold.`,
      statutoryRef: yr === 2026 ? 'P.L. 119-21 ($2,000 Threshold)' : 'IRC § 6041',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: false,
      savedBy2026Threshold: savedBy2026,
      missingTtocWarning: false,
    };
  }

  // Rule 8: Standard Nonemployee Compensation (Form 1099-NEC)
  if (totalAmount >= threshold) {
    const boxes = [yr === 2026 ? 'Box 1a' : 'Box 1'];
    if (yr === 2026 && box1b > 0) boxes.push('1b Tips');
    if (yr === 2026 && box1d > 0) boxes.push('1d OT');
    return {
      vendor,
      totalAmount,
      status: 'FILE_1099_NEC',
      isReportable: true,
      targetForm: '1099-NEC',
      targetBox: boxes.join(' + '),
      badgeLabel: 'FILE 1099-NEC',
      reasonDetail: `${vendor.entityType} paid ${formatCurrency(totalAmount)} via ${vendor.paymentMethod} meets the ${yr} $${threshold.toLocaleString()} threshold.`,
      statutoryRef: yr === 2026 ? 'IRC § 6041A / P.L. 119-21' : 'IRC § 6041A',
      tinCheck,
      zipNormalized: zipCheck.normalized,
      zipValid: zipCheck.valid,
      needsW9Action: !vendor.w9OnFile || !tinCheck.valid,
      savedBy2026Threshold: false,
      missingTtocWarning,
    };
  }

  // Rule 9: Below threshold
  const savedBy2026 = yr === 2026 && totalAmount >= 600 && totalAmount < 2000;
  return {
    vendor,
    totalAmount,
    status: 'BELOW_THRESHOLD',
    isReportable: false,
    targetForm: 'NONE',
    targetBox: '—',
    badgeLabel: `BELOW $${threshold.toLocaleString()} THRESHOLD`,
    reasonDetail: savedBy2026
      ? `Paid ${formatCurrency(totalAmount)} — under the 2026 P.L. 119-21 $2,000 threshold! Avoided 1 filing vs. the legacy $600 rule.`
      : `Paid ${formatCurrency(totalAmount)} — below the ${yr} $${threshold.toLocaleString()} reporting threshold.`,
    statutoryRef: yr === 2026 ? 'P.L. 119-21 ($2,000 Threshold)' : 'IRC § 6041A ($600 Threshold)',
    tinCheck,
    zipNormalized: zipCheck.normalized,
    zipValid: zipCheck.valid,
    needsW9Action: false,
    savedBy2026Threshold: savedBy2026,
    missingTtocWarning: false,
  };
}

export const reconcileVendor = classifyVendor;

export function summarizeClassification(rows, taxYear = 2026) {
  const yr = Number(taxYear);
  const threshold = getThresholdForYear(yr);
  const reportable = rows.filter((r) => r.isReportable);
  const necRows = reportable.filter((r) => r.targetForm === '1099-NEC');
  const miscRows = reportable.filter((r) => r.targetForm === '1099-MISC');
  const savedRows = rows.filter((r) => r.savedBy2026Threshold);

  return {
    taxYear: yr,
    threshold,
    totalVendors: rows.length,
    reportableCount: reportable.length,
    necCount: necRows.length,
    miscCount: miscRows.length,
    totalReportableDollars: round2(reportable.reduce((s, r) => s + r.totalAmount, 0)),
    totalNecDollars: round2(necRows.reduce((s, r) => s + r.totalAmount, 0)),
    totalMiscDollars: round2(miscRows.reduce((s, r) => s + r.totalAmount, 0)),
    totalBackupWithholding: round2(
      rows.reduce((s, r) => s + (Number(r.vendor.box4BackupWithholding) || 0), 0),
    ),
    mandatoryEfileTriggered: reportable.length >= 10,
    missingW9OrInvalidTinCount: reportable.filter((r) => r.needsW9Action).length,
    excluded1099KCount: rows.filter((r) => r.status === 'EXCLUDED_1099K').length,
    exemptCorpCount: rows.filter((r) => r.status === 'EXEMPT_CORP').length,
    exemptForeignCount: rows.filter((r) => r.status === 'EXEMPT_FOREIGN_W8BEN').length,
    belowThresholdCount: rows.filter((r) => r.status === 'BELOW_THRESHOLD').length,
    savedBy2026RuleCount: savedRows.length,
    savedBy2026RuleDollars: round2(savedRows.reduce((s, r) => s + r.totalAmount, 0)),
    deadlineLabel: yr === 2026 ? 'Feb 1, 2027' : 'Feb 2, 2026',
  };
}

export const summarizeReconciliation = summarizeClassification;

export function classifyVendorsCsv(csvText, taxYear = 2026) {
  const yr = Number(taxYear);
  const threshold = getThresholdForYear(yr);
  const { vendors, detectedColumns } = parseVendorCsv(csvText);
  const results = vendors.map((v) => classifyVendor(v, yr));
  const summary = summarizeClassification(results, yr);
  return { taxYear: yr, threshold, detectedColumns, vendors, results, summary };
}

function formatIrisMoney(amount) {
  const n = parseMoney(amount);
  if (n <= 0) return '0.00';
  return n.toFixed(2);
}

function csvCell(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildIrisNecRows(reconciled, payer = DEFAULT_PAYER, taxYear = 2026, maskTin = false) {
  const yr = Number(taxYear);
  getThresholdForYear(yr);

  const mergedPayer = { ...DEFAULT_PAYER, ...(payer || {}) };
  const necRows = reconciled.filter((r) => r.isReportable && r.targetForm === '1099-NEC');
  const payerCleanTin = String(mergedPayer.tin || '').replace(/\D/g, '');
  const payerZip = normalizeZip(mergedPayer.zip).normalized || String(mergedPayer.zip || '').trim();

  return necRows.map((r) => {
    const v = r.vendor;
    const stateCode = (v.state || '').toUpperCase().slice(0, 2);
    const cfsfEnabled = Boolean(mergedPayer.participateCfsf) && CFSF_PARTICIPATING_STATES.has(stateCode);

    return {
      taxYear: String(yr),
      formType: '1099-NEC',
      payerTin: maskTin && payerCleanTin.length === 9 ? `**-***${payerCleanTin.slice(-4)}` : payerCleanTin,
      payerName: String(mergedPayer.legalName || '').trim(),
      payerAddress1: String(mergedPayer.address1 || '').trim(),
      payerCity: String(mergedPayer.city || '').trim(),
      payerState: String(mergedPayer.state || '').trim().toUpperCase().slice(0, 2),
      payerZip,
      recipientTinType: r.tinCheck.detectedType === 'SSN' || r.tinCheck.detectedType === 'ITIN' ? 'SSN' : 'EIN',
      recipientTin: maskTin ? r.tinCheck.masked : r.tinCheck.cleanDigits,
      recipientName: v.vendorName.trim(),
      recipientBusinessName: v.businessName.trim(),
      recipientAddress1: v.address1.trim(),
      recipientCity: v.city.trim(),
      recipientState: stateCode,
      recipientZip: r.zipNormalized,
      accountNumber: v.accountNumber.trim(),
      box1aNonemployeeComp: formatIrisMoney(v.box1aAmount),
      box1bCashTips: yr === 2026 ? formatIrisMoney(v.box1bCashTips) : '0.00',
      box1cTtoc: yr === 2026 ? v.box1cTtoc.trim() : '',
      box1dQualifiedOvertime: yr === 2026 ? formatIrisMoney(v.box1dOvertime) : '0.00',
      box4FederalTaxWithheld: formatIrisMoney(v.box4BackupWithholding),
      cfsfIndicator: cfsfEnabled ? 'Y' : 'N',
      stateCode,
      stateTaxWithheld: formatIrisMoney(v.stateTaxWithheld),
      stateIncome: cfsfEnabled ? formatIrisMoney(r.totalAmount) : '0.00',
    };
  });
}

export function serializeIrisRowsToCsv(rows) {
  const lines = [IRIS_2026_1099NEC_HEADERS.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.taxYear,
        row.formType,
        row.payerTin,
        row.payerName,
        row.payerAddress1,
        row.payerCity,
        row.payerState,
        row.payerZip,
        row.recipientTinType,
        row.recipientTin,
        row.recipientName,
        row.recipientBusinessName,
        row.recipientAddress1,
        row.recipientCity,
        row.recipientState,
        row.recipientZip,
        row.accountNumber,
        row.box1aNonemployeeComp,
        row.box1bCashTips,
        row.box1cTtoc,
        row.box1dQualifiedOvertime,
        row.box4FederalTaxWithheld,
        row.cfsfIndicator,
        row.stateCode,
        row.stateTaxWithheld,
        row.stateIncome,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  // UTF-8 without BOM is preferred by IRS IRIS CSV ingestion; standard CRLF line endings
  return lines.join('\r\n');
}

export function buildIrisBatchChunks(reconciled, payer = DEFAULT_PAYER, taxYear = 2026, options = {}) {
  const opts = typeof options === 'number' ? { maxPerBatch: options } : (options || {});
  const maxPerBatch = Number(opts.maxPerBatch || IRIS_MAX_RECORDS_PER_CSV);
  const maskTin = Boolean(opts.maskTin);

  if (!Number.isInteger(maxPerBatch) || maxPerBatch < 1 || maxPerBatch > IRIS_MAX_RECORDS_PER_CSV) {
    throw new RangeError(
      `Invalid batch size "${maxPerBatch}". IRS IRIS Pub. 5717 allows between 1 and ${IRIS_MAX_RECORDS_PER_CSV} records per CSV.`,
    );
  }

  const allRows = buildIrisNecRows(reconciled, payer, taxYear, maskTin);
  if (allRows.length === 0) return [];
  const totalBatches = Math.ceil(allRows.length / maxPerBatch);
  const chunks = [];

  for (let i = 0; i < totalBatches; i += 1) {
    const slice = allRows.slice(i * maxPerBatch, (i + 1) * maxPerBatch);
    const padIdx = String(i + 1).padStart(2, '0');
    const padTot = String(totalBatches).padStart(2, '0');
    chunks.push({
      batchIndex: i + 1,
      totalBatches,
      filename: `IRS_IRIS_${taxYear}_1099NEC_Batch_${padIdx}_of_${padTot}.csv`,
      recordCount: slice.length,
      rows: slice,
      csvContent: serializeIrisRowsToCsv(slice),
    });
  }
  return chunks;
}

export function runIrisPreflightChecks(reconciled, payer = DEFAULT_PAYER, taxYear = 2026) {
  const yr = Number(taxYear);
  const mergedPayer = { ...DEFAULT_PAYER, ...(payer || {}) };
  const issues = [];
  const reportable = reconciled.filter((r) => r.isReportable);
  const necRows = reportable.filter((r) => r.targetForm === '1099-NEC');
  const miscRows = reportable.filter((r) => r.targetForm === '1099-MISC');

  // 1. Payer EIN check
  const payerTinCheck = validateTin(mergedPayer.tin, 'EIN');
  if (!payerTinCheck.valid) {
    issues.push({
      id: 'payer-tin',
      severity: 'error',
      title: 'Payer EIN Missing or Invalid',
      detail: payerTinCheck.error || 'Enter a valid 9-digit Payer EIN before uploading to IRS IRIS.',
    });
  }

  // 2. IRIS TCC warning
  if (!String(mergedPayer.irisTcc || '').trim()) {
    issues.push({
      id: 'missing-tcc',
      severity: 'warning',
      title: 'Missing IRS IRIS Transmitter Control Code (TCC)',
      detail:
        'IRS FIRE is retired. Allow up to 45 business days for IRS IRIS Taxpayer Portal TCC approval (separate from legacy FIRE TCCs).',
    });
  }

  // 3. Reportable vendors missing W-9 or failing TIN validation
  const badTinRows = reportable.filter((r) => !r.tinCheck.valid);
  if (badTinRows.length > 0) {
    issues.push({
      id: 'recipient-tins',
      severity: 'error',
      title: `${badTinRows.length} Reportable Vendor${badTinRows.length === 1 ? '' : 's'} Missing or Invalid TIN`,
      detail:
        'IRS IRIS will reject or trigger CP2100 B-Notices for missing/invalid 9-digit TINs. Request signed Form W-9 before filing.',
      affectedCount: badTinRows.length,
    });
  }

  // 4. Address / ZIP completeness
  const badAddressRows = reportable.filter(
    (r) => !r.vendor.address1.trim() || !r.vendor.city.trim() || !r.vendor.state.trim() || !r.zipValid,
  );
  if (badAddressRows.length > 0) {
    issues.push({
      id: 'recipient-addresses',
      severity: 'error',
      title: `${badAddressRows.length} Reportable Vendor${badAddressRows.length === 1 ? '' : 's'} Have Incomplete Address or Invalid ZIP`,
      detail:
        'IRS IRIS Pub. 5717 requires separated Street, City, 2-letter State, and valid 5-digit or 9-digit ZIP codes.',
      affectedCount: badAddressRows.length,
    });
  }

  // 5. Box 1b Cash Tips without Box 1c TTOC
  const missingTtoc = necRows.filter((r) => r.missingTtocWarning);
  if (missingTtoc.length > 0) {
    issues.push({
      id: 'missing-ttoc',
      severity: 'error',
      title: `${missingTtoc.length} Vendor${missingTtoc.length === 1 ? '' : 's'} with Box 1b Cash Tips Missing Box 1c TTOC`,
      detail:
        '2026 Form 1099-NEC requires a Treasury Tipped Occupation Code (TTOC) in Box 1c whenever Box 1b Cash Tips > $0.',
      affectedCount: missingTtoc.length,
    });
  }

  // 6. Mandatory Electronic Filing (10+ aggregate returns)
  if (reportable.length >= 10) {
    issues.push({
      id: 'mandatory-efile',
      severity: 'warning',
      title: `Mandatory IRS E-Filing Triggered (${reportable.length} Aggregate Returns >= 10)`,
      detail:
        'Under Treas. Reg. § 301.6011-2, filers with 10 or more combined W-2 + 1099 returns MUST e-file electronically via IRS IRIS.',
      affectedCount: reportable.length,
    });
  }

  // 7. Leading-zero ZIP preservation notice
  const leadingZeroZips = reportable.filter((r) => r.zipNormalized.startsWith('0'));
  if (leadingZeroZips.length > 0) {
    issues.push({
      id: 'leading-zero-zips',
      severity: 'info',
      title: `${leadingZeroZips.length} Northeast Leading-Zero ZIP Code${leadingZeroZips.length === 1 ? '' : 's'} Protected`,
      detail:
        'ZIPs starting with 0 (MA, NJ, CT, NH, ME, RI, VT, PR) are preserved as exact 5-character strings. Do not re-save the IRIS CSV in Excel.',
      affectedCount: leadingZeroZips.length,
    });
  }

  // 8. CF/SF State check
  const directStatesFound = new Set();
  const nonCfsfTaxStates = new Set();
  for (const r of reportable) {
    const st = (r.vendor.state || '').toUpperCase();
    if (!st) continue;
    if (DIRECT_STATE_FILING_NOTES[st]) directStatesFound.add(st);
    if (!CFSF_PARTICIPATING_STATES.has(st) && !NO_INCOME_TAX_STATES.has(st)) {
      nonCfsfTaxStates.add(st);
    }
  }
  if (nonCfsfTaxStates.size > 0 || directStatesFound.size > 0) {
    const statesList = Array.from(new Set([...nonCfsfTaxStates, ...directStatesFound])).sort().join(', ');
    issues.push({
      id: 'cfsf-states',
      severity: 'warning',
      title: `Verify Direct State Filing Rules for: ${statesList}`,
      detail:
        'Some states do not participate in IRS Combined Federal/State Filing (CF/SF) or require direct state portal uploads when state tax is withheld.',
    });
  }

  // 9. Separate 1099-MISC reminder
  if (miscRows.length > 0) {
    issues.push({
      id: 'misc-separate-csv',
      severity: 'info',
      title: `${miscRows.length} Reportable Form 1099-MISC Return${miscRows.length === 1 ? '' : 's'} Separated`,
      detail:
        'IRS IRIS requires Form 1099-NEC and Form 1099-MISC to be uploaded in separate CSV templates.',
      affectedCount: miscRows.length,
    });
  }

  // 10. Pub. 5717 250-record batch info
  const batches = Math.max(1, Math.ceil(necRows.length / IRIS_MAX_RECORDS_PER_CSV));
  issues.push({
    id: 'iris-batch-limit',
    severity: 'info',
    title: `IRS IRIS Pub. 5717 Batch Plan: ${batches} CSV File${batches === 1 ? '' : 's'} (${necRows.length} NEC Returns)`,
    detail: `Formatted for Tax Year ${yr} with separated address columns, stripped currency formatting, and automatic 250-record chunking per Pub. 5717 Rev. 9-2026.`,
  });

  return issues;
}

export function formatClassificationMarkdown(results, summary) {
  const lines = [];
  lines.push(`# Form 1099 Classification Report (Tax Year ${summary.taxYear})`);
  lines.push('');
  lines.push(
    `- **Reporting Threshold:** $${summary.threshold.toLocaleString()} (${summary.taxYear === 2026 ? 'P.L. 119-21' : 'Legacy IRC § 6041A'}) | **Filing Deadline:** ${summary.deadlineLabel}`,
  );
  lines.push(
    `- **Total Vendors:** ${summary.totalVendors} | **Reportable:** ${summary.reportableCount} (**1099-NEC:** ${summary.necCount}, **1099-MISC:** ${summary.miscCount})`,
  );
  lines.push(
    `- **Reportable Dollars:** ${formatCurrency(summary.totalReportableDollars)} (NEC: ${formatCurrency(summary.totalNecDollars)} | MISC: ${formatCurrency(summary.totalMiscDollars)})`,
  );
  lines.push(
    `- **Mandatory IRS E-File (>= 10 returns):** ${summary.mandatoryEfileTriggered ? `**YES (${summary.reportableCount} returns — Treas. Reg. § 301.6011-2)**` : 'No (< 10 returns)'}`,
  );
  lines.push(
    `- **W-9 / TIN Blockers:** ${summary.missingW9OrInvalidTinCount} | **Excluded 1099-K:** ${summary.excluded1099KCount} | **Exempt Corp:** ${summary.exemptCorpCount} | **Exempt Foreign:** ${summary.exemptForeignCount}`,
  );
  if (summary.taxYear === 2026) {
    lines.push(
      `- **Saved by 2026 $2,000 Rule ($600–$1,999.99):** ${summary.savedBy2026RuleCount} vendor(s) (${formatCurrency(summary.savedBy2026RuleDollars)})`,
    );
  }
  lines.push('');
  lines.push('| Vendor | Entity | Method | Total | Form / Box | Status | TIN (Masked) |');
  lines.push('| --- | --- | --- | ---: | --- | --- | --- |');
  for (const r of results) {
    const tinStr = r.tinCheck.valid ? `\`${r.tinCheck.masked}\`` : `⚠ ${r.tinCheck.masked}`;
    lines.push(
      `| ${r.vendor.vendorName} | ${r.vendor.entityType} | ${r.vendor.paymentMethod} | ${formatCurrency(r.totalAmount)} | ${r.targetForm} ${r.targetBox} | ${r.status} | ${tinStr} |`,
    );
  }
  lines.push('');
  lines.push(
    '> **Disclaimer:** Preparation & formatting utility only — not legal or tax advice. Confirm W-9/W-8BEN documentation and IRS Pub. 5717 specifications with a qualified CPA or tax advisor before filing.',
  );
  return lines.join('\n');
}

export function formatClassificationCsv(results) {
  const headers = [
    'Vendor Name',
    'Business Name',
    'Entity Type',
    'Service Category',
    'Payment Method',
    'Total Amount',
    'Box 4 Backup Withholding',
    'Reportable',
    'Target Form',
    'Target Box',
    'Status',
    'TIN Valid',
    'TIN Type',
    'TIN Masked',
    'Normalized ZIP',
    'Needs W-9 Action',
    'Saved By 2026 Rule',
    'Statutory Ref',
    'Reason',
  ];
  const lines = [headers.map(csvCell).join(',')];
  for (const r of results) {
    lines.push(
      [
        r.vendor.vendorName,
        r.vendor.businessName,
        r.vendor.entityType,
        r.vendor.serviceCategory,
        r.vendor.paymentMethod,
        r.totalAmount.toFixed(2),
        r.vendor.box4BackupWithholding.toFixed(2),
        r.isReportable ? 'YES' : 'NO',
        r.targetForm,
        r.targetBox,
        r.status,
        r.tinCheck.valid ? 'YES' : 'NO',
        r.tinCheck.detectedType,
        r.tinCheck.masked,
        r.zipNormalized,
        r.needsW9Action ? 'YES' : 'NO',
        r.savedBy2026Threshold ? 'YES' : 'NO',
        r.statutoryRef,
        r.reasonDetail,
      ]
        .map(csvCell)
        .join(','),
    );
  }
  return lines.join('\r\n');
}

export function formatTinCheckMarkdown(entries) {
  const lines = [];
  lines.push('# Offline TIN Structural Validation Report');
  lines.push('');
  lines.push('| Label | Detected Type | Status | Masked TTIN | Note |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const item of entries) {
    const r = item.result;
    const status = r.valid ? 'VALID' : 'INVALID';
    const note = r.error || 'Passes IRS structural format checks';
    lines.push(`| ${item.label} | ${r.detectedType} | **${status}** | \`${r.masked}\` | ${note} |`);
  }
  return lines.join('\n');
}

export function formatIrisSummaryMarkdown(chunks, preflightIssues, summary, writtenFiles = []) {
  const lines = [];
  lines.push(`# IRS IRIS Pub. 5717 Rev. 9-2026 Batch Report (Tax Year ${summary.taxYear})`);
  lines.push('');
  lines.push(
    `- **1099-NEC Records Exported:** ${chunks.reduce((s, c) => s + c.recordCount, 0)} across **${chunks.length}** batch file(s) (<= ${IRIS_MAX_RECORDS_PER_CSV} records/file)`,
  );
  lines.push(`- **Separated 1099-MISC Returns:** ${summary.miscCount}`);
  lines.push(
    `- **Mandatory IRS E-File (>= 10 aggregate returns):** ${summary.mandatoryEfileTriggered ? 'YES' : 'No'}`,
  );
  if (writtenFiles.length > 0) {
    lines.push('');
    lines.push('## Generated Batch Files');
    for (const f of writtenFiles) {
      lines.push(`- \`${f.path}\` (${f.recordCount} record${f.recordCount === 1 ? '' : 's'})`);
    }
  }
  if (preflightIssues.length > 0) {
    lines.push('');
    lines.push('## Preflight Checks');
    for (const issue of preflightIssues) {
      const tag = issue.severity.toUpperCase();
      lines.push(`- **[${tag}] ${issue.title}:** ${issue.detail}`);
    }
  }
  return lines.join('\n');
}
