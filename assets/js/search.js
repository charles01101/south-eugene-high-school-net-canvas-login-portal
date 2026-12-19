(() => {
  const categories = ["All", "Favorites", "Recently played"];
  const input = document.getElementById("searchInput");
  const categorySelect = document.getElementById("categorySelect");
  const favoriteOnly = document.getElementById("favoriteOnly");
  const results = document.getElementById("searchResults");
  const resultCount = document.getElementById("searchCount");
  const colors = [["#00bfa9", "#176d78"], ["#7459df", "#314b9b"], ["#df754e", "#703e6a"], ["#347fbd", "#29477d"], ["#c55483", "#553d79"], ["#568b52", "#28677a"]];
  let games = [];
  let activeCategory = "All";

  function makeCard(game, index) {
    const card = document.createElement("article");
    card.className = "library-card";
    const link = document.createElement("a");
    link.className = "library-link";
    link.href = `play.html?id=${index}`;
    link.addEventListener("click", () => PlaygroundStorage.recordRecent(game));
    link.append(PlaygroundStorage.createCoverImage(game, "game-icon"));

    const details = document.createElement("span");
    const title = document.createElement("span");
    title.className = "library-title";
    title.textContent = game.title;
    const meta = document.createElement("span");
    meta.className = "library-meta";
    const type = document.createElement("span");
    type.className = "type-chip";
    type.textContent = game.type;
    const category = document.createElement("span");
    category.textContent = game.category;
    meta.append(type, category);
    if (game.type === "online") {
      const dot = document.createElement("span");
      dot.className = `status-dot ${PlaygroundStorage.getOnlineStatus(game)}`;
      dot.title = "Iframe response status; gameplay is not independently verified";
      meta.prepend(dot);
    }
    details.append(title, meta);
    link.append(details);

    const save = document.createElement("button");
    save.className = `favorite-toggle${PlaygroundStorage.isFavorite(game) ? " active" : ""}`;
    save.type = "button";
    save.setAttribute("aria-label", `${PlaygroundStorage.isFavorite(game) ? "Remove" : "Save"} ${game.title}`);
    save.title = save.getAttribute("aria-label");
    save.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
    save.addEventListener("click", () => {
      PlaygroundStorage.toggleFavorite(game);
      render();
    });
    card.append(link, save);
    return card;
  }

  function render() {
    const query = input.value.trim().toLowerCase();
    const favorites = new Set(PlaygroundStorage.getFavorites());
    const recent = PlaygroundStorage.getRecent();
    const filtered = games.map((game, index) => ({ game, index })).filter(({ game }) => {
      const key = PlaygroundStorage.gameKey(game);
      const genreMatch = activeCategory === "All" || activeCategory === "Favorites" || activeCategory === "Recently played" || game.category === activeCategory;
      const savedMatch = !favoriteOnly.checked && activeCategory !== "Favorites" || favorites.has(key);
      const favoritesMatch = activeCategory !== "Favorites" || favorites.has(key);
      const recentMatch = activeCategory !== "Recently played" || recent.includes(key);
      const queryMatch = `${game.title} ${game.category} ${game.type}`.toLowerCase().includes(query);
      return genreMatch && savedMatch && favoritesMatch && recentMatch && queryMatch;
    });

    results.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No matching games. Try another search or filter.";
      results.append(empty);
    } else {
      filtered.forEach(({ game, index }) => results.append(makeCard(game, index)));
    }
    resultCount.textContent = `${filtered.length} ${filtered.length === 1 ? "game" : "games"}`;
  }

  input.value = new URLSearchParams(location.search).get("q") || "";
  PlaygroundNetworkUI.showLoading(results, "Loading games…");
  PlaygroundNetworkUI.fetch("games.json")
    .then(response => {
      if (!response.ok) throw new Error(`Could not load game catalog (${response.status}).`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Game catalog must be an array.");
      games = data;
      [...new Set(games.map(game => game.category))].sort().forEach(category => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;
        categorySelect.append(option);
      });
      input.addEventListener("input", render);
      categorySelect.addEventListener("change", () => {
        activeCategory = categorySelect.value;
        render();
      });
      favoriteOnly.addEventListener("change", render);
      render();
      input.focus({ preventScroll: true });
    })
    .catch(error => {
      resultCount.textContent = "Catalog unavailable";
      PlaygroundNetworkUI.showError(results, error, () => {
        location.href = "loading.html?from=search.html";
      });
    });
})();
