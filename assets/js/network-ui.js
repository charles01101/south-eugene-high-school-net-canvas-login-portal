(() => {
  function showLoading(container, message = "Loading…") {
    const state = document.createElement("div");
    state.className = "network-state loading-state";
    state.setAttribute("role", "status");
    const spinner = document.createElement("span");
    spinner.className = "loading-spinner";
    spinner.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = message;
    state.append(spinner, text);
    container.replaceChildren(state);
  }

  function showError(container, error, retry = () => location.reload()) {
    const message = error instanceof Error ? error.message : String(error || "The request could not be completed.");
    window.PlaygroundDiagnostics?.record("Network request failed", message);
    const state = document.createElement("section");
    state.className = "network-state network-error-card";
    state.setAttribute("role", "alert");
    const title = document.createElement("h2");
    title.textContent = "Sorry, a network error occurred.";
    const description = document.createElement("p");
    description.textContent = "The game catalog could not be loaded. Check your connection, then try again.";
    const detail = document.createElement("small");
    detail.textContent = message;
    const actions = document.createElement("div");
    actions.className = "network-actions";
    const retryButton = document.createElement("button");
    retryButton.type = "button";
    retryButton.className = "action-button primary";
    retryButton.textContent = "Try again";
    retryButton.addEventListener("click", retry);
    const errorPage = document.createElement("a");
    errorPage.className = "action-button";
    const page = location.pathname.split("/").pop() || "index.html";
    const destination = page === "play.html"
      ? `play.html?id=${new URLSearchParams(location.search).get("id") || "0"}`
      : page;
    errorPage.href = `network-error.html?from=${encodeURIComponent(destination)}`;
    errorPage.textContent = "Network help";
    actions.append(retryButton, errorPage);
    state.append(title, description, detail, actions);
    container.replaceChildren(state);
  }

  async function fetchWithTimeout(resource, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(resource, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
  }

  window.PlaygroundNetworkUI = Object.freeze({ showLoading, showError, fetch: fetchWithTimeout });
})();
