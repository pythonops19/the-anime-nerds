
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const mongoose = require("mongoose");
const Product = require("./Product");

const products = [
    {
        name: "Anime Figure",
        category: "Figures",
        price: 1499,
        stock: 10
    },
    {
        name: "Anime Hoodie",
        category: "Apparel",
        price: 1999,
        stock: 5
    },
    {
        name: "Anime Poster",
        category: "Accessories",
        price: 499,
        stock: 20
    }
];

async function seedProducts() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("Connected to MongoDB!");

        for (const product of products) {
            await Product.findOneAndUpdate(
                { name: product.name },
                product,
                { upsert: true, new: true, runValidators: true }
            );
        }

        console.log("Products saved successfully!");

    } catch (error) {
        console.log("Error:", error.message);

    } finally {
        await mongoose.disconnect();
    }
}

seedProducts();
