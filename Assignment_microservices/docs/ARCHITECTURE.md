# E-Commerce Microservices Architecture (Portfolio Edition)

## 1) Target Architecture

- `frontend-service` (React + Vite + Tailwind): customer UI + basic admin UI.
- `user-service` (Flask + PostgreSQL): auth, profiles, addresses.
- `product-service` (Express + MongoDB): product catalog, categories, search/filter/sort.
- `order-service` (Flask + PostgreSQL): orders, order items, order lifecycle.
- `user-db` (PostgreSQL)
- `order-db` (PostgreSQL)
- `product-db` (MongoDB)

Service communication style:
- Frontend calls each service over REST (MVP).
- Order service can verify user identity via user-service token introspection endpoint pattern (`/users/me` via bearer token).

## 2) Feature Scope

### MVP
- Authentication: register, login, JWT-based session.
- Product catalog: list, detail, search, category filter, price filter, sort.
- Cart and checkout (frontend-managed cart + order creation API).
- Orders: create order, fetch user orders, view order details.
- Profile: profile info + address list.
- Modern responsive UI with loading/error states.
- Docker Compose local setup and env-based configs.

### Nice to have
- Dedicated cart-service.
- payment-service (mock success/failure flow).
- notification-service (simulated email logs).
- reviews/ratings write APIs.
- coupons/discount engine.
- API gateway and centralized auth middleware.
- Redis caching and basic observability stack.

## 3) Service Responsibilities

- User Service
  - Register/login users.
  - Password hashing and JWT issuance.
  - Profile and address APIs.
- Product Service
  - Product CRUD.
  - Query APIs: search/filter/sort/pagination.
  - Featured products and category listing.
- Order Service
  - Convert checkout payload into order + order_items records.
  - Track status: `pending`, `paid`, `shipped`, `delivered`, `cancelled`.
  - Fetch orders by authenticated user.

## 4) Main Data Models

### user-service (PostgreSQL)
- `users`
  - `id` PK
  - `name`
  - `email` UNIQUE
  - `password_hash`
  - `phone` nullable
  - `created_at`
- `addresses`
  - `id` PK
  - `user_id` FK -> users.id
  - `line1`, `line2`, `city`, `state`, `postal_code`, `country`, `is_default`

### product-service (MongoDB)
- `products`
  - `name`, `description`, `price`, `category`, `imageUrl`
  - `stock`, `rating`, `featured`, `tags[]`
  - `createdAt`, `updatedAt`

### order-service (PostgreSQL)
- `orders`
  - `id` PK
  - `user_id`
  - `status`
  - `total_amount`
  - `shipping_address_json`
  - `created_at`
- `order_items`
  - `id` PK
  - `order_id` FK -> orders.id
  - `product_id`
  - `product_name`
  - `unit_price`
  - `quantity`
  - `line_total`

## 5) Frontend Structure

- Pages
  - Home, Products, Product Details, Cart, Checkout
  - Login, Signup
  - Profile, Order History
  - Admin Products (basic CRUD UI shell)
- Shared UI
  - Navbar, hero, product cards, filters sidebar, loading/error components
- State
  - `AuthContext` (token + user)
  - `CartContext` (items + totals)
- API layer
  - Axios clients per service with env-driven base URLs.

## 6) Phased Implementation Plan

1. Foundation (current)
   - Refactor services with env config, health checks, validation, and core endpoints.
   - Build React + Tailwind UI skeleton and API layer.
   - Dockerize all services with compose orchestration.
2. Feature completion
   - Wire end-to-end auth/profile/order flows.
   - Product admin screens and richer filtering UX.
3. Production polish
   - Tests, Swagger docs, CI checks, logging improvements.
   - Optional services (cart/payment/notification) and gateway.
