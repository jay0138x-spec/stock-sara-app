"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  ExternalLink,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

type Candle = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
};

type Indicators = {
  ma5?: number | null;
  ma10?: number | null;
  ma20?: number | null;
  ma60?: number | null;
  ma240?: number | null;
};

type RiskPlan = {
  stopLoss?: number | null;
  takeProfit?: number | null;
  trailingStopPct?: number | null;
  positionNote?: string;
};

type Revenue = {
  month: string;
  mom: string;
  yoy: string;
};

type NewsItem = {
  date: string;
  title: string;
};

type Stock = {
  id: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  asOf?: string;
  themes: string[];
  candles?: Candle[];
  indicators?: Indicators;
  morphology: string;
  morphologyDesc: string;
  risk?: RiskPlan;
  notes?: string;
  aiRating: string;
  aiAnalysis: string;
  revenue: Revenue;
  news: NewsItem[];
};

const fmt = (n: number, d = 1) => (Number.isFinite(n) ? n.toFixed(d) : "--");
const getPriceColor = (c: number) => (c >= 0 ? "text-red-500" : "text-green-500");

const sma = (v: number[], p: number) => {
  if (v.length < p) return null;
  let s = 0;
  for (let i = v.length - p; i < v.length; i += 1) s += v[i];
  return s / p;
};

const calcIndicators = (candles: Candle[]): Indicators => {
  const closePrices = candles.map((x) => x.close);
  return {
    ma5: sma(closePrices, 5),
    ma10: sma(closePrices, 10),
    ma20: sma(closePrices, 20),
    ma60: sma(closePrices, 60),
    ma240: sma(closePrices, 240),
  };
};

const inferMorphology = (price: number, indicators: Indicators) => {
  const { ma5, ma10, ma60 } = indicators;

  if (ma5 && ma10 && price >= ma5 && ma5 >= ma10) {
    return { m: "沿5MA上攻(多方)", d: "短線強勢，守MA10不破" };
  }

  if (ma60 && price < ma60) {
    return { m: "跌破生命線(偏空)", d: "偏空思維" };
  }

  return { m: "區間整理", d: "觀察為主" };
};

const initialStocks: Stock[] = [
  {
    id: "2330",
    name: "台積電",
    price: 1915,
    change: 45,
    changePercent: 2.41,
    themes: ["半導體", "AI"],
    morphology: "多方",
    morphologyDesc: "技術面偏多",
    revenue: { month: "2500億", mom: "+5.2%", yoy: "+20%" },
    aiRating: "強烈買進",
    aiAnalysis: "AI題材發酵，可分批布局",
    news: [],
    risk: {},
  },
  {
    id: "3372",
    name: "典範",
    price: 21.7,
    change: 1.3,
    changePercent: 6.37,
    themes: ["半導體"],
    morphology: "多方整理",
    morphologyDesc: "站上均線，持續上攻",
    revenue: { month: "1.15億", mom: "+1.35%", yoy: "+60%" },
    aiRating: "偏多",
    aiAnalysis: "營收年增60%",
    news: [],
    risk: {},
  },
];

const Pill = ({ l, v }: { l: string; v?: number | null }) => (
  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
    <div className="mb-1 text-xs text-slate-500">{l}</div>
    <div className="font-black text-slate-800">{v == null ? "--" : v.toFixed(2)}</div>
  </div>
);

const Num = ({
  l,
  v,
  p,
  c,
}: {
  l: string;
  v?: number | null;
  p: string;
  c: (value: number | null) => void;
}) => (
  <div>
    <div className="mb-2 text-xs font-bold text-slate-500">{l}</div>
    <input
      type="number"
      inputMode="decimal"
      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-amber-400"
      placeholder={p}
      value={v ?? ""}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === "") {
          c(null);
          return;
        }
        const n = Number(raw);
        c(Number.isFinite(n) ? n : null);
      }}
    />
  </div>
);

const Row = ({ s, sel, on }: { s: Stock; sel: boolean; on: () => void }) => (
  <div
    onClick={on}
    className={`cursor-pointer border-b border-slate-50 p-4 transition-colors ${
      sel ? "border-l-4 border-l-pink-500 bg-pink-50" : "hover:bg-slate-50"
    }`}
  >
    <div className="mb-1 flex items-center justify-between">
      <div className="font-bold">
        {s.name}
        <span className="text-xs font-normal text-slate-400">{s.id}</span>
      </div>
      <div className={`font-bold ${getPriceColor(s.change)}`}>{fmt(s.price, 1)}</div>
    </div>
    <div className="flex items-center justify-between text-sm">
      <div className="text-xs text-slate-500">{s.morphology}</div>
      <div className={`flex items-center gap-1 ${getPriceColor(s.change)}`}>
        {s.change >= 0 ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        )}
        <span>
          {s.change >= 0 ? "+" : ""}
          {fmt(s.change, 1)}({s.change >= 0 ? "+" : ""}
          {fmt(s.changePercent, 2)}%)
        </span>
      </div>
    </div>
  </div>
);

