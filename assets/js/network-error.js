/* Network error page retry and return navigation */
const pages = ["index.html", "search.html", "settings.html", "favorites.html"];
    const requested = new URLSearchParams(location.search).get("from") || "index.html";
    const destination = pages.includes(requested) || /^play\.html\?id=\d+$/.test(requested) ? requested : "index.html";
    const status = document.getElementById("connectionStatus");
    status.textContent = navigator.onLine
      ? "You're online, but the game library request failed. The host may be unavailable; try again in a moment."
      : "Your browser reports that it's offline. Reconnect and try again.";
    document.getElementById("retry").addEventListener("click", () => {
      location.href = `loading.html?from=${encodeURIComponent(destination)}`;
    });
