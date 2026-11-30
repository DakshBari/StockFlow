import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStockFlow } from '../../store/StockFlowContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStockFlow();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
          error: <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
          info: <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />,
        };
        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border border-slate-200 shadow-lg rounded-lg px-4 py-3 flex items-start gap-3 transition-all"
          >
            {iconMap[toast.type]}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
