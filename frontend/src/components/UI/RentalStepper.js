import React from 'react';
import { Clock, CheckCircle2, PackageCheck, RotateCcw, Award, XCircle } from 'lucide-react';

const STEPS = [
  { key: 'pending',   label: 'Requested', Icon: Clock },
  { key: 'confirmed', label: 'Confirmed', Icon: CheckCircle2 },
  { key: 'active',    label: 'With Renter', Icon: PackageCheck },
  { key: 'returned',  label: 'Returned', Icon: RotateCcw },
  { key: 'completed', label: 'Completed', Icon: Award },
];

const ORDER = {
  pending: 0,
  confirmed: 1,
  active: 2,
  returned: 3,
  completed: 4
};

const RentalStepper = ({ status, className = '' }) => {
  if (status === 'cancelled' || status === 'disputed') {
    return (
      <div className={`flex items-center space-x-2 text-xs font-medium text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-100 ${className}`}>
        <XCircle className="w-4 h-4 flex-shrink-0" />
        <span>{status === 'disputed' ? 'This rental is disputed' : 'This rental was cancelled'}</span>
      </div>
    );
  }

  const currentIndex = ORDER[status] !== undefined ? ORDER[status] : 0;

  return (
    <div className={`w-full py-2 ${className}`}>
      <div className="flex items-center justify-between relative">
        {/* Background connector line */}
        <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-0.5 bg-gray-200 -z-0" />
        {/* Active connector progress */}
        <div
          className="absolute top-1/2 left-4 -translate-y-1/2 h-0.5 bg-emerald-500 transition-all duration-300 -z-0"
          style={{ width: `${(currentIndex / (STEPS.length - 1)) * 92}%` }}
        />

        {STEPS.map((s, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const { Icon } = s;

          return (
            <div key={s.key} className="flex flex-col items-center relative z-10">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  isDone
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : isCurrent
                    ? 'bg-primary-600 text-white ring-4 ring-primary-100 shadow-md scale-110'
                    : 'bg-white border-2 border-gray-300 text-gray-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span
                className={`text-[10px] mt-1 font-medium whitespace-nowrap ${
                  isCurrent
                    ? 'text-primary-700 font-bold'
                    : isDone
                    ? 'text-emerald-700'
                    : 'text-gray-400'
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RentalStepper;

