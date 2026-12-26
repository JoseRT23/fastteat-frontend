import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MotionIcon } from "motion-icons-react";
import { PageHeader } from "../components/ui/PageHeader";
import CategoryList from "../components/ui/CategoryList";
import type { Business, Category, IPagination } from "../types";
import { apiService } from "../services/apiService";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { Pagination } from "../components/ui";

const initialFilters = {
  category: "all",
  search: "",
  minRating: "0",
  sortBy: "",
};

export default function StorePage() {
  const navigate = useNavigate();

  const [filters, setFilters] = useState(initialFilters);
  const [categories, setCategories] = useState<Category[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const debouncedSearch = useDebouncedValue(filters.search);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    let sortBy: "name" | "rating" | undefined;
    let sortOrder: "asc" | "desc" | undefined;

    if (filters.sortBy === "rating-desc") {
      sortBy = "rating";
      sortOrder = "desc";
    } else if (filters.sortBy === "name-asc") {
      sortBy = "name";
      sortOrder = "asc";
    } else if (filters.sortBy === "name-desc") {
      sortBy = "name";
      sortOrder = "desc";
    }

    const params = {
      page: 1,
      pageSize: 20,
      ...(filters.category !== "all" && { category: filters.category }),
      ...(debouncedSearch.trim() && { name: debouncedSearch.trim() }),
      ...(filters.minRating !== "0" && { rating: filters.minRating }),
      ...(filters.sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };    

    loadBusiness(params);
  }, [
    debouncedSearch, 
    filters.category, 
    filters.minRating, 
    filters.sortBy
  ]);

  const loadCategories = () => {
    apiService.getCategories()
    .then((data) => setCategories(data))
    .catch((error) => {
      console.error("Error al cargar categorías:", error);
    });
  }

  const loadBusiness = (params?: any) => {
    apiService.getExploreBusinesses(params)
      .then(response => {
      const { data, ...rest } = response;
      setBusinesses(data);
      setPagination({
        currentPage: rest.page,
        totalPages: rest.totalPages,
        totalItems: rest.total,
        pageSize: rest.pageSize,
      });
      })
      .catch((error) => {
        console.error("Error al cargar negocios:", error);
      });
  }

  const onPageChange = (newPage: number) => {
    setCurrentPage(newPage);
    const params = {
      page: (newPage - 1) * pageSize,
      pageSize: pageSize,
      ...generateParams(),
    };

    loadBusiness(params);
  }

  const onPageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes  

    const params = {
      page: 1,
      pageSize: newPageSize,
      ...generateParams(),
    };

    loadBusiness(params);
  }  

  const generateParams = () => {
    return {
      ...(filters.category !== "all" && { category: filters.category }),
      ...(debouncedSearch.trim() && { name: debouncedSearch.trim() }),
      ...(filters.minRating !== "0" && { rating: filters.minRating }),
      ...(filters.sortBy && { sortBy: filters.sortBy }),
      ...(filters.sortBy && { sortOrder: filters.sortBy.includes("desc") ? "desc" : "asc" }),
    };
  };

  const setPagination = (input: IPagination) => {
    setCurrentPage(input.currentPage);
    setTotalPages(input.totalPages);
    setTotalItems(input.totalItems);
    setPageSize(input.pageSize);
  };  

  const handleOpenProducts = (businessId: string) => {
    navigate(`/businesses/${businessId}/products`);
  };

  const handleCategoryChange = (categoryId: string) => {
    updateFilter({ category: categoryId });
  };

  const clearFilters = () => {
    setFilters(initialFilters);
  };

  const updateFilter = (changes: Partial<typeof initialFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
  };

  return (
    <section className="w-full min-w-0 space-y-6 pt-6">
      {/* Encabezado y búsqueda */}
      <PageHeader
        title="Explora nuestros negocios"
        actions={
          <div className="relative w-full min-w-0 md:w-80">
            <input
              type="search"
              value={filters.search}
              onChange={(event) => updateFilter({ search: event.target.value })}
              placeholder="Busca un negocio..."
              aria-label="Buscar negocios"
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />

            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              <MotionIcon name="LucideSearch" />
            </div>
          </div>
        }
      />

      {/* Categorías */}
      <section className="min-w-0">
        <CategoryList
          categories={categories}
          selectedCategory={filters.category}
          handleCategoryChange={handleCategoryChange}
        />
      </section>

      {/* Filtros y resultados */}
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="h-fit min-w-0 rounded-3xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MotionIcon name="LucideSlidersHorizontal" />
              <h2 className="font-bold text-slate-900">Filtrar por:</h2>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              className="shrink-0 text-xs font-semibold text-slate-500 transition hover:text-slate-900 cursor-pointer"
            >
              Limpiar
            </button>
          </div>

          {/* Filtro por calificación */}
          <div className="mt-6">
            <label
              htmlFor="business-rating-filter"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Calificación
            </label>

            <select
              id="business-rating-filter"
              value={filters.minRating}
              onChange={(event) => updateFilter({ minRating: event.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            >
              <option value="0">Todas las calificaciones</option>
              <option value="3">3 estrellas o más</option>
              <option value="4">4 estrellas o más</option>
              <option value="4.5">4,5 estrellas o más</option>
              <option value="5">5 estrellas</option>
            </select>
          </div>
        </aside>

        {/* Lista de negocios */}
        <div className="min-w-0">
          {/* Encabezado de resultados y ordenamiento */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-slate-900">
                {filters.category
                  ? filters.category !== "all"
                    ? categories.find(
                      (category) => category.name === filters.category,
                    )?.name
                    : "Todos los negocios"
                  : "Todos los negocios"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {businesses.length}{" "}
                {businesses.length === 1
                  ? "negocio encontrado"
                  : "negocios encontrados"}
              </p>
            </div>

            <label className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
              <span className="shrink-0">Ordenar:</span>

              <select
                value={filters.sortBy}
                onChange={(event) => updateFilter({ sortBy: event.target.value })}
                aria-label="Ordenar negocios"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 sm:flex-none"
              >
                <option value="">Sin filtro</option>
                <option value="rating-desc">Mejor calificación</option>
                <option value="name-asc">Nombre: A-Z</option>
                <option value="name-desc">Nombre: Z-A</option>
              </select>
            </label>
          </div>

          {businesses.length > 0 ? (
            <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {businesses.map((business) => (
                <article
                  key={business.business_id}
                  className="group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm shadow-slate-200/60 transition duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  {/* Imagen y calificación */}
                  <div className="relative aspect-[16/8] shrink-0 overflow-hidden bg-slate-100">
                    {business.logo_url ? (
                      <img
                        src={business.logo_url}
                        alt={`Imagen de ${business.name}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-2xl font-bold text-slate-400 shadow-sm">
                          {business.name.charAt(0).toUpperCase()}
                        </div>
                      </div>
                    )}

                    {/* Insignia de calificación */}
                    {typeof business.rating === "number" && (
                      <div
                        className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm"
                        aria-label={`Calificación: ${business.rating.toFixed(1)} de 5`}
                      >
                        <span
                          aria-hidden="true"
                          className="text-sm leading-none text-amber-500"
                        >
                          ★
                        </span>

                        <span className="text-xs font-bold text-slate-800">
                          {business.rating.toFixed(1)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Información del negocio */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    {/* Nombre */}
                    <div className="flex min-w-0 items-center gap-3">
                      {/* Ícono más cerca del margen */}
                      <div className="-ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                        <MotionIcon name="LucideStore" />
                      </div>

                      {/* Nombre del negocio */}
                      <h3 className="min-w-0 flex-1 break-words text-xl font-bold leading-7 text-slate-900">
                        {business.name}
                      </h3>
                    </div>

                    {/* Dirección */}
                    {business.address && (
                      <p className="mt-1 flex items-start gap-2 break-words text-sm leading-5 text-slate-500">
                        <span className="mt-0.5 shrink-0">
                          <MotionIcon name="LucideMapPin" />
                        </span>
                        <span className="min-w-0">{business.address}</span>
                      </p>
                    )}

                    {/* Teléfono */}
                    {business.mobile && (
                      <p className="mt-0.5 flex items-start gap-2 break-words text-sm leading-5 text-slate-500">
                        <span className="mt-0.5 shrink-0">
                          <MotionIcon name="LucidePhone" />
                        </span>
                        <span className="min-w-0">{business.mobile}</span>
                      </p>
                    )}

                    {/* Calificación no disponible */}
                    {typeof business.rating !== "number" && (
                      <p className="mt-3 text-xs text-slate-500">
                        Sin calificación
                      </p>
                    )}

                    {/* Botón con espacio adicional */}
                    <button
                      type="button"
                      onClick={() => handleOpenProducts(business.business_id)}
                      className="mt-2 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
                    >
                      Ver productos
                      <MotionIcon name="LucideArrowRight" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            /* Estado sin resultados */
            <div className="rounded-3xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm">
              <div className="flex justify-center text-slate-400">
                <MotionIcon name="LucideSearchX" />
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900">
                No encontramos negocios
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Prueba con otra búsqueda o cambia los filtros.
              </p>

              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      </div>
      <Pagination 
        currentPage={currentPage} 
        totalPages={totalPages}
        totalItems={totalItems} 
        pageSize={pageSize}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      ></Pagination>      
    </section>
  );
}
