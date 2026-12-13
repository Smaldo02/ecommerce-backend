import { MercadoPagoConfig, Preference, Payment } from "mercadopago";
import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";

const getClient = () => new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN });

// Traduce el estado de MercadoPago al estado de la orden
const toOrderStatus = (mpStatus) => {
  if (mpStatus === "approved") return "approved";
  if (["rejected", "cancelled", "refunded", "charged_back"].includes(mpStatus)) return "rejected";
  return "pending";
};

// Actualiza la orden con el estado del pago. Cuando la orden pasa a "approved"
// descuenta el stock de sus productos, una única vez (la condición status != approved
// evita descontar de nuevo si el mismo pago se procesa por varias vías)
const applyPaymentToOrder = async (orderId, payment) => {
  const update = { status: toOrderStatus(payment.status), paymentId: String(payment.id) };

  if (update.status !== "approved") {
    return Order.findByIdAndUpdate(orderId, update, { returnDocument: "after" });
  }

  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: { $ne: "approved" } },
    update,
    { returnDocument: "after" }
  );
  if (!order) return Order.findById(orderId); // ya estaba aprobada: no se descuenta otra vez

  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (product) {
      product.stock = Math.max(0, product.stock - item.quantity);
      await product.save();
    }
  }
  return order;
};

// Consulta el pago a MercadoPago (nunca se confía en los datos que llegan por URL)
// y actualiza la orden vinculada por external_reference
const syncOrderWithPayment = async (paymentId) => {
  const payment = await new Payment(getClient()).get({ id: paymentId });
  const orderId = payment.external_reference;
  if (!orderId) return null;

  return applyPaymentToOrder(orderId, payment);
};

export const createPreference = async (req, res) => {
  try {
    const { items, orderId } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No hay ítems para pagar" });
    }

    // La orden a pagar tiene que existir y pertenecer al usuario logueado
    if (orderId) {
      const order = await Order.findById(orderId);
      if (!order || order.userId.toString() !== req.user.id) {
        return res.status(400).json({ message: "Orden inválida" });
      }
    }

    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const body = {
      items: items.map((item) => ({
        title: item.title,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        currency_id: item.currency_id || "ARS",
      })),
      back_urls: {
        success: `${frontendUrl}/payment/success`,
        failure: `${frontendUrl}/payment/failure`,
        pending: `${frontendUrl}/payment/pending`,
      },
      external_reference: orderId,
    };

    // MercadoPago solo acepta la vuelta automática al sitio con URLs públicas (no localhost)
    if (frontendUrl.startsWith("https://")) {
      body.auto_return = "approved";
    }

    // MercadoPago solo acepta una notification_url pública (no localhost)
    if (process.env.BACKEND_URL) {
      body.notification_url = `${process.env.BACKEND_URL}/api/payments/webhook`;
    }

    const result = await new Preference(getClient()).create({ body });
    res.json({ init_point: result.init_point });
  } catch (error) {
    console.error("Error al crear la preferencia:", error);
    res.status(500).json({ message: "Error al crear la preferencia de pago" });
  }
};

// El frontend lo llama al volver de MercadoPago con el payment_id de la URL
export const confirmPayment = async (req, res) => {
  try {
    const { paymentId } = req.body;
    if (!paymentId) return res.status(400).json({ message: "Falta el paymentId" });

    const payment = await new Payment(getClient()).get({ id: paymentId });
    const order = await Order.findById(payment.external_reference);
    if (!order) return res.status(404).json({ message: "Orden no encontrada" });

    if (req.user.role !== "admin" && order.userId.toString() !== req.user.id) {
      return res.status(403).json({ message: "La orden no te pertenece" });
    }

    const updated = await applyPaymentToOrder(order._id, payment);
    res.json({ orderId: updated._id, status: updated.status });
  } catch (error) {
    console.error("Error al confirmar el pago:", error.message);
    res.status(400).json({ message: "No se pudo verificar el pago" });
  }
};

// Busca en MercadoPago los pagos de una orden (por external_reference) y actualiza su estado.
// Se usa al listar las órdenes, para no depender de que el usuario vuelva al sitio
// ni del webhook (que no puede llegar a localhost)
export const syncOrderFromMercadoPago = async (order) => {
  const { results = [] } = await new Payment(getClient()).search({
    options: { external_reference: order._id.toString(), sort: "date_created", criteria: "desc" },
  });
  if (results.length === 0) return order;

  // Si hubo varios intentos, se prioriza el aprobado; si no, el más reciente
  const payment = results.find((p) => p.status === "approved") || results[0];
  return applyPaymentToOrder(order._id, payment);
};

export const webhook = async (req, res) => {
  const type = req.body?.type || req.query.type || req.query.topic;
  const paymentId = req.body?.data?.id || req.query["data.id"] || req.query.id;

  if (type === "payment" && paymentId) {
    try {
      const order = await syncOrderWithPayment(paymentId);
      console.log(`Webhook: pago ${paymentId} -> orden ${order?._id} (${order?.status})`);
    } catch (error) {
      console.error("Webhook: error al procesar el pago", paymentId, error.message);
    }
  }

  // Siempre 200 para que MercadoPago no reintente
  res.sendStatus(200);
};