const api = {
  fetchQuote: async (symbol: string) => {
    try {
      const r = await fetch(`/api/quote?symbol=${symbol}`);
      return r.ok ? await r.json() : null;
    } catch {
      return null;
    }
  },
  fetchCandles: async (symbol: string, months = 18) => {
    try {
      const r = await fetch(`/api/candles?symbol=${symbol}&months=${months}`);
      if (!r.ok) return [];
      const d = await r.json();
      return d.candles || [];
    } catch {
      return [];
    }
  },
  generateStrategy: async (p: {
    symbol: string;
    name: string;
    price: number;
    morphology: string;
    indicators: Indicators;
    risk: RiskPlan;
  }) => {
    let t = "";
    if (p.morphology.includes("多方")) t += "• 偏多結構，可分批進場\n";
    else if (p.morphology.includes("空方")) t += "• 偏空結構，建議觀望\n";
    else t += "• 區間整理，觀察為主\n";

    if (p.indicators.ma5 && p.indicators.ma10) {
      t +=
        p.indicators.ma5 > p.indicators.ma10
          ? "• 均線黃金交叉，短線偏多\n"
          : "• 均線死亡交叉，短線偏空\n";
    }

    if (p.risk.stopLoss) t += `• 停損設在：${p.risk.stopLoss}\n`;
    if (p.risk.takeProfit) t += `• 停利設在：${p.risk.takeProfit}\n`;
    t += "• 嚴守紀律";
    return t;
  },
};

