
const API_URL = "https://the-anime-nerds.onrender.com/api/products";

const productGrid = document.getElementById("product-grid");
const cartCountDisplay = document.getElementById("cart-count");
const toast = document.getElementById("toast");
const filterButtons = document.querySelectorAll(".filter-button");

let products = [];
let cart = JSON.parse(localStorage.getItem("animeCart")) || [];

// Shopping cart elements
const cartToggle = document.getElementById("cart-toggle");
const cartPanel = document.getElementById("cart-panel");
const cartItems = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");
const closeCart = document.getElementById("close-cart");

// Load products from backend
async function loadProducts() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Could not load products");
    }

    products = await response.json();
    displayProducts(products);

  } catch (error) {
    console.error("Error loading products:", error);
    productGrid.textContent = "Unable to load products. Check your backend.";
  }
}

// Display products with anime-inspired artwork
function displayProducts(productList) {
  productGrid.innerHTML = "";

  productList.forEach((product, index) => {
    const category = product.category.toLowerCase();
    const isFigure = category === "figures";

    const artClass = isFigure
      ? "figure-art " + (index % 2 === 0 ? "art-one" : "art-two")
      : "hoodie-art " + (index % 2 === 0 ? "art-three" : "art-four");

    const symbol = isFigure
      ? (index % 2 === 0 ? "王" : "術")
      : (index % 2 === 0 ? "悟" : "雲");

    const card = document.createElement("article");
    card.className = "product-card";
    card.dataset.category = category;

    const artwork = document.createElement("div");
    artwork.className = `product-art ${artClass}`;

    const symbolElement = document.createElement("span");
    symbolElement.className = isFigure ? "art-symbol" : "hoodie-shape";
    symbolElement.textContent = symbol;

    const label = document.createElement("span");
    label.className = "art-label";
    label.textContent = isFigure
      ? "COLLECTOR'S FIGURE"
      : "EVERYDAY COMFORT";

    artwork.append(symbolElement, label);

    if (isFigure) {
      const silhouette = document.createElement("span");
      silhouette.className = "figure-silhouette";
      silhouette.textContent = "✦";
      artwork.appendChild(silhouette);
    }

    const info = document.createElement("div");
    info.className = "product-info";

    const details = document.createElement("div");

    const type = document.createElement("p");
    type.className = "product-type";
    type.textContent = category.toUpperCase();

    const name = document.createElement("h3");
    name.textContent = product.name;

    details.append(type, name);

    const price = document.createElement("p");
    price.className = "price";
    price.textContent = `₹${product.price.toLocaleString("en-IN")}`;

    info.append(details, price);

    const addButton = document.createElement("button");
addButton.className = "add-button";
addButton.dataset.productId = product._id;

if (product.stock === 0) {
    addButton.textContent = "Out of Stock";
    addButton.disabled = true;
} else {
    addButton.innerHTML = 'Add to bag <span>＋</span>';
}

    card.append(artwork, info, addButton);
    productGrid.appendChild(card);
  });
}

// Product category filters
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach(item => item.classList.remove("active"));
    button.classList.add("active");

    const selectedCategory = button.dataset.filter;

    const filteredProducts = selectedCategory === "all"
      ? products
      : products.filter(
          product => product.category.toLowerCase() === selectedCategory
        );

    displayProducts(filteredProducts);
  });
})


// Add products to shopping cart
productGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".add-button");

  if (!button) return;

  const productId = button.dataset.productId;
  const selectedProduct = products.find(
    product => product._id === productId
  );

  if (!selectedProduct) return;

  const existingItem = cart.find(
    item => item._id === productId
  );

  if (existingItem) {
    existingItem.quantity++;
  } else {
    cart.push({
      ...selectedProduct,
      quantity: 1
    });
  }

  renderCart();

  toast.textContent = `${selectedProduct.name} added to your bag!`;
  toast.classList.add("show");

  window.clearTimeout(toast.hideTimer);

  toast.hideTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 1800);
});

// Display shopping cart

function renderCart() {
  cartItems.innerHTML = "";

  const totalQuantity = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  cartCountDisplay.textContent = totalQuantity;

  if (cart.length === 0) {
    cartItems.textContent = "Your bag is currently empty.";
  }

  cart.forEach(item => {
    const itemElement = document.createElement("div");
    itemElement.className = "cart-item";

    const name = document.createElement("h3");
    name.textContent = item.name;

    const price = document.createElement("p");
    price.textContent =
      `₹${item.price.toLocaleString("en-IN")} each`;

    const quantityControls = document.createElement("div");
    quantityControls.className = "quantity-controls";

    const decreaseButton = document.createElement("button");
    decreaseButton.textContent = "−";
    decreaseButton.dataset.decreaseId = item._id;

    const quantity = document.createElement("span");
    quantity.textContent = item.quantity;

    const increaseButton = document.createElement("button");
    increaseButton.textContent = "+";
    increaseButton.dataset.increaseId = item._id;

    quantityControls.append(
      decreaseButton,
      quantity,
      increaseButton
    );

    const subtotal = document.createElement("p");
    subtotal.textContent =
      `Subtotal: ₹${(item.price * item.quantity).toLocaleString("en-IN")}`;

    const removeButton = document.createElement("button");
    removeButton.textContent = "Remove";
    removeButton.dataset.removeId = item._id;

    itemElement.append(
      name,
      price,
      quantityControls,
      subtotal,
      removeButton
    );

    cartItems.appendChild(itemElement);
  });

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  cartTotal.textContent = `₹${total.toLocaleString("en-IN")}`;
  localStorage.setItem("animeCart", JSON.stringify(cart));
}

// Handle quantity and remove buttons
cartItems.addEventListener("click", (event) => {
  const increaseButton = event.target.closest("[data-increase-id]");
  const decreaseButton = event.target.closest("[data-decrease-id]");
  const removeButton = event.target.closest("[data-remove-id]");

  if (increaseButton) {
    const item = cart.find(
      item => item._id === increaseButton.dataset.increaseId
    );

    if (item) item.quantity++;
  }

  if (decreaseButton) {
    const item = cart.find(
      item => item._id === decreaseButton.dataset.decreaseId
    );

    if (item) {
      item.quantity--;

      if (item.quantity <= 0) {
        cart = cart.filter(
          cartItem => cartItem._id !== item._id
        );
      }
    }
  }

  if (removeButton) {
    cart = cart.filter(
      item => item._id !== removeButton.dataset.removeId
    );
  }

  renderCart();
});


// Open and close shopping cart
cartToggle.addEventListener("click", () => {
  cartPanel.hidden = !cartPanel.hidden;
  cartToggle.setAttribute(
    "aria-expanded",
    String(!cartPanel.hidden)
  );
});

closeCart.addEventListener("click", () => {
  cartPanel.hidden = true;
  cartToggle.setAttribute("aria-expanded", "false");
});


// Copyright year
document.getElementById("year").textContent = new Date().getFullYear();

// Start
// Go to checkout page
const checkoutButton = document.getElementById("checkout-button");

if (checkoutButton) {
    checkoutButton.addEventListener("click", () => {
        if (cart.length === 0) {
            alert("Your shopping bag is empty!");
            return;
        }

        window.location.href = "checkout.html";
    });
}
loadProducts();


setInterval(() => {
    loadProducts();
}, 30000);