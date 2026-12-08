(function () {
  const form = document.getElementById("login-form");
  const usernameEl = document.getElementById("username");
  const passwordEl = document.getElementById("password");
  const rememberEl = document.getElementById("remember");
  const errorEl = document.getElementById("login-error");
  const submitBtn = document.getElementById("login-submit");
  const togglePw = document.getElementById("toggle-pw");

  function afterLoginTarget() {
    return (
      window.StocksAeroAuth?.getPostLoginRedirect("dashboard.html") ||
      "dashboard.html"
    );
  }

  if (window.StocksAeroAuth?.isAuthenticated()) {
    window.location.replace(afterLoginTarget());
    return;
  }

  togglePw?.addEventListener("click", () => {
    const isPw = passwordEl.type === "password";
    passwordEl.type = isPw ? "text" : "password";
    togglePw.textContent = isPw ? "Hide" : "Show";
    togglePw.setAttribute("aria-pressed", String(isPw));
  });

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.add("visible");
  }

  function hideError() {
    errorEl.classList.remove("visible");
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideError();
    const user = usernameEl.value.trim();
    const pass = passwordEl.value;
    if (!user || !pass) {
      showError("Please enter both username and password.");
      return;
    }
    submitBtn.disabled = true;
    try {
      const ok = await window.StocksAeroAuth.verifyCredentials(user, pass);
      if (ok) {
        window.StocksAeroAuth.setSession(rememberEl.checked, user);
        window.location.replace(afterLoginTarget());
      } else {
        showError("Invalid username or password.");
      }
    } catch (err) {
      console.error(err);
      showError("Authentication failed. Ensure your browser supports Web Crypto.");
    } finally {
      submitBtn.disabled = false;
    }
  });
})();