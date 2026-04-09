/**
 * DataContext.jsx
 *
 * GLOBAL DATA STORE + PROCESSING PIPELINE — One-Stop-Analytics
 * ─────────────────────────────────────────────────────────────
 *
 *  Upload cycle:
 *  1. Any page calls setData(raw, summary, name)
 *  2. Raw data stored immediately in chartData (full fidelity)
 *  3. processDataForCharts() runs ASYNC (zero UI-blocking)
 *     using time-bucket / categorical / LTTB strategies
 *  4. Result stored in processedData — chart-ready, capped at 2500 rows
 *  5. isProcessing flag drives skeleton loaders on chart pages
 *
 *  useMemo keeps all derived values stable — no unnecessary
 *  re-renders on child components.
 */

import React, {
    createContext,
    useContext,
    useState,
    useMemo,
    useCallback,
    useRef,
} from "react";
import { processDataForCharts, MAX_CHART_POINTS } from "../utils/dataProcessor";

/* ─────────── Context ─────────── */
const DataContext = createContext(null);

/* ─────────── Provider ─────────── */
export function DataProvider({ children }) {

    // ── Raw data (full fidelity, never mutated) ──────────────
    const [chartData, setChartData] = useState([]);
    const [dataSummary, setDataSummary] = useState("");
    const [fileName, setFileName] = useState("");

    // ── Processed data (chart-ready, downsampled) ───────────
    const [processedData, setProcessedData] = useState([]);
    const [processingMeta, setProcessingMeta] = useState({
        isProcessing: false,
        progress: 0,            // 0–100
        strategy: null,         // e.g. "time-bucket (month)"
        originalCount: 0,
        processedCount: 0,
        info: null,             // human-readable banner text
    });

    // Abort token: cancels stale processing when new upload arrives
    const processingToken = useRef(0);

    /**
     * setData — called by ANY upload point (home, chatbot, AI assistant).
     * Kicks off async processing pipeline immediately.
     */
    const setData = useCallback(async (raw, summary = "", name = "") => {
        const incoming = Array.isArray(raw) ? raw : [];

        // ── 1. Store raw data instantly (makes hasData = true immediately) ──
        setChartData(incoming);
        setDataSummary(summary);
        setFileName(name);

        // ── 2. Reset processed state, show loading ──
        const token = ++processingToken.current;
        setProcessingMeta({
            isProcessing: true,
            progress: 0,
            strategy: null,
            originalCount: incoming.length,
            processedCount: 0,
            info: null,
        });
        setProcessedData([]);

        // ── 3. Small dataset → skip heavy processing ─────────
        if (incoming.length <= MAX_CHART_POINTS) {
            // Still run async so UI gets a clean update cycle
            await Promise.resolve();
            if (processingToken.current !== token) return; // Stale — new upload arrived
            setProcessedData(incoming);
            setProcessingMeta({
                isProcessing: false,
                progress: 100,
                strategy: "raw",
                originalCount: incoming.length,
                processedCount: incoming.length,
                info: null,
            });
            return;
        }

        // ── 4. Large dataset → full async pipeline ────────────
        try {
            const result = await processDataForCharts(incoming, {
                maxPoints: MAX_CHART_POINTS,
                onProgress: (pct) => {
                    if (processingToken.current !== token) return;
                    setProcessingMeta(prev => ({ ...prev, progress: pct }));
                },
            });

            if (processingToken.current !== token) return; // Stale — aborted

            setProcessedData(result.data);
            setProcessingMeta({
                isProcessing: false,
                progress: 100,
                strategy: result.strategy,
                originalCount: result.originalCount,
                processedCount: result.processedCount,
                info: result.info,
            });
        } catch (err) {
            console.error("[DataProcessor] Processing failed:", err);
            if (processingToken.current !== token) return;
            // Fallback: use raw data sliced to cap
            setProcessedData(incoming.slice(0, MAX_CHART_POINTS));
            setProcessingMeta({
                isProcessing: false,
                progress: 100,
                strategy: "fallback-slice",
                originalCount: incoming.length,
                processedCount: Math.min(incoming.length, MAX_CHART_POINTS),
                info: `Processing failed — showing first ${MAX_CHART_POINTS.toLocaleString()} rows`,
            });
        }
    }, []);

    /** clearData — wipe on logout / new session */
    const clearData = useCallback(() => {
        processingToken.current++; // Cancel any in-flight processing
        setChartData([]);
        setDataSummary("");
        setFileName("");
        setProcessedData([]);
        setProcessingMeta({ isProcessing: false, progress: 0, strategy: null, originalCount: 0, processedCount: 0, info: null });
    }, []);

    // ── Derived values (memoised — recomputed only on data change) ──

    /** Column names from raw data */
    const keys = useMemo(
        () => (chartData.length > 0 ? Object.keys(chartData[0]) : []),
        [chartData]
    );

    /** Column names from processed data (may differ after aggregation) */
    const processedKeys = useMemo(
        () => (processedData.length > 0 ? Object.keys(processedData[0]) : keys),
        [processedData, keys]
    );

    /** Numeric columns in the processed dataset */
    const numericKeys = useMemo(
        () => processedKeys.filter(k =>
            processedData.length > 0 &&
            !isNaN(processedData[0][k]) &&
            processedData[0][k] !== "" &&
            processedData[0][k] !== null
        ),
        [processedKeys, processedData]
    );

    /** Best default X axis key */
    const defaultXKey = useMemo(
        () => processedKeys.find(k =>
            k.toLowerCase().includes("year") ||
            k.toLowerCase().includes("date") ||
            k.toLowerCase().includes("month") ||
            k.toLowerCase().includes("name") ||
            k.toLowerCase().includes("category") ||
            !numericKeys.includes(k)
        ) || processedKeys[0] || "",
        [processedKeys, numericKeys]
    );

    /** Best default Y axis keys (Default to 1 for clean entry) */
    const defaultYKeys = useMemo(
        () => numericKeys.filter(k => k !== defaultXKey).slice(0, 1),
        [numericKeys, defaultXKey]
    );

    const hasData = chartData.length > 0;
    const hasProcessed = processedData.length > 0;
    const isProcessing = processingMeta.isProcessing;

    // ── Context value ──────────────────────────────────────────
    const value = useMemo(() => ({
        // Raw (full) data — use only when you need every original row
        chartData,
        dataSummary,
        fileName,
        hasData,

        // Processed (chart-ready) data — USE THIS for rendering
        processedData,
        hasProcessed,
        isProcessing,
        processingMeta,

        // Derived (stable references via useMemo)
        keys,           // raw column names
        processedKeys,  // processed column names (may differ)
        numericKeys,    // numeric columns in processed data
        defaultXKey,    // recommended X axis
        defaultYKeys,   // recommended Y axes

        // Actions
        setData,
        clearData,
    }), [
        chartData, dataSummary, fileName, hasData,
        processedData, hasProcessed, isProcessing, processingMeta,
        keys, processedKeys, numericKeys, defaultXKey, defaultYKeys,
        setData, clearData,
    ]);

    return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

/* ─────────── Consumer hook ─────────── */
/**
 * useData() — call this in ANY component to access the global dataset.
 *
 * Most important fields:
 *   processedData  — use for chart rendering (downsampled, chart-ready)
 *   chartData      — use for row count / metadata (original full dataset)
 *   isProcessing   — show skeleton while true
 *   processingMeta — strategy/info banner text
 *   setData(raw, summary, name) — call after backend upload
 */
export function useData() {
    const ctx = useContext(DataContext);
    if (!ctx) throw new Error("useData() must be used inside <DataProvider>.");
    return ctx;
}
