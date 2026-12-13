# Proyecto Integrador — E-commerce
## Tercera Entrega: Backend propio, autenticación y carrito

**Fecha de entrega: Lunes 7 de Diciembre del 2026**

Esta es la entrega final. Vas a construir tu propio servidor con Node.js, Express y MongoDB, conectar el frontend a él, implementar autenticación real con JWT, completar la lógica del carrito de compras, integrar MercadoPago como pasarela de pago y delegar el almacenamiento de imágenes a Cloudinary.

Al terminar, vas a tener una aplicación fullstack funcionando de punta a punta: frontend en React, backend en Express, base de datos en MongoDB Atlas, autenticación con tokens, carga de imágenes almacenadas en Cloudinary y pagos procesados a través de MercadoPago Checkout Pro.

**Requisito previo:** esta entrega incluye todo lo desarrollado en las entregas anteriores. El frontend de la segunda entrega es la base sobre la que se construye.

---

## Repositorios

**Esta entrega requiere dos repositorios separados en GitHub**, ambos públicos:

- `ecommerce-frontend` — el proyecto React (evolución de la segunda entrega)
- `ecommerce-backend` — el servidor Node.js nuevo en esta entrega

---

## Stack tecnológico

| Tecnología | Rol |
|-----------|-----|
| Node.js + Express | Servidor HTTP |
| Mongoose | ODM para MongoDB |
| MongoDB Atlas | Base de datos en la nube |
| `jsonwebtoken` | Autenticación stateless con tokens JWT |
| `bcrypt` | Hasheo de contraseñas |
| `multer` | Subida de archivos en memoria (buffer para Cloudinary) |
| `cloudinary` | Almacenamiento de imágenes en la nube |
| `multer-storage-cloudinary` | Integración de Multer con Cloudinary |
| `mercadopago` | Pasarela de pago (Checkout Pro) |
| `cors` | Permitir peticiones desde el frontend |
| `dotenv` | Variables de entorno |

---

## Parte 1 — Frontend: carrito de compras

### Contexto de orden (`OrderContext`)

Creá un contexto global que gestione el estado del carrito. Todos los componentes que necesiten leer o modificar el carrito acceden a él a través de este contexto — nunca con props manuales entre componentes.

```jsx
// context/OrderContext.jsx
import { createContext, useContext, useState } from 'react'

const OrderContext = createContext()

export const OrderProvider = ({ children }) => {
  const [order, setOrder] = useState([])  // productos en el carrito
  const [count, setCount] = useState(0)   // cantidad total de ítems
  const [total, setTotal] = useState(0)   // sumatoria de precio * quantity

  // Agrega un producto al carrito.
  // Si ya existe, incrementa su quantity.
  // Si no existe, lo agrega con quantity: 1.
  // En ambos casos actualiza count y total.
  const addItemToCart = (product) => { ... }

  // Resetea order, count y total a sus valores iniciales
  const clearCart = () => { ... }

  // Construye el objeto de orden con los items y el total,
  // lo envía al backend con axios y luego limpia el carrito.
  const createOrder = async () => { ... }

  return (
    <OrderContext.Provider value={{ order, count, total, addItemToCart, clearCart, createOrder }}>
      {children}
    </OrderContext.Provider>
  )
}

export const useOrder = () => useContext(OrderContext)
```

Envolvé tu aplicación con `<OrderProvider>` en `main.jsx` para que el contexto esté disponible en toda la app.

> 💡 Un contexto es básicamente un estado global. La diferencia con `useState` en un componente es que este estado es accesible desde cualquier punto del árbol de componentes sin necesidad de pasar props. Es la solución de React para el "prop drilling" — pasar datos a través de 4 niveles de componentes que no los necesitan.

**`addItemToCart(product)`** — buscá si el producto ya existe en `order` (por `id`). Si existe, actualizá su `quantity` incrementándola en 1. Si no existe, agregalo al array con `quantity: 1`. En ambos casos incrementá `count` en 1 y sumá `product.price` al `total`.

**`clearCart`** — volvé `order`, `count` y `total` a sus valores iniciales (`[]`, `0`, `0`).

**`createOrder`** — armá el objeto de orden con los `items` del carrito y el `total`, enviálo al backend con `axios` a `POST /api/orders` incluyendo el token en el header, y al finalizar llamá a `clearCart`.

### Vista del carrito

