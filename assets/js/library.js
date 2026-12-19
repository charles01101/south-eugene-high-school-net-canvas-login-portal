/* Library catalog rendering, search, filters, favorites, and daily pick */
const categories = [
      "All", "Favorites", "Recently played", "Action", "Adventure", "Business and Tycoon", "City-Building",
      "First-Person", "Platformers", "Puzzle", "Racing", "Real-Time Strategies",
      "Roguelikes", "Role-Playing", "Sandbox", "Shoot 'em up", "Sport",
      "Third-Person", "Tower Defense", "Turn-Based Strategies", "Multiplayer", "Arcade"
    ];
    const tones = [
      ["#1c9a8b", "#174c5a"], ["#7154d7", "#252f70"], ["#b86a42", "#4b3058"],
      ["#2981a6", "#273d77"], ["#a54c77", "#49325f"], ["#588b49", "#245866"],
      ["#bd8b38", "#58416e"], ["#3e6dcc", "#293b68"], ["#8b4ea5", "#3c396e"],
      ["#338b88", "#324e7b"], ["#be654b", "#5d3b49"], ["#5d67c8", "#3b3d73"]
    ];
    const grid = document.getElementById("gameGrid");
    const search = document.getElementById("search");
    const count = document.getElementById("gameCount");
    let games = [];
    let activeCategory = "All";

    function createCard(game, index) {
      const card = document.createElement("article");
      const size = ["normal", "wide", "featured"].includes(game.size) ? game.size : "normal";
      const [toneA, toneB] = tones[index % tones.length];
      card.className = `game-card ${size}`;
      card.style.setProperty("--tone-a", toneA);
      card.style.setProperty("--tone-b", toneB);

      const link = document.createElement("a");
      link.className = "game-link";
      link.href = `play.html?id=${index}`;
      link.setAttribute("aria-label", `Play ${game.title}`);
      link.addEventListener("click", () => PlaygroundStorage.recordRecent(game));

      const art = document.createElement("div");
      art.className = "game-art";
      if (game.thumb) {
        const image = document.createElement("img");
        image.className = "game-thumb";
        image.src = game.thumb;
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        art.append(image);
      }

      const stamp = document.createElement("span");
      stamp.className = "art-stamp";
      stamp.setAttribute("aria-hidden", "true");
      stamp.textContent = PlaygroundStorage.iconText(game.title);

      const shade = document.createElement("span");
      shade.className = "card-shade";
      const badge = document.createElement("span");
      badge.className = "game-badge";
      badge.textContent = game.type === "online" ? "Online" : "Local";
      if (game.type === "online") {
        const state = PlaygroundStorage.getOnlineStatus(game);
        const dot = document.createElement("span");
        dot.className = `status-dot${state === "loaded" ? " loaded" : state === "blocked" ? " blocked" : ""}`;
        dot.setAttribute("aria-label", state === "loaded" ? "Frame responded; playability is unverified" : state === "blocked" ? "Online game did not respond" : "Status not checked");
        badge.prepend(dot);
        badge.title = state === "loaded"
          ? "The frame responded; the browser cannot verify third-party gameplay."
          : state === "blocked" ? "The online game did not respond in the player."
          : "Status is checked when you open this online game.";
      }

      const info = document.createElement("div");
      info.className = "game-info";
      const text = document.createElement("div");
      const title = document.createElement("h2");
      title.className = "game-title";
      title.textContent = game.title;
      const category = document.createElement("span");
      category.className = "game-category";
      category.textContent = game.category;
      text.append(title, category);

      const arrow = document.createElement("span");
      arrow.className = "card-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

      info.append(text, arrow);
      link.append(art, stamp, shade, badge, info);
      const favorite = document.createElement("button");
      const isFavorite = PlaygroundStorage.isFavorite(game);
      favorite.className = `favorite-toggle${isFavorite ? " active" : ""}`;
      favorite.type = "button";
      favorite.title = isFavorite ? "Remove from saved games" : "Save game";
      favorite.setAttribute("aria-label", `${favorite.title}: ${game.title}`);
      favorite.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
      favorite.addEventListener("click", () => {
        PlaygroundStorage.toggleFavorite(game);
        render();
      });
      card.append(link, favorite);
      return card;
    }

    function filteredGames() {
      const query = search.value.trim().toLowerCase();
      const favorites = new Set(PlaygroundStorage.getFavorites());
      const recent = PlaygroundStorage.getRecent();
      return games.map((game, index) => ({ game, index })).filter(({ game }) => {
        const key = PlaygroundStorage.gameKey(game);
        const specialFilter = activeCategory === "Favorites" || activeCategory === "Recently played";
        const categoryMatch = activeCategory === "All" || specialFilter || game.category === activeCategory;
        const specialMatch = activeCategory === "Favorites" ? favorites.has(key)
          : activeCategory === "Recently played" ? recent.includes(key) : true;
        return categoryMatch && specialMatch &&
          `${game.title} ${game.category} ${game.type}`.toLowerCase().includes(query);
      });
    }

    function render() {
      const visible = filteredGames();
      grid.replaceChildren();
      if (!visible.length) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "No games match that search. Try another title or category.";
        grid.append(empty);
      } else {
        visible.forEach(({ game, index }) => grid.append(createCard(game, index)));
      }
      count.innerHTML = `<strong>${visible.length}</strong> ${visible.length === 1 ? "game" : "games"}`;
      renderContinuePlaying();
    }

    function renderContinuePlaying() {
      const container = document.getElementById("continuePlaying");
      const recent = PlaygroundStorage.getRecentGames(games, 5);
      container.replaceChildren();
      if (!PlaygroundStorage.getSettings().historyEnabled || !recent.length) return;
      const label = document.createElement("span");
      label.className = "continue-label";
      label.textContent = "Continue playing";
      container.append(label);
      recent.forEach(game => {
        const index = games.indexOf(game);
        const link = document.createElement("a");
        link.className = "continue-game";
        link.href = `play.html?id=${index}`;
        link.append(PlaygroundStorage.createIcon(game));
        link.append(document.createTextNode(game.title));
        container.append(link);
      });
    }

    function renderDailyGame() {
      if (!games.length) return;
      const dayNumber = Math.floor(Date.now() / 86400000);
      const dailyIndex = dayNumber % games.length;
      const game = games[dailyIndex];
      const link = document.getElementById("dailyGameLink");
      link.href = `play.html?id=${dailyIndex}`;
      link.addEventListener("click", () => PlaygroundStorage.recordRecent(game), { once: true });
      document.getElementById("dailyGameIcon").replaceChildren(PlaygroundStorage.createIcon(game));
      document.getElementById("dailyGameTitle").textContent = game.title;
      document.getElementById("dailyFeature").hidden = false;
      const updateCountdown = () => {
        const remaining = 86400000 - (Date.now() % 86400000);
        const hours = String(Math.floor(remaining / 3600000)).padStart(2, "0");
        const minutes = String(Math.floor(remaining / 60000) % 60).padStart(2, "0");
        const seconds = String(Math.floor(remaining / 1000) % 60).padStart(2, "0");
        document.getElementById("dailyCountdown").textContent = `New daily pick in ${hours}:${minutes}:${seconds}`;
      };
      updateCountdown();
      window.setInterval(updateCountdown, 1000);
    }

    function navigateToGame(index) {
      if (Number.isInteger(index) && games[index]) location.href = `play.html?id=${index}`;
    }

    function renderCategories() {
      const nav = document.getElementById("categories");
      categories.forEach(category => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `category${category === activeCategory ? " active" : ""}`;
        button.textContent = category;
        button.setAttribute("aria-pressed", String(category === activeCategory));
        button.addEventListener("click", () => {
          activeCategory = category;
          nav.querySelectorAll(".category").forEach(item => {
            const active = item.textContent === category;
            item.classList.toggle("active", active);
            item.setAttribute("aria-pressed", String(active));
          });
          render();
        });
        nav.append(button);
      });
    }

    document.getElementById("randomGame").addEventListener("click", () => {
      const candidates = filteredGames();
      if (candidates.length) navigateToGame(candidates[Math.floor(Math.random() * candidates.length)].index);
    });
    search.addEventListener("input", render);
    search.addEventListener("keydown", event => {
      if (event.key === "Enter") location.href = `search.html?q=${encodeURIComponent(search.value.trim())}`;
    });
    window.addEventListener("pageshow", () => {
      if (games.length) render();
    });

    PlaygroundNetworkUI.showLoading(grid, "Loading games…");
    PlaygroundNetworkUI.fetch("games.json")
      .then(response => {
        if (!response.ok) throw new Error(`Could not load games.json (${response.status}).`);
        return response.json();
      })
      .then(data => {
        if (!Array.isArray(data)) throw new Error("The game catalog must be a JSON array.");
        games = data.filter(game => game && typeof game.title === "string" &&
          ["local", "online"].includes(game.type) && typeof game.source === "string" &&
          typeof game.category === "string");
        renderCategories();
        render();
        renderDailyGame();
      })
      .catch(error => {
        PlaygroundNetworkUI.showError(grid, error, () => {
          location.href = "loading.html?from=index.html";
        });
      });
