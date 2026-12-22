import { useEffect, useRef, useState } from "react";
import {
  AreaSeries, CandlestickSeries, ColorType, createChart, CrosshairMode, HistogramSeries, LineSeries, LineStyle,
  type IChartApi, type ISeriesApi, type UTCTimestamp,
} from "lightweight-charts";
import { AreaChart, CandlestickChart, LineChart } from "lucide-react";
import { formatPercent, formatPrice, formatQty, priceDecimals } from "../lib/format";
import { INTERVAL_NAMES } from "../lib/intervals";
import { useAccountStore } from "../store/accountStore";
import { useMarketStore } from "../store/marketStore";
import { useDraft, useUiStore } from "../store/uiStore";
import type { Bar, Market } from "../types";

const STYLES = [
  { id: "candles", label: "Candles", icon: CandlestickChart },
  { id: "line", label: "Line", icon: LineChart },
  { id: "area", label: "Area", icon: AreaChart },
] as const;

const UP = "#2bb89b";
const DOWN = "#f25c69";
const ACCENT = "#4c82fb";
const GRID = "#1b1e23";
const DIM = "#9297a0";

// The library draws times as UTC, so shift them to show the user's local time.
const OFFSET = new Date().getTimezoneOffset() * 60;
const chartTime = (ms: number) => (ms / 1000 - OFFSET) as UTCTimestamp;

