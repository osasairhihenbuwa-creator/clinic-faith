"use strict";

// FAITH CLINIC ADMINISTRATOR AUTHENTICATION
// Cloudflare Worker and D1

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("authForm");
  const status = document.getElementById("status");

  if (!form) return;
 
  form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const button = form.querySelector(
      'button[type="submit"]'
    );

    if (button) button.disabled = true;

    status.textContent = "Verifying administrator access...";

    sessionStorage.removeItem("fc_admin_token");

    try {

      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: form.email.value.trim(),
          password: form.password.value
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Administrator login failed."
        );
      }

      if (!data.token || data.member?.role !== "admin") {
        throw new Error(
          "Administrator privileges required."
        );
      }

      sessionStorage.setItem(
        "fc_admin_token",
        data.token
      );

      status.textContent = "Administrator login successful.";

      window.location.replace("community-admin.html");

    } catch (error) {

      status.textContent = error.message;

    } finally {

      if (button) button.disabled = false;

    }

  });

});
