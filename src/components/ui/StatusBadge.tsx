import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MinusCircle,
  PackageCheck,
  PauseCircle,
  XCircle,
} from 'lucide-react';

type StatusTone = 'emerald' | 'amber' | 'red' | 'slate' | 'blue';

const STATUS_MAP: Record<string, { tone: StatusTone; Icon: React.ComponentType<{ className?: string }> }> = {
  // Product
  'In Stock': { tone: 'emerald', Icon: CheckCircle2 },
  'Low Stock': { tone: 'amber', Icon: AlertTriangle },
  'Out of Stock': { tone: 'red', Icon: XCircle },
  'Overstocked': { tone: 'blue', Icon: PackageCheck },
  // Warehouses & Suppliers
  'Operational': { tone: 'emerald', Icon: CheckCircle2 },
  'Maintenance': { tone: 'amber', Icon: PauseCircle },
  'Active': { tone: 'emerald', Icon: CheckCircle2 },
  'On Hold': { tone: 'amber', Icon: PauseCircle },
  'Invited': { tone: 'blue', Icon: Clock },
  // PO & Stocktake & Production
  'Draft': { tone: 'slate', Icon: MinusCircle },
  'Pending': { tone: 'amber', Icon: Clock },
  'Planned': { tone: 'slate', Icon: Clock },
  'Ordered': { tone: 'blue', Icon: Clock },
  'Ready': { tone: 'emerald', Icon: CheckCircle2 },
  'In Progress': { tone: 'blue', Icon: Clock },
  'Review': { tone: 'amber', Icon: AlertTriangle },
  'Partially Received': { tone: 'amber', Icon: PackageCheck },
  'Received': { tone: 'emerald', Icon: CheckCircle2 },
  'Completed': { tone: 'emerald', Icon: CheckCircle2 },
  'Adjusted': { tone: 'emerald', Icon: CheckCircle2 },
  'Counted': { tone: 'blue', Icon: CheckCircle2 },
  'Cancelled': { tone: 'red', Icon: XCircle },
  'Overdue': { tone: 'red', Icon: AlertTriangle },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  emerald: 'text-emerald-700 bg-emerald-50/80 border-emerald-200/80',
  amber: 'text-amber-700 bg-amber-50/80 border-amber-200/80',
  red: 'text-red-700 bg-red-50/80 border-red-200/80',
  blue: 'text-sky-700 bg-sky-50/80 border-sky-200/80',
  slate: 'text-slate-600 bg-slate-100/80 border-slate-200/90',
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_MAP[status] ?? { tone: 'slate' as StatusTone, Icon: MinusCircle };
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${TONE_CLASSES[cfg.tone]}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
