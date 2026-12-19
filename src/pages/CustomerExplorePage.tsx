import { useEffect, useState } from "react";
import { MotionIcon } from "motion-icons-react";
import { PageHeader, Pagination, ProductCard } from "../components/ui";
import type { Category, IPagination, Product } from "../types";
import CategoryList from "../components/ui/CategoryList";
import { apiService } from "../services/apiService";
import { useDebouncedValue } from "../hooks/useDebouncedValue";

const initialFilters = {
  category: "all",
  search: "",
  minPrice: "",
  maxPrice: "",
  minRating: "0",
  sortBy: "",
};

export default function CustomerExplorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState(initialFilters);
  const debouncedSearch = useDebouncedValue(filters.search);
  const debouncedMinPrice = useDebouncedValue(filters.minPrice);
  const debouncedMaxPrice = useDebouncedValue(filters.maxPrice);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    const invalidPriceRange =
      debouncedMinPrice !== "" &&
      debouncedMaxPrice !== "" &&
      Number(debouncedMinPrice) > Number(debouncedMaxPrice);

    if (invalidPriceRange) {
      setProducts([]);
      return;
    }

    let sortBy: "name" | "price" | "rating" | undefined;
    let sortOrder: "asc" | "desc" | undefined;

    if (filters.sortBy === "rating-desc") {
      sortBy = "rating";
      sortOrder = "desc";
    } else if (filters.sortBy === "price-asc") {
      sortBy = "price";
      sortOrder = "asc";
    } else if (filters.sortBy === "price-desc") {
      sortBy = "price";
      sortOrder = "desc";
    } else if (filters.sortBy === "name-asc") {
      sortBy = "name";
      sortOrder = "asc";
    }

    const params = {
      page: 1,
      pageSize: 20,
      ...(filters.category !== "all" && { category: filters.category }),
      ...(debouncedSearch.trim() && { name: debouncedSearch.trim() }),
      ...(debouncedMinPrice && { minPrice: debouncedMinPrice }),
      ...(debouncedMaxPrice && { maxPrice: debouncedMaxPrice }),
      ...(filters.minRating !== "0" && { rating: filters.minRating }),
      ...(sortBy && { sortBy }),
      ...(sortOrder && { sortOrder }),
    };

    loadProducts(params);
  }, [
    filters.category,
    filters.minRating,
    filters.sortBy,
    debouncedSearch,
    debouncedMinPrice,
    debouncedMaxPrice,
  ]);

  const loadCategories = () => {
    apiService.getCategories()
    .then((data) => setCategories(data))
    .catch((error) => {
      console.error("Error al cargar categorías:", error);
    });
  }

  const loadProducts = (params?: any) => {
    apiService.getExploreProducts(params)
    .then((response) => {
      const { data, ...rest } = response;
      setProducts(data);
      setPagination({
        currentPage: rest.page,
        totalPages: rest.totalPages,
        totalItems: rest.total,
        pageSize: rest.pageSize,
      });
    })
    .catch((error) => {
      console.error("Error al cargar productos:", error);
    });
  }

  const setPagination = (input: IPagination) => {
    setCurrentPage(input.currentPage);
    setTotalPages(input.totalPages);
    setTotalItems(input.totalItems);
    setPageSize(input.pageSize);
  };

  const generateParams = () => {
    return {
      ...(filters.category !== "all" && { category: filters.category }),
      ...(debouncedSearch.trim() && { name: debouncedSearch.trim() }),
      ...(debouncedMinPrice && { minPrice: debouncedMinPrice }),
      ...(debouncedMaxPrice && { maxPrice: debouncedMaxPrice }),
      ...(filters.minRating !== "0" && { rating: filters.minRating }),
      ...(filters.sortBy && { sortBy: filters.sortBy }),
      ...(filters.sortBy && { sortOrder: filters.sortBy.includes("desc") ? "desc" : "asc" }),
    };
  };

  const onPageChange = (newPage: number) => {
    setCurrentPage(newPage);
    const params = {
      page: (newPage - 1) * pageSize,
      pageSize: pageSize,
      ...generateParams(),
    };

    loadProducts(params);
  }

  const onPageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes  

    const params = {
      page: 1,
      pageSize: newPageSize,
      ...generateParams(),
    };

    loadProducts(params);
  }

  // Validación del rango de precios.
  const invalidPriceRange =
    filters.minPrice !== "" &&
    filters.maxPrice !== "" &&
    Number(filters.minPrice) > Number(filters.maxPrice);

  const clearFilters = () => {
    setFilters(initialFilters); // Restablecer el estado de filtros
  };

  const handleCategoryChange = (categoryId: string) => {
    updateFilter({ category: categoryId });
  };

  const updateFilter = (changes: Partial<typeof initialFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
  };

  // Tarjeta reutilizable.
  const renderProductCard = (product: Product) => (
    <ProductCard
      key={product.product_id}
      product={product}
    />
  );

  // Cuadrícula responsive.
  const renderProductGrid = (products: Product[]) => (
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {products.map(renderProductCard)}
    </div>
  );

  return (
    <section className="w-full min-w-0 space-y-6 pt-6">
      {/* Título y buscador alineados mediante PageHeader */}
      <PageHeader
        title="Explora nuestros productos"
        actions={
          <div className="relative w-full min-w-0">
            <input
              type="search"
              value={filters.search}
              onChange={(event) => updateFilter({ search: event.target.value })}
              placeholder="Buscar producto..."
              aria-label="Buscar productos"
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
            />

            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
              <MotionIcon name="LucideSearch" />
            </div>
          </div>
        }
      />

      {/* Categorías principales */}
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
              className="shrink-0 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Limpiar
            </button>
          </div>

          {/* Rango de precios */}
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              Rango de precio (COP)
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0">
                <label
                  htmlFor="min-price"
                  className="mb-1 block text-xs text-slate-500"
                >
                  Mínimo
                </label>

                <input
                  id="min-price"
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(event) => updateFilter({ minPrice: event.target.value })}
                  placeholder="$ 0"
                  className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="max-price"
                  className="mb-1 block text-xs text-slate-500"
                >
                  Máximo
                </label>

                <input
                  id="max-price"
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(event) => updateFilter({ maxPrice: event.target.value })}
                  placeholder="Sin límite"
                  className="w-full min-w-0 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            {invalidPriceRange && (
              <p className="mt-2 text-xs text-red-600" role="alert">
                El precio mínimo no puede superar el máximo.
              </p>
            )}
          </div>

          {/* Calificación mínima */}
          <div className="mt-5">
            <label
              htmlFor="rating-filter"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Calificación
            </label>

            <select
              id="rating-filter"
              value={filters.minRating}
              onChange={(event) => updateFilter({ minRating: event.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm"
            >
              <option value="0">Todas las calificaciones</option>
              <option value="3">3 estrellas o más</option>
              <option value="4">4 estrellas o más</option>
              <option value="4.5">4,5 estrellas o más</option>
              <option value="5">5 estrellas</option>
            </select>
          </div>
        </aside>

        {/* Resultados */}
        <div className="min-w-0">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-slate-900">
                {filters.category !== "all"
                  ? categories.find(
                      (category) => category.name === filters.category,
                    )?.name
                  : "Todos los productos"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {products.length}{" "}
                {products.length === 1
                  ? "producto encontrado"
                  : "productos encontrados"}
              </p>
            </div>

            <label className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
              <span className="shrink-0">Ordenar:</span>

              <select
                value={filters.sortBy}
                onChange={(event) => updateFilter({ sortBy: event.target.value })}
                aria-label="Ordenar productos"
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium text-slate-800 sm:flex-none"
              >
                <option value="">Sin filtro</option>
                <option value="rating-desc">Mejor calificación</option>
                <option value="price-asc">Menor precio</option>
                <option value="price-desc">Mayor precio</option>
                <option value="name-asc">Nombre: A-Z</option>
              </select>
            </label>
          </div>

          {/* Cuadrícula o productos agrupados por categoría */}
          {products.length > 0 ? (
            renderProductGrid(products)
          ) : (
            <div className="rounded-3xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm">
              <div className="flex justify-center text-slate-400">
                <MotionIcon name="LucideSearchX" />
              </div>

              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {invalidPriceRange
                  ? "Revisa el rango de precios"
                  : "No encontramos productos"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {invalidPriceRange
                  ? "El precio mínimo debe ser menor o igual al máximo."
                  : "Prueba con otra búsqueda o cambia los filtros."}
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
