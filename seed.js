import "dotenv/config";
import bcrypt from "bcrypt";
import { connectDB } from "./src/config/db.js";
import User from "./src/models/User.model.js";

await connectDB();

const users = [
  { name: "Admin", email: "admin@admin.com", password: "1234", role: "admin" },
  { name: "Cliente", email: "cliente@cliente.com", password: "1234", role: "client" },
];

try {
  const hashedUsers = await Promise.all(
    users.map(async (user) => ({ ...user, password: await bcrypt.hash(user.password, 10) }))
  );
  await User.insertMany(hashedUsers);
  console.log("Usuarios de prueba creados");
  process.exit();
} catch (error) {
  console.error("Error al crear los usuarios:", error.message);
  process.exit(1);
}
