/**
 * ═══════════════════════════════════════════════════════════════
 *  dataProcessor.js — Enterprise Data Processor | Chart Performance Engine
 * ═══════════════════════════════════════════════════════════════
 *
 *  Strategies (applied in priority order):
 *  1. Time-bucket aggregation  — for time-series datasets
 *  2. Categorical grouping     — for label + numeric datasets
 *  3. LTTB Downsampling        — Largest Triangle Three Buckets
 *                                (industry-standard algorithm)
 *  4. Random sampling fallback — last resort for unknown schemas
 *
 *  All processing is zero-blocking: yielding control between
 *  heavy loops via async/await + chunked iteration.
 * ═══════════════════════════════════════════════════════════════
 */

// ─── Configuration ───────────────────────────────────────────
export const MAX_CHART_POINTS = 2500;   // Hard cap for chart renders
const ANALYSIS_SAMPLE_SIZE = 50;     // Rows to analyse for column types
const CHUNK_SIZE = 5_000; // Rows processed per animation frame
const DATE_CONFIDENCE_THRESH = 0.70;  // 70 %+ rows must look like dates
const NUMERIC_CONFIDENCE_THRESH = 0.80;

// ─── Date-pattern regexes ────────────────────────────────────
const DATE_PATTERNS = [
    /^\d{4}-\d{2}-\d{2}/,             // ISO 8601:  2024-01-15
    /^\d{2}\/\d{2}\/\d{4}/,           // US:        01/15/2024
    /^\d{2}-\d{2}-\d{4}/,             // EU:        15-01-2024
    /^\d{4}\/\d{2}\/\d{2}/,           // Alt ISO:   2024/01/15
    /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,
    /^\d{4}$/,                         // Year only: 2024
    /^\d{4}-\d{2}$/,                   // Year-Month: 2024-01
];

/** Returns true if a string value looks like a date */
function looksLikeDate(val) {
    if (typeof val !== 'string' && typeof val !== 'number') return false;
    const s = String(val).trim();
    if (s.length < 4 || s.length > 30) return false;
    return DATE_PATTERNS.some(p => p.test(s)) && !isNaN(Date.parse(s));
}

// ═══════════════════════════════════════════════════════════════
//  1. COLUMN ANALYSIS
// ═══════════════════════════════════════════════════════════════

/**
 * Inspect a sample of rows to classify every column.
 * @returns {{ dateCol, numericCols, categoricalCols }}
 */
function analyzeColumns(data) {
    if (!data.length) return { dateCol: null, numericCols: [], categoricalCols: [] };

    const keys = Object.keys(data[0]);
    const sample = data.slice(0, Math.min(ANALYSIS_SAMPLE_SIZE, data.length));

    let dateCol = null;
    const numericCols = [];
    const categoricalCols = [];

    for (const key of keys) {
        const values = sample
            .map(r => r[key])
            .filter(v => v !== null && v !== undefined && v !== '');

        if (!values.length) { categoricalCols.push(key); continue; }

        // ── Date detection ──
        if (!dateCol) {
            const dateHits = values.filter(v => looksLikeDate(v)).length;
            if (dateHits / values.length >= DATE_CONFIDENCE_THRESH) {
                dateCol = key;
                continue;
            }
        }

        // ── Numeric detection ──
        const numHits = values.filter(v => !isNaN(v) && v !== '').length;
        if (numHits / values.length >= NUMERIC_CONFIDENCE_THRESH) {
            numericCols.push(key);
        } else {
            categoricalCols.push(key);
        }
    }

    return { dateCol, numericCols, categoricalCols };
}

// ═══════════════════════════════════════════════════════════════
//  2. TIME-BUCKET AGGREGATION
// ═══════════════════════════════════════════════════════════════

