
const loginForm = document.getElementById("admin-login-form");
const loginMessage = document.getElementById("login-message");
const loginButton = document.getElementById("login-button");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {
        const response = await fetch(
            "http://localhost:3001/api/admin/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ username, password })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Login failed.");
        }

        sessionStorage.setItem("adminToken", result.token);

        window.location.href = "admin.html";

    } catch (error) {
        loginMessage.textContent = error.message;
        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});
