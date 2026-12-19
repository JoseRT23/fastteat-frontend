import type { Order } from "../types";
import { PageHeader } from "../components/ui/PageHeader";
import { useEffect, useState } from "react";
import { Button } from "../components/ui";
import { MotionIcon } from "motion-icons-react";
import { apiService } from "../services/apiService";


const statusLabelMap: Record<Order["status"], string> = {
  PENDING: "Pendiente",
  IN_PROGRESS: "En preparación",
  READY: "Listo",
  ACCEPTED: "Aceptado",
  DELIVERED: "Entregado",
  CANCELLED: "Cancelado",
};

const statusColorMap: Record<Order["status"], string> = {
  PENDING: "bg-amber-100 text-amber-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  READY: "bg-emerald-100 text-emerald-700",
  ACCEPTED: "bg-sky-100 text-sky-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

export function CustomerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  const loadOrders = () => {
    apiService.getOrdersByUser()
      .then((response) => {
        setOrders(response);
      })
      .catch((error) => {
        console.error("Error fetching orders:", error);
      });
  }

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <section className="w-full min-w-0 space-y-6 pt-8">
      <PageHeader title="Mis pedidos" />

      <div className={orders.length > 0 ? "grid items-start gap-4" : "grid items-start gap-4 grid-cols-1"}>
        <div className={`rounded-3xl ${orders.length === 0 ? "bg-white" : ""} shadow-sm shadow-slate-200/60`}>
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
              <p className="text-lg text-slate-500 font-bold">
                Aún no has realizado ningún pedido.
              </p>
              <p className="text-sm text-slate-500">
                Explora productos o negocios y añade lo que más te guste.
              </p>

              <Button variant="secondary" size="sm" className="mt-4">
                <a href="/explore" className="text-sm font-semibold text-slate-900">
                  Encuentra productos
                </a>
                <MotionIcon name="Search" animation="rubber" />
              </Button>
            </div>
          ) : (
            <>
              {orders.map((order) => (
                <article
                  key={order.order_id}
                  className="rounded-3xl bg-white p-5 my-4 shadow-sm shadow-slate-200/60"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="block text-slate-900">Detalle orden</strong>
                        <p className="text-xs text-slate-500">{order.order_id}</p>
                      </div>

                      <small className="text-xs text-slate-500">
                        Fecha: {new Date(order.created_at).toLocaleString("es-CO")}
                      </small>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusColorMap[order.status]
                        }`}
                    >
                      {statusLabelMap[order.status]}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div
                        key={item.order_item_id}
                        className="flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">
                            {item.product_name}
                          </p>

                          <p className="text-xs text-slate-500">
                            {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"} × {formatPrice(item.unit_price)}
                          </p>
                        </div>

                        <span className="shrink-0 font-semibold text-slate-900">
                          {formatPrice(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-sm font-semibold text-slate-900">
                    <span>Total</span>

                    <span>{formatPrice(order.total)}</span>
                  </div>
                </article>
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  );
}