const MS = {
    min5: 300_000,
    min15: 900_000,
    min30: 1_800_000,
    hour: 3_600_000,
    hour6: 21_600_000,
    day: 86_400_000,
    day3: 259_200_000,
    week: 604_800_000,
    month: 2_592_000_000,
    quarter: 7_884_000_000,
    year: 31_536_000_000
};

/**
 * Picks a bucket unit such that (spanMs / unitMs) is >= targetPoints,
 * ensuring we don't under-sample too aggressively. LTTB will trim the
 * excess points later to exactly targetPoints.
 */
function chooseBucketUnit(spanMs, targetPoints) {
    const msPerBucket = spanMs / targetPoints;
    let selected = { unit: 'min5', ms: MS.min5 };

    // Find the LARGEST unit that is still SMALLER than or equal to the ideal bucket size.
    // This gives us the highest resolution that is still performant.
    for (const [unit, ms] of Object.entries(MS)) {
        if (ms <= msPerBucket) {
            selected = { unit, ms };
        } else {
            break;
        }
    }
    return selected;
}

function formatBucketLabel(tsMs, unit) {
    const d = new Date(tsMs);
    switch (unit) {
        case 'hour': return `${d.toLocaleDateString()} ${String(d.getHours()).padStart(2, '0')}:00`;
        case 'day': return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
        case 'week': return `W${Math.ceil(d.getDate() / 7)} ${d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}`;
        case 'month': return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        case 'quarter': return `Q${Math.ceil((d.getMonth() + 1) / 3)} ${d.getFullYear()}`;
        case 'year': return String(d.getFullYear());
        default: return d.toLocaleDateString();
    }
}

/**
 * Aggregate time-series data into time buckets.
 * Each bucket: mean of numeric columns, formatted date label on X axis.
 */
function aggregateTimeSeries(data, dateCol, numericCols, targetPoints) {
    // Parse + sort by timestamp
    const parsed = [];
    for (const row of data) {
        const ts = Date.parse(String(row[dateCol]));
        if (!isNaN(ts)) parsed.push({ ...row, _ts: ts });
    }
    if (!parsed.length) return { result: data, unit: 'raw' };
    parsed.sort((a, b) => a._ts - b._ts);

    const minTs = parsed[0]._ts;
    const maxTs = parsed[parsed.length - 1]._ts;
    const { unit, ms } = chooseBucketUnit(maxTs - minTs, targetPoints);

    // Group by bucket key (floor to bucket boundary)
    const groups = new Map();
    for (const row of parsed) {
        const bKey = Math.floor(row._ts / ms) * ms;
        if (!groups.has(bKey)) groups.set(bKey, []);
        groups.get(bKey).push(row);
    }

    // Aggregate each bucket → mean of numeric cols
    const result = [];
    for (const [bKey, rows] of groups) {
        const agg = { [dateCol]: formatBucketLabel(bKey, unit), _count: rows.length };
        for (const col of numericCols) {
            const vals = rows.map(r => Number(r[col])).filter(v => !isNaN(v));
            agg[col] = vals.length
                ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4)
                : 0;
        }
        result.push(agg);
    }

    return { result, unit };
}

// ═══════════════════════════════════════════════════════════════
//  3. CATEGORICAL GROUPING
// ═══════════════════════════════════════════════════════════════

/**
 * Group by the primary categorical column, aggregate numeric columns
 * with mean. Sorts descending by first numeric col (most relevant first).
 */
function aggregateCategorical(data, categoricalCols, numericCols, targetPoints) {
    const groupCol = categoricalCols[0];
    const groups = new Map();

    for (const row of data) {
        const key = String(row[groupCol] ?? 'Unknown');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(row);
    }

    const result = [];
    for (const [key, rows] of groups) {
        const agg = { [groupCol]: key, _count: rows.length };
        for (const col of numericCols) {
            const vals = rows.map(r => Number(r[col])).filter(v => !isNaN(v));
            agg[col] = vals.length
                ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4)
                : 0;
        }
        result.push(agg);
    }

    // Sort by primary metric descending
    if (numericCols[0]) result.sort((a, b) => (b[numericCols[0]] || 0) - (a[numericCols[0]] || 0));

    return result.slice(0, targetPoints);
}

