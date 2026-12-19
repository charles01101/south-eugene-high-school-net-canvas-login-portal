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

  window.PlaygroundStorage = Object.freeze({
    gameKey,
    iconText,
    createIcon,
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
