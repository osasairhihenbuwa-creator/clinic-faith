"use strict";

// FAITH CLINIC COMMUNITY MODERATION

const SUPABASE_URL =
  "https://tespnsktrxjfyteqhios.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Pq0HV8UoyaWUfF1cTe2HMg_lFpY91Oz";

const status = document.getElementById("status");
const root = document.getElementById("content");

let client;

function say(message) {
  status.textContent = message;
}

function el(tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// ADMINISTRATOR AUTHENTICATION

async function getAdminSession() {

  const { data, error } =
    await client.auth.getSession();

  if (error) throw error;

  const session = data.session;

  if (!session) {
    throw new Error(
      "Please sign in as an administrator."
    );
  }

  const { data: userData, error: userError } =
    await client.auth.getUser();

  if (userError) throw userError;

  if (userData.user?.app_metadata?.role !== "admin") {
    throw new Error(
      "Access denied. Administrator privileges required."
    );
  }

  return session;
}

// CLOUDFLARE API CONNECTION

async function api(path, options = {}) {

  const session = await getAdminSession();

  const headers = new Headers(options.headers || {});

  headers.set(
    "Authorization",
    "Bearer " + session.access_token
  );

  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    headers
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "Invalid server response. HTTP " + response.status
    );
  }

  if (!response.ok) {
    throw new Error(
      data.error || "Request failed. HTTP " + response.status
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

// DISPLAY POSTS AND COMMENTS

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
      createButton("Approve", type, item.id, "restore"),
      createButton("Reject", type, item.id, "hide")
    );

  } else if (item.status === "visible") {

    article.append(
      createButton("Hide", type, item.id, "hide")
    );

  } else {

    article.append(
      createButton("Restore", type, item.id, "restore")
    );

  }

  return article;
}

// LOAD MODERATION DASHBOARD

async function load() {

  try {

    say("Loading community moderation records...");

    const data = await api("/api/community/moderate");

    if (
      !Array.isArray(data.posts) ||
      !Array.isArray(data.comments)
    ) {
      throw new Error("Invalid moderation response.");
    }

    root.replaceChildren();

    const pendingPosts = data.posts.filter(
      item => item.status === "pending"
    );

    const pendingComments = data.comments.filter(
      item => item.status === "pending"
    );

    root.append(
      el(
        "p",
        "Pending discussions: " + pendingPosts.length
      ),
      el(
        "p",
        "Pending replies: " + pendingComments.length
      )
    );

    for (const [type, items] of [
      ["post", data.posts],
      ["comment", data.comments]
    ]) {

      root.append(
        el("h2", type === "post" ? "Discussions" : "Replies")
      );

      if (!items.length) {

        root.append(el("p", "No records available."));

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

// INITIALISE ADMINISTRATOR DASHBOARD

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

    await getAdminSession();

    await load();

  } catch (error) {

    root.replaceChildren();

    say(error.message);

    console.error("Administrator access error:", error);

  }
}

initialise();
