"use strict";

// FAITH CLINIC COMMUNITY MODERATION
// Supabase Authentication and Cloudflare D1

const SUPABASE_URL =
  "https://tespnsktrxjfyteqhios.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Pq0HV8UoyaWUfF1cTe2HMg_lFpY91Oz";

const statusElement = document.getElementById("status");
const root = document.getElementById("content");

let client;

function say(message) {
  statusElement.textContent = message;
}

function el(tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// SUPABASE SESSION AUTHENTICATION

async function getSession() {

  const { data, error } =
    await client.auth.getSession();

  if (error) throw error;

  if (!data.session) {
    throw new Error(
      "Please sign in as an administrator."
    );
  }

  return data.session;
}

// SECURE API REQUESTS

async function api(path, options = {}) {

  const session = await getSession();

  const headers = new Headers(
    options.headers || {}
  );

  headers.set(
    "Authorization",
    "Bearer " + session.access_token
  );

  const response = await fetch(path, {
    ...options,
    headers,
    cache: "no-store"
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "Invalid server response. HTTP " +
      response.status
    );
  }

  if (response.status === 401) {
    throw new Error(
      "Authentication rejected. Please sign in again."
    );
  }

  if (response.status === 403) {
    throw new Error(
      "Access denied. Administrator privileges required."
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error ||
      "Request failed. HTTP " + response.status
    );
  }

  return data;
}

// MODERATION ACTIONS

async function moderate(type, id, action) {

  await api("/api/community/moderate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      type,
      id,
      action
    })
  });

}

function createButton(label, type, id, action) {

  const button = el("button", label);

  button.type = "button";
  button.className = "button";
  button.style.margin = "0.4rem";

  button.onclick = async () => {

    button.disabled = true;

    try {

      say("Processing moderation request...");

      await moderate(type, id, action);

      await load();

    } catch (error) {

      say(error.message);

    } finally {

      button.disabled = false;

    }

  };

  return button;
}

// DISPLAY DISCUSSIONS AND REPLIES

function renderItem(type, item) {

  const article = el("article");

  article.style.cssText =
    "border:1px solid #ccc;" +
    "padding:1rem;" +
    "margin:1rem 0;" +
    "border-radius:8px;";

  article.append(
    el("h3", item.title || "Member reply"),
    el("p", item.body || ""),
    el("p", "Author: " + (item.author || "Member")),
    el("p", "Status: " + item.status)
  );

  if (item.status === "pending") {

    article.append(
      createButton(
        "Approve", type, item.id, "approve"
      ),
      createButton(
        "Reject", type, item.id, "hide"
      )
    );

  } else if (item.status === "visible") {

    article.append(
      createButton(
        "Hide", type, item.id, "hide"
      )
    );

  } else if (item.status === "hidden") {

    article.append(
      createButton(
        "Restore", type, item.id, "restore"
      )
    );

  }

  return article;
}

// ADMINISTRATOR LOGOUT

async function logout() {

  try {

    const { error } =
      await client.auth.signOut({
        scope: "local"
      });

    if (error) throw error;

    sessionStorage.removeItem("fc_admin_token");

    window.location.replace("admin.html");

  } catch (error) {

    say(error.message);

  }

}

// LOAD MODERATION DASHBOARD

async function load() {

  try {

    say("Loading community moderation records...");

    const data =
      await api("/api/community/moderate");

    if (
      !Array.isArray(data.posts) ||
      !Array.isArray(data.comments)
    ) {
      throw new Error(
        "Invalid moderation response."
      );
    }

    root.replaceChildren();

    const logoutButton =
      el("button", "Administrator Logout");

    logoutButton.type = "button";
    logoutButton.className = "button";
    logoutButton.onclick = logout;

    root.append(logoutButton);

    root.append(
      el(
        "p",
        "Pending discussions: " +
        data.posts.filter(
          item => item.status === "pending"
        ).length
      ),
      el(
        "p",
        "Pending replies: " +
        data.comments.filter(
          item => item.status === "pending"
        ).length
      )
    );

    for (const [type, items] of [
      ["post", data.posts],
      ["comment", data.comments]
    ]) {

      root.append(
        el(
          "h2",
          type === "post"
            ? "Discussions"
            : "Replies"
        )
      );

      if (!items.length) {

        root.append(
          el("p", "No records available.")
        );

        continue;

      }

      const sorted = [...items].sort(
        (a, b) =>
          Number(b.status === "pending") -
          Number(a.status === "pending")
      );

      for (const item of sorted) {

        root.append(renderItem(type, item));

      }

    }

    say("Administrator moderation tools ready.");

  } catch (error) {

    root.replaceChildren();

    say(error.message);

    console.error("Moderation error:", error);

  }

}

// INITIALISE ADMINISTRATOR AUTHENTICATION

async function initialise() {

  try {

    if (!window.supabase) {
      throw new Error(
        "Supabase authentication service could not load."
      );
    }

    client = window.supabase.createClient(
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

    say("Verifying administrator access...");

    const session = await getSession();

    const { data, error } =
      await client.auth.getUser(
        session.access_token
      );

    if (error) throw error;

    if (
      !data.user ||
      data.user.app_metadata?.role !== "admin"
    ) {

      throw new Error(
        "Access denied. Administrator privileges required."
      );

    }

    const result = await api("/api/me");

    if (result.member?.role !== "admin") {

      throw new Error(
        "Server administrator verification failed."
      );

    }

    await load();

  } catch (error) {

    root.replaceChildren();

    say(error.message);

    console.error(
      "Administrator authentication error:",
      error
    );

  }

}

initialise();