export default function SaraApp() {
  const [watchlist, setWatchlist] = useState(initialStocks);
  const [selectedId, setSelectedId] = useState(initialStocks[0]?.id || "");
  const selectedStock = useMemo(
    () => watchlist.find((s) => s.id === selectedId) || null,
    [watchlist, selectedId],
  );
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [strategy, setStrategy] = useState("");
  const [genStrat, setGenStrat] = useState(false);

  useEffect(() => {
    setStrategy("");
  }, [selectedId]);

  const patch = (id: string, p: Partial<Stock>) => {
    setWatchlist((prev) => prev.map((s) => (s.id === id ? { ...s, ...p } : s)));
  };

  const updRisk = (id: string, r: Partial<RiskPlan>) => {
    setWatchlist((prev) =>
      prev.map((s) => (s.id === id ? { ...s, risk: { ...(s.risk || {}), ...r } } : s)),
    );
  };

  const sync = async () => {
    try {
      setSyncing(true);
      for (const s of watchlist) {
        const q = await api.fetchQuote(s.id).catch(() => null);
        if (!q) continue;
        patch(s.id, {
          price: typeof q.price === "number" ? q.price : s.price,
          change: typeof q.change === "number" ? q.change : s.change,
          changePercent:
            typeof q.changePercent === "number" ? q.changePercent : s.changePercent,
        });
      }
    } finally {
      setSyncing(false);
    }
  };

  const refresh = async (id: string) => {
    const s = watchlist.find((x) => x.id === id);
    if (!s) return;

    try {
      setAnalyzing(true);
      const candles = await api.fetchCandles(id, 18).catch(() => []);
      const ind = candles.length ? calcIndicators(candles) : s.indicators || {};
      const lastClose = candles.length ? candles[candles.length - 1].close : s.price;
      const m = inferMorphology(lastClose, ind);
      patch(id, {
        candles,
        indicators: ind,
        price: lastClose,
        morphology: m.m,
        morphologyDesc: m.d,
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const genStratFn = async () => {
    if (!selectedStock) return;
    setGenStrat(true);
    setStrategy("");

    try {
      const t = await api.generateStrategy({
        symbol: selectedStock.id,
        name: selectedStock.name,
        price: selectedStock.price,
        morphology: selectedStock.morphology,
        indicators: selectedStock.indicators || {},
        risk: selectedStock.risk || {},
      });
      setStrategy(t);
    } finally {
      setGenStrat(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-800">
      <div className="flex w-80 flex-col border-r border-slate-200 bg-white">
        <div className="relative border-b border-slate-100 bg-slate-900 p-5 text-white">
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <Activity className="text-pink-400" />莎拉型態學 AI 看盤
          </h1>
          <p className="mt-1 text-xs text-slate-400">K線 x 均線 x 停損停利</p>
          <button
            onClick={sync}
            disabled={syncing}
            className="absolute right-4 top-5 rounded-full bg-slate-800 p-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="搜尋股號/股名"
              className="w-full rounded-lg bg-slate-100 py-2 pl-9 pr-4 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {watchlist
            .filter((s) => s.name.includes(search) || s.id.includes(search))
            .map((s) => (
              <Row key={s.id} s={s} sel={s.id === selectedId} on={() => setSelectedId(s.id)} />
            ))}
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="text-center text-xs text-slate-400">股票檔案庫（開發中）</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-slate-50 p-8">
        {!selectedStock ? (
          <div className="text-slate-400">請選擇股票</div>
        ) : (
          <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex items-end justify-between rounded-2xl bg-white p-6 shadow-sm">
              <div>
                <div className="mb-2 flex items-center gap-3">
                  <h2 className="text-3xl font-black">{selectedStock.name}</h2>
                  <span className="text-lg text-slate-500">{selectedStock.id}</span>
                  <a
                    href={`https://tw.stock.yahoo.com/${selectedStock.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs"
                  >
                    <ExternalLink className="h-3 w-3" />Yahoo
                  </a>
                  <button
                    onClick={() => refresh(selectedStock.id)}
                    disabled={analyzing}
                    className="flex items-center gap-1 rounded bg-pink-50 px-2 py-1 text-xs font-bold"
                  >
                    {analyzing ? "分析中" : "更新分析"}
                  </button>
                </div>
                <div className="flex gap-2">
                  {selectedStock.themes.map((t, i) => (
                    <span key={i} className="rounded bg-slate-100 px-2 py-1 text-xs">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
              <div className="text-right">
                <div className={`text-5xl font-black ${getPriceColor(selectedStock.change)}`}>
                  {fmt(selectedStock.price, 1)}
                </div>
                <div className={`flex items-center gap-1 ${getPriceColor(selectedStock.change)}`}>
                  {selectedStock.change >= 0 ? "+" : ""}
                  {fmt(selectedStock.change, 1)}({selectedStock.change >= 0 ? "+" : ""}
                  {fmt(selectedStock.changePercent, 2)}%)
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                <h3 className="font-bold">型態判斷</h3>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-sm font-bold ${
                  selectedStock.morphology.includes("多方")
                    ? "bg-red-100 text-red-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {selectedStock.morphology}
              </span>
              <p className="mt-3 text-slate-600">{selectedStock.morphologyDesc}</p>
              <div className="mt-5 grid grid-cols-3 gap-3">
                <Pill l="MA5" v={selectedStock.indicators?.ma5} />
                <Pill l="MA10" v={selectedStock.indicators?.ma10} />
                <Pill l="MA20" v={selectedStock.indicators?.ma20} />
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 p-6 text-white">
              <div className="mb-4 flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold">AI評等</h3>
                </div>
                <span
                  className={`text-sm font-bold ${
                    selectedStock.aiRating.includes("買") ? "text-red-400" : "text-yellow-400"
                  }`}
                >
                  {selectedStock.aiRating}
                </span>
              </div>
              <p className="text-sm text-indigo-100">{selectedStock.aiAnalysis}</p>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h3 className="mb-4 font-bold">風險規劃</h3>
              <div className="grid grid-cols-3 gap-3">
                <Num
                  l="停損"
                  v={selectedStock.risk?.stopLoss}
                  p="例如 1850"
                  c={(v) => updRisk(selectedStock.id, { stopLoss: v })}
                />
                <Num
                  l="停利"
                  v={selectedStock.risk?.takeProfit}
                  p="例如 2050"
                  c={(v) => updRisk(selectedStock.id, { takeProfit: v })}
                />
                <Num
                  l="移動停利(%)"
                  v={selectedStock.risk?.trailingStopPct}
                  p="例如 5"
                  c={(v) => updRisk(selectedStock.id, { trailingStopPct: v })}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold">策略建議</h3>
                <button
                  onClick={genStratFn}
                  disabled={genStrat}
                  className="rounded bg-indigo-600 px-3 py-1 text-xs font-bold text-white"
                >
                  {genStrat ? "生成中..." : "產生策略"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap text-sm text-slate-700">{strategy || "尚未生成"}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
