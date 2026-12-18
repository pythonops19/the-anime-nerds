
const mongoose = require("mongoose");

// Product blueprint
const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    price: {
        type: Number,
        required: true
    },

    stock: {
        type: Number,
        required: true
    }
});

// Create Product model
const Product = mongoose.model("Product", productSchema);

module.exports = Product;
