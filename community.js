"use strict";

// FAITH CLINIC COMMUNITY
// Supabase Authentication and Cloudflare D1

const SUPABASE_URL =
  "https://tespnsktrxjfyteqhios.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_Pq0HV8UoyaWUfF1cTe2HMg_lFpY91Oz";

const $ = id => document.getElementById(id);
 
let client; 
let filter = "";

const labels = {
  prayer: "Prayer Request",
  testimony: "Testimony",
  bible: "Bible Study",
  fellowship: "Fellowship"
};

// DISPLAY MESSAGES

function say(message) {

  if ($("notice")) {
    $("notice").textContent = message;
  }

}

// SUPABASE SESSION

async function getSession() {

  const { data, error } =
    await client.auth.getSession();

  if (error) throw error;

  if (!data.session) {

    throw new Error(
      "Please sign in to participate in the community."
    );

  }

  return data.session;

}

// AUTHENTICATED API REQUESTS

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

  if (!response.ok) {

    throw new Error(
      data.error ||
      "Request failed. HTTP " + response.status
    );

  }

  return data;

}

// CREATE HTML ELEMENTS

function node(tag, text, cls) {

  const element = document.createElement(tag);

  if (text !== undefined) {
    element.textContent = text;
  }

  if (cls) {
    element.className = cls;
  }

  return element;

}

// LOAD COMMUNITY DISCUSSIONS

async function load() {

  try {

    const path =
      "/api/community/posts" +
      (
        filter
          ? "?category=" + encodeURIComponent(filter)
          : ""
      );

    const data = await api(path);

    const posts = $("posts");

    posts.replaceChildren();

    if (!Array.isArray(data.posts)) {

      throw new Error(
        "Invalid community posts response."
      );

    }

    if (!data.posts.length) {

      posts.append(
        node("p", "No approved discussions yet.")
      );

      return;

    }

    for (const p of data.posts) {

      const article = node("article");

      article.append(

        node(
          "p",
          (labels[p.category] || p.category) +
          " · " +
          (p.author || "Member") +
          " · " +
          p.created_at,
          "muted"
        ),

        node("h3", p.title),

        node("p", p.body)

      );

      const button = node(
        "button",
        "Show replies (" + (p.replies ?? 0) + ")"
      );

      button.type = "button";

      const box = node("div");

      article.append(button, box);

      button.onclick = async () => {

        await loadReplies(p.id, box);

      };

      posts.append(article);

    }

  } catch (error) {

    say(error.message);

    console.error(
      "Community loading error:",
      error
    );

  }

}

// LOAD APPROVED REPLIES

async function loadReplies(postId, box) {

  box.replaceChildren();

  try {

    const data = await api(
      "/api/community/comments?post=" +
      encodeURIComponent(postId)
    );

    if (!Array.isArray(data.comments)) {

      throw new Error(
        "Invalid comments response."
      );

    }

    if (!data.comments.length) {

      box.append(
        node("p", "No approved replies yet.")
      );

    }

    for (const c of data.comments) {

      const comment = node("div");

      comment.append(

        node(
          "p",
          (c.author || "Member") +
          " · " +
          c.created_at,
          "muted"
        ),

        node("p", c.body)

      );

      box.append(comment);

    }

    const form = node("form");

    const input = node("textarea");

    input.maxLength = 1500;
    input.required = true;

    input.placeholder =
      "Write a respectful reply";

    const send = node(
      "button",
      "Submit reply",
      "button"
    );

    send.type = "submit";

    form.append(input, send);

    form.onsubmit = async event => {

      event.preventDefault();

      const body = input.value.trim();

      if (!body) {

        say("Please enter your reply.");

        return;

      }

      send.disabled = true;

      try {

        await api("/api/community/comments", {

          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            post: postId,
            body: body
          })

        });

        form.reset();

        say(
          "Your reply has been submitted " +
          "for administrator approval."
        );

      } catch (error) {

        say(error.message);

      } finally {

        send.disabled = false;

      }

    };

    box.append(form);

  } catch (error) {

    say(error.message);

  }

}

// COMMUNITY CATEGORY FILTERS

function setupFilters() {

  const filters = $("filters");

  if (!filters) return;

  filters.addEventListener("click", event => {

    const button =
      event.target.closest("button");

    if (!button) return;

    event.preventDefault();

    filter = button.dataset.category || "";

    load();

  });

}

// SUBMIT NEW DISCUSSION

function setupDiscussionForm() {

  const form = $("new-post");

  if (!form) return;

  form.onsubmit = async event => {

    event.preventDefault();

    const button = form.querySelector(
      'button[type="submit"]'
    );

    const category = $("category").value;

    const title = $("title").value.trim();

    const body = $("body").value.trim();

    if (!title || !body) {

      say("Please complete all required fields.");

      return;

    }

    if (!Object.hasOwn(labels, category)) {

      say("Please select a valid category.");

      return;

    }

    if (button) button.disabled = true;

    try {

      say("Submitting your discussion...");

      await api("/api/community/posts", {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({

          category: category,

          title: title,

          body: body

        })

      });

      form.reset();

      filter = "";

      await load();

      say(
        "Your discussion has been submitted " +
        "successfully and is awaiting " +
        "administrator approval."
      );

    } catch (error) {

      say(error.message);

    } finally {

      if (button) button.disabled = false;

    }

  };

}

// INITIALISE COMMUNITY AUTHENTICATION

async function initialise() {

  let authenticated = false;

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

    say("Checking your membership...");

    const { data, error } =
      await client.auth.getSession();

    if (error) throw error;

    if (!data.session) {

      $("member-area").classList.add("hidden");

      $("visitor-area").classList.remove("hidden");

      say(
        "Welcome! Register for free or sign in " +
        "to participate."
      );

      return;

    }

    authenticated = true;

    // Verify membership through the Worker.

    const result = await api("/api/me");

    if (!result.member) {

      throw new Error(
        "Member verification failed."
      );

    }

    $("member-area").classList.remove("hidden");

    $("visitor-area").classList.add("hidden");

    const name =
      result.member.name || "Member";

    say("Welcome, " + name + "!");

    setupFilters();

    setupDiscussionForm();

    await load();

  } catch (error) {

    $("member-area").classList.add("hidden");

    $("visitor-area").classList.remove("hidden");

    if (authenticated) {

      say(
        "Community access error: " +
        error.message
      );

    } else {

      say(error.message);

    }

    console.error(
      "Community authentication error:",
      error
    );

  }

}

// START COMMUNITY APPLICATION

document.addEventListener(
  "DOMContentLoaded",
  initialise
);
