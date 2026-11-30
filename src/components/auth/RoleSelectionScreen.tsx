import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Factory,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Warehouse,
} from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';
import { RoleDefinition, UserAccount } from '../../types/inventory';

function RoleIcon({ roleId }: { roleId: string }) {
  switch (roleId) {
    case 'role-owner':
      return <ShieldCheck className="w-4 h-4 text-emerald-700" />;
    case 'role-inventory-mgr':
      return <PackageCheck className="w-4 h-4 text-sky-700" />;
    case 'role-warehouse-op':
      return <Warehouse className="w-4 h-4 text-amber-700" />;
    case 'role-production-mgr':
      return <Factory className="w-4 h-4 text-indigo-700" />;
    default:
      return <Eye className="w-4 h-4 text-slate-600" />;
  }
}

function getToneClasses(tone: RoleDefinition['accentTone']) {
  switch (tone) {
    case 'emerald':
      return {
        avatar: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        iconBox: 'bg-emerald-50 border-emerald-200/80',
        badge: 'text-emerald-700',
      };
    case 'sky':
      return {
        avatar: 'bg-sky-50 text-sky-800 border-sky-200',
        iconBox: 'bg-sky-50 border-sky-200/80',
        badge: 'text-sky-700',
      };
    case 'amber':
      return {
        avatar: 'bg-amber-50 text-amber-800 border-amber-200',
        iconBox: 'bg-amber-50 border-amber-200/80',
        badge: 'text-amber-700',
      };
    case 'indigo':
      return {
        avatar: 'bg-indigo-50 text-indigo-800 border-indigo-200',
        iconBox: 'bg-indigo-50 border-indigo-200/80',
        badge: 'text-indigo-700',
      };
    default:
      return {
        avatar: 'bg-slate-100 text-slate-700 border-slate-200',
        iconBox: 'bg-slate-100 border-slate-200/80',
        badge: 'text-slate-600',
      };
  }
}

export function RoleSelectionScreen() {
  const {
    users,
    allRoles,
    activeUser,
    selectDemoUser,
    exitToLanding,
    warehouses,
    settings,
  } = useStockFlow();

  const demoProfiles: { user: UserAccount; role: RoleDefinition }[] = users
    .filter((u) => u.isSeededDemo)
    .map((user) => ({
      user,
      role: allRoles.find((r) => r.id === user.roleId) || allRoles[0],
    }));

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={exitToLanding}
            className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-md"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center text-white font-display font-bold text-xs tracking-tight">
              <span className="text-emerald-400">S</span>F
            </div>
            <div>
              <span className="font-display font-bold text-[16px] tracking-tight text-slate-900 block leading-none">
                StockFlow
              </span>
              <span className="text-[11px] text-slate-500">
                {settings.organisationName.replace(' Pty Ltd', '')}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-mono text-slate-500">
              Interactive Product Demo · No login required
            </span>
            <button
              type="button"
              onClick={exitToLanding}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-md transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
              Back
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-emerald-700 font-semibold">
            Role-Based Access Control Demo
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 mt-1.5">
            Explore StockFlow
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
            Choose a team role to launch the Southern Cross Manufacturing workspace. Navigation, warehouse stock visibility, and operational actions adapt immediately to the selected role without resetting your session data.
          </p>
        </div>

        {/* 5 Role Cards Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {demoProfiles.map(({ user, role }) => {
            const tone = getToneClasses(role.accentTone);
            const isCurrent = user.id === activeUser.id;
            const scopeSummary =
              user.assignedWarehouseIds === 'all'
                ? `All ${warehouses.length} Australian warehouses`
                : `${user.warehouseAccess} only`;

            return (
              <button
                key={user.id}
                type="button"
                onClick={() => selectDemoUser(user.id)}
                className={`group text-left bg-white rounded-lg border p-5 flex flex-col justify-between transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 hover:-translate-y-0.5 hover:shadow-md ${
                  isCurrent
                    ? 'border-emerald-600 ring-1 ring-emerald-600/20 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  {/* Card Top: Avatar + Name/Role + Role Icon */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-lg border flex items-center justify-center font-display font-bold text-xs shrink-0 ${tone.avatar}`}
                      >
                        {user.initials}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="font-display font-semibold text-[15px] text-slate-900 truncate">
                            {role.name}
                          </h2>
                        </div>
                        <p className="text-xs text-slate-600 truncate mt-0.5">
                          {user.name}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${tone.iconBox}`}
                    >
                      <RoleIcon roleId={role.id} />
                    </div>
                  </div>

                  {/* Scope Metadata Row (Unboxed clean typography, no pills) */}
                  <div className="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {scopeSummary}
                    </span>
                    {isCurrent && (
                      <span className="font-mono font-medium text-emerald-700">
                        Active
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                    {role.description}
                  </p>

                  {/* Capability bullets */}
                  <ul className="mt-3.5 space-y-1.5">
                    {role.capabilities.map((cap) => (
                      <li
                        key={cap}
                        className="flex items-start gap-2 text-[11.5px] text-slate-700 leading-snug"
                      >
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                            role.id === 'role-viewer' ? 'text-slate-400' : 'text-emerald-600'
                          }`}
                        />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Footer */}
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400 truncate">
                    {user.email.split('@')[0]}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 group-hover:text-emerald-800">
                    Enter Demo
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Note */}
        <div className="mt-8 p-4 rounded-lg bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            <span className="font-semibold text-slate-900">Live Role Switching:</span>{' '}
            You can switch between any of these 5 team profiles at any time from the top-right profile menu inside StockFlow to compare permissions and warehouse data scoping.
          </div>
          <span className="font-mono text-[11px] text-slate-400 shrink-0">
            MEL-01 · SYD-02 · BNE-03
          </span>
        </div>
      </main>
    </div>
  );
}
