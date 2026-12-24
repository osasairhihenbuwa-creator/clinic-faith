
"use strict";

// FAITH CLINIC ADMINISTRATOR AUTHENTICATION
// Supabase + Cloudflare Worker + D1

const SUPABASE_URL =
  "https://tespnsktrxjfyteqhios.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Pq0HV8UoyaWUfF1cTe2HMg_lFpY91Oz";

document.addEventListener("DOMContentLoaded", () => {

  const form = document.getElementById("authForm");
  const status = document.getElementById("status");

  if (!form || !status) return;

  if (!window.supabase) {

    status.textContent =
      "Authentication service could not load.";

    return;
  }

  const client = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  form.addEventListener("submit", async (event) => {

    event.preventDefault();

    const button = form.querySelector(
      'button[type="submit"]'
    );

    if (button) button.disabled = true;

    status.textContent =
      "Verifying administrator access...";

    sessionStorage.removeItem("fc_admin_token");

    let signedIn = false;

    try {

      const email = form.email.value.trim();
      const password = form.password.value;

      if (!email || !password) {
        throw new Error(
          "Please enter your email and password."
        );
      }

      // SUPABASE AUTHENTICATION

      const { data, error } =
        await client.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) {
        throw new Error(error.message);
      }

      signedIn = true;

      if (!data.session?.access_token) {
        throw new Error(
          "Authentication session could not be created."
        );
      }

      status.textContent =
        "Checking administrator privileges...";

      // SERVER-SIDE ADMINISTRATOR VERIFICATION

      const response = await fetch(
        "/api/admin/resources",
        {
          method: "GET",
          headers: {
            "Authorization":
              "Bearer " + data.session.access_token
          },
          cache: "no-store"
        }
      );

      if (response.status === 401) {

        throw new Error(
          "Administrator session could not be verified."
        );

      }

      if (response.status === 403) {

        throw new Error(
          "Administrator privileges required."
        );

      }

      if (!response.ok) {

        throw new Error(
          "Administrator verification failed. Error: " +
          response.status
        );

      }

      const result = await response.json();

      if (!Array.isArray(result.resources)) {

        throw new Error(
          "Invalid administrator verification response."
        );

      }

      // ADMINISTRATOR ACCESS CONFIRMED

      status.textContent =
        "Administrator login successful.";

      window.location.replace(
        "admin-dashboard.html"
      );

    } catch (error) {

      if (signedIn) {
        await client.auth.signOut();
      }

      status.textContent = error.message;

    } finally {

      if (button) button.disabled = false;

    }

  });

});