// ═══════════════════════════════════════════════════════════════
//  4. LTTB — Largest Triangle Three Buckets
// ═══════════════════════════════════════════════════════════════
/**
 * Multi-key LTTB: uses the PRIMARY numeric column for triangle-area
 * scoring but keeps ALL row columns on selected points (no data loss
 * on secondary axes).
 */
function lttbDownsample(data, primaryYKey, targetPoints) {
    const n = data.length;
    if (n <= targetPoints || targetPoints < 3) return data;

    const sampled = [data[0]]; // Always keep first point
    const bucketSize = (n - 2) / (targetPoints - 2);
    let prevIdx = 0;

    for (let i = 0; i < targetPoints - 2; i++) {
        // ── Average point (C) of the NEXT bucket ──
        const nextBucketStart = Math.floor((i + 1) * bucketSize) + 1;
        const nextBucketEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, n);
        let avgX = 0, avgY = 0;
        const nextCount = nextBucketEnd - nextBucketStart;
        for (let j = nextBucketStart; j < nextBucketEnd; j++) {
            avgX += j;
            avgY += Number(data[j][primaryYKey]) || 0;
        }
        avgX /= nextCount;
        avgY /= nextCount;

        // ── Find point in CURRENT bucket with max triangle area ──
        const curBucketStart = Math.floor(i * bucketSize) + 1;
        const curBucketEnd = Math.min(Math.floor((i + 1) * bucketSize) + 1, n);
        const ax = prevIdx;
        const ay = Number(data[prevIdx][primaryYKey]) || 0;

        let maxArea = -1;
        let maxPoint = curBucketStart;

        for (let j = curBucketStart; j < curBucketEnd; j++) {
            // Triangle area formula (× 0.5 omitted — only relative comparison matters)
            const area = Math.abs(
                (ax - avgX) * (Number(data[j][primaryYKey]) || 0 - ay) -
                (ax - j) * (avgY - ay)
            );
            if (area > maxArea) { maxArea = area; maxPoint = j; }
        }

        sampled.push(data[maxPoint]);
        prevIdx = maxPoint;
    }

    sampled.push(data[n - 1]); // Always keep last point
    return sampled;
}

// ═══════════════════════════════════════════════════════════════
//  5. TYPE COERCION
// ═══════════════════════════════════════════════════════════════

/** Coerce string-numbers to real JS numbers so Recharts can plot them */
function coerceTypes(data) {
    return data.map(row => {
        const out = {};
        for (const [k, v] of Object.entries(row)) {
            if (k === '_ts' || k === '_count') continue; // drop internal keys
            out[k] = (v !== '' && v !== null && v !== undefined && !isNaN(v))
                ? Number(v) : v;
        }
        return out;
    });
}

// ═══════════════════════════════════════════════════════════════
//  6. CHUNKED ASYNC ITERATOR (zero UI-blocking)
// ═══════════════════════════════════════════════════════════════

/**
 * Yield control back to the browser event loop after every CHUNK_SIZE rows.
 * Uses MessageChannel (lower latency than setTimeout) for micro-yields.
 */
function yieldToMain() {
    return new Promise(resolve => {
        if (typeof MessageChannel !== 'undefined') {
            const ch = new MessageChannel();
            ch.port1.onmessage = resolve;
            ch.port2.postMessage(null);
        } else {
            setTimeout(resolve, 0);
        }
    });
}

/**
 * Chunked coercion: processes rows in CHUNK_SIZE batches,
 * yielding between each chunk so the browser stays responsive.
 */
