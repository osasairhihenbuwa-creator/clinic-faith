
"use strict";

// FAITH CLINIC MEMBERSHIP AUTHENTICATION
// Cloudflare Workers and D1 Database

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

        const email = String(data.email || "").trim();
        const password = String(data.password || "");

        if (button) button.disabled = true;

        if (status) {
            status.textContent = "Please wait...";
        }

        try {

            if (!email || password.length < 8) {
                throw new Error(
                    "Enter a valid email and at least 8 password characters."
                );
            }

            let endpoint;

            if (action === "register") {

                endpoint = "/api/register";

            } else if (action === "login") {

                endpoint = "/api/login";

            } else {

                throw new Error(
                    "Invalid member authentication action."
                );

            }

            const fullName =
                data.full_name ||
                data.fullName ||
                data.name ||
                "";

            const payload = {
                ...data,
                email,
                password,
                name: fullName,
                full_name: fullName
            };

            const response = await fetch(endpoint, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },

                credentials: "same-origin",

                body: JSON.stringify(payload)

            });

            let result;

            try {

                result = await response.json();

            } catch {

                throw new Error(
                    "Invalid server response. HTTP " +
                    response.status
                );

            }

            if (
                !response.ok ||
                result.success === false ||
                result.ok === false
            ) {

                throw new Error(
                    result.message ||
                    result.error ||
                    "Authentication failed. HTTP " +
                    response.status
                );

            }

            // Verify that the session is active.

            const sessionResponse = await fetch("/api/me", {

                method: "GET",

                credentials: "same-origin",

                headers: {
                    "Accept": "application/json"
                },

                cache: "no-store"

            });

            if (!sessionResponse.ok) {

                if (action === "register") {

                    if (status) {
                        status.textContent =
                            "Registration successful. Please log in.";
                    }

                    window.location.replace("member-login.html");
                    return;

                }

                throw new Error(
                    "Login accepted, but session verification failed. HTTP " +
                    sessionResponse.status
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

            console.error(
                "Authentication error:",
                error
            );

        } finally {

            if (button) button.disabled = false;

        }

    });

});
