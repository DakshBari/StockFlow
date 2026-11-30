import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Factory,
  FileSpreadsheet,
  Layers,
  PackageSearch,
  ScanBarcode,
  ShoppingCart,
  Warehouse,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';

export function LandingFeaturesAndShowcases() {
  const { enterDemo } = useStockFlow();

  return (
    <>
      {/* 5. Trust / Value Strip */}
      <section className="border-y border-slate-200/80 bg-white py-10">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {[
              {
                icon: Activity,
                title: 'Real-time stock visibility',
                desc: 'Live on-hand, reserved, and available counts across every site.',
              },
              {
                icon: Warehouse,
                title: 'Multi-warehouse control',
                desc: 'Organise warehouses down to zones, racks, and individual bins.',
              },
              {
                icon: ClipboardCheck,
                title: 'Smarter stocktakes',
                desc: 'Run cycle counts with instant variance calculation and audit logs.',
              },
              {
                icon: Factory,
                title: 'Manufacturing-ready',
                desc: 'Link Bills of Materials directly to component consumption and output.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Problem and Solution Section */}
      <section className="py-16 sm:py-20 bg-[#F8FAFC]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2">
              Why Businesses Switch
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Stop managing inventory in spreadsheets.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
              Disconnected spreadsheets break the moment stock moves between bays, branches, or assembly benches. StockFlow gives your team one accurate source of truth.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: FileSpreadsheet,
                problem: 'Stock scattered across spreadsheets',
                solution: 'Unified catalogue across Melbourne, Sydney & Brisbane sites.',
              },
              {
                icon: PackageSearch,
                problem: 'Not knowing what’s actually available',
                solution: 'Separate on-hand stock from quantities reserved for orders.',
              },
              {
                icon: AlertCircle,
                problem: 'Manual and time-consuming stocktakes',
                solution: 'Targeted cycle & location counts with instant variance posting.',
              },
              {
                icon: Layers,
                problem: 'Materials disappearing into production',
                solution: 'BOM-driven consumption deducts components automatically.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.problem}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-md bg-red-50 border border-red-100 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-red-600" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                      {card.problem}
                    </h3>
                  </div>
                  <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                    <span className="font-semibold text-emerald-700">StockFlow: </span>
                    {card.solution}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Features Bento Grid */}
      <section id="features" className="py-16 sm:py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide mb-2">
                Platform Capabilities
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Everything you need to manage your inventory.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => enterDemo('products')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Explore all modules in the live demo
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Varied Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4">
            {/* 1. Inventory tracking (Large 7 cols) */}
            <div className="md:col-span-6 lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2.5 text-slate-900 mb-2">
                  <PackageSearch className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-base font-semibold">Inventory tracking</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg">
                  Know your stock levels, availability and value across products and warehouses.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 block">On Hand</span>
                  <span className="font-mono font-bold text-slate-900 text-base tabular-nums">64 Each</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Reserved</span>
                  <span className="font-mono font-bold text-slate-600 text-base tabular-nums">10 Each</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Available</span>
                  <span className="font-mono font-bold text-emerald-700 text-base tabular-nums">54 Each</span>
                </div>
              </div>
            </div>

            {/* 2. Warehouse management (5 cols) */}
            <div className="md:col-span-6 lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2.5 text-slate-900 mb-2">
                  <Warehouse className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-base font-semibold">Warehouse management</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">
                  Organise warehouses, zones, racks and bins.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono text-[11px] text-slate-700 space-y-1.5">
                <div className="flex justify-between">
                  <span>MEL-01 / Zone A / Rack A01</span>
                  <span className="text-emerald-700 font-semibold">3 bins</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>SYD-02 / Zone B / Rack B01</span>
                  <span>2 bins</span>
                </div>
              </div>
            </div>

            {/* 3. Purchasing (4 cols) */}
            <div className="md:col-span-3 lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <ShoppingCart className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-semibold">Purchasing</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Manage suppliers, purchase orders, deliveries and replenishment.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-md px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="font-mono font-semibold text-slate-800">PO-1052</span>
                <span className="text-emerald-700 font-medium">Ordered · $5,885 AUD</span>
              </div>
            </div>

            {/* 4. Barcode scanning (4 cols) */}
            <div className="md:col-span-3 lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <ScanBarcode className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-semibold">Barcode scanning</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Scan, receive, transfer and count inventory with mobile-friendly workflows.
                </p>
              </div>
              <div className="bg-slate-900 text-slate-200 rounded-md px-3 py-2 flex items-center justify-between text-[11px] font-mono">
                <span>9312004004012</span>
                <span className="text-emerald-400">SF-WB-400</span>
              </div>
            </div>

            {/* 5. Stocktakes (4 cols) */}
            <div className="md:col-span-6 lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-sm font-semibold">Stocktakes</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Conduct full stocktakes and cycle counts with clear variance tracking.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-md px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-700">ST-2026-06</span>
                <span className="font-mono text-amber-700 font-semibold">-6 variance</span>
              </div>
            </div>

            {/* 6. Manufacturing (5 cols) */}
            <div className="md:col-span-3 lg:col-span-5 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <Factory className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-base font-semibold">Manufacturing</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Track raw materials, BOMs, production consumption and finished goods.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-md p-3 text-[11px] flex items-center justify-between font-mono">
                <span className="text-slate-700">MO-0415 · Industrial Workbench</span>
                <span className="text-sky-700 font-semibold">In Progress (10)</span>
              </div>
            </div>

            {/* 7. Reports (3 cols) */}
            <div className="md:col-span-3 lg:col-span-3 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <BarChart3 className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-base font-semibold">Reports</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Understand inventory valuation, movements, stock ageing and shortages.
                </p>
              </div>
              <div className="flex items-end gap-1.5 h-8">
                <div className="flex-1 bg-emerald-600 rounded-t h-full" />
                <div className="flex-1 bg-sky-600 rounded-t h-3/4" />
                <div className="flex-1 bg-amber-500 rounded-t h-1/2" />
                <div className="flex-1 bg-red-500 rounded-t h-1/4" />
              </div>
            </div>

            {/* 8. Stock movement history (4 cols) */}
            <div className="md:col-span-6 lg:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-slate-900 mb-1.5">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-base font-semibold">Stock movement history</h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Track every inventory transaction with a clear audit trail.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-md px-3 py-2 text-[11px] font-mono flex justify-between">
                <span className="text-slate-600">MOV-2641 · Received</span>
                <span className="text-emerald-700 font-semibold">+20 Each</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Three Alternating Product Showcase Sections */}
      <section id="product" className="py-16 sm:py-24 bg-[#F8FAFC] space-y-20 sm:space-y-28">
        {/* Showcase 1: Inventory visibility */}
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                Inventory Visibility
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Know exactly what you have.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                See stock levels, inventory value, availability and movement across every product and warehouse.
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                {[
                  'Live stock overview (simulated)',
                  'SKU and barcode management',
                  'Stock availability',
                  'Inventory valuation',
                  'Low-stock visibility',
                ].map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => enterDemo('products')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors pt-1"
              >
                Inspect Products module in Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white border border-slate-200 rounded-xl shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Products Catalogue · Southern Cross Manufacturing
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">AUD (ex GST)</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-white border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Product</th>
                        <th className="py-2.5 px-3 font-medium">SKU</th>
                        <th className="py-2.5 px-3 font-medium text-right">Available</th>
                        <th className="py-2.5 px-3 font-medium text-right">Unit Cost</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        { name: 'Industrial Workbench 1800mm', sku: 'SF-WB-400', avail: '36 Each', cost: '$680.00', status: 'In Stock', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                        { name: 'Motor Assembly 1.5kW 3-Phase', sku: 'SF-MT-150', avail: '54 Each', cost: '$410.00', status: 'In Stock', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                        { name: 'Aluminium Sheet 2mm (2400×1200)', sku: 'SF-AL-200', avail: '160 Sheet', cost: '$115.00', status: 'In Stock', tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                        { name: 'Bearing 6204-2RS Deep Groove', sku: 'SF-BR-620', avail: '12 Each', cost: '$18.25', status: 'Low Stock', tone: 'text-amber-700 bg-amber-50 border-amber-200' },
                        { name: 'Rubber Seal 50mm Viton O-Ring', sku: 'SF-RS-050', avail: '0 Each', cost: '$6.50', status: 'Out of Stock', tone: 'text-red-700 bg-red-50 border-red-200' },
                      ].map((r) => (
                        <tr key={r.sku} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-medium text-slate-900">{r.name}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{r.sku}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">{r.avail}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">{r.cost}</td>
                          <td className="py-2.5 px-4">
                            <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${r.tone}`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Showcase 2: Warehouse operations (Alternating alignment) */}
        <div id="warehouses" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <div className="bg-white border border-slate-200 rounded-xl shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Melbourne Warehouse (MEL-01)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      48 Innovation Drive, Dandenong South VIC 3175
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700">
                    78% Occupancy
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    {
                      zone: 'Zone A · Heavy Racking',
                      racks: ['Rack A01 · 3 bins', 'Rack A02 · 2 bins', 'Rack A03 · 2 bins'],
                      active: true,
                    },
                    {
                      zone: 'Zone B · Fasteners',
                      racks: ['Rack B01 · 2 bins', 'Rack B02 · 2 bins'],
                      active: false,
                    },
                    {
                      zone: 'Zone C · Bulk Staging',
                      racks: ['Rack C01 · 2 bins'],
                      active: false,
                    },
                  ].map((z) => (
                    <div
                      key={z.zone}
                      className={`rounded-lg border p-3 ${
                        z.active ? 'border-slate-900 bg-slate-50/70' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <p className="font-semibold text-slate-900 mb-2">{z.zone}</p>
                      <div className="space-y-1.5 font-mono text-[11px] text-slate-600">
                        {z.racks.map((rk) => (
                          <div key={rk} className="px-2 py-1 rounded bg-white border border-slate-200">
                            {rk}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg bg-slate-900 text-slate-100 px-4 py-3 flex items-center justify-between text-xs">
                  <span>Transfer MOV-2640 · Industrial Workbench</span>
                  <span className="font-mono text-emerald-400">MEL-01/A01-01 → SYD-02/SA01-01</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                Warehouse Operations
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                Every warehouse. Every location.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Keep stock organised from warehouse to zone, rack and bin. Transfer inventory without losing visibility.
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                {[
                  'Multi-warehouse tracking',
                  'Bin locations',
                  'Stock transfers',
                  'Mobile-friendly workflows',
                ].map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => enterDemo('warehouses')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors pt-1"
              >
                Explore Warehouses in Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Showcase 3: Manufacturing */}
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                Light Manufacturing
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                From raw materials to finished goods.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Track the components that go into production and the finished products that come out.
              </p>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                {[
                  'Bills of Materials',
                  'Component availability',
                  'Material consumption',
                  'Finished goods receipts',
                ].map((bullet) => (
                  <li key={bullet} className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => enterDemo('manufacturing')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors pt-1"
              >
                Explore Manufacturing in Demo
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-white border border-slate-200 rounded-xl shadow-[0_14px_34px_-12px_rgba(15,23,42,0.09)] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      MO-0415 · Industrial Workbench 1800mm
                    </span>
                    <p className="text-[11px] text-slate-500">
                      Batch Quantity: 10 Each · BOM-WB400
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded border border-sky-200 bg-sky-50 text-sky-700 text-[11px] font-medium">
                    In Progress
                  </span>
                </div>

                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                  {[
                    { comp: 'Steel Frame Assembly', sku: 'SF-FR-401', req: '10 Each', avail: '34 Each', ok: true },
                    { comp: 'Wooden Top 1800×750mm', sku: 'SF-WT-180', req: '10 Each', avail: '42 Each', ok: true },
                    { comp: 'Industrial Screw M10×40', sku: 'SF-SC-M10', req: '120 Each', avail: '1,340 Each', ok: true },
                    { comp: 'Rubber Feet 50mm Heavy-Duty', sku: 'SF-RF-050', req: '40 Each', avail: '544 Each', ok: true },
                  ].map((c) => (
                    <div key={c.sku} className="px-3.5 py-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-slate-900">{c.comp}</span>
                        <span className="ml-2 font-mono text-[11px] text-slate-400">{c.sku}</span>
                      </div>
                      <div className="font-mono text-[11px] flex items-center gap-4 tabular-nums">
                        <span className="text-slate-600">Req: {c.req}</span>
                        <span className="text-emerald-700 font-semibold">Reserved</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
