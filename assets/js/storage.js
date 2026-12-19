(() => {
  const keys = {
    favorites: "playground-favorites",
    recent: "playground-recent",
    statuses: "playground-online-status",
    profile: "playground-profile-name",
    settings: "playground-settings"
  };
  const defaultSettings = {
    masterVolume: 80, musicVolume: 70, sfxVolume: 80, voiceVolume: 80,
    subtitles: true, subtitleSize: "medium", subtitleBackground: true, visualCues: false,
    mouseSensitivity: 50, stickSensitivity: 50, invertY: false, reduceMotion: false,
    difficulty: "normal", autoAim: false, simplifiedQte: false, puzzleSkips: false,
    windowMode: "windowed", resolution: "auto", vSync: true, frameLimit: "60",
    quality: "high", shadowQuality: "high", textureQuality: "high", effectsQuality: "high",
    fov: 90, colorMode: "default", hudScale: 100,
    hideHud: false, sprintMode: "hold", aimMode: "hold", crouchMode: "toggle",
    idlePrompt: true, controllerLayout: "standard", mouseButtonLayout: "standard",
    historyEnabled: true, theme: "dark", accentColor: "mint", compactGrid: false,
    lightweightMode: false, showFps: false, scrollLock: true, muteOnLaunch: false,
    panicKey: "off", theaterMode: false,
    bindings: { mute: "m", theater: "t" }
  };
  const palette = [
    ["#00bfa9", "#176d78"], ["#7459df", "#314b9b"], ["#df754e", "#703e6a"],
    ["#347fbd", "#29477d"], ["#c55483", "#553d79"], ["#568b52", "#28677a"]
  ];
  const gameCovers = {
    "10-minutes-till-dawn": "https://raw.githubusercontent.com/bubbls/UGS-Assets/9cf433220236bb0471ab3a68ec8fe3e0a2799e36/10minutestilldawn/icon.png",
    "cl-adark-room": "https://raw.githubusercontent.com/doublespeakgames/adarkroom/e1c67e5f6fd3b06314c2e12e75994c56cfe63e2d/img/adr.png",
    "cl20smallmazes": "https://raw.githubusercontent.com/Stinkalistic/UGS/bc13cc7651ca3e238d734ba1e37964c3b8607071/MISC/20smallmazes/index.icon.png",
    "2048": "https://gabrielecirulli.github.io/2048/meta/og_image.png",
    "cl3dasheditor": "https://cdn.jsdelivr.net/gh/shayderrr/portsv2@main/3dasheditor/logo.png",
    "cladatewithdeath": "https://cdn.jsdelivr.net/gh/shayderrr/newports@77c469d583759817a3cdf97330fd1545f0a46f24/ADatewithDeath-2.4-web/web-presplash.jpg"
  };
  const generatedCovers = new Map();

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn(`Could not read saved ${key}.`, error);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn(`Could not save ${key}.`, error);
      return false;
    }
  }

  function gameKey(game) {
    return `${game.type}:${game.source}`;
  }

  function readList(key) {
    const value = read(key, []);
    return Array.isArray(value) ? value.filter(item => typeof item === "string") : [];
  }

  function iconText(title) {
    const words = String(title || "Game").match(/[A-Za-z0-9]+/g) || ["G"];
    return words.length > 1
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : words[0].slice(0, 2).toUpperCase();
  }

  function createIcon(game, className = "game-icon") {
    const icon = document.createElement("span");
    const index = [...gameKey(game)].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length;
    icon.className = className;
    icon.setAttribute("aria-hidden", "true");
    icon.style.setProperty("--icon-start", palette[index][0]);
    icon.style.setProperty("--icon-end", palette[index][1]);
    icon.textContent = iconText(game.title);
    return icon;
  }

  function getGeneratedCoverUrl(game) {
    const key = gameKey(game);
    if (generatedCovers.has(key)) return generatedCovers.get(key);
    const index = [...key].reduce((sum, character) => sum + character.charCodeAt(0), 0) % palette.length;
    const [start, end] = palette[index];
    const escapeXml = value => String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
    })[character]);
    const title = escapeXml(String(game.title || "Game").slice(0, 27));
    const category = escapeXml(String(game.category || "Game").slice(0, 22));
    const initials = escapeXml(iconText(game.title));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 320"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs><rect width="480" height="320" fill="url(#g)"/><circle cx="360" cy="94" r="118" fill="#fff" opacity=".09"/><circle cx="360" cy="94" r="78" fill="none" stroke="#fff" stroke-width="2" opacity=".2"/><path d="M0 250 170 100l115 110 75-62 120 98v74H0Z" fill="#07111d" opacity=".32"/><text x="34" y="188" fill="#fff" font-family="system-ui,sans-serif" font-size="96" font-weight="800" opacity=".88">${initials}</text><text x="36" y="260" fill="#fff" font-family="system-ui,sans-serif" font-size="22" font-weight="700">${title}</text><text x="38" y="290" fill="#fff" font-family="system-ui,sans-serif" font-size="12" letter-spacing="2" opacity=".75">${category}</text></svg>`;
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    generatedCovers.set(key, url);
    return url;
  }

  function getCoverUrl(game) {
    const cover = Object.hasOwn(gameCovers, game.source) ? gameCovers[game.source] : null;
    return cover || (game.thumb && !game.thumb.endsWith("/game-cover.svg") ? game.thumb : getGeneratedCoverUrl(game));
  }

  function createCoverImage(game, className = "game-thumb") {
    const image = document.createElement("img");
    const fallback = getGeneratedCoverUrl(game);
    image.className = className;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.src = getCoverUrl(game);
    image.onerror = () => {
      if (image.dataset.fallbackApplied) {
        image.hidden = true;
        return;
      }
      image.dataset.fallbackApplied = "true";
      image.src = fallback;
    };
    return image;
  }

  window.PlaygroundStorage = Object.freeze({
    gameKey,
    iconText,
    createIcon,
    getCoverUrl,
    createCoverImage,
    getFavorites: () => readList(keys.favorites),
    isFavorite: game => readList(keys.favorites).includes(gameKey(game)),
    toggleFavorite(game) {
      const favorites = readList(keys.favorites);
      const key = gameKey(game);
      const next = favorites.includes(key) ? favorites.filter(item => item !== key) : [...favorites, key];
      return write(keys.favorites, next);
    },
    getRecent: () => readList(keys.recent),
    clearRecent() {
      return write(keys.recent, []);
    },
    getRecentGames(games, limit = 5) {
      const byKey = new Map(games.map(game => [gameKey(game), game]));
      return readList(keys.recent).map(key => byKey.get(key)).filter(Boolean).slice(0, limit);
    },
    recordRecent(game) {
      if (!this.getSettings().historyEnabled) return false;
      const key = gameKey(game);
      return write(keys.recent, [key, ...readList(keys.recent).filter(item => item !== key)].slice(0, 30));
    },
    getOnlineStatus(game) {
      const statuses = read(keys.statuses, {});
      return statuses && typeof statuses === "object" ? statuses[gameKey(game)] || "unknown" : "unknown";
    },
    setOnlineStatus(game, status) {
      const statuses = read(keys.statuses, {});
      if (!statuses || typeof statuses !== "object" || Array.isArray(statuses)) return false;
      statuses[gameKey(game)] = status;
      return write(keys.statuses, statuses);
    },
    getProfileName() {
      try {
        return localStorage.getItem(keys.profile) || "Guest";
      } catch (error) {
        console.warn("Could not read the local profile name.", error);
        return "Guest";
      }
    },
    setProfileName(name) {
      try {
        localStorage.setItem(keys.profile, name);
        return true;
      } catch (error) {
        console.warn("Could not save the local profile name.", error);
        return false;
      }
    },
    getSettings() {
      const saved = read(keys.settings, {});
      return { ...defaultSettings, ...(saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {}) };
    },
    setSettings(settings) {
      return write(keys.settings, { ...defaultSettings, ...settings });
    },
    exportData() {
      return {
        version: 1,
        profileName: this.getProfileName(),
        favorites: this.getFavorites(),
        recent: this.getRecent(),
        settings: this.getSettings()
      };
    },
    importData(data) {
      if (!data || data.version !== 1 || !Array.isArray(data.favorites) ||
          !Array.isArray(data.recent) || typeof data.settings !== "object" || data.settings === null) {
        throw new Error("This save file is not a supported Playground backup.");
      }
      if (!data.favorites.every(item => typeof item === "string") ||
          !data.recent.every(item => typeof item === "string")) {
        throw new Error("The backup contains invalid saved game data.");
      }
      const saved = [
        this.setProfileName(typeof data.profileName === "string" ? data.profileName.slice(0, 32) : "Guest"),
        write(keys.favorites, data.favorites.slice(0, 500)),
        write(keys.recent, data.recent.slice(0, 30)),
        write(keys.settings, { ...defaultSettings, ...data.settings })
      ];
      if (saved.some(success => !success)) throw new Error("This browser could not save the complete backup.");
      return true;
    },
    clearSavedData() {
      try {
        Object.values(keys).forEach(key => localStorage.removeItem(key));
        return true;
      } catch (error) {
        console.warn("Could not clear saved Playground data.", error);
        return false;
      }
    }
  });
})();
