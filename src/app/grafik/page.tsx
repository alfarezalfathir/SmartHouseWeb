import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { SensorChartsView } from '@/ui/views/sensors/SensorChartsView';

export default function GrafikPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center rounded-2xl border border-[#E4E6DE] bg-white dark:border-[#22332D] dark:bg-[#121C19]">
          <Loader2 className="h-5 w-5 animate-spin text-[#144738]" />
        </div>
      }
    >
      <SensorChartsView />
    </Suspense>
  );
}
