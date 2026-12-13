import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./src/config/db.js";
import usersRoutes from "./src/routes/users.routes.js";
import productsRoutes from "./src/routes/products.routes.js";
import ordersRoutes from "./src/routes/orders.routes.js";
import paymentsRoutes from "./src/routes/payments.routes.js";
import categoriesRoutes from "./src/routes/categories.routes.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use("/api/users", usersRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/categories", categoriesRoutes);

// Errores no controlados (por ejemplo, fallas de Multer o Cloudinary al subir imágenes)
app.use((err, req, res, next) => {
  const message = err.message || err.error?.message || "Error interno del servidor";
  console.error("Error:", message);
  const status = err.code === "LIMIT_FILE_SIZE" ? 400 : 500;
  res.status(status).json({ message });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Servidor funcionando en http://localhost:${PORT}`);
  });
});
