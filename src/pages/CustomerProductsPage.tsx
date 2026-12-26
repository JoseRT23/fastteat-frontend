import { useEffect, useMemo, useState } from "react";
import { MotionIcon } from "motion-icons-react";
import { useNavigate, useParams } from "react-router-dom";
import type { Business, Product } from "../types";
import { PageHeader } from "../components/ui/PageHeader";
import { ProductCard } from "../components/ui/ProductCard";
import { apiService } from "../services/apiService";

export function CustomerProductsPage() {
  const navigate = useNavigate();
  const { business_id: businessId } = useParams();
  const [search, setSearch] = useState("");
  const [business, setBusiness] = useState<Business | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!businessId) {
      setError("No se encontro el negocio seleccionado.");
      setIsLoading(false);
      return;
    }

    let isActive = true;
    setIsLoading(true);
    setError("");

    Promise.allSettled([
      apiService.getExploreBusinesses({
        page: 1,
        pageSize: 20,
        businessId,
      }),
      apiService.getExploreProducts({
        page: 1,
        pageSize: 20,
        business: businessId,
      }),
    ]).then(([businessResult, productsResult]) => {
      if (!isActive) return;

      if (businessResult.status === "fulfilled") {
        setBusiness(businessResult.value.data[0] ?? null);
      }

      if (productsResult.status === "fulfilled") {
        setProducts(productsResult.value.data);
      }

      if (
        businessResult.status === "rejected" &&
        productsResult.status === "rejected"
      ) {
        setError("No pudimos cargar la informacion del negocio.");
      }

      setIsLoading(false);
    });

    return () => {
      isActive = false;
    };
  }, [businessId]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.toLowerCase().trim();

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch),
    );
  }, [products, search]);

  return (
    <section className="w-full min-w-0 space-y-6 pt-6">
      <PageHeader
        title="Productos del negocio"
        description={
          business
            ? "Conoce el negocio y descubre sus productos disponibles."
            : "Explora el catalogo disponible."
        }
      />

      {business && (
        <article className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm shadow-slate-200/60">
          <div className="h-36 overflow-hidden bg-slate-100 sm:h-44">
            {business.banner_url || business.image ? (
              <img
                src={business.banner_url || business.image || undefined}
                alt={`Banner de ${business.name}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full bg-gradient-to-r from-slate-100 via-slate-50 to-slate-200" />
            )}
          </div>

          <div className="px-5 pb-5">
            <div className="flex items-center gap-3">
              <div className="-mt-10 flex h-25 w-25 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-sm sm:h-24 sm:w-24">
                {business.logo_url ? (
                  <img
                    src={business.logo_url}
                    alt={`Logo de ${business.name}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold text-slate-400">
                    {business.name.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <h2 className="min-w-0 pt-2 text-xl font-bold leading-7 text-slate-900 sm:text-2xl">
                {business.name}
              </h2>
            </div>

            <div className="flex justify-center items-center gap-6 mt-3 md:justify-start">
              {business.address && (
                <div className="flex flex-col items-center">
                  <div className="flex gap-1 text-sm text-slate-500">
                    <p>Ubicación</p>
                    <MotionIcon name="LucideMapPin" size={16} />
                  </div>
                  <span className="text-sm font-bold text-slate-800">{business.address}</span>
                </div>
              )}

              {business.mobile && (
                <div className="flex flex-col items-center">
                  <div className="flex gap-1 text-sm text-slate-500">
                    <p>Contacto</p>
                    <MotionIcon name="LucideSmartphone" size={16} />
                  </div>
                  <span className="text-sm font-bold text-slate-800">{business.mobile}</span>
                </div>
              )}

              {typeof business.rating === "number" ? (
                <div className="flex flex-col items-center">
                  <div className="flex gap-1 text-sm text-slate-500">
                    <p>Calificación</p>
                    <MotionIcon name="LucideStar" size={16} />
                  </div>
                  <span className="text-sm font-bold text-slate-800">{business.rating.toFixed(1)}</span>
                </div>
              ) : (
                <p className="mt-3 text-xs font-bold text-slate-800">Sin calificacion</p>
              )}
            </div>
          </div>
        </article>
      )}

      <div className="flex w-full gap-2 md:justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition-colors cursor-pointer hover:bg-slate-50"
        >
          <MotionIcon name="LucideArrowLeft" />
          Volver
        </button>

        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Buscar producto..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pl-11 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
          />

          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
            <MotionIcon name="LucideSearch" animation="success" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm shadow-slate-200/60">
          <p className="text-sm font-medium text-slate-500">
            Cargando productos...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm shadow-slate-200/60">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <MotionIcon name="LucideCircleAlert" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No pudimos cargar esta pagina
          </h3>
          <p className="mt-1 text-sm text-slate-500">{error}</p>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.product_id}
              product={product}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-sm shadow-slate-200/60">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MotionIcon name="LucideSearchX" />
          </div>

          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No encontramos productos
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Prueba con otro nombre o revisa los productos disponibles.
          </p>
        </div>
      )}
    </section>
  );
}
