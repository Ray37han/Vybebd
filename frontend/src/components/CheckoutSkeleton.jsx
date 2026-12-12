import Skeleton from './ui/Skeleton';

export default function CheckoutSkeleton() {
  return (
    <div className="min-h-screen bg-canvas py-10 px-4">
      <div className="max-w-rail mx-auto border border-subtle p-6 md:p-10">
        <div className="mb-8 border-b border-subtle pb-6">
          <Skeleton className="h-3 w-36 mb-3" />
          <Skeleton className="h-8 w-64" />
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-subtle p-6 space-y-4">
              <Skeleton className="h-5 w-44" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
            <div className="border border-subtle p-6 space-y-4">
              <Skeleton className="h-5 w-40" />
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-grid p-6 space-y-4 bg-surface">
              <Skeleton className="h-5 w-36" />
              <div className="flex gap-3">
                <Skeleton className="w-16 h-20 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <div className="border-t border-subtle pt-4 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-6 w-full" />
              </div>
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
