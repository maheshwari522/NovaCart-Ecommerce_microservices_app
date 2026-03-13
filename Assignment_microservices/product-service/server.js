const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
require("dotenv").config();

const app = express();

const PORT = Number(process.env.PORT || 5002);
const MONGO_URI = process.env.MONGO_URI || "mongodb://product-db:27017/products_db";
const CORS_ORIGINS = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: CORS_ORIGINS }));
app.use(express.json());
app.use(morgan("dev"));

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true },
    imageUrl: { type: String, default: "" },
    stock: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    featured: { type: Boolean, default: false },
    tags: [{ type: String }]
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);

const SEED_PRODUCTS = [
  {
    name: "Noise-Canceling Headphones X1",
    description: "Wireless over-ear headphones with 30-hour battery life.",
    price: 199.99,
    category: "Electronics",
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e",
    stock: 40,
    rating: 4.6,
    featured: true,
    tags: ["audio", "wireless", "headphones"]
  },
  {
    name: "4K Smart Monitor 27-inch",
    description: "High-clarity IPS display for work and entertainment.",
    price: 329.0,
    category: "Electronics",
    imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf",
    stock: 25,
    rating: 4.4,
    tags: ["monitor", "4k", "work"]
  },
  {
    name: "Classic Denim Jacket",
    description: "Everyday denim jacket with a modern slim fit.",
    price: 89.5,
    category: "Fashion",
    imageUrl: "https://images.unsplash.com/photo-1521223890158-f9f7c3d5d504",
    stock: 60,
    rating: 4.3,
    featured: true,
    tags: ["jacket", "casual", "denim"]
  },
  {
    name: "Streetwear Sneakers",
    description: "Lightweight sneakers built for all-day comfort.",
    price: 119.0,
    category: "Fashion",
    imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff",
    stock: 80,
    rating: 4.5,
    tags: ["shoes", "streetwear", "comfort"]
  },
  {
    name: "Ceramic Dinner Set (16pc)",
    description: "Minimalist dinnerware set for daily meals.",
    price: 74.99,
    category: "Home",
    imageUrl: "https://images.unsplash.com/photo-1610701596007-11502861dcfa",
    stock: 35,
    rating: 4.2,
    tags: ["kitchen", "dining", "ceramic"]
  },
  {
    name: "Ergonomic Office Chair",
    description: "Adjustable chair with lumbar support and mesh back.",
    price: 249.0,
    category: "Home",
    imageUrl: "https://images.unsplash.com/photo-1596079890744-c1a0462d0975",
    stock: 20,
    rating: 4.7,
    featured: true,
    tags: ["furniture", "office", "ergonomic"]
  },
  {
    name: "Yoga Mat Pro",
    description: "Extra-grip mat suitable for daily yoga sessions.",
    price: 39.99,
    category: "Sports",
    imageUrl: "https://images.unsplash.com/photo-1518611012118-696072aa579a",
    stock: 90,
    rating: 4.4,
    tags: ["fitness", "yoga", "wellness"]
  },
  {
    name: "Adjustable Dumbbell Set",
    description: "Space-saving dumbbell pair for home strength workouts.",
    price: 179.0,
    category: "Sports",
    imageUrl: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438",
    stock: 18,
    rating: 4.6,
    featured: true,
    tags: ["gym", "strength", "home-workout"]
  }
];

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "product-service" });
});

app.get("/products", async (req, res) => {
  try {
    const {
      q,
      category,
      minPrice,
      maxPrice,
      sort = "newest",
      featured,
      page = "1",
      limit = "12"
    } = req.query;

    const filter = {};

    if (q) {
      filter.name = { $regex: q, $options: "i" };
    }

    if (category) {
      filter.category = category;
    }

    if (featured === "true") {
      filter.featured = true;
    }

    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    let sortBy = { createdAt: -1 };
    if (sort === "price_asc") sortBy = { price: 1 };
    if (sort === "price_desc") sortBy = { price: -1 };
    if (sort === "rating_desc") sortBy = { rating: -1 };

    const safePage = Math.max(1, Number(page));
    const safeLimit = Math.max(1, Math.min(50, Number(limit)));

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort(sortBy)
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      Product.countDocuments(filter)
    ]);

    res.json({
      items,
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        pages: Math.ceil(total / safeLimit)
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

app.get("/products/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (_error) {
    res.status(400).json({ error: "Invalid product id" });
  }
});

app.post("/products", async (req, res) => {
  try {
    const { name, price, category } = req.body;
    if (!name || price == null || !category) {
      return res.status(400).json({ error: "name, price and category are required" });
    }

    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (_error) {
    res.status(400).json({ error: "Invalid product payload" });
  }
});

app.put("/products/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json(product);
  } catch (_error) {
    res.status(400).json({ error: "Invalid update payload" });
  }
});

app.delete("/products/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.status(204).send();
  } catch (_error) {
    res.status(400).json({ error: "Invalid product id" });
  }
});

app.get("/categories", async (_req, res) => {
  const categories = await Product.distinct("category");
  res.json(categories);
});

async function seedProductsIfEmpty() {
  const total = await Product.countDocuments();
  if (total > 0) return;

  await Product.insertMany(SEED_PRODUCTS);
  console.log(`Seeded ${SEED_PRODUCTS.length} products`);
}

async function bootstrap() {
  await mongoose.connect(MONGO_URI);
  await seedProductsIfEmpty();
  app.listen(PORT, () => {
    console.log(`product-service running on ${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("product-service failed to start", error);
  process.exit(1);
});
