"use strict";

// FAITH CLINIC FIREBASE AUTHENTICATION

(async function () {

  const accountInfo = document.querySelector("#accountInfo");

  if (!accountInfo) return;

  accountInfo.textContent = "Checking your membership...";

  try {

    const { initializeApp } = await import(
      "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js"
    );

    const {
      getAuth,
      onAuthStateChanged,
      signOut
    } = await import(
      "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js"
    );

    const firebaseConfig = {
      apiKey: "AIzaSyBRd_Z5RJOZE9jFOXlE4OzRko1LqCqetWM",
      authDomain: "faith-clinic-65fa3.firebaseapp.com",
      projectId: "faith-clinic-65fa3",
      storageBucket: "faith-clinic-65fa3.firebasestorage.app",
      messagingSenderId: "543585468565",
      appId: "1:543585468565:web:dc257086faec9ee5789b9c"
    };

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);

    const adminInfo = document.querySelector("#adminInfo");
    const logoutButton = document.querySelector("#logout");

    if (adminInfo) {
      adminInfo.hidden = true;
    }

    // VERIFY MEMBER AUTHENTICATION

    onAuthStateChanged(auth, async (user) => {

      if (!user) {
        window.location.replace("member-login.html");
        return;
      }

      const name = user.displayName || "Member";
      const email = user.email || "";

      accountInfo.textContent =
        "Welcome to FAITH CLINIC, " +
        name + " (" + email + ").";

      // CHECK ADMINISTRATOR ROLE

      if (adminInfo) {
        adminInfo.hidden = true;

        try {
          const token = await user.getIdTokenResult();

          adminInfo.hidden = token.claims.admin !== true;

        } catch (error) {
          console.error("Role verification failed:", error);
        }
      }

    }, (error) => {

      accountInfo.textContent =
        "Unable to verify your membership. Please refresh.";

      console.error(error);

    });

    // MEMBER LOGOUT

    if (logoutButton) {

      logoutButton.addEventListener("click", async (event) => {

        event.preventDefault();

        try {

          await signOut(auth);

          window.location.replace("index.html");

        } catch (error) {

          accountInfo.textContent =
            "Logout failed. Please try again.";

          console.error(error);

        }

      });

    }

  } catch (error) {

    accountInfo.textContent =
      "Unable to connect to Firebase Authentication.";

    console.error(error);

  }

})();
// Firebase authentication deployment update
