import {CheckCircle2, Clock, LogOut, XCircle} from 'lucide-react';
import {PassStatus} from '../types/gatePass';

interface StatusBadgeProps {
  status: PassStatus;
}

export function StatusBadge({status}: StatusBadgeProps) {
  switch (status) {
    case PassStatus.PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 whitespace-nowrap">
          <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
          Pending
        </span>
      );
    case PassStatus.APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          Approved
        </span>
      );
    case PassStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 whitespace-nowrap">
          <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
          Rejected
        </span>
      );
    case PassStatus.EXITED:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 whitespace-nowrap">
          <LogOut className="h-3.5 w-3.5 text-sky-600 shrink-0" />
          Exited
        </span>
      );
  }
}
