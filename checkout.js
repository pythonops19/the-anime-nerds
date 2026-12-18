
// Get saved cart from browser storage
let cart = JSON.parse(localStorage.getItem("animeCart")) || [];

const checkoutItems = document.getElementById("checkout-items");
const checkoutTotal = document.getElementById("checkout-total");

// Clear previous content
checkoutItems.innerHTML = "";

if (cart.length === 0) {
    checkoutItems.textContent = "Your bag is empty.";
}

// Display each product
cart.forEach(item => {
    const itemElement = document.createElement("div");

    const productName = document.createElement("h3");
    productName.textContent = item.name;

    const productDetails = document.createElement("p");
    productDetails.textContent =
        `₹${item.price.toLocaleString("en-IN")} × ${item.quantity}`;

    const subtotal = document.createElement("p");
    subtotal.textContent =
        `Subtotal: ₹${(item.price * item.quantity).toLocaleString("en-IN")}`;

    itemElement.append(productName, productDetails, subtotal);

    checkoutItems.appendChild(itemElement);
});

// Calculate final total
const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
);

checkoutTotal.textContent = `₹${total.toLocaleString("en-IN")}`;


// Handle order submission
const checkoutForm = document.getElementById("checkout-form");

checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (cart.length === 0) {
        alert("Your shopping bag is empty!");
        return;
    }

    const customer = {
        name: document.getElementById("customer-name").value.trim(),
        email: document.getElementById("customer-email").value.trim(),
        phone: document.getElementById("customer-phone").value.trim(),
        address: document.getElementById("customer-address").value.trim(),
        city: document.getElementById("customer-city").value.trim(),
        pincode: document.getElementById("customer-pincode").value.trim()
    };

    const items = cart.map(item => ({
        productId: item._id,
        quantity: item.quantity
    }));

    const placeOrderButton = document.getElementById("place-order");

    try {
        placeOrderButton.disabled = true;
        placeOrderButton.textContent = "Placing Order...";

        const response = await fetch("https://the-anime-nerds.onrender.com/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ customer, items })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Order could not be placed.");
        }

        alert(
            `Order placed successfully!\nOrder ID: ${result.orderId}\nTotal: ₹${result.totalAmount}`
        );

        localStorage.removeItem("animeCart");
        cart = [];

        window.location.href = "index.html";

    } catch (error) {
        alert(error.message);
        placeOrderButton.disabled = false;
        placeOrderButton.textContent = "Place Order";
    }
});
