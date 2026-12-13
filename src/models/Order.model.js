import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    items: { type: [orderItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Estado del pago en MercadoPago: se crea pendiente y se actualiza al confirmar el pago
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    paymentId: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
