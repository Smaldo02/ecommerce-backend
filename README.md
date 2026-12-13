# ecommerce-backend

API REST del e-commerce Gaming Center: Node.js, Express, MongoDB Atlas (Mongoose), JWT, bcrypt, Multer + Cloudinary y MercadoPago Checkout Pro.

## Instalación

```bash
npm install
npm run seed   # crea admin@admin.com y cliente@cliente.com (password 1234)
npm run dev    # o npm start
```

## Endpoints

| Método | Ruta | Auth |
|--------|------|------|
| GET | /api/users | admin |
| GET | /api/users/:id | token |
| POST | /api/users | — |
| POST | /api/users/login | — |
| PUT | /api/users/:id | token (campo de imagen: `avatar`) |
| DELETE | /api/users/:id | admin |
| GET | /api/products | — |
| GET | /api/products/:id | — |
| POST | /api/products | admin (campo de imagen: `image`) |
| PUT | /api/products/:id | admin (campo de imagen: `image`) |
| DELETE | /api/products/:id | admin |
| GET | /api/orders | token |
| POST | /api/orders | token |
| GET | /api/categories | — |
| POST | /api/categories | admin |
| PUT | /api/categories/:id | admin |
| DELETE | /api/categories/:id | admin |
| POST | /api/payments/create-preference | token |
| POST | /api/payments/confirm | token |
| POST | /api/payments/webhook | — |

## Estado de las órdenes

Cada orden se crea como `pending` y se vincula al pago de MercadoPago mediante `external_reference`. Su estado (`approved`, `rejected` o `pending`) se actualiza consultando el pago real en MercadoPago:

- al volver al sitio desde MercadoPago (`POST /api/payments/confirm`),
- por el webhook (requiere `BACKEND_URL` público),
- al listar las órdenes (`GET /api/orders` verifica las que no están pagadas).
