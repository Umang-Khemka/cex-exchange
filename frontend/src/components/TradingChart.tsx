import { useState, useEffect } from "react";
import { cn } from "../lib/utils";
import type { CandleData } from "../types";
import { api } from "../lib/api";

const timeframes = ["1m", "5m", "15m", "1H", "4H", "1D"];

interface TradingChartProps {
  market: string;
  currentPrice: number;
}

export function TradingChart({ market, currentPrice }: TradingChartProps) {
  const [tf, setTf] = useState("1H");
  const [candles, setCandles] = useState<CandleData[]>([]);
  const [hoveredCandle, setHoveredCandle] = useState<CandleData | null>(null);

  useEffect(() => {
    let isMounted = true;
    api.getCandles(market, tf).then((data) => {
      if (isMounted) setCandles(data);
    });
    return () => {
      isMounted = false;
    };
  }, [market, tf]);

  const activeCandle = hoveredCandle || candles[candles.length - 1] || {
    open: currentPrice,
    high: currentPrice * 1.01,
    low: currentPrice * 0.99,
    close: currentPrice,
    volume: 1240.5,
  };

  const minPrice = Math.min(...candles.map((c) => c.low), currentPrice * 0.98);
  const maxPrice = Math.max(...candles.map((c) => c.high), currentPrice * 1.02);
  const priceRange = maxPrice - minPrice || 1;

  const maxVolume = Math.max(...candles.map((c) => c.volume), 100);

  const svgWidth = 800;
  const svgHeight = 340;
  const chartHeight = 250;
  const volumeHeight = 60;
  const candleAreaWidth = svgWidth - 70; // Reserve 70px on right for price axis labels
  const candleWidth = Math.max(8, Math.floor(candleAreaWidth / (candles.length + 2)) - 3);

  // 4 price grid levels
  const gridLevels = [0.15, 0.4, 0.65, 0.9].map((ratio) => {
    const y = chartHeight * ratio;
    const priceVal = maxPrice - ratio * priceRange;
    return { y, priceVal };
  });

  return (
    <div className="flex flex-col h-full bg-surface border-r border-hairline select-none overflow-hidden">
      {/* Top Bar: Timeframe & OHLC stats */}
      <div className="flex flex-wrap items-center justify-between px-3 py-1.5 border-b border-hairline gap-2 flex-shrink-0 bg-surface">
        {/* Timeframes */}
        <div className="flex gap-0.5 bg-void border border-hairline p-0.5 rounded">
          {timeframes.map((t) => (
            <button
              key={t}
              onClick={() => setTf(t)}
              className={cn(
                "px-2 py-0.5 text-[11px] font-tabular font-medium rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
                tf === t ? "bg-signal text-bone font-semibold" : "text-fog hover:text-bone"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* OHLCV readout */}
        <div className="flex items-center gap-3 text-[11px] font-tabular text-fog overflow-x-auto no-scrollbar">
          <span>
            O <span className="text-bone">{activeCandle.open.toFixed(2)}</span>
          </span>
          <span>
            H <span className="text-bone">{activeCandle.high.toFixed(2)}</span>
          </span>
          <span>
            L <span className="text-bone">{activeCandle.low.toFixed(2)}</span>
          </span>
          <span>
            C{" "}
            <span className={activeCandle.close >= activeCandle.open ? "text-bid font-semibold" : "text-ask font-semibold"}>
              {activeCandle.close.toFixed(2)}
            </span>
          </span>
          <span className="hidden sm:inline">
            Vol <span className="text-bone">{activeCandle.volume.toFixed(1)}</span>
          </span>
        </div>
      </div>

      {/* SVG Candlestick & Volume Chart with Price Grid & Y-Axis */}
      <div className="flex-1 min-h-0 relative p-2">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-full"
          preserveAspectRatio="none"
          onMouseLeave={() => setHoveredCandle(null)}
        >
          {/* Horizontal Price Grid Lines & Right-Edge Price Labels */}
          {gridLevels.map(({ y, priceVal }, idx) => (
            <g key={`grid-${idx}`}>
              <line
                x1="0"
                y1={y}
                x2={candleAreaWidth}
                y2={y}
                stroke="#1B1B22"
                strokeWidth="1"
                strokeDasharray="2,4"
              />
              <text
                x={svgWidth - 10}
                y={y + 3.5}
                fill="#8A8A93"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                textAnchor="end"
              >
                {priceVal.toFixed(2)}
              </text>
            </g>
          ))}

          {/* Volume chart separator */}
          <line
            x1="0"
            y1={chartHeight}
            x2={candleAreaWidth}
            y2={chartHeight}
            stroke="#26262E"
            strokeWidth="1"
          />

          {/* Volume bars */}
          {candles.map((c, i) => {
            const x = (i + 1) * (candleAreaWidth / (candles.length + 1));
            const vHeight = (c.volume / maxVolume) * volumeHeight;
            const y = svgHeight - vHeight;
            const isUp = c.close >= c.open;
            return (
              <rect
                key={`v-${i}`}
                x={x - candleWidth / 2}
                y={y}
                width={candleWidth}
                height={vHeight}
                fill={isUp ? "#00D68F" : "#FF3B5C"}
                opacity="0.45"
              />
            );
          })}

          {/* Candlesticks with high contrast bold bodies */}
          {candles.map((c, i) => {
            const x = (i + 1) * (candleAreaWidth / (candles.length + 1));
            const yHigh = chartHeight - ((c.high - minPrice) / priceRange) * (chartHeight - 20) - 10;
            const yLow = chartHeight - ((c.low - minPrice) / priceRange) * (chartHeight - 20) - 10;
            const yOpen = chartHeight - ((c.open - minPrice) / priceRange) * (chartHeight - 20) - 10;
            const yClose = chartHeight - ((c.close - minPrice) / priceRange) * (chartHeight - 20) - 10;

            const isUp = c.close >= c.open;
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(3, Math.abs(yClose - yOpen));
            const color = isUp ? "#00D68F" : "#FF3B5C";

            return (
              <g
                key={`c-${i}`}
                className="cursor-crosshair group"
                onMouseEnter={() => setHoveredCandle(c)}
              >
                {/* Wick */}
                <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={color} strokeWidth="1.6" />
                {/* Candle Body */}
                <rect
                  x={x - candleWidth / 2}
                  y={bodyTop}
                  width={candleWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="1"
                />
              </g>
            );
          })}

          {/* Live Price Horizontal Line & Tag */}
          {(() => {
            const yPrice = chartHeight - ((currentPrice - minPrice) / priceRange) * (chartHeight - 20) - 10;
            return (
              <g>
                <line
                  x1="0"
                  y1={yPrice}
                  x2={candleAreaWidth}
                  y2={yPrice}
                  stroke="#7C5CFF"
                  strokeWidth="1.2"
                  strokeDasharray="3,3"
                  opacity="0.85"
                />
                <rect
                  x={candleAreaWidth + 4}
                  y={yPrice - 9}
                  width="60"
                  height="18"
                  fill="#1B1B22"
                  stroke="#7C5CFF"
                  strokeWidth="1"
                  rx="2"
                />
                <text
                  x={candleAreaWidth + 34}
                  y={yPrice + 3.5}
                  fill="#F2F1ED"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  textAnchor="middle"
                  fontWeight="600"
                >
                  {currentPrice.toFixed(2)}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}