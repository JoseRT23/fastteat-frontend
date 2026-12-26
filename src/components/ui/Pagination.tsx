
interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const firstItem =
    totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;

  const lastItem = Math.min(currentPage * pageSize, totalItems);

  const pageNumbers = [];

  const start = Math.max(1, currentPage - 1);
  const end = Math.min(totalPages, currentPage + 1);

  for (let page = start; page <= end; page++) {
    pageNumbers.push(page);
  }

  if (totalItems === 0) return null;

  return (
    <div className="flex shrink-0 flex-col gap-2 rounded-xl bg-white px-4 mb-6 py-2.5 shadow-sm shadow-slate-200/60 sm:flex-row sm:items-center sm:justify-between">

      <p className="text-xs text-slate-500">
        Mostrando{" "}
        <span className="font-semibold text-slate-700">
          {firstItem}–{lastItem}
        </span>{" "}
        de{" "}
        <span className="font-semibold text-slate-700">
          {totalItems}
        </span>{" "}
        resultados
      </p>

      <div className="flex items-center justify-center gap-1.5">

        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Anterior
        </button>

        {pageNumbers.map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`h-8 min-w-8 rounded-lg px-2.5 text-xs font-semibold transition ${
              currentPage === page
                ? "bg-primary-900 text-white"
                : "border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {page}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Siguiente
        </button>

      </div>

      <label className="flex items-center gap-2 text-xs text-slate-500">
        Mostrar

        <select
          value={pageSize}
          onChange={(event) =>
            onPageSizeChange(Number(event.target.value))
          }
          className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-700"
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
        </select>
      </label>

    </div>
  );
}
