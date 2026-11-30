import {
  ArrowDownToLine,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cog,
  Layers,
  Package,
  ScanBarcode,
  Smartphone,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';

export function LandingWorkflowsAndFooter({
  onOpenLegal,
}: {
  onOpenLegal: (kind: 'contact' | 'privacy' | 'terms') => void;
}) {
  const { enterDemo } = useStockFlow();

  return (
    <>
      {/* 9. How It Works Section */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2">
              How It Works
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Inventory management, without the complexity.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                icon: Layers,
                title: 'Bring your inventory together',
                desc: 'Import your products and organise them into warehouses and locations.',
              },
              {
                num: '02',
                icon: ArrowDownToLine,
                title: 'Track every movement',
                desc: 'Record receipts, transfers, adjustments, stocktakes and production consumption.',
              },
              {
                num: '03',
                icon: BarChart3,
                title: 'Make better decisions',
                desc: 'Get visibility into stock levels, shortages, inventory value and replenishment.',
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-emerald-700">
                      Step {step.num}
                    </span>
                    <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-slate-700" />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Dedicated Manufacturing Section */}
      <section id="manufacturing" className="py-16 sm:py-24 bg-[#0B1120] text-white">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wide">
                Built for Australian Manufacturing
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                Built for the businesses that make things.
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Keep raw materials, components, production consumption and finished goods connected in one inventory system.
              </p>
            </div>
            <div className="lg:col-span-5 lg:flex lg:justify-end">
              <button
                type="button"
                onClick={() => enterDemo('manufacturing')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors"
              >
                <span>Open Manufacturing Module</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Visual Flow: Raw Materials -> Production -> Finished Goods */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">01. Raw Materials</span>
                <Layers className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-2 font-mono text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span>Aluminium Sheet 2mm</span>
                  <span>185 Sheet</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span>Mild Steel RHS 6m</span>
                  <span>165 Length</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Powder Coat Slate 20kg</span>
                  <span>52 Tub</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-400">02. Production Order</span>
                <Cog className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-2 text-xs">
                <p className="font-mono font-semibold text-white">
                  MO-0415 · Industrial Workbench
                </p>
                <p className="text-slate-400">
                  BOM components reserved & consumed cleanly as assembly progresses.
                </p>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden pt-0">
                  <div className="w-2/3 h-full bg-emerald-500 rounded-full" />
                </div>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">03. Finished Goods</span>
                <Package className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="space-y-2 font-mono text-xs text-slate-300">
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span>Industrial Workbench</span>
                  <span className="text-emerald-400">+10 Each</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800">
                  <span>Electric Pump Skid 2.2kW</span>
                  <span>23 Each</span>
                </div>
                <div className="flex justify-between py-1">
                  <span>Tool Cabinet 6-Drawer</span>
                  <span>28 Each</span>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Highlighted Manufacturing Capabilities */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-2">
            {[
              'Bill of Materials',
              'Component tracking',
              'Production orders',
              'Material consumption',
              'Finished goods',
              'Stock availability',
            ].map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-2 text-xs font-medium text-slate-300 border border-slate-800 bg-slate-900/60 rounded-lg px-3 py-2.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Mobile App Section */}
      <section className="py-16 sm:py-24 bg-[#F8FAFC]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Mobile Floor Operations
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Your warehouse, in your pocket.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Receive stock, scan products, transfer inventory and complete stocktakes from the warehouse floor.
            </p>
          </div>

          {/* 3 Realistic Mobile Device Frames */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* Phone 1: Barcode Scanner */}
            <div className="bg-slate-900 rounded-[28px] p-3 border border-slate-800 shadow-xl">
              <div className="bg-white rounded-[20px] overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold">Barcode Scanner</span>
                  <span className="font-mono text-[10px] text-emerald-400">MEL-01</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="h-24 rounded-lg bg-slate-950 border border-slate-800 flex flex-col items-center justify-center">
                    <ScanBarcode className="w-6 h-6 text-emerald-400 mb-1" />
                    <div className="w-3/4 h-[1px] bg-emerald-400" />
                    <span className="font-mono text-[10px] text-slate-300 mt-1.5">
                      9312004004012
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">Industrial Workbench 1800mm</p>
                    <p className="font-mono text-[11px] text-slate-500">SF-WB-400 · Bin A01-01</p>
                    <p className="font-mono text-emerald-700 font-semibold pt-1">
                      On Hand: 26 Each
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Phone 2: Receive Stock & Product Details */}
            <div className="bg-slate-900 rounded-[28px] p-3 border border-slate-800 shadow-xl">
              <div className="bg-white rounded-[20px] overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold">Receive Stock</span>
                  <span className="font-mono text-[10px] text-slate-300">PO-1051</span>
                </div>
                <div className="p-4 space-y-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-200">
                    <p className="font-semibold text-slate-900">Welding Rods E6013 (5kg)</p>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                      BNE-03 / Bin BB01-01
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="p-2.5 rounded border border-slate-200 bg-slate-50">
                      <span className="text-[10px] text-slate-500 block font-sans">Ordered</span>
                      <span className="font-semibold text-slate-900">60 Pack</span>
                    </div>
                    <div className="p-2.5 rounded border border-emerald-200 bg-emerald-50">
                      <span className="text-[10px] text-emerald-700 block font-sans">Receive</span>
                      <span className="font-semibold text-emerald-800">+35 Pack</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => enterDemo('purchase-orders')}
                    className="w-full py-2 rounded-md bg-emerald-600 text-white font-medium text-xs"
                  >
                    Try Receiving in Demo
                  </button>
                </div>
              </div>
            </div>

            {/* Phone 3: Mobile Stocktake */}
            <div className="bg-slate-900 rounded-[28px] p-3 border border-slate-800 shadow-xl">
              <div className="bg-white rounded-[20px] overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
                  <span className="font-semibold">Zone B Cycle Count</span>
                  <span className="font-mono text-[10px] text-emerald-400">60%</span>
                </div>
                <div className="p-4 space-y-2.5 text-xs">
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full w-3/5 bg-emerald-600 rounded-full" />
                  </div>
                  {[
                    { sku: 'SF-BT-M08', exp: 202, cnt: 202 },
                    { sku: 'SF-SC-M10', exp: 1000, cnt: 994 },
                    { sku: 'SF-BR-620', exp: 8, cnt: 8 },
                  ].map((row) => (
                    <div
                      key={row.sku}
                      className="p-2.5 rounded border border-slate-200 flex items-center justify-between font-mono text-[11px]"
                    >
                      <span className="text-slate-700">{row.sku}</span>
                      <span className="text-slate-900 font-semibold">
                        {row.cnt} / {row.exp}
                      </span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => enterDemo('stocktakes')}
                    className="w-full py-2 rounded-md bg-slate-900 text-white font-medium text-xs"
                  >
                    Open Stocktakes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12. Analytics Section */}
      <section id="about" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                Inventory Intelligence
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Turn inventory data into clarity.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Track total stock valuation in AUD, spot slow-moving stock ageing past 90 days, monitor category mix, and stay ahead of reorder thresholds.
              </p>
              <button
                type="button"
                onClick={() => enterDemo('reports')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 pt-1"
              >
                View Reports Dashboard in Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] text-slate-500 block">Total Valuation</span>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    $284,650 AUD
                  </span>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] text-slate-500 block">Annual Turnover</span>
                  <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                    4.6×
                  </span>
                </div>
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 col-span-2 sm:col-span-1">
                  <span className="text-[11px] text-slate-500 block">Low-Stock SKUs</span>
                  <span className="font-mono text-lg font-bold text-amber-700 tabular-nums">
                    5 Alerting
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs">
                  <span className="font-semibold text-slate-900 block">Stock Ageing Profile</span>
                  {[
                    { bucket: '0–30 days', pct: 64, color: 'bg-emerald-600' },
                    { bucket: '31–60 days', pct: 18, color: 'bg-sky-600' },
                    { bucket: '61–90 days', pct: 12, color: 'bg-amber-500' },
                    { bucket: '90+ days', pct: 6, color: 'bg-red-500' },
                  ].map((b) => (
                    <div key={b.bucket} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-600">{b.bucket}</span>
                        <span className="font-mono text-slate-800">{b.pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${b.color}`} style={{ width: `${b.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs">
                  <span className="font-semibold text-slate-900 block">Category Mix</span>
                  {[
                    { name: 'Finished Goods', val: '$132,090' },
                    { name: 'Components', val: '$77,853' },
                    { name: 'Raw Materials', val: '$58,235' },
                    { name: 'Packaging & Consumables', val: '$16,472' },
                  ].map((c) => (
                    <div
                      key={c.name}
                      className="flex justify-between py-1 border-b border-slate-100 last:border-0"
                    >
                      <span className="text-slate-600">{c.name}</span>
                      <span className="font-mono font-semibold text-slate-900">{c.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 13. Final CTA Section */}
      <section className="py-16 sm:py-24 bg-[#F8FAFC]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900 rounded-2xl px-6 py-12 sm:px-12 sm:py-16 text-center space-y-5 border border-slate-800">
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Take control of your inventory.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
              See how StockFlow simplifies stock management for growing businesses.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => enterDemo('dashboard')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] rounded-md transition-all shadow-sm"
              >
                <span>Explore the Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 14. Quiet Premium Footer */}
      <footer className="bg-white border-t border-slate-200 py-12">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-100">
            <div className="md:col-span-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-slate-900 flex items-center justify-center text-white font-display font-bold text-xs">
                  <span className="text-emerald-400">S</span>F
                </div>
                <span className="font-display font-bold text-base text-slate-900">StockFlow</span>
              </div>
              <p className="text-xs text-slate-500">Every item. Every location. In control.</p>
            </div>

            <div className="md:col-span-2 space-y-2 text-xs">
              <p className="font-semibold text-slate-900">Navigation</p>
              <div className="flex flex-col space-y-1.5 text-slate-600">
                <a href="#product" className="hover:text-slate-900">Product</a>
                <a href="#features" className="hover:text-slate-900">Features</a>
                <a href="#manufacturing" className="hover:text-slate-900">Manufacturing</a>
                <button
                  type="button"
                  onClick={() => enterDemo('dashboard')}
                  className="text-left hover:text-slate-900 font-medium text-emerald-700"
                >
                  Demo
                </button>
              </div>
            </div>

            <div className="md:col-span-3 space-y-2 text-xs">
              <p className="font-semibold text-slate-900">Product Modules</p>
              <div className="flex flex-col space-y-1.5 text-slate-600">
                <button type="button" onClick={() => enterDemo('products')} className="text-left hover:text-slate-900">Inventory</button>
                <button type="button" onClick={() => enterDemo('warehouses')} className="text-left hover:text-slate-900">Warehouses</button>
                <button type="button" onClick={() => enterDemo('purchase-orders')} className="text-left hover:text-slate-900">Purchasing</button>
                <button type="button" onClick={() => enterDemo('stocktakes')} className="text-left hover:text-slate-900">Stocktakes</button>
                <button type="button" onClick={() => enterDemo('reports')} className="text-left hover:text-slate-900">Reports</button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2 text-xs">
              <p className="font-semibold text-slate-900">Information</p>
              <div className="flex flex-col space-y-1.5 text-slate-600">
                <button type="button" onClick={() => onOpenLegal('contact')} className="text-left hover:text-slate-900">Contact</button>
                <button type="button" onClick={() => onOpenLegal('privacy')} className="text-left hover:text-slate-900">Privacy</button>
                <button type="button" onClick={() => onOpenLegal('terms')} className="text-left hover:text-slate-900">Terms</button>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© 2026 StockFlow. Interactive product demonstration.</p>
            <p className="font-mono text-[11px]">AUD · Metric · DD/MM/YYYY</p>
          </div>
        </div>
      </footer>
    </>
  );
}
