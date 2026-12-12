export default function Skeleton({ className = '', aspect }) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-muted-bg ${aspect || ''} ${className}`}
    >
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent dark:via-white/5" />
    </div>
  );
}

export function PosterSkeletonCard() {
  return (
    <div className="border border-subtle bg-canvas p-3 flex flex-col gap-3">
      <Skeleton aspect="aspect-[3/4]" className="w-full" />
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-10" />
      </div>
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}
