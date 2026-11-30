import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Box,
  CheckCircle2,
  Package,
  Warehouse,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { formatAUD, getProductStatus, getProductTotals } from '../../utils/formatters';

export function HeroSection() {
  const { enterDemo, products } = useStockFlow();
  const [animatedValue, setAnimatedValue] = useState(215000);

  const liveTotalValue = products.reduce((sum, p) => sum + getProductTotals(p).value, 0);
  const lowCount = products.filter((p) => {
    const st = getProductStatus(p);
    return st === 'Low Stock' || st === 'Out of Stock';
  }).length;

  useEffect(() => {
    let frame = 0;
    const totalFrames = 26;
    const startVal = Math.round(liveTotalValue * 0.72);
    const timer = setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedValue(Math.round(startVal + (liveTotalValue - startVal) * eased));
      if (frame >= totalFrames) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [liveTotalValue]);

  const previewRows = products.slice(0, 4);

  return (
    <section id="top" className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
      {/* Subtle Architectural Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:24px_24px] opacity-40 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_20%,#000_55%,transparent_100%)]"
      />

      <div className="relative max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Column: Copy & CTAs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">
                Cloud Inventory Management · Australia
              </p>
              <h1 className="font-display font-bold text-slate-900 tracking-tight leading-[1.08] text-[clamp(2.25rem,4.2vw,3.5rem)] text-balance">
                Inventory, finally under control.
              </h1>
              <p className="text-base sm:text-[17px] text-slate-600 leading-relaxed max-w-xl">
                Know what you have, where it is, and what needs to move. Inventory management built for businesses that keep the world moving.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => enterDemo('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] rounded-md shadow-sm transition-all whitespace-nowrap"
              >
                <span>Explore the Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md transition-colors whitespace-nowrap"
              >
                See How It Works
              </a>
            </div>

            <p className="text-xs text-slate-500 pt-1">
              Built for manufacturers, wholesalers and growing businesses.
            </p>
          </div>

          {/* Right Column: Realistic Desktop Application Frame */}
          <div className="lg:col-span-7">
            <div className="animate-float-subtle rounded-xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(15,23,42,0.16)] overflow-hidden">
              {/* Browser / App Window Chrome */}
              <div className="h-9 bg-slate-900 px-3.5 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                </div>
                <div className="px-3 py-0.5 rounded bg-slate-800/90 text-[11px] font-mono text-slate-300 border border-slate-700/70">
                  app.stockflow.com.au/dashboard
                </div>
                <span className="text-[10px] font-mono text-emerald-400">AUD · Metric</span>
              </div>

              {/* Simulated App Shell */}
              <div className="grid grid-cols-12 bg-[#F8FAFC]">
                {/* Mini Sidebar */}
                <div className="hidden sm:flex col-span-3 bg-[#0B1120] text-slate-300 p-3 flex-col justify-between border-r border-slate-800">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 px-1.5 py-1">
                      <div className="w-5 h-5 rounded bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                        SF
                      </div>
                      <span className="text-xs font-semibold text-white">StockFlow</span>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-slate-800/70 border border-slate-700/60">
                      <p className="text-[10px] font-medium text-white truncate">
                        Southern Cross Mfg
                      </p>
                      <p className="text-[9px] text-slate-400">Melbourne HQ</p>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      <div className="px-2 py-1.5 rounded bg-emerald-500/15 text-white border border-emerald-500/30 font-medium">
                        Dashboard
                      </div>
                      <div className="px-2 py-1 text-slate-400">Products</div>
                      <div className="px-2 py-1 text-slate-400">Warehouses</div>
                      <div className="px-2 py-1 text-slate-400">Stock Movements</div>
                      <div className="px-2 py-1 text-slate-400">Purchase Orders</div>
                      <div className="px-2 py-1 text-slate-400">Manufacturing</div>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 px-1.5 pt-4">
                    30/11/2026
                  </div>
                </div>

                {/* Mini Main Canvas */}
                <div className="col-span-12 sm:col-span-9 p-4 space-y-3.5">
                  {/* Top Summary Strip */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-900">Good morning, Alex</p>
                      <p className="text-[10px] text-slate-500">
                        Live valuation across Melbourne, Sydney & Brisbane
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => enterDemo('dashboard')}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-medium transition-colors"
                    >
                      Open Live Demo
                    </button>
                  </div>

                  {/* 3 KPI Mini Cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="text-[10px] text-slate-500 block">Stock Value</span>
                      <span className="text-sm font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                        {formatAUD(animatedValue)}
                      </span>
                      <span className="inline-flex items-center text-[10px] text-emerald-700 font-medium mt-0.5">
                        <ArrowUpRight className="w-3 h-3" /> +3.8% AUD
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="text-[10px] text-slate-500 block">Active SKUs</span>
                      <span className="text-sm font-bold font-mono text-slate-900 tabular-nums mt-0.5 block">
                        {products.length} SKUs
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                        <Package className="w-3 h-3 text-slate-400" /> 3 Sites
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-md p-2.5">
                      <span className="text-[10px] text-slate-500 block">Low Stock Alerts</span>
                      <span className="text-sm font-bold font-mono text-amber-700 tabular-nums mt-0.5 block">
                        {lowCount} items
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 font-medium mt-0.5">
                        <AlertTriangle className="w-3 h-3" /> Action needed
                      </span>
                    </div>
                  </div>

                  {/* Warehouse Overview + Movement Chart */}
                  <div className="grid grid-cols-12 gap-2.5">
                    <div className="col-span-12 sm:col-span-7 bg-white border border-slate-200 rounded-md p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold text-slate-800">
                          Inventory Movement (7d)
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          In vs Out
                        </span>
                      </div>
                      <div className="flex items-end gap-2 h-16 pt-2">
                        {[
                          { inH: 60, outH: 40 },
                          { inH: 35, outH: 55 },
                          { inH: 82, outH: 46 },
                          { inH: 42, outH: 64 },
                          { inH: 70, outH: 44 },
                          { inH: 94, outH: 52 },
                          { inH: 54, outH: 34 },
                        ].map((bar, i) => (
                          <div key={i} className="flex-1 flex items-end gap-0.5 h-full">
                            <div
                              className="flex-1 bg-emerald-600 rounded-t-[2px]"
                              style={{ height: `${bar.inH}%` }}
                            />
                            <div
                              className="flex-1 bg-slate-900 rounded-t-[2px]"
                              style={{ height: `${bar.outH}%` }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="col-span-12 sm:col-span-5 bg-white border border-slate-200 rounded-md p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-800">
                        <Warehouse className="w-3.5 h-3.5 text-slate-400" />
                        Warehouses
                      </div>
                      {[
                        { code: 'MEL-01', city: 'Melbourne', pct: 78 },
                        { code: 'SYD-02', city: 'Sydney', pct: 64 },
                        { code: 'BNE-03', city: 'Brisbane', pct: 83 },
                      ].map((w) => (
                        <div key={w.code} className="text-[10px]">
                          <div className="flex justify-between text-slate-600 mb-0.5">
                            <span className="font-medium">{w.city}</span>
                            <span className="font-mono">{w.pct}%</span>
                          </div>
                          <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-600 rounded-full"
                              style={{ width: `${w.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mini Product Table */}
                  <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                    <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[10px] font-medium text-slate-500">
                      <span>Product / SKU</span>
                      <span>Stock · Status</span>
                    </div>
                    <div className="divide-y divide-slate-100 text-[11px]">
                      {previewRows.map((p) => {
                        const qty = getProductTotals(p).onHand;
                        return (
                          <div
                            key={p.id}
                            className="px-3 py-1.5 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Box className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="font-medium text-slate-800 truncate">
                                {p.name}
                              </span>
                              <span className="font-mono text-[10px] text-slate-400 hidden md:inline">
                                {p.sku}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                {qty} {p.unit}
                              </span>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
