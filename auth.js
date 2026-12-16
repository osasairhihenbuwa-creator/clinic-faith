"use strict";

// FAITH CLINIC MEMBERSHIP AUTHENTICATION
// Cloudflare Worker + Supabase

document.addEventListener("DOMContentLoaded", () => { 
 
  const form = document.querySelector("#authForm");
  const status = document.querySelector("#status");

  if (!form) return;

  form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const button = form.querySelector(
      'button[type="submit"]'
    );

    const action = form.dataset.action;
    const data = Object.fromEntries(new FormData(form));

    if (button) button.disabled = true;

    if (status) {
      status.textContent = "Please wait...";
    }

    try {

      const response = await fetch("/api/" + action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        credentials: "same-origin",
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(
          result.error ||
          result.message ||
          "Authentication failed."
        );
      }

      if (status) {
        status.textContent =
          "Authentication successful.";
      }

      window.location.replace("account.html");

    } catch (error) {

      if (status) {
        status.textContent = error.message;
      }

      console.error("Authentication error:", error);

    } finally {

      if (button) button.disabled = false;

    }

  });

});
