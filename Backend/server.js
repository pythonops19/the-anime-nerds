
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const Product = require("./Product");
const Order = require("./Order");
const Admin = require("./Admin");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3001;

// Middleware
app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "https://the-anime-nerds.pages.dev",
        "https://5161b632.the-anime-nerds.pages.dev"
    ]
}));

app.use(express.json({
    limit: "10kb"
}));
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: "Too many requests. Please try again later."
    }
});

app.use("/api", apiLimiter);

// Request tracker
app.use((req, res, next) => {
    console.log("Incoming request:", req.method, req.originalUrl);
    next();
});


// VERIFY ADMIN TOKEN
function verifyAdminToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Please log in."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );
        console.log("Admin token verified successfully!");

        req.adminId = decoded.adminId;
        next();

    } catch (error) {
        console.log("Token verification failed:", error.message);
        return res.status(401).json({
            message: "Invalid or expired login session."
        });
    }
}


// VERIFY ADMIN SESSION
app.get("/api/admin/verify", verifyAdminToken, (req, res) => {
    res.json({
        message: "Admin session verified successfully!"
    });
});



// ADMIN LOGIN API
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
        message: "Too many login attempts. Please try again later."
    },
    standardHeaders: true,
    legacyHeaders: false
});
app.post("/api/admin/login", loginLimiter, async (req, res) => {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        const admin = await Admin.findOne({
            username: username.trim()
        });

        if (!admin) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const token = jwt.sign(
            { adminId: admin._id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            message: "Login successful!",
            token
        });

    } catch (error) {
        console.log("Admin login error:", error.message);

        res.status(500).json({
            message: "Unable to process login."
        });
    }
});


// Home route
app.get("/", (req, res) => {
    res.send("Welcome to The Anime Nerds Backend!");
});

// GET all products
app.get("/api/products", async (req, res) => {
    try {
        console.log("Fetching products from MongoDB...");

        const products = await Product.find().maxTimeMS(5000);

        console.log("Products fetched:", products.length);

        res.json(products);

    } catch (error) {
        console.log("Product fetching error:", error.message);

        res.status(500).json({
            message: "Error fetching products",
            error: error.message
        });
    }
});

// POST a new product
app.post("/api/products", verifyAdminToken, async (req, res) => {
    try {
        const { name, category, price, stock } = req.body;

        if (
            !name ||
            !category ||
            !Number.isFinite(price) ||
            price < 0 ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            return res.status(400).json({
                message: "Please provide valid product details."
            });
        }

        const newProduct = new Product({
            name,
            category,
            price,
            stock
        });

        await newProduct.save();

        res.status(201).json({
            message: "Product created successfully!",
            product: newProduct
        });

    } catch (error) {
        console.log("Product creation error:", error.message);

        res.status(500).json({
            message: "Error creating product"
        });
    }
});

// GET one product by ID
app.get("/api/products/:id", async (req, res) => {
    try {
        const productId = req.params.id;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.json(product);

    } catch (error) {
        console.log("Product fetching error:", error.message);

        res.status(500).json({
            message: "Error fetching product"
        });
    }
});


