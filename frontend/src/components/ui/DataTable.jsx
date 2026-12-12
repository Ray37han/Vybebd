export default function DataTable({
  columns = [],
  data = [],
  keyField = '_id',
  onRowClick,
  emptyState,
  loading = false,
  className = '',
}) {
  if (loading) {
    return (
      <div className="border border-subtle bg-canvas divide-y divide-subtle">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="h-14 px-4 flex items-center gap-4">
            <div className="h-3 w-24 bg-muted-bg animate-pulse" />
            <div className="h-3 w-40 bg-muted-bg animate-pulse" />
            <div className="h-3 w-20 bg-muted-bg animate-pulse ml-auto" />
          </div>
        ))}
      </div>
    );
  }

  if (!data.length) {
    return (
      emptyState || (
        <div className="border border-subtle bg-surface p-10 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
            No records found
          </p>
        </div>
      )
    );
  }

  return (
    <div className={`border border-subtle bg-canvas overflow-x-auto ${className}`}>
      <table className="w-full border-collapse text-left">
        <thead className="bg-surface border-b border-grid sticky top-0 z-10">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : ''
                } ${col.headerClassName || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-subtle text-sm">
          {data.map((row, rowIdx) => (
            <tr
              key={row[keyField] || rowIdx}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={[
                'transition-colors duration-100',
                onRowClick ? 'cursor-pointer hover:bg-surface' : 'hover:bg-surface/60',
              ].join(' ')}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3 align-middle ${
                    col.align === 'right' ? 'text-right' : ''
                  } ${col.cellClassName || ''}`}
                >
                  {col.render ? col.render(row, rowIdx) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
