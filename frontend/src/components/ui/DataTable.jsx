export function DataTable({ columns, rows, rowKey = "id" }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-app-line bg-app-surface shadow-panel">
      <table className="w-full border-collapse text-left">
        <thead className="bg-app-surfaceMuted text-xs uppercase tracking-wider text-app-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className="px-5 py-4">
                {column.header || column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-app-line">
          {rows.map((row) => (
            <tr key={row[rowKey]} className="transition hover:bg-app-surfaceMuted/50">
              {columns.map((column) => (
                <td key={column.key} className="px-5 py-4 align-top text-sm text-app-ink">
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