app.post("/api/orders", async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { customer, items } = req.body;

        if (
            !customer ||
            !items ||
            !Array.isArray(items) ||
            items.length === 0
        ) {
            return res.status(400).json({
                message: "Customer details and order items are required."
            });
        }

        const requiredFields = [
            "name",
            "email",
            "phone",
            "address",
            "city",
            "pincode"
        ];

        const missingField = requiredFields.some(
            field =>
                !customer[field] ||
                typeof customer[field] !== "string" ||
                !customer[field].trim()
        );

        if (missingField) {
            return res.status(400).json({
                message: "Please provide all customer details."
            });
        }

        let newOrder;

        await session.withTransaction(async () => {
            const orderItems = [];
            let totalAmount = 0;

            for (const item of items) {
                if (
                    !item.productId ||
                    !mongoose.isValidObjectId(item.productId) ||
                    !Number.isInteger(item.quantity) ||
                    item.quantity < 1
                ) {
                    throw new Error("INVALID_PRODUCT");
                }

                // Reduce stock only if enough stock is available
                const product = await Product.findOneAndUpdate(
                    {
                        _id: item.productId,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: { stock: -item.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!product) {
                    const exists = await Product.exists({
                        _id: item.productId
                    }).session(session);

                    if (!exists) {
                        throw new Error("PRODUCT_NOT_FOUND");
                    }

                    throw new Error("INSUFFICIENT_STOCK");
                }

                orderItems.push({
                    productId: product._id,
                    name: product.name,
                    price: product.price,
                    quantity: item.quantity
                });

                totalAmount += product.price * item.quantity;
            }

            const createdOrders = await Order.create(
                [{
                    customer,
                    items: orderItems,
                    totalAmount
                }],
                { session }
            );

            newOrder = createdOrders[0];
        });

        res.status(201).json({
            message: "Order placed successfully!",
            orderId: newOrder._id,
            totalAmount: newOrder.totalAmount
        });

    } catch (error) {
        console.log("Order creation error:", error.message);

        if (error.message === "INVALID_PRODUCT") {
            return res.status(400).json({
                message: "Invalid product or quantity."
            });
        }

        if (error.message === "PRODUCT_NOT_FOUND") {
            return res.status(400).json({
                message: "A product in your order was not found."
            });
        }

        if (error.message === "INSUFFICIENT_STOCK") {
            return res.status(400).json({
                message: "Insufficient stock for one or more products."
            });
        }

        res.status(500).json({
            message: "Unable to place order."
        });

    } finally {
        await session.endSession();
    }
});



// UPDATE PRODUCT
app.put("/api/products/:id", verifyAdminToken, async (req, res) => {
    try {
        const { name, category, price, stock } = req.body;

        if (
            typeof name !== "string" ||
            !name.trim() ||
            typeof category !== "string" ||
            !category.trim() ||
            !Number.isFinite(price) ||
            price < 1 ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            return res.status(400).json({
                message: "Please provide valid product details."
            });
        }

        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            {
                name: name.trim(),
                category: category.trim(),
                price,
                stock
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProduct) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        res.json({
            message: "Product updated successfully!",
            product: updatedProduct
        });

    } catch (error) {
        console.log("Product update error:", error.message);

        res.status(500).json({
            message: "Error updating product."
        });
    }
});


// DELETE PRODUCT
app.delete("/api/products/:id", verifyAdminToken, async (req, res) => {
    try {
        const deletedProduct = await Product.findByIdAndDelete(
            req.params.id
        );

        if (!deletedProduct) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        res.json({
            message: "Product deleted successfully!"
        });

    } catch (error) {
        console.log("Product deletion error:", error.message);

        res.status(500).json({
            message: "Error deleting product."
        });
    }
});


// GET all orders for admin dashboard
app.get("/api/orders", verifyAdminToken, async (req, res) => {    try {
        const orders = await Order.find()
            .select("_id items totalAmount status createdAt")
            .sort({ createdAt: -1 });

        res.json(orders);

    } catch (error) {
        console.log("Order fetching error:", error.message);

        res.status(500).json({
            message: "Unable to fetch orders."
        });
    }
});


// UPDATE ORDER STATUS
app.patch("/api/orders/:id/status", verifyAdminToken, async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status."
            });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        ).select("_id items totalAmount status createdAt");

        if (!updatedOrder) {
            return res.status(404).json({
                message: "Order not found."
            });
        }

        res.json({
            message: "Order status updated successfully!",
            order: updatedOrder
        });

    } catch (error) {
        console.log("Order status update error:", error.message);

        res.status(500).json({
            message: "Unable to update order status."
        });
    }
});


// Connect MongoDB and start server
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully!");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.log("MongoDB connection error:", error);
    });
