import { useEffect, useMemo, useState } from "react";
import type { Order, Product } from "../types";
import { Button, PageHeader, Pagination } from "../components/ui";
import { Modal } from "../components/Modal";
import { apiService } from "../services/apiService";

type SupportedOrderStatus =
  | "PENDING"
  | "ACCEPTED"
  | "DELIVERED"
  | "CANCELLED";

type StatusFilter = "ALL" | SupportedOrderStatus;

type OrdersResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  data: Order[];
  counts: Record<SupportedOrderStatus, number>;
};

interface SelectedProduct {
  productId: string;
  quantity: number;
}

const statusOptions: SupportedOrderStatus[] = [
  "PENDING",
  "ACCEPTED",
  "DELIVERED",
  "CANCELLED",
];

const statusLabelMap: Record<SupportedOrderStatus, string> = {
  PENDING: "Pendiente",
  ACCEPTED: "Aceptado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const statusDotMap: Record<SupportedOrderStatus, string> = {
  PENDING: "bg-amber-400",
  ACCEPTED: "bg-sky-500",
  DELIVERED: "bg-green-500",
  CANCELLED: "bg-red-500",
};

const filterOptions: {
  value: StatusFilter;
  label: string;
  activeClass: string;
  inactiveClass: string;
}[] = [
  {
    value: "ALL",
    label: "Todos",
    activeClass: "bg-slate-800 text-white border-slate-800",
    inactiveClass:
      "bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200",
  },
  {
    value: "PENDING",
    label: "Pendientes",
    activeClass: "bg-amber-700 text-white border-amber-700",
    inactiveClass:
      "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100",
  },
  {
    value: "ACCEPTED",
    label: "Aceptados",
    activeClass: "bg-sky-800 text-white border-sky-800",
    inactiveClass:
      "bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100",
  },
  {
    value: "DELIVERED",
    label: "Entregados",
    activeClass: "bg-green-800 text-white border-green-800",
    inactiveClass:
      "bg-green-50 text-green-900 border-green-300 hover:bg-green-100",
  },
  {
    value: "CANCELLED",
    label: "Cancelados",
    activeClass: "bg-red-800 text-white border-red-800",
    inactiveClass:
      "bg-red-50 text-red-900 border-red-300 hover:bg-red-100",
  },
];

const formatPrice = (price: number | string) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);

const getStatusLabel = (status: Order["status"]) =>
  statusLabelMap[status as SupportedOrderStatus] ?? String(status);

