import type { Product } from "../types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui";
import { MotionIcon } from 'motion-icons-react';

interface CartItem extends Product {
  quantity: number;
}

interface CustomerCheckoutPageProps {
  cart: CartItem[];
  onRemoveFromCart: (productId: string) => void;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onPlaceOrder: () => void;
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
  onPlaceOrder,
}: CustomerCheckoutPageProps) {
  const getProductPrice = (product: Product) => {
    return productPrices[product.product_id!] ?? product.current_price;
  };

  const total = cart.reduce(
    (sum, item) => sum + getProductPrice(item) * item.quantity,
    0,
  );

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

            <button
              type="button"
              onClick={onPlaceOrder}
              disabled={cart.length === 0}
              className="w-full cursor-pointer rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Confirmar pedido
            </button>
          </div>
        )}
      </div>
    </section>
  );
}