Creá un **sidebar, modal o página** que muestre los productos del carrito. Debe incluir:

- Lista de productos con nombre, precio, quantity y subtotal por ítem, imagen y botón para eliminar ese producto del carrito (opcional)
- Total general
- Botón "Finalizar compra" que llama a `createOrder`
- Botón "Vaciar carrito" que llama a `clearCart`

El ícono del carrito en el navbar debe mostrar un **badge** con el `count` actual.

---

## Parte 2 — Frontend: autenticación real

### Login

Conectá el formulario de login al endpoint `POST /api/users/login` de tu backend.

```js
const handleLogin = async (formData) => {
  // Hace una petición POST a /api/users/login con email y password
  // Si la respuesta es exitosa, recibe el token JWT y los datos del usuario
  // Guardá el token y los datos del usuario en localStorage
  // Redirigí al usuario a la página principal
}
```

> 💡 `localStorage` es un almacenamiento clave-valor en el browser que sobrevive al cierre de la pestaña. Es el lugar estándar para guardar el token de sesión en aplicaciones SPA. La desventaja es que es accesible desde JavaScript — por eso **nunca guardes información ultrasensible** (como contraseñas) ahí.

### Navbar dinámico

El navbar debe cambiar según el estado de autenticación:

- **Si el usuario NO está logueado**: mostrar botón "Login"
- **Si el usuario está logueado**: mostrar avatar/nombre y botón "Logout"
- **Si el usuario tiene rol `admin`**: mostrar además los links a Admin Productos y Admin Usuarios

```jsx
// En el caso de hacer logout, no olvides limpiar el token y los datos del usuario de localStorage:
// Puedes usar un contexto global de autenticación o simplemente eliminar las claves relevantes de localStorage y recargar la página.
```

### Rutas protegidas (guard)

Las páginas de administración no deben ser accesibles para usuarios que no sean `admin`. Creá un componente `ProtectedRoute` o `AdminRoute` que reciba el componente hijo y el rol requerido como props, y decida si renderiza o redirige:

```jsx
// components/ProtectedRoute.jsx

// 1. Leé el usuario guardado en localStorage
// 2. Si no hay usuario autenticado, redirigí al login
// 3. Si hay usuario pero su rol no coincide con el requerido, redirigí al inicio
// 4. Si pasa ambas validaciones, renderizá el children
```

Usalo en `App.jsx` envolviendo las rutas que requieran un rol específico:

```jsx
// Cada ruta de administración debería estar envuelta en ProtectedRoute
// pasando el rol requerido como prop
```

> 💡 Este patrón se llama **route guard**. Es la forma de declarar en un solo lugar "esta ruta requiere autenticación / un rol específico" sin repetir esa lógica en cada página. Si mañana la condición cambia, la cambiás en `ProtectedRoute` y aplica a todas las rutas protegidas al mismo tiempo.

> ⚠️ **Alternativa más robusta:** en lugar de leer `user.role` desde `localStorage` (que el usuario puede editar desde la consola del browser), podés decodificar el payload del token JWT directamente — la segunda parte del token es Base64 y se puede leer sin la clave secreta. El payload lo firmó el backend, por lo que no puede ser alterado sin invalidar el token. De todas formas, **el frontend nunca es la barrera de seguridad real** — eso siempre es el backend con `verifyToken` + `requireAdmin`. Proteger rutas en el frontend es solo una mejora de experiencia de usuario.

---

## Parte 3 — Backend: servidor con Express y MongoDB

### Estructura del proyecto

```
ecommerce-backend/
├── index.js
├── .env
├── .gitignore
└── src/
    ├── config/
    │   ├── db.js                  ← conexión a MongoDB Atlas
    │   └── cloudinary.js          ← configuración de Cloudinary
    ├── middlewares/
    │   ├── auth.middleware.js      ← verifica el token JWT
    │   └── upload.middleware.js    ← Multer + Cloudinary storage
    │   └── admin.middleware.js     ← verifica rol admin
    ├── models/
    │   ├── User.model.js
    │   ├── Product.model.js
    │   └── Order.model.js
    │   └── Category.model.js (opcional)
    ├── controllers/
    │   ├── users.controller.js
    │   ├── products.controller.js
    │   ├── orders.controller.js
    │   ├── payments.controller.js
    │   └── categories.controller.js (opcional)
    └── routes/
        ├── users.routes.js
        ├── products.routes.js
        ├── orders.routes.js
        ├── payments.routes.js
        └── categories.routes.js (opcional)
```

### Instalación de dependencias

```bash
npm init -y
npm install express mongoose dotenv cors jsonwebtoken bcrypt multer cloudinary multer-storage-cloudinary mercadopago
npm install -D nodemon
```

En `package.json`:

```json
{
  "type": "module", // Useremos ES Modules en lugar de CommonJS para poder usar import/export en vez de require/module.exports
  "scripts": {
    "start": "node index.js",
    "dev":   "nodemon index.js"
  }
}
```

### Variables de entorno (.env)
> Agregá estas variables a tu archivo `.env` con los valores correspondientes. El backend las usará para configurar el servidor, la conexión a MongoDB, Cloudinary y MercadoPago.
> Es importante que el `.env` no se suba a GitHub, ya que contiene información sensible como la URI de conexión a la base de datos y las claves de API.


### Variables de entorno (.env)

```
PORT=3000
MONGODB_URI=mongodb+srv://usuario:contraseña@cluster0.xxxxx.mongodb.net/ecommerce
JWT_SECRET=una_clave_secreta_larga_y_aleatoria
CLOUDINARY_CLOUD_NAME=tu_cloud_name
CLOUDINARY_API_KEY=tu_api_key
CLOUDINARY_API_SECRET=tu_api_secret
MP_ACCESS_TOKEN=tu_access_token_de_mercadopago
```

Agregá `.env` al `.gitignore`. Ya no necesitás la carpeta `uploads/` porque las imágenes se almacenan en Cloudinary:

```
node_modules/
.env
```

### Configuración de MongoDB Atlas