export function Chart({ market }: { market: Market }) {
  const container = useRef<HTMLDivElement>(null);
  const api = useRef<{
    chart: IChartApi;
    price: ISeriesApi<"Candlestick" | "Line" | "Area">;
    volume: ISeriesApi<"Histogram">;
    shown: string | null;
  } | null>(null);

  const style = useUiStore((s) => s.chartStyle);
  const interval = useUiStore((s) => s.interval);
  const stored = useMarketStore((s) => s.chart);
  const setUi = useUiStore((s) => s.set);
  const draft = useDraft(market.symbol);
  const orders = useAccountStore((s) => s.openOrders);
  const [hovered, setHovered] = useState<number | null>(null);

  const key = `${market.symbol}:${interval}`;
  const data = stored?.key === key ? stored : null;

  useEffect(() => {
    const chart = createChart(container.current!, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "#14161a" },
        textColor: DIM,
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: 12,
      },
      grid: { vertLines: { color: GRID }, horzLines: { color: GRID } },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "#5b606a", labelBackgroundColor: "#33373e" },
        horzLine: { color: "#5b606a", labelBackgroundColor: "#33373e" },
      },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.14, bottom: 0.2 } },
      timeScale: { borderVisible: false, timeVisible: true, rightOffset: 8 },
    });

    const price =
      style === "candles"
        ? chart.addSeries(CandlestickSeries, {
            upColor: UP, borderUpColor: UP, wickUpColor: UP,
            downColor: DOWN, borderDownColor: DOWN, wickDownColor: DOWN,
          })
        : style === "line"
          ? chart.addSeries(LineSeries, { color: ACCENT, lineWidth: 2 })
          : chart.addSeries(AreaSeries, {
              lineColor: ACCENT, lineWidth: 2, topColor: `${ACCENT}40`, bottomColor: `${ACCENT}00`,
            });

    const volume = chart.addSeries(HistogramSeries, {
      priceScaleId: "", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false,
    });
    volume.priceScale().applyOptions({ scaleMargins: { top: 0.86, bottom: 0 } });

    chart.subscribeCrosshairMove((event) => setHovered(event.time ? (event.time as number) : null));
    api.current = { chart, price, volume, shown: null };
    return () => {
      api.current = null;
      chart.remove();
    };
  }, [style]);

  useEffect(() => {
    const view = api.current;
    if (!view || !data) return;
    const { bars } = data;
    const digits = priceDecimals(bars.at(-1)?.close ?? 0);

    view.price.applyOptions({ priceFormat: { type: "price", precision: digits, minMove: 10 ** -digits } });
    view.price.setData(
      style === "candles"
        ? bars.map((b) => ({ time: chartTime(b.time), open: b.open, high: b.high, low: b.low, close: b.close }))
        : bars.map((b) => ({ time: chartTime(b.time), value: b.close })),
    );
    view.volume.setData(
      bars.map((b) => ({
        time: chartTime(b.time), value: b.volume, color: b.close >= b.open ? `${UP}55` : `${DOWN}55`,
      })),
    );

    // Keep the user's zoom on live updates; reset it only for a new market or interval.
    const shown = `${data.key}:${data.sample}`;
    if (view.shown !== shown) {
      view.shown = shown;
      const visible = Math.min(120, Math.max(40, Math.round(view.chart.timeScale().width() / 9)));
      view.chart.timeScale().setVisibleLogicalRange({ from: bars.length - visible, to: bars.length + 6 });
      view.price.priceScale().applyOptions({ autoScale: true });
    }
  }, [data, style]);

  useEffect(() => {
    const series = api.current?.price;
    if (!series) return;
    const lines = orders
      .filter((o) => o.market === market.symbol)
      .map((o) =>
        series.createPriceLine({
          price: o.price,
          color: o.side === "BUY" ? UP : DOWN,
          lineStyle: LineStyle.Dashed,
          lineWidth: 1,
          axisLabelVisible: true,
          title: `${o.side === "BUY" ? "Buy" : "Sell"} ${formatQty(o.qty - o.filledQty)}`,
        }),
      );
    return () => {
      if (api.current?.price === series) lines.forEach((line) => series.removePriceLine(line));
    };
  }, [orders, market.symbol, style]);

  // Preview the order being typed, so the price can be judged against the chart.
  const previewPrice = draft.type === "LIMIT" ? Number(draft.price) || 0 : 0;
  const previewQty = Number(draft.qty) || 0;
  useEffect(() => {
    const series = api.current?.price;
    if (!series || previewPrice <= 0) return;
    const line = series.createPriceLine({
      price: previewPrice, color: ACCENT, lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true,
      title: `${draft.side === "BUY" ? "Buy" : "Sell"}${previewQty ? ` ${formatQty(previewQty)}` : ""} (not placed)`,
    });
    return () => {
      if (api.current?.price === series) series.removePriceLine(line);
    };
  }, [previewPrice, previewQty, draft.side, style]);

  const bar = data?.bars.find((b) => chartTime(b.time) === hovered) ?? data?.bars.at(-1);

  return (
    <section aria-label={`${market.name} chart`} className="panel flex h-full min-h-0 flex-col">
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 px-2.5">
        <div role="group" aria-label="Interval" className="flex">
          {INTERVAL_NAMES.map((name) => (
            <button
              key={name} aria-pressed={interval === name} onClick={() => setUi({ interval: name })}
              className="tab max-sm:px-2.5"
            >
              {name}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Chart style" className="flex">
          {STYLES.map(({ id, label, icon: Icon }) => (
            <button
              key={id} aria-pressed={style === id} aria-label={label} title={label}
              onClick={() => setUi({ chartStyle: id })} className="tab px-2 max-sm:px-1.5"
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={container} className="absolute inset-0" />
        <div className="pointer-events-none absolute top-1 left-4 z-10 flex flex-col items-start gap-1.5 pr-20">
          {bar && <Readout bar={bar} />}
          {market.simulated && (
            <p className="rounded-sm bg-raised px-2.5 py-1 text-ink" title="Practice traders set these prices. You can trade with them.">
              Simulated market. Prices aren't real.
            </p>
          )}
          {data?.sample && !market.simulated && (
            <p className="rounded-sm bg-raised px-2.5 py-1 text-ink">
              Sample data. {market.baseAsset} has no trades yet.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Readout({ bar }: { bar: Bar }) {
  const tone = bar.close >= bar.open ? "text-up" : "text-down";
  const values = [["O", bar.open], ["H", bar.high], ["L", bar.low], ["C", bar.close]] as const;
  return (
    <p className="flex flex-wrap gap-x-2.5">
      {values.map(([label, value]) => (
        <span key={label}>
          <span className="text-dim">{label}</span> <span className={tone}>{formatPrice(value)}</span>
        </span>
      ))}
      <span className={tone}>{formatPercent(((bar.close - bar.open) / bar.open) * 100)}</span>
    </p>
  );
}
