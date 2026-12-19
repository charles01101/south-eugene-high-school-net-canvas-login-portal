/* Catalog startup check and safe destination routing */
const destinations = ["index.html", "search.html", "settings.html", "favorites.html"];
    const requested = new URLSearchParams(location.search).get("from") || "index.html";
    const destination = destinations.includes(requested) || /^play\.html\?id=\d+$/.test(requested) ? requested : "index.html";
    const message = document.getElementById("bootMessage");
    const retry = document.getElementById("retryBoot");
    const spinner = document.querySelector(".loading-spinner");

    async function checkLibrary() {
      retry.hidden = true;
      spinner.hidden = false;
      message.textContent = "Checking the game library…";
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch("games.json", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error(`Game catalog request returned ${response.status}.`);
        const games = await response.json();
        if (!Array.isArray(games)) throw new Error("The game catalog format is invalid.");
        location.replace(destination);
      } catch (error) {
        window.PlaygroundDiagnostics.record("Startup network check", error.message);
        spinner.hidden = true;
        message.textContent = "Sorry, we couldn't reach the game library. Check your connection and try again.";
        retry.hidden = false;
      } finally {
        clearTimeout(timeout);
      }
    }

    retry.addEventListener("click", checkLibrary);
    checkLibrary();