1. Creá una cuenta en [https://www.mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Creá un cluster gratuito (M0)
3. En **Database Access**: creá un usuario con contraseña
4. En **Network Access**: agregá `0.0.0.0/0` para permitir conexiones desde cualquier IP (necesario para Render)
5. En **Connect**: copiá el connection string y pegálo en tu `.env`

### Conexión a la base de datos

```js
// src/config/db.js

// 1. Importá mongoose
// 2. Exportá una función async connectDB
// 3. Dentro de un try/catch, conectate usando mongoose.connect con la variable de entorno MONGODB_URI
// 4. Si la conexión es exitosa, mostrá un mensaje en consola
// 5. Si falla, mostrá el error y cerrá el proceso con process.exit(1)
//    — si la BD no está disponible, el servidor no tiene sentido que siga corriendo
```

> 💡 `process.exit(1)` cierra el proceso de Node con código de error. Si el servidor no puede conectarse a la base de datos, no tiene sentido que siga corriendo — va a fallar en cada request. Es mejor cerrarlo inmediatamente.

### index.js

```js
// index.js

// 1. Cargá las variables de entorno con dotenv
// 2. Importá express, cors y connectDB
// 3. Importá las rutas de usuarios, productos, órdenes y pagos
// 4. Creá la app de express y definí el PORT desde las variables de entorno
// 5. Registrá los middlewares globales: cors() y express.json()
// 6. Montá cada router en su prefijo correspondiente (/api/users, /api/products, etc.)
// 7. Llamá a connectDB() y, cuando resuelva, levantá el servidor con app.listen
```

---

### Modelos

#### User

Campos clave: `name`, `email` (único), `password`, `role` (solo puede ser `'admin'` o `'client'`), `avatar`, `birthDate`, `province`.

#### Product

Campos clave: `name`, `description`, `price`, `category`, `image` (guardará la URL pública de Cloudinary), `stock`.

#### Order

Campos clave: `items` (array con los productos comprados — cada ítem debe referenciar al producto por su ID), `total`, `userId` (referencia al usuario que realizó la compra).

> 💡 `{ timestamps: true }` le indica a Mongoose que agregue automáticamente `createdAt` y `updatedAt` a cada documento. No necesitás definirlos ni llenarlos manualmente.

---

### Middleware de autenticación

```js
// src/middlewares/auth.middleware.js

// verifyToken:
// 1. Leé el header 'authorization' del request
// 2. Extraé el token — el formato esperado es "Bearer <token>"
// 3. Si no hay token, respondé con 401
// 4. Verificá el token con jwt.verify usando JWT_SECRET
// 5. Si es válido, guardá el payload decodificado en req.user y llamá a next()
// 6. Si falla la verificación, respondé con 401

// requireAdmin:
// 1. Verificá que req.user.role sea 'admin'
// 2. Si no lo es, respondé con 403
// 3. Si lo es, llamá a next()
```

> 💡 `verifyToken` y `requireAdmin` son middlewares que se encadenan en las rutas. `verifyToken` siempre va primero porque decodifica el token y deja el usuario disponible en `req.user`. `requireAdmin` lo usa para verificar el rol: `router.delete('/:id', verifyToken, requireAdmin, controller.delete)`.

---

### Configuración de Cloudinary

Creá una cuenta gratuita en [https://cloudinary.com](https://cloudinary.com). En el dashboard encontrás el `Cloud Name`, `API Key` y `API Secret` para cargar en el `.env`.

```js
// src/config/cloudinary.js
import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

export default cloudinary
```

---

### Middleware de subida de archivos (Multer + Cloudinary)

```js
// src/middlewares/upload.middleware.js
import multer                     from 'multer'
import { CloudinaryStorage }      from 'multer-storage-cloudinary'
import cloudinary                 from '../config/cloudinary.js'

const storage = new CloudinaryStorage({
  cloudinary,
  params: (req) => ({
    folder: req.baseUrl.includes('users') ? 'ecommerce/users' : 'ecommerce/products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 800, crop: 'limit' }]
  })
})

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5 MB máximo
})
```

> 💡 Con `CloudinaryStorage`, Multer ya no guarda el archivo en disco local — lo sube directamente a Cloudinary. El resultado queda en `req.file.path`, que es la URL pública de la imagen en Cloudinary. Esa URL es la que guardás en el campo `image` del modelo.

---

### Rutas y endpoints

#### Usuarios (`/api/users`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `GET` | `/api/users` | `verifyToken` + `requireAdmin` | Obtener todos los usuarios |
| `GET` | `/api/users/:id` | `verifyToken` | Obtener usuario por ID |
| `POST` | `/api/users` | — | Crear usuario (registro) |
| `POST` | `/api/users/login` | — | Login — devuelve token JWT |
| `PUT` | `/api/users/:id` | `verifyToken` | Actualizar usuario (con imagen) |
| `DELETE` | `/api/users/:id` | `verifyToken` + `requireAdmin` | Eliminar usuario |

**Registro** — antes de guardar el usuario, la contraseña debe ser hasheada con `bcrypt`. Nunca se guarda el texto plano en la base de datos.

**Login** — buscá el usuario por email, comparálo con `bcrypt`, y si las credenciales son válidas generá un token JWT firmado con `JWT_SECRET` que incluya el `id` y el `role` del usuario. Devolvé el token y los datos básicos del usuario en la respuesta.

#### Productos (`/api/products`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `GET` | `/api/products` | — | Obtener todos los productos |
| `GET` | `/api/products/:id` | — | Obtener producto por ID |
| `POST` | `/api/products` | `verifyToken` + `requireAdmin` | Crear producto (con imagen) |
| `PUT` | `/api/products/:id` | `verifyToken` + `requireAdmin` | Actualizar producto |
| `DELETE` | `/api/products/:id` | `verifyToken` + `requireAdmin` | Eliminar producto |

La ruta de creación y actualización debe encadenar el middleware de Multer para procesar la imagen antes de llegar al controller. La URL resultante que devuelve Cloudinary (`req.file.path`) es la que se guarda en el campo `image` del producto.

#### Órdenes (`/api/orders`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `GET` | `/api/orders` | `verifyToken` | Obtener todas las órdenes |
| `POST` | `/api/orders` | `verifyToken` | Crear una nueva orden |

#### Categorías (`/api/categories`)

Las categorías permiten organizar los productos y filtrarlos desde el frontend. Es un recurso independiente con su propio modelo, controller y router.

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| `GET` | `/api/categories` | — | Obtener todas las categorías |
| `POST` | `/api/categories` | `verifyToken` + `requireAdmin` | Crear categoría |
| `PUT` | `/api/categories/:id` | `verifyToken` + `requireAdmin` | Actualizar categoría **Opcional** |
| `DELETE` | `/api/categories/:id` | `verifyToken` + `requireAdmin` | Eliminar categoría **Opcional** |

El modelo de categoría es simple: un campo `name` requerido y único es suficiente. Los productos referencian a la categoría por su `_id` o por nombre, según el diseño que elijas.

> 💡 Tener las categorías como colección separada en lugar de un `String` libre en el producto permite mantener consistencia: si una categoría cambia de nombre, lo cambiás en un solo lugar. También facilita mostrar un listado de categorías para filtros sin tener que deduplicar los valores del campo `category` de los productos.

---

### Usuarios de prueba

**Creá estos dos usuarios en tu base de datos antes de la corrección.** El profesor los va a usar para probar la aplicación:

| Campo | Usuario admin | Usuario cliente |
|-------|--------------|----------------|
| email | `admin@admin.com` | `cliente@cliente.com` |
| password | `1234` | `1234` |
| role | `admin` | `client` |

> ⚠️ Las contraseñas en la base de datos deben estar **hasheadas con bcrypt**. Si las cargás como texto plano, el login no va a funcionar — bcrypt compara texto plano contra hash, no texto contra texto.

Para crearlos podés hacer una petición `POST /api/users` desde Postman con cada usuario, o escribir un script `seed.js` que:

1. Cargue las variables de entorno con `dotenv`
2. Se conecte a la base de datos con `connectDB`
3. Hashee las contraseñas con `bcrypt` antes de insertar
4. Inserte los dos usuarios con `User.insertMany`
5. Cierre el proceso con `process.exit()`

---

---

## Parte 4 — Integración de pagos con MercadoPago

La integración con MercadoPago es **obligatoria** en esta entrega. Se usa **Checkout Pro**: el usuario es redirigido a la página de MercadoPago para completar el pago, y luego vuelve al sitio.

Para obtener tu `access_token` de prueba, creá una cuenta en [https://www.mercadopago.com.ar/developers](https://www.mercadopago.com.ar/developers), ingresá a **Tus integraciones** y copiá el **Access Token** del entorno de sandbox.

### Flujo general

1. El frontend llama a `POST /api/payments/create-preference` enviando los ítems del carrito.
2. El backend instancia el cliente de MercadoPago con el `MP_ACCESS_TOKEN` y crea una preferencia de pago que incluye los ítems, las `back_urls` de retorno y la `notification_url` del webhook.
3. MercadoPago devuelve una `init_point` — la URL de la página de pago.
4. El backend responde con esa URL y el frontend redirige al usuario hacia ella.
5. Cuando el usuario completa el pago, MercadoPago lo redirige de vuelta según el resultado (`success`, `failure` o `pending`).
6. MercadoPago también notifica el resultado al backend vía webhook.

### Backend — controller de pagos

```js
// src/controllers/payments.controller.js

// createPreference:
// 1. Recibí los items del carrito desde req.body
// 2. Instanciá MercadoPagoConfig con el MP_ACCESS_TOKEN de las variables de entorno
// 3. Creá una preferencia con: items, back_urls (success/failure/pending apuntando al frontend)
//    y notification_url apuntando a tu endpoint de webhook
// 4. Respondé con la init_point que devuelve MercadoPago

// webhook:
// 1. MercadoPago enviará notificaciones POST a este endpoint
// 2. Verificá el tipo de notificación (type === 'payment')
// 3. Respondé siempre con status 200 para confirmar la recepción
```

### Backend — rutas de pagos

```js
// src/routes/payments.routes.js

// POST /create-preference → protegida con verifyToken → createPreference
// POST /webhook → sin autenticación (MercadoPago llama directo) → webhook
```

> 💡 El webhook no lleva `verifyToken` porque quien llama no es tu frontend sino los servidores de MercadoPago. Siempre respondé con `200` — si no lo hacés, MP va a reintentar la notificación.

### Frontend — iniciar el pago

```js
// En OrderContext, agregá una función checkout que:
// 1. Transforme los items del carrito al formato que espera MercadoPago
//    (cada item necesita: title, quantity, unit_price, currency_id)
// 2. Haga un POST a /api/payments/create-preference con axios, incluyendo el token en el header
// 3. Redirija al usuario a la init_point recibida con window.location.href
```

Creá páginas simples para las tres URLs de retorno:
- `/payment/success` — pago aprobado
- `/payment/failure` — pago rechazado
- `/payment/pending` — pago pendiente de acreditación

> 💡 El `access_token` de MercadoPago **nunca va al frontend**. Solo vive en el backend dentro de `.env`. El frontend solo recibe la `init_point` — una URL pública de MP — y redirige al usuario hacia ella.

---

## Deploy en Render (opcional)

### Backend

1. Subí el repositorio del backend a GitHub
2. Creá una cuenta en [https://render.com](https://render.com)
3. Nuevo servicio → **Web Service** → conectá tu repositorio
4. Configurá:
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
5. En **Environment Variables**, agregá `MONGODB_URI`, `JWT_SECRET`, `PORT`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `MP_ACCESS_TOKEN`, `FRONTEND_URL` y `BACKEND_URL`
6. Render te da una URL pública — usala como `VITE_BACKEND_URL` en el frontend

### Frontend

1. En Render, nuevo servicio → **Static Site** → conectá el repositorio del frontend
2. **Build Command**: `npm run build`
3. **Publish Directory**: `dist`
4. En **Environment Variables**, agregá `VITE_BACKEND_URL` con la URL del backend

> 💡 En Vite, las variables de entorno que el frontend necesita deben empezar con `VITE_` para que queden disponibles en el código del browser. Las referenciás como `import.meta.env.VITE_BACKEND_URL`.

---

## Checklist de entrega

Antes de entregar, verificá que cada punto esté completo:

**Frontend**
- [ ] `OrderContext` creado con `order`, `count`, `total`, `addItemToCart`, `clearCart` y `createOrder`
- [ ] `<OrderProvider>` envuelve la aplicación en `main.jsx`
- [ ] Vista del carrito con lista de productos, subtotales, total, botón "Finalizar compra" y botón "Vaciar carrito"
- [ ] Badge en el navbar con el `count` del carrito
- [ ] Login conectado al backend con axios, token y usuario guardados en `localStorage`
- [ ] Navbar dinámico: muestra Login / usuario+logout según estado de sesión, y links admin si el rol es `admin`
- [ ] `ProtectedRoute` implementado y aplicado a todas las rutas de administración
- [ ] Páginas `/payment/success`, `/payment/failure` y `/payment/pending` creadas
- [ ] Función `checkout` en `OrderContext` que llama a la preferencia y redirige a MercadoPago

**Backend**
- [ ] Proyecto inicializado con todas las dependencias instaladas
- [ ] Variables de entorno configuradas en `.env` (y `.env` en `.gitignore`)
- [ ] Conexión a MongoDB Atlas funcionando (`connectDB`)
- [ ] Modelos definidos: `User`, `Product`, `Order`, `Category`
- [ ] Middleware `verifyToken` y `requireAdmin` implementados
- [ ] Middleware de subida de imágenes con Multer + Cloudinary configurado
- [ ] Cloudinary configurado con las credenciales del `.env`
- [ ] Todos los endpoints de `/api/users` funcionando (registro con hash, login con JWT)
- [ ] Todos los endpoints de `/api/products` funcionando (con subida de imagen)
- [ ] Todos los endpoints de `/api/orders` funcionando
- [ ] Todos los endpoints de `/api/categories` funcionando
- [ ] Endpoints de `/api/payments` funcionando (`create-preference` y `webhook`)
- [ ] Usuarios de prueba `admin@admin.com` y `cliente@cliente.com` cargados con contraseñas hasheadas

**General**
- [ ] Repositorio `ecommerce-frontend` público en GitHub con README
- [ ] Repositorio `ecommerce-backend` público en GitHub con README
- [ ] La aplicación funciona de punta a punta: login → carrito → pago con MercadoPago

---

## Criterios de evaluación

| Criterio | Descripción |
|----------|-------------|
| **Carrito funcional** | `addItemToCart`, `count`, `total` y `clearCart` funcionan correctamente |
| **Login con JWT** | Token guardado en localStorage, navbar dinámico según estado de sesión y rol |
| **Rutas protegidas** | Páginas admin no accesibles sin rol `admin` |
| **Backend operativo** | Todos los endpoints responden correctamente |
| **Autenticación** | Contraseñas hasheadas con bcrypt, token verificado en rutas protegidas |
| **Subida de imágenes** | Multer + Cloudinary configurados; las imágenes se almacenan en Cloudinary y se guarda la URL en MongoDB |
| **Pasarela de pagos** | Integración con MercadoPago Checkout Pro: creación de preferencia, redirección y páginas de resultado |
| **Base de datos** | MongoDB Atlas con modelos bien definidos |
| **Usuarios de prueba** | `admin@admin.com` y `cliente@cliente.com` funcionan al momento de la corrección |
| **Repositorios** | Frontend y backend en repos públicos separados, ambos con README |
