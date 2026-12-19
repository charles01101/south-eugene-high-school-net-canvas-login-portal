(() => {
  const list = document.getElementById("favoritesList");
  const count = document.getElementById("favoritesCount");

  function render(games) {
    const saved = new Set(PlaygroundStorage.getFavorites());
    const favorites = games.map((game, index) => ({ game, index }))
      .filter(({ game }) => saved.has(PlaygroundStorage.gameKey(game)));
    list.replaceChildren();
    count.textContent = `${favorites.length} saved ${favorites.length === 1 ? "game" : "games"}`;
    if (!favorites.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No favorites yet. Star a game in the library to save it here.";
      list.append(empty);
      return;
    }
    favorites.forEach(({ game, index }) => {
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
      meta.textContent = `${game.category} · ${game.type}`;
      details.append(title, meta);
      link.append(details);
      const remove = document.createElement("button");
      remove.className = "favorite-toggle active";
      remove.type = "button";
      remove.title = `Remove ${game.title} from favorites`;
      remove.setAttribute("aria-label", remove.title);
      remove.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
      remove.addEventListener("click", () => {
        PlaygroundStorage.toggleFavorite(game);
        render(games);
      });
      card.append(link, remove);
      list.append(card);
    });
  }

  PlaygroundNetworkUI.showLoading(list, "Loading favorites…");
  PlaygroundNetworkUI.fetch("games.json")
    .then(response => {
      if (!response.ok) throw new Error(`Could not load game catalog (${response.status}).`);
      return response.json();
    })
    .then(games => {
      if (!Array.isArray(games)) throw new Error("Game catalog must be an array.");
      render(games);
    })
    .catch(error => {
      count.textContent = "Favorites unavailable";
      PlaygroundNetworkUI.showError(list, error, () => {
        location.href = "loading.html?from=favorites.html";
      });
    });
})();