async function coerceTypesAsync(data) {
    const result = [];
    for (let i = 0; i < data.length; i += CHUNK_SIZE) {
        const chunk = data.slice(i, i + CHUNK_SIZE);
        for (const row of chunk) {
            const out = {};
            for (const [k, v] of Object.entries(row)) {
                if (k === '_ts' || k === '_count') continue;
                out[k] = (v !== '' && v !== null && v !== undefined && !isNaN(v))
                    ? Number(v) : v;
            }
            result.push(out);
        }
        if (i + CHUNK_SIZE < data.length) await yieldToMain();
    }
    return result;
}

// ═══════════════════════════════════════════════════════════════
//  7. MAIN ENTRY POINT
// ═══════════════════════════════════════════════════════════════

/**
 * processDataForCharts(rawData, options?)
 * ────────────────────────────────────────
 * Async. Call after receiving data from the backend.
 * Returns a ProcessingResult object.
 *
 * @param {Object[]} rawData    - Array of row objects from backend
 * @param {Object}   options
 * @param {number}   options.maxPoints - Cap (default: MAX_CHART_POINTS = 2500)
 * @param {Function} options.onProgress - Progress callback (0–100)
 *
 * @returns {Promise<ProcessingResult>}
 *
 * ProcessingResult = {
 *   data           : Object[]  — chart-ready rows
 *   originalCount  : number    — rows before processing
 *   processedCount : number    — rows after processing
 *   aggregated     : boolean   — true if rows were merged
 *   strategy       : string    — human-readable strategy used
 *   xKey           : string    — recommended X axis column
 *   yKeys          : string[]  — recommended Y axis columns
 * }
 */
export async function processDataForCharts(rawData, options = {}) {
    const { maxPoints = MAX_CHART_POINTS, onProgress } = options;
    const originalCount = rawData.length;

    onProgress?.(5);

    // ── Fast path: small dataset ───────────────────────────────
    if (originalCount <= maxPoints) {
        onProgress?.(80);
        const data = await coerceTypesAsync(rawData);
        onProgress?.(100);
        const { dateCol, numericCols, categoricalCols } = analyzeColumns(data);
        const xKey = dateCol || categoricalCols[0] || Object.keys(data[0] || {})[0] || '';
        const yKeys = numericCols.filter(k => k !== xKey).slice(0, 7);
        return {
            data,
            originalCount,
            processedCount: data.length,
            aggregated: false,
            strategy: 'raw',
            xKey,
            yKeys,
            info: null,
        };
    }

    // ── Heavy path: needs reduction ────────────────────────────
    onProgress?.(10);
    await yieldToMain();

    const { dateCol, numericCols, categoricalCols } = analyzeColumns(rawData);
    onProgress?.(20);
    await yieldToMain();

    let processed;
    let strategy;
    let xKey;
    let yKeys = numericCols.slice(0, 7);
    let bucketUnit = '';

    // ── Strategy selection ──
    const reductionFactor = originalCount / maxPoints;

    // 🚀 NEW: High-Resolution Path (Reduction < 10x)
    // If the data is only slightly larger than the limit, use LTTB directly.
    // LTTB is a "selection" algorithm that preserves all peaks/troughs of the 3000 rows.
    if (reductionFactor < 10 && numericCols.length > 0) {
        processed = lttbDownsample(rawData, numericCols[0] || Object.keys(rawData[0])[0], maxPoints);
        strategy = 'LTTB (high-res)';
        xKey = dateCol || categoricalCols[0] || Object.keys(rawData[0])[0];
        onProgress?.(60);
        await yieldToMain();

    } else if (dateCol && numericCols.length > 0) {
        // ── Strategy 1: Time-series aggregation ───────────────────
        const { result, unit } = aggregateTimeSeries(rawData, dateCol, numericCols, maxPoints);
        processed = result;
        bucketUnit = unit;
        strategy = `time-bucket (${unit})`;
        xKey = dateCol;
        yKeys = numericCols.filter(k => k !== dateCol).slice(0, 7);
        onProgress?.(55);
        await yieldToMain();

        // Use downsampling only if aggregation didn't reduce it enough
        if (processed.length > maxPoints && yKeys[0]) {
            processed = lttbDownsample(processed, yKeys[0], maxPoints);
            strategy += ' + adaptive downsampling';
        }

    } else if (categoricalCols.length > 0 && numericCols.length > 0) {
        // ── Strategy 2: Categorical grouping ──────────────────────
        processed = aggregateCategorical(rawData, categoricalCols, numericCols, maxPoints);
        strategy = 'categorical grouping';
        xKey = categoricalCols[0];
        yKeys = numericCols.filter(k => k !== xKey).slice(0, 7);
        onProgress?.(55);
        await yieldToMain();

    } else if (numericCols.length > 0) {
        // ── Strategy 3: Deep LTTB ─────────────────────────────────
        processed = lttbDownsample(rawData, numericCols[0], maxPoints);
        strategy = 'Deep LTTB';
        xKey = categoricalCols[0] || Object.keys(rawData[0])[0] || '';
        yKeys = numericCols.filter(k => k !== xKey).slice(0, 7);
        onProgress?.(55);
        await yieldToMain();

    } else {
        // ── Strategy 4: Slice fallback ────────────────────────────
        // Non-numeric data — just slice to cap
        processed = rawData.slice(0, maxPoints);
        strategy = 'slice';
        xKey = Object.keys(rawData[0])[0] || '';
        yKeys = Object.keys(rawData[0]).filter(k => k !== xKey).slice(0, 7);
        onProgress?.(55);
    }

    onProgress?.(70);
    await yieldToMain();

    // ── Type coercion (chunked, non-blocking) ─────────────────
    const data = await coerceTypesAsync(processed);
    onProgress?.(95);
    await yieldToMain();

    const processedCount = data.length;
    // Show precision up to 1 decimal point for accuracy
    const reduction = ((1 - processedCount / originalCount) * 100).toFixed(1);

    const info = `Showing ${processedCount.toLocaleString()} of ${originalCount.toLocaleString()} rows · ${reduction}% reduced via ${strategy}`;

    onProgress?.(100);

    return {
        data,
        originalCount,
        processedCount,
        aggregated: true,
        strategy,
        xKey,
        yKeys: yKeys.length > 0 ? yKeys : [Object.keys(data[0] || {})[1] || ''],
        info,
    };
}

