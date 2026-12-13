import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.model.js";

const SALT_ROUNDS = 10;

const isAdminRequest = async (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return false;
  try {
    const { id } = jwt.verify(authHeader.split(" ")[1], process.env.JWT_SECRET);
    const user = await User.findById(id).select("role");
    return user?.role === "admin";
  } catch {
    return false;
  }
};

export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener los usuarios" });
  }
};

export const getUserById = async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.id !== req.params.id) {
      return res.status(403).json({ message: "No tenés permiso para ver este usuario" });
    }
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: "ID inválido" });
  }
};

export const createUser = async (req, res) => {
  try {
    const { name, email, password, birthDate, province, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Nombre, email y contraseña son obligatorios" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: "El email ya está registrado" });

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      birthDate,
      province,
      role: role && (await isAdminRequest(req)) ? role : "client",
      avatar: req.file?.path,
    });

    const { password: _pw, ...userData } = user.toObject();
    res.status(201).json(userData);
  } catch (error) {
    res.status(400).json({ message: "Error al crear el usuario", error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email y contraseña son obligatorios" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ message: "Credenciales inválidas" });

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(401).json({ message: "Credenciales inválidas" });

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Error al iniciar sesión" });
  }
};

export const updateUser = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && req.user.id !== req.params.id) {
      return res.status(403).json({ message: "No tenés permiso para editar este usuario" });
    }

    const { name, email, password, birthDate, province, role } = req.body;
    const data = { name, email, birthDate, province };
    if (isAdmin && role) data.role = role;
    if (password) data.password = await bcrypt.hash(password, SALT_ROUNDS);
    if (req.file) data.avatar = req.file.path;

    const user = await User.findByIdAndUpdate(req.params.id, data, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password");
    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
    res.json(user);
  } catch (error) {
    res.status(400).json({ message: "Error al actualizar el usuario", error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
    res.json({ message: "Usuario eliminado" });
  } catch (error) {
    res.status(400).json({ message: "ID inválido" });
  }
};
