"use strict";

// FAITH CLINIC COMMUNITY MODERATION
// Cloudflare Worker and D1 Authentication

const status = document.getElementById("status");
const root = document.getElementById("content");

function say(message) {
  status.textContent = message;
}

function el(tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

async function api(path, options = {}) {

  const token = sessionStorage.getItem("fc_admin_token");

  if (!token) {
    throw new Error("Please sign in as an administrator.");
  }

  const headers = new Headers(options.headers || {});

  headers.set("Authorization", "Bearer " + token);

  const response = await fetch(path, {
    ...options,
    headers
  });

  if (response.status === 401) {
    sessionStorage.removeItem("fc_admin_token");
    throw new Error("Session expired. Please log in again.");
  }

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
      createButton("Approve", type, item.id, "approve"),
      createButton("Reject", type, item.id, "hide")
    );

  } else if (item.status === "visible") {

    article.append(
      createButton("Hide", type, item.id, "hide")
    );

  } else if (item.status === "hidden") {

    article.append(
      createButton("Restore", type, item.id, "restore")
    );

  }

  return article;
}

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

    const logout = el("button", "Administrator Logout");

    logout.className = "button";

    logout.onclick = () => {

      sessionStorage.removeItem("fc_admin_token");

      window.location.replace("admin.html");

    };

    root.append(logout);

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

async function initialise() {

  try {

    const data = await api("/api/me");

    if (data.member?.role !== "admin") {

      sessionStorage.removeItem("fc_admin_token");

      throw new Error(
        "Access denied. Administrator privileges required."
      );

    }

    await load();

  } catch (error) {

    root.replaceChildren();

    say(error.message);

  }

}

initialise();
