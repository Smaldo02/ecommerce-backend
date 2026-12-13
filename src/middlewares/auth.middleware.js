import jwt from "jsonwebtoken";
import User from "../models/User.model.js";

export const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null;

  if (!token) {
    return res.status(401).json({ message: "Token no proporcionado" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }

  // El rol se toma de la base de datos (no del token) para que un cambio de rol
  // o la eliminación del usuario tengan efecto inmediato
  const user = await User.findById(payload.id).select("role");
  if (!user) {
    return res.status(401).json({ message: "El usuario ya no existe" });
  }

  req.user = { id: user._id.toString(), role: user.role };
  next();
};