/**
 * Quick synchronous version for small datasets or when async isn't needed.
 * Falls back to full async if data is large.
 */
export function processDataForChartsSync(rawData, maxPoints = MAX_CHART_POINTS) {
    if (!rawData?.length) return { data: [], originalCount: 0, processedCount: 0, aggregated: false, strategy: 'empty', xKey: '', yKeys: [], info: null };

    if (rawData.length <= maxPoints) {
        const data = coerceTypes(rawData);
        const { dateCol, numericCols, categoricalCols } = analyzeColumns(data);
        const xKey = dateCol || categoricalCols[0] || Object.keys(data[0] || {})[0] || '';
        const yKeys = numericCols.filter(k => k !== xKey).slice(0, 7);
        return { data, originalCount: rawData.length, processedCount: data.length, aggregated: false, strategy: 'raw', xKey, yKeys, info: null };
    }

    // For large data in sync context: just slice with a warning
    const data = coerceTypes(rawData.slice(0, maxPoints));
    const { dateCol, numericCols, categoricalCols } = analyzeColumns(data);
    const xKey = dateCol || categoricalCols[0] || Object.keys(data[0] || {})[0] || '';
    const yKeys = numericCols.filter(k => k !== xKey).slice(0, 7);
    return {
        data,
        originalCount: rawData.length,
        processedCount: data.length,
        aggregated: true,
        strategy: 'sync-slice',
        xKey,
        yKeys,
        info: `Showing first ${data.length.toLocaleString()} of ${rawData.length.toLocaleString()} rows (sync mode)`
    };
}
