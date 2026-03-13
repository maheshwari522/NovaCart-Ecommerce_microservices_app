# Assignment Microservices - Portfolio Upgrade

This project evolves a basic academic microservices assignment into a portfolio-grade e-commerce platform.

## Services
- `frontend-service` - React + Tailwind customer app
- `user-service` - Flask + PostgreSQL (auth/profile)
- `product-service` - Node.js + MongoDB (catalog)
- `order-service` - Flask + PostgreSQL (orders)

## Quick Start

```bash
docker compose up --build
```

Frontend: `http://localhost:5173`

## API Ports
- User Service: `5001`
- Product Service: `5002`
- Order Service: `5003`

## Documentation
- Architecture + roadmap: `docs/ARCHITECTURE.md`

## Current Phase
- Phase 1 foundation: modern frontend scaffold + refactored service foundations.