const getStatusDot = (status: Order["status"]) =>
  statusDotMap[status as SupportedOrderStatus] ?? "bg-slate-400";

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");
  const [refreshKey, setRefreshKey] = useState(0);

  const [statusCounts, setStatusCounts] = useState<
    Record<StatusFilter, number>
  >({
    ALL: 0,
    PENDING: 0,
    ACCEPTED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  });

  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<SelectedProduct[]>([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState("");

  // Pedidos y contadores en una sola petición.
  useEffect(() => {
    let cancelled = false;

    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const response = (await apiService.getOrders({
          page: currentPage,
          pageSize,
          ...(activeFilter !== "ALL" ? { status: activeFilter } : {}),
          sort: "desc",
        })) as OrdersResponse;

        if (cancelled) return;

        setOrders(response.data);
        setTotalOrders(response.total);
        setTotalPages(Math.max(1, response.totalPages));

        setStatusCounts({
          ALL: Object.values(response.counts).reduce(
            (sum, count) => sum + count,
            0
          ),
          ...response.counts,
        });
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "No fue posible cargar los pedidos."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [currentPage, pageSize, activeFilter, refreshKey]);

  // Productos: se consultan al abrir el formulario.
  useEffect(() => {
    if (!isCreateOrderOpen) return;

    let cancelled = false;

    const loadProducts = async () => {
      setLoadingProducts(true);
      setOrderError("");

      try {
        const response = await apiService.getProducts();

        if (!cancelled) {
          setProducts(
            response.data.filter(
              (product) => product.active && product.product_id
            )
          );
        }
      } catch {
        if (!cancelled) {
          setOrderError("No fue posible cargar los productos.");
        }
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [isCreateOrderOpen]);

  const openCreateOrder = () => {
    setSelectedProducts([]);
    setSelectedProductId("");
    setOrderError("");
    setIsCreateOrderOpen(true);
  };

  const closeCreateOrder = () => {
    if (savingOrder) return;

    setSelectedProducts([]);
    setSelectedProductId("");
    setOrderError("");
    setIsCreateOrderOpen(false);
  };

  const addProduct = (productId: string) => {
    if (!productId) return;

    setSelectedProducts((previous) => {
      const existing = previous.find(
        (item) => item.productId === productId
      );

      if (existing) {
        return previous.map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { productId, quantity: 1 }];
    });

    setSelectedProductId("");
    setOrderError("");
  };

  const changeQuantity = (productId: string, quantity: number) => {
    setSelectedProducts((previous) =>
      quantity <= 0
        ? previous.filter((item) => item.productId !== productId)
        : previous.map((item) =>
            item.productId === productId
              ? { ...item, quantity }
              : item
          )
    );
  };

  const orderTotal = useMemo(
    () =>
      selectedProducts.reduce((sum, selected) => {
        const product = products.find(
          (item) => item.product_id === selected.productId
        );

        return (
          sum +
          (Number(product?.current_price) || 0) * selected.quantity
        );
      }, 0),
    [selectedProducts, products]
  );

  const submitOrder = async () => {
    if (savingOrder) return;

    setOrderError("");

    if (selectedProducts.length === 0) {
      setOrderError("Debes seleccionar al menos un producto.");
      return;
    }

    const selectedProductDetails = selectedProducts.map((item) => ({
      item,
      product: products.find(
        (product) => product.product_id === item.productId
      ),
    }));

    const businessIds = [
      ...new Set(
        selectedProductDetails
          .map(({ product }) => product?.business_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    if (
      selectedProductDetails.some(
        ({ product }) => !product?.product_id || !product.business_id
      ) ||
      businessIds.length !== 1
    ) {
      setOrderError("Los productos deben pertenecer al mismo negocio.");
      return;
    }

    try {
      setSavingOrder(true);

      await apiService.createOrder({
        businessId: businessIds[0],
        items: selectedProducts.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      setSelectedProducts([]);
      setSelectedProductId("");
      setIsCreateOrderOpen(false);
      setActiveFilter("ALL");
      setCurrentPage(1);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setOrderError(
        err instanceof Error
          ? err.message
          : "No fue posible crear el pedido."
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const handleFilterChange = (filter: StatusFilter) => {
    setActiveFilter(filter);
    setCurrentPage(1);
    setOpenOrderId(null);
  };

  const handleStatusChange = async (
    orderId: string,
    status: SupportedOrderStatus
  ) => {
    if (updatingOrderId) return;

    try {
      setUpdatingOrderId(orderId);
      setError("");

      await apiService.updateOrderStatus(
        orderId,
        status as Order["status"]
      );

      setOpenOrderId(null);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No fue posible actualizar el estado del pedido."
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    setCurrentPage(1);
  };

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <PageHeader
        title="Pedidos"
        actions={
          <Button
            onClick={openCreateOrder}
            className="rounded-full px-5 hover:brightness-125 hover:shadow-lg"
          >
            Crear pedido
          </Button>
        }
      />

      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 rounded-xl bg-white px-3 py-2.5 shadow-sm shadow-slate-200/60">
        <span className="mr-1 text-xs font-semibold text-slate-500">
          Estado de los pedidos:
        </span>

        <div className="flex flex-wrap justify-end gap-1.5">
          {filterOptions.map((filter) => {
            const isActive = activeFilter === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => handleFilterChange(filter.value)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm transition-all ${
                  isActive
                    ? `${filter.activeClass} shadow-md`
                    : filter.inactiveClass
                }`}
              >
                {filter.label}

                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-current"
                  }`}
                >
                  {statusCounts[filter.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2">
        <div className="grid gap-3 pb-2">
          {loading ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Cargando pedidos...
            </div>
          ) : orders.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm shadow-slate-200/60">
              <p className="font-semibold text-slate-700">
                {totalOrders === 0
                  ? "No hay pedidos registrados"
                  : "No hay pedidos para mostrar"}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                {totalOrders === 0
                  ? "Puedes crear un nuevo pedido usando el botón superior."
                  : "Prueba seleccionando otro filtro."}
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.order_id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm shadow-slate-200/60 transition-shadow hover:shadow-md"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <strong className="block text-base font-semibold text-slate-900">
                      {order.user?.name || order.customerName || "Cliente"}
                    </strong>

                    <p className="mt-1 break-all text-xs text-slate-400">
                      Pedido #{order.order_id}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(order.created_at).toLocaleString("es-CO")}
                    </p>
                  </div>

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      disabled={updatingOrderId === order.order_id}
                      onClick={() =>
                        setOpenOrderId(
                          openOrderId === order.order_id
                            ? null
                            : order.order_id
                        )
                      }
                      className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${getStatusDot(order.status)}`}
                      />

                      {updatingOrderId === order.order_id
                        ? "Actualizando..."
                        : getStatusLabel(order.status)}

                      <span className="text-xs">▼</span>
                    </button>

                    {openOrderId === order.order_id && (
                      <div className="absolute right-0 z-20 mt-2 min-w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                        {statusOptions.map((status) => (
                          <button
                            key={status}
                            type="button"
                            disabled={updatingOrderId === order.order_id}
                            onClick={() =>
                              handleStatusChange(order.order_id, status)
                            }
                            className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                          >
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${statusDotMap[status]}`}
                            />
                            {statusLabelMap[status]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="my-4 space-y-3 border-y border-slate-100 py-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Productos del pedido
                    </p>

                    <span className="text-xs text-slate-400">
                      {order.items?.length ?? 0}{" "}
                      {(order.items?.length ?? 0) === 1
                        ? "producto"
                        : "productos"}
                    </span>
                  </div>

                  {order.items?.map((item) => (
                    <div
                      key={item.order_item_id}
                      className="rounded-xl bg-slate-50 p-3"
                    >
                      <p className="text-sm font-semibold text-slate-800">
                        {item.product_name}
                      </p>

                      <div className="mt-3 grid grid-cols-3 gap-2">
                        <div>
                          <p className="text-[11px] text-slate-400">
                            Cantidad
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-700">
                            {item.quantity}{" "}
                            {item.quantity === 1 ? "unidad" : "unidades"}
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] text-slate-400">
                            Precio unitario
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-700">
                            {formatPrice(item.unit_price)}
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-[11px] text-slate-400">
                            Subtotal
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-800">
                            {formatPrice(item.subtotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">
                    Total del pedido
                  </span>

                  <span className="text-xl font-bold text-primary-900">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      </div>

      {!loading && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalOrders}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={handlePageSizeChange}
        />
      )}

      <Modal
        open={isCreateOrderOpen}
        title="Crear pedido"
        onClose={closeCreateOrder}
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            submitOrder();
          }}
        >
          <label className="grid gap-2 text-sm font-medium text-slate-700">
            <span>Seleccionar producto</span>

            <select
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
              value={selectedProductId}
              onChange={(event) =>
                setSelectedProductId(event.target.value)
              }
              disabled={
                loadingProducts ||
                products.length === 0 ||
                savingOrder
              }
            >
              <option value="">Seleccione un producto</option>

              {products.map((product) => (
                <option
                  key={product.product_id}
                  value={product.product_id}
                >
                  {product.name} - {formatPrice(product.current_price)}
                </option>
              ))}
            </select>
          </label>

          {loadingProducts && (
            <p className="py-3 text-center text-sm text-slate-500">
              Cargando productos...
            </p>
          )}

          {!loadingProducts && products.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">
              No hay productos disponibles.
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={() => addProduct(selectedProductId)}
              disabled={
                !selectedProductId ||
                loadingProducts ||
                savingOrder
              }
              className="rounded-full px-5"
            >
              Agregar producto
            </Button>
          </div>

          <div className="grid gap-3">
            <h3 className="text-sm font-semibold text-slate-700">
              Productos del pedido
            </h3>

            {selectedProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center">
                <p className="text-sm text-slate-500">
                  Todavía no has agregado productos.
                </p>
              </div>
            ) : (
              <div className="max-h-52 space-y-3 overflow-y-auto">
                {selectedProducts.map((selected) => {
                  const product = products.find(
                    (item) => item.product_id === selected.productId
                  );

                  if (!product) return null;

                  return (
                    <div
                      key={selected.productId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">
                          {product.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {formatPrice(product.current_price)}
                        </p>

                        <p className="mt-1 text-xs font-medium text-slate-700">
                          Subtotal:{" "}
                          {formatPrice(
                            Number(product.current_price) *
                              selected.quantity
                          )}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() =>
                            changeQuantity(
                              selected.productId,
                              selected.quantity - 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          -
                        </button>

                        <span className="w-6 text-center text-sm font-semibold text-slate-800">
                          {selected.quantity}
                        </span>

                        <button
                          type="button"
                          disabled={savingOrder}
                          onClick={() =>
                            changeQuantity(
                              selected.productId,
                              selected.quantity + 1
                            )
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="font-semibold text-slate-700">
              Total del pedido
            </span>

            <span className="text-lg font-bold text-primary-900">
              {formatPrice(orderTotal)}
            </span>
          </div>

          {orderError && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {orderError}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={closeCreateOrder}
              disabled={savingOrder}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>

            <Button
              type="submit"
              disabled={
                savingOrder ||
                loadingProducts ||
                selectedProducts.length === 0
              }
              className="rounded-full px-5"
            >
              {savingOrder ? "Creando..." : "Crear pedido"}
            </Button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
