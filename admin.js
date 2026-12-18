
// Backend API address
const API_URL = "https://the-anime-nerds.onrender.com";
const adminToken = sessionStorage.getItem("adminToken");

if (!adminToken) {
    window.location.replace("admin-login.html");
}

async function verifyAdminSession() {
    try {
        const response = await fetch(`${API_URL}/api/admin/verify`, {
            headers: {
                "Authorization": `Bearer ${adminToken}`
            }
        });

        if (!response.ok) {
            sessionStorage.removeItem("adminToken");
            window.location.replace("admin-login.html");
            return false;
        }

        return true;

    } catch (error) {
        console.error("Session verification error:", error);
        alert("Unable to verify your admin session. Please try again.");
        return false;
    }
}

// Dashboard elements
const totalProducts = document.getElementById("total-products");
const totalOrders = document.getElementById("total-orders");

const productList = document.getElementById("admin-product-list");
const orderList = document.getElementById("admin-order-list");


async function loadAdminProducts() {
    try {
        const response = await fetch(`${API_URL}/api/products`);

        if (!response.ok) {
            throw new Error("Unable to load products.");
        }

        const products = await response.json();

        totalProducts.textContent = products.length;

        productList.innerHTML = "";

        products.forEach(product => {
            const productElement = document.createElement("div");
            productElement.className = "admin-item";

            const name = document.createElement("h3");
            name.textContent = product.name;

            const details = document.createElement("p");
           details.textContent =
    `Category: ${product.category} | Price: ₹${product.price} | Stock: ${product.stock}`;

if (product.stock === 0) {
    details.textContent += " | OUT OF STOCK";
    details.style.color = "red";
} else if (product.stock <= 5) {
    details.textContent += " | LOW STOCK";
    details.style.color = "orange";
}

            // EDIT BUTTON
            const editButton = document.createElement("button");
            editButton.textContent = "Edit";

            editButton.addEventListener("click", async () => {
                const newName = prompt("Enter product name:", product.name);

                if (newName === null) return;

                const newCategory = prompt("Enter category:", product.category);

                if (newCategory === null) return;

                const newPrice = prompt("Enter price:", product.price);

                if (newPrice === null) return;

                const newStock = prompt("Enter stock:", product.stock);

                if (newStock === null) return;

                const updatedPrice = Number(newPrice);
                const updatedStock = Number(newStock);

                if (
                    !newName.trim() ||
                    !newCategory.trim() ||
                    !Number.isFinite(updatedPrice) ||
                    updatedPrice < 1 ||
                    !Number.isInteger(updatedStock) ||
                    updatedStock < 0
                ) {
                    alert("Please enter valid product details.");
                    return;
                }

                try {
                    const updateResponse = await fetch(
                        `${API_URL}/api/products/${product._id}`,
                        {
                            method: "PUT",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${adminToken}`
                            },
                            body: JSON.stringify({
                                name: newName.trim(),
                                category: newCategory.trim(),
                                price: updatedPrice,
                                stock: updatedStock
                            })
                        }
                    );

                    const result = await updateResponse.json();

                    if (!updateResponse.ok) {
                        throw new Error(result.message);
                    }

                    alert("Product updated successfully!");

                    loadAdminProducts();

                } catch (error) {
                    alert(error.message);
                }
            });

            // DELETE BUTTON
            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {
                const confirmed = confirm(
                    `Are you sure you want to delete ${product.name}?`
                );

                if (!confirmed) return;

                try {
                    const deleteResponse = await fetch(
                        `${API_URL}/api/products/${product._id}`,
                        {
                            method: "DELETE",
                            headers: {
                                "Authorization": `Bearer ${adminToken}`
                            }
                        }
                    );

                    const result = await deleteResponse.json();

                    if (!deleteResponse.ok) {
                        throw new Error(result.message);
                    }

                    alert("Product deleted successfully!");

                    loadAdminProducts();

                } catch (error) {
                    alert(error.message);
                }
            });

            productElement.append(
                name,
                details,
                editButton,
                deleteButton
            );

            productList.appendChild(productElement);
        });

    } catch (error) {
        console.error("Product loading error:", error);
        productList.textContent = "Could not load products.";
    }
}


// Load orders


async function loadAdminOrders() {
    try {
        const response = await fetch(`${API_URL}/api/orders`, {
            headers: {
                "Authorization": `Bearer ${adminToken}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load orders.");
        }

        const orders = await response.json();

        totalOrders.textContent = orders.length;
        orderList.innerHTML = "";

        if (orders.length === 0) {
            orderList.textContent = "No orders have been placed yet.";
            return;
        }

        const allowedStatuses = [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled"
        ];

        orders.forEach(order => {
            const orderElement = document.createElement("div");
            orderElement.className = "admin-item";

            const heading = document.createElement("h3");
            heading.textContent = `Order ID: ${order._id}`;

            const products = document.createElement("p");
            products.textContent = "Items: " + order.items.map(
                item => `${item.name} × ${item.quantity}`
            ).join(", ");

            const amount = document.createElement("p");
            amount.textContent =
                `Total: ₹${order.totalAmount.toLocaleString("en-IN")}`;

            const status = document.createElement("p");
            status.textContent = `Current Status: ${order.status}`;

            // STATUS DROPDOWN
            const statusSelect = document.createElement("select");

            allowedStatuses.forEach(statusOption => {
                const option = document.createElement("option");
                option.value = statusOption;
                option.textContent = statusOption;

                if (statusOption === order.status) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);
            });

            // UPDATE STATUS BUTTON
            const updateButton = document.createElement("button");
            updateButton.textContent = "Update Status";

            updateButton.addEventListener("click", async () => {
                try {
                    const updateResponse = await fetch(
                        `${API_URL}/api/orders/${order._id}/status`,
                        {
                            method: "PATCH",
                            headers: {
                                "Content-Type": "application/json",
                                "Authorization": `Bearer ${adminToken}`
                            },
                            body: JSON.stringify({
                                status: statusSelect.value
                            })
                        }
                    );

                    const result = await updateResponse.json();

                    if (!updateResponse.ok) {
                        throw new Error(result.message);
                    }

                    alert("Order status updated successfully!");

                    loadAdminOrders();

                } catch (error) {
                    alert(error.message);
                }
            });

            orderElement.append(
                heading,
                products,
                amount,
                status,
                statusSelect,
                updateButton
            );

            orderList.appendChild(orderElement);
        });

    } catch (error) {
        console.error("Order loading error:", error);
        orderList.textContent = "Could not load orders.";
    }
}



// Start dashboard
async function startAdminDashboard() {
    const isVerified = await verifyAdminSession();

    if (isVerified) {
        loadAdminProducts();
        loadAdminOrders();
    }
}

if (adminToken) {
    startAdminDashboard();
}


const logoutButton = document.getElementById("admin-logout");

if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        sessionStorage.removeItem("adminToken");

        window.location.replace("admin-login.html");
    });
}


// ADD NEW PRODUCT

const addProductForm = document.getElementById("add-product-form");

if (addProductForm) {
    addProductForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const name = document.getElementById("product-name").value.trim();
        const category = document.getElementById("product-category").value.trim();
        const price = Number(document.getElementById("product-price").value);
        const stock = Number(document.getElementById("product-stock").value);

        try {
            const response = await fetch(`${API_URL}/api/products`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${adminToken}`
                },
                body: JSON.stringify({
                    name,
                    category,
                    price,
                    stock
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Unable to add product.");
            }

            alert("Product added successfully!");

            addProductForm.reset();

            loadAdminProducts();

        } catch (error) {
            console.error("Add product error:", error);
            alert(error.message);
        }
    });
}
