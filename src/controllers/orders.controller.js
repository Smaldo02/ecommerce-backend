import Order from "../models/Order.model.js";
import Product from "../models/Product.model.js";
import { syncOrderFromMercadoPago } from "./payments.controller.js";

export const getOrders = async (req, res) => {
  try {
    // Antes de listar, se verifica en MercadoPago el estado de las órdenes no pagadas.
    // Si MercadoPago falla, se listan igual con el último estado conocido
    const unpaid = await Order.find({ status: { $ne: "approved" } });
    const results = await Promise.allSettled(unpaid.map(syncOrderFromMercadoPago));
    results
      .filter((r) => r.status === "rejected")
      .forEach((r) => console.error("No se pudo verificar una orden:", r.reason?.message));

    const orders = await Order.find()
      .populate("userId", "name email")
      .populate("items.product", "name price image");
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener las órdenes" });
  }
};

export const createOrder = async (req, res) => {
  try {
    const { items, total } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "La orden debe tener al menos un producto" });
    }

    // Valida que la cantidad pedida de cada producto no supere su stock
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(400).json({ message: `El producto ${item.name} no existe` });
      }
      if (item.quantity > product.stock) {
        return res.status(400).json({
          message: `Stock insuficiente para ${product.name}: disponible ${product.stock}`,
        });
      }
    }

    const order = await Order.create({ items, total, userId: req.user.id });
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({ message: "Error al crear la orden", error: error.message });
  }
};
