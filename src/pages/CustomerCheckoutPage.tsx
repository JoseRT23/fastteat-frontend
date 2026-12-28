import type { Product } from "../types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui";
import { MotionIcon } from 'motion-icons-react';
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Modal } from "../components/Modal";
import { apiService } from "../services/apiService";
import { useAppContext } from "../context/AppContext";

interface CartItem extends Product {
  quantity: number;
}

interface CustomerCheckoutPageProps {
  cart: CartItem[];
  onRemoveFromCart: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
}

const productPrices: Record<string, number> = {
  "prod-1": 15000,
  "prod-2": 18500,
  "prod-3": 22000,
  "prod-4": 27500,
  "prod-5": 31000,
  "prod-6": 35000,
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
};

export function CustomerCheckoutPage({
  cart,
  onRemoveFromCart,
  onUpdateQuantity,
}: CustomerCheckoutPageProps) {
  const navigate = useNavigate();
  const { currentUser, clearCart } = useAppContext();
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [orderCreated, setOrderCreated] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash-on-delivery");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryNeighborhood, setDeliveryNeighborhood] = useState("");
  const [deliveryDescription, setDeliveryDescription] = useState("");
  const [deliveryErrors, setDeliveryErrors] = useState<{
    address?: string;
    neighborhood?: string;
  }>({});

  const getProductPrice = (product: Product) => {
    return productPrices[product.product_id!] ?? product.current_price;
  };

  const total = cart.reduce(
    (sum, item) => sum + getProductPrice(item) * item.quantity,
    0,
  );
  const deliveryFee = 0;
  const finalTotal = total + deliveryFee;

  useEffect(() => {
    if (orderCreated) {
      const redirectTimeout = window.setTimeout(() => {
        navigate("/my-orders", { replace: true });
      }, 5000);

      return () => window.clearTimeout(redirectTimeout);
    }
  }, [navigate, orderCreated]);

  const openConfirmation = () => {
    setOrderError("");
    setDeliveryErrors({});
    setOrderCreated(false);
    setIsConfirmationOpen(true);
  };

  const closeConfirmation = () => {
    if (isCreatingOrder) return;
    setIsConfirmationOpen(false);
    setOrderError("");
  };

  const handleCreateOrder = async () => {
    const nextDeliveryErrors: {
      address?: string;
      neighborhood?: string;
    } = {};

    if (!deliveryAddress.trim()) {
      nextDeliveryErrors.address = "Ingresa la dirección de entrega.";
    }

    if (!deliveryNeighborhood.trim()) {
      nextDeliveryErrors.neighborhood = "Ingresa el barrio de entrega.";
    }

    setDeliveryErrors(nextDeliveryErrors);

    if (
      nextDeliveryErrors.address ||
      nextDeliveryErrors.neighborhood
    ) {
      return;
    }

    if (cart.length === 0) {
      setOrderError("Tu carrito esta vacio.");
      return;
    }

    const businessIds = [
      ...new Set(
        cart
          .map((item) => item.business_id)
          .filter((businessId): businessId is string => Boolean(businessId)),
      ),
    ];

    if (
      cart.some((item) => !item.product_id || !item.business_id) ||
      businessIds.length !== 1
    ) {
      setOrderError("Los productos deben pertenecer al mismo negocio.");
      return;
    }

    setIsCreatingOrder(true);
    setOrderError("");

    try {
      await apiService.createOrder({
        businessId: businessIds[0],
        items: cart.map((item) => ({
          productId: item.product_id!,
          quantity: item.quantity,
        })),
      });

      setOrderCreated(true);
      clearCart();
    } catch (error) {
      setOrderError(
        error instanceof Error
          ? error.message
          : "No pudimos crear el pedido. Intenta nuevamente.",
      );
    } finally {
      setIsCreatingOrder(false);
    }
  };

  return (
    <section className="w-full min-w-0 space-y-6 pt-8">
      <PageHeader title="Resumen de tu pedido" />

      <div className={ cart.length > 0 ? "grid items-start gap-4 lg:grid-cols-[1fr_350px]" : "grid items-start gap-4 grid-cols-1" }>
        <div className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/60">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
              <p className="text-lg text-slate-500 font-bold">
                Tu carrito está vacío.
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
            <div className="grid gap-3">
              {cart.map((product) => {
                const price = getProductPrice(product);
                const subtotal = price * product.quantity;

                return (
                  <div
                    key={product.product_id!}
                    className="flex items-center justify-between gap-4 rounded-2xl bg-slate-100 p-4"
                  >
                    <div className="min-w-0">
                      <strong className="block text-sm font-semibold text-slate-900">
                        {product.name}
                      </strong>

                      <p className="line-clamp-1 mt-1 text-xs text-slate-500">
                        {product.description}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {product.quantity} {product.quantity > 1 ? 'unidades' : 'unidad'} × {formatPrice(price)}
                      </p>
                      
                      <div className="flex shrink-0 items-center gap-4 mt-2">
                        <button
                          type="button"
                          disabled={product.quantity === 1}
                          onClick={() =>
                            onUpdateQuantity(
                              product.product_id!,
                              product.quantity - 1,
                            )
                          }
                          aria-label={`Quitar una unidad de ${product.name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                        >
                          -
                        </button>

                        <span className="w-6 text-center text-sm font-semibold text-slate-800">
                          {product.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              product.product_id!,
                              product.quantity + 1,
                            )
                          }
                          aria-label={`Agregar una unidad de ${product.name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    

                    <div className="flex shrink-0 items-center gap-4">
                      <strong className="text-sm font-bold text-slate-900">
                        {formatPrice(subtotal)}
                      </strong>

                      <button
                        type="button"
                        onClick={() =>
                          onRemoveFromCart(product.product_id!)
                        }
                        className="cursor-pointer rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                      >
                        Quitar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="h-fit rounded-3xl bg-slate-900 p-5 text-white shadow-sm shadow-slate-200/60 lg:sticky lg:top-6">
            <h3 className="mb-4 text-lg font-bold">
              Resumen de compra
            </h3>

            <div className="mb-4 flex flex-col text-sm gap-2">
              <span>Productos({cart.length})</span>
              <div className="mt-1 flex items-center justify-between font-bold">
                <span>Total estimado</span>
                <strong>{formatPrice(total)}</strong>
              </div>
            </div>

            {currentUser ? (
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={openConfirmation}
                className="w-full cursor-pointer rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Confirmar pedido
              </button>) : (
              <button
                type="button"
                onClick={() => navigate("/login", { replace: true })}
                className="w-full cursor-pointer rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Inicia sesión para realizar pedidos
              </button>
            )}

          </div>
        )}
      </div>

      <Modal
        open={isConfirmationOpen}
        title={orderCreated ? "Pedido creado" : "Confirma tu pedido"}
        onClose={closeConfirmation}
      >
        {orderCreated ? (
          <div className="flex flex-col items-center py-6 text-center" role="status" aria-live="polite">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <MotionIcon name="LucideCircleCheck" size={32} />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              Tu pedido fue creado correctamente
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Te estamos llevando a tus pedidos...
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {cart.map((item) => {
                const price = getProductPrice(item);
                return (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"} × {formatPrice(price)}
                      </p>
                    </div>
                    <strong className="shrink-0 text-sm text-slate-900">
                      {formatPrice(price * item.quantity)}
                    </strong>
                  </div>
                );
              })}
            </div>

            <fieldset>
              <legend className="mb-3 text-sm font-bold text-slate-900">
                Datos de entrega
              </legend>

              <div className="grid gap-3">
                <div>
                  <label
                    htmlFor="delivery-address"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Dirección <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="delivery-address"
                    type="text"
                    value={deliveryAddress}
                    onChange={(event) => {
                      setDeliveryAddress(event.target.value);
                      if (event.target.value.trim()) {
                        setDeliveryErrors((current) => ({
                          ...current,
                          address: undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      if (!deliveryAddress.trim()) {
                        setDeliveryErrors((current) => ({
                          ...current,
                          address: "Ingresa la dirección de entrega.",
                        }));
                      }
                    }}
                    aria-invalid={Boolean(deliveryErrors.address)}
                    aria-describedby={
                      deliveryErrors.address ? "delivery-address-error" : undefined
                    }
                    placeholder="Ej: Calle 45 # 20-15, apartamento 302"
                    className={`w-full rounded-xl border bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                      deliveryErrors.address
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-slate-500 focus:ring-slate-200"
                    }`}
                  />
                  {deliveryErrors.address && (
                    <p
                      id="delivery-address-error"
                      className="mt-1.5 text-xs font-medium text-red-600"
                      role="alert"
                    >
                      {deliveryErrors.address}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="delivery-neighborhood"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Barrio <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="delivery-neighborhood"
                    type="text"
                    value={deliveryNeighborhood}
                    onChange={(event) => {
                      setDeliveryNeighborhood(event.target.value);
                      if (event.target.value.trim()) {
                        setDeliveryErrors((current) => ({
                          ...current,
                          neighborhood: undefined,
                        }));
                      }
                    }}
                    onBlur={() => {
                      if (!deliveryNeighborhood.trim()) {
                        setDeliveryErrors((current) => ({
                          ...current,
                          neighborhood: "Ingresa el barrio de entrega.",
                        }));
                      }
                    }}
                    aria-invalid={Boolean(deliveryErrors.neighborhood)}
                    aria-describedby={
                      deliveryErrors.neighborhood
                        ? "delivery-neighborhood-error"
                        : undefined
                    }
                    placeholder="Ej: La Castellana"
                    className={`w-full rounded-xl border bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:ring-2 ${
                      deliveryErrors.neighborhood
                        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-slate-500 focus:ring-slate-200"
                    }`}
                  />
                  {deliveryErrors.neighborhood && (
                    <p
                      id="delivery-neighborhood-error"
                      className="mt-1.5 text-xs font-medium text-red-600"
                      role="alert"
                    >
                      {deliveryErrors.neighborhood}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="delivery-description"
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                  >
                    Referencia o descripción <span className="font-normal text-slate-400">(opcional)</span>
                  </label>
                  <textarea
                    id="delivery-description"
                    value={deliveryDescription}
                    onChange={(event) => setDeliveryDescription(event.target.value)}
                    rows={3}
                    placeholder="Ej: Casa de rejas negras, timbre al lado de la porteria"
                    className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
                  />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-sm font-bold text-slate-900">
                Medio de pago
              </legend>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-900 bg-slate-50 px-4 py-3">
                <input
                  type="radio"
                  name="payment-method"
                  value="cash-on-delivery"
                  checked={paymentMethod === "cash-on-delivery"}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="h-4 w-4 accent-slate-900"
                />
                <div>
                  <span className="block text-sm font-semibold text-slate-900">
                    Contra entrega
                  </span>
                  <span className="text-xs text-slate-500">
                    Paga cuando recibas tu pedido
                  </span>
                </div>
              </label>
            </fieldset>

            <div className="space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <strong className="font-semibold text-slate-900">
                  {formatPrice(total)}
                </strong>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Domicilio</span>
                <strong className="font-semibold text-slate-900">
                  {deliveryFee === 0 ? "Gratis" : formatPrice(deliveryFee)}
                </strong>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <strong>{formatPrice(finalTotal)}</strong>
              </div>
            </div>

            {orderError && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                {orderError}
              </div>
            )}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={closeConfirmation}
                disabled={isCreatingOrder}
              >
                Volver
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={handleCreateOrder}
                disabled={isCreatingOrder}
              >
                {isCreatingOrder ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Creando pedido...
                  </>
                ) : (
                  "Confirmar y crear pedido"
                )}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}