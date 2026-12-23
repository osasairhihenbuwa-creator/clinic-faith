"use strict";

// FAITH CLINIC MEMBERSHIP AUTHENTICATION
// Supabase Authentication System

const SUPABASE_URL = 
  "https://tespnsktrxjfyteqhios.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Pq0HV8UoyaWUfF1cTe2HMg_lFpY91Oz"; 

document.addEventListener("DOMContentLoaded", () => { 

  const form = document.querySelector("#authForm");
  const status = document.querySelector("#status");

  if (!form) return; 
 
  if (!window.supabase) {
    if (status) { 
      status.textContent =
        "Authentication service could not load.";
    }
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

      if (action === "register") {

        const { data: result, error } =
          await client.auth.signUp({
            email: email,
            password: password,
            options: { 
              data: {
                full_name: data.full_name ||
                  data.fullName || data.name || ""
              },
              emailRedirectTo:
                window.location.origin + "/account.html"
            }
          });

        if (error) throw error;

        if (!result.session) {

          if (status) {
            status.textContent =
              "Please check your email to confirm your registration.";
          }

          form.reset();
          return;
        }

     } else if (
  action === "login" ||
  action === "admin-login"
) {

  const { data: result, error } =
    await client.auth.signInWithPassword({
      email: email,
      password: password
    });

  if (error) throw error;

  if (action === "admin-login") {

    const role = result.user?.app_metadata?.role;

    if (role !== "admin") {

      await client.auth.signOut();

      throw new Error(
        "Access denied. Administrator privileges required."
      );

    }

   window.location.replace("community-admin.html");
    return;

  }

      } else {

        throw new Error("Invalid authentication action.");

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
