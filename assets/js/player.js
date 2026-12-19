/* Game player lifecycle, iframe isolation, media controls, diagnostics, and recovery */
const tones = [
      ["#1c9a8b", "#174c5a"], ["#7154d7", "#252f70"], ["#b86a42", "#4b3058"],
      ["#2981a6", "#273d77"], ["#a54c77", "#49325f"], ["#588b49", "#245866"],
      ["#bd8b38", "#58416e"], ["#3e6dcc", "#293b68"], ["#8b4ea5", "#3c396e"],
      ["#338b88", "#324e7b"], ["#be654b", "#5d3b49"], ["#5d67c8", "#3b3d73"]
    ];
    const app = document.getElementById("app");
    let frame;
    let currentGame;
    let playerSettings = PlaygroundStorage.getSettings();
    let activeVolume = playerSettings.muteOnLaunch ? 0 : playerSettings.masterVolume;
    let lastNonZeroVolume = playerSettings.masterVolume || 80;
    let idleTimer;
    let mutedBeforeSwitch = null;
    let bossPreviousVolume = null;
    let savedTitle = document.title;

    function renderCrash(error) {
      const details = {
        message: error?.message || String(error),
        stack: error?.stack || "No stack trace available.",
        game: currentGame?.title || "Not loaded",
        gameId: new URLSearchParams(location.search).get("id"),
        time: new Date().toISOString(),
        browser: navigator.userAgent
      };
      PlaygroundDiagnostics.record("Player crash screen", details.message);
      const card = document.createElement("section");
      card.className = "crash-card";
      const title = document.createElement("h2");
      title.textContent = "Oops! This game ran into a snag.";
      const message = document.createElement("p");
      message.textContent = "The portal is still available. You can reload the game or copy the technical report.";
      const technical = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = "Technical details";
      const pre = document.createElement("pre");
      pre.textContent = JSON.stringify(details, null, 2);
      technical.append(summary, pre);
      const reload = document.createElement("button");
      reload.className = "control";
      reload.type = "button";
      reload.textContent = "Reload game";
      reload.addEventListener("click", () => location.reload());
      const report = document.createElement("button");
      report.className = "control";
      report.type = "button";
      report.textContent = "Copy report";
      report.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(JSON.stringify(details, null, 2));
          report.textContent = "Report copied";
        } catch {
          technical.open = true;
          report.textContent = "Copy unavailable — select details";
        }
      });
      card.append(title, message, technical, reload, report);
      app.replaceChildren(card);
      frame = null;
    }

    window.addEventListener("error", event => {
      if (event.target !== window) return;
      renderCrash(event.error || event.message);
    });
    window.addEventListener("unhandledrejection", event => renderCrash(event.reason));

    function setCompatibleMediaVolume(volume) {
      try {
        const doc = frame?.contentDocument;
        if (!doc) return false;
        doc.querySelectorAll("audio,video").forEach(media => {
          media.volume = Math.max(0, Math.min(1, volume / 100));
          media.muted = volume === 0;
        });
        return true;
      } catch {
        return false;
      }
    }

    function setMasterVolume(volume, persist = true) {
      activeVolume = Number(volume);
      if (activeVolume > 0) lastNonZeroVolume = activeVolume;
      if (persist) {
        playerSettings.masterVolume = activeVolume;
        PlaygroundStorage.setSettings(playerSettings);
      }
      document.getElementById("masterVolume").value = String(volume);
      document.getElementById("masterVolumeValue").value = `${volume}%`;
      document.getElementById("muteButton").textContent = Number(volume) === 0 ? "Unmute" : "Mute";
      document.getElementById("muteButton").setAttribute("aria-pressed", String(Number(volume) === 0));
      document.getElementById("muteButton").setAttribute("aria-label", Number(volume) === 0 ? "Unmute compatible game audio" : "Mute compatible game audio");
      setCompatibleMediaVolume(activeVolume);
    }

    function resetIdleTimer() {
      clearTimeout(idleTimer);
      document.getElementById("idlePrompt").hidden = true;
      if (!playerSettings.idlePrompt) return;
      idleTimer = setTimeout(() => {
        document.getElementById("idlePrompt").hidden = false;
      }, 120000);
    }

    function createRecommendation(game, index) {
      const card = document.createElement("a");
      card.className = "recommend-card";
      card.href = `play.html?id=${index}`;
      const art = document.createElement("span");
      art.className = "recommend-thumb";
      const [toneA, toneB] = tones[index % tones.length];
      art.style.setProperty("--tone-a", toneA);
      art.style.setProperty("--tone-b", toneB);
      if (game.thumb) {
        const image = document.createElement("img");
        image.src = game.thumb;
        image.alt = "";
        image.loading = "lazy";
        art.append(image);
      } else {
        art.textContent = game.title.trim().charAt(0).toUpperCase();
      }
      const details = document.createElement("span");
      const title = document.createElement("span");
      title.className = "recommend-title";
      title.textContent = game.title;
      const type = document.createElement("span");
      type.className = "recommend-type";
      if (game.type === "online") {
        const state = PlaygroundStorage.getOnlineStatus(game);
        const dot = document.createElement("span");
        dot.className = `status-dot${state === "loaded" ? " loaded" : state === "blocked" ? " blocked" : ""}`;
        dot.title = state === "loaded" ? "Frame responded; gameplay is unverified" : state === "blocked" ? "Online game did not respond" : "Status not checked";
        type.append(dot, document.createTextNode(" "));
      }
      type.append(document.createTextNode(`${game.category} · ${game.type === "online" ? "Online" : "Local"}`));
      details.append(title, type);
      card.append(art, details);
      return card;
    }

    function getGameUrl(game) {
      if (game.type === "local") {
        if (!/^[a-z0-9-]+$/i.test(game.source)) throw new Error("Invalid local game source.");
        return `games/${encodeURIComponent(game.source)}/index.html`;
      }
      const url = new URL(game.source);
      if (url.protocol !== "https:") throw new Error("Online game sources must use HTTPS.");
      return url.href;
    }

    function render(game, games, index) {
      currentGame = game;
      PlaygroundStorage.recordRecent(game);
      let usingFallback = false;
      let statusTimer;
      document.title = `${game.title} — Playground`;
      document.getElementById("barTitle").textContent = game.title;
      frame = document.createElement("iframe");
      frame.id = "gameFrame";
      frame.title = game.title;
      frame.tabIndex = 0;
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-pointer-lock allow-forms");
      frame.allow = "fullscreen; gamepad";

      const shell = document.createElement("section");
      shell.className = "frame-shell";
      shell.append(frame);
      const details = document.createElement("div");
      details.className = "game-details";
      const description = document.createElement("div");
      const title = document.createElement("h1");
      title.textContent = game.title;
      const category = document.createElement("p");
      category.textContent = `${game.category} game`;
      description.append(title, category);
      const badge = document.createElement("span");
      badge.className = "type-tag";
      badge.textContent = game.type === "online" ? "Online" : "Local";
      const saveButton = document.createElement("button");
      saveButton.className = `control save-game${PlaygroundStorage.isFavorite(game) ? " active" : ""}`;
      saveButton.type = "button";
      const updateSaveButton = () => {
        const saved = PlaygroundStorage.isFavorite(game);
        saveButton.classList.toggle("active", saved);
        saveButton.title = saved ? "Remove from saved games" : "Save game";
        saveButton.setAttribute("aria-label", saveButton.title);
        saveButton.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><span>${saved ? "Saved" : "Save"}</span>`;
      };
      updateSaveButton();
      saveButton.addEventListener("click", () => {
        PlaygroundStorage.toggleFavorite(game);
        updateSaveButton();
      });
      const shareButton = document.createElement("button");
      shareButton.className = "control";
      shareButton.type = "button";
      shareButton.textContent = "Share game";
      shareButton.addEventListener("click", async () => {
        try {
          if (navigator.share) await navigator.share({ title: game.title, url: location.href });
          else {
            await navigator.clipboard.writeText(location.href);
            shareButton.textContent = "Link copied";
          }
        } catch (error) {
          if (error.name !== "AbortError") {
            shareButton.textContent = "Copy link from address bar";
          }
        }
      });
      const meta = document.createElement("div");
      meta.className = "game-meta";
      meta.append(badge, saveButton, shareButton);
      let statusText;
      let fallbackButton;
      let sourceLink;
      function recordOnlineStatus(state, text) {
        const dot = document.createElement("span");
        dot.className = `status-dot${state === "loaded" ? " loaded" : state === "blocked" ? " blocked" : ""}`;
        const label = document.createElement("span");
        label.textContent = text;
        if (statusText) statusText.replaceChildren(dot, label);
        else {
          statusText = document.createElement("span");
          statusText.className = "online-status";
          statusText.setAttribute("role", "status");
          statusText.append(dot, label);
          meta.prepend(statusText);
        }
        statusText.className = `online-status ${state}`;
        PlaygroundStorage.setOnlineStatus(game, state);
      }
      function useLocalFallback() {
        if (!game.fallback || usingFallback) return;
        usingFallback = true;
        clearTimeout(statusTimer);
        recordOnlineStatus("blocked", "Online embed unavailable · local alternative loaded");
        frame.src = getGameUrl({ type: "local", source: game.fallback });
        fallbackButton.hidden = true;
      }
      if (game.type === "online") {
        recordOnlineStatus("unknown", "Checking online game…");
        fallbackButton = document.createElement("button");
        fallbackButton.className = "control fallback-button";
        fallbackButton.type = "button";
        fallbackButton.textContent = "Play local alternative";
        fallbackButton.hidden = !game.fallback;
        fallbackButton.addEventListener("click", useLocalFallback);
        meta.append(fallbackButton);

        sourceLink = document.createElement("a");
        sourceLink.className = "control";
        sourceLink.href = getGameUrl(game);
        sourceLink.target = "_blank";
        sourceLink.rel = "noopener noreferrer";
        sourceLink.textContent = "Open game site";
        meta.append(sourceLink);
        if (game.repository) {
          const repositoryLink = document.createElement("a");
          repositoryLink.className = "control";
          repositoryLink.href = game.repository;
          repositoryLink.target = "_blank";
          repositoryLink.rel = "noopener noreferrer";
          repositoryLink.textContent = "GitHub source";
          meta.append(repositoryLink);
        }
      }
      details.append(description, meta);

      frame.addEventListener("load", () => {
        setCompatibleMediaVolume(activeVolume);
        try {
          frame.contentDocument.querySelectorAll("canvas").forEach(canvas => {
            canvas.addEventListener("webglcontextlost", event => {
              event.preventDefault();
              renderCrash(new Error("The game's WebGL context was lost. Reload the game to restore it."));
            }, { once: true });
          });
        } catch {
          // Cross-origin game documents do not expose their canvas to the portal.
        }
        if (game.type !== "online") return;
        clearTimeout(statusTimer);
        if (usingFallback) return;
        recordOnlineStatus("loaded", "Frame loaded · gameplay unverified");
      });
      frame.addEventListener("error", () => {
        if (game.type !== "online") return;
        recordOnlineStatus("blocked", "Online game failed to load");
        useLocalFallback();
      });
      const playerColumn = document.createElement("section");
      playerColumn.className = "player-column";
      playerColumn.append(shell, details);

      const recommendationSection = document.createElement("aside");
      recommendationSection.className = "recommendations";
      const heading = document.createElement("h2");
      heading.textContent = "More to play";
      const list = document.createElement("div");
      list.className = "recommend-list";
      games.map((item, itemIndex) => ({ item, itemIndex }))
        .filter(entry => entry.itemIndex !== index)
        .slice(0, 10)
        .forEach(entry => list.append(createRecommendation(entry.item, entry.itemIndex)));
      recommendationSection.append(heading, list);

      const layout = document.createElement("div");
      layout.className = "play-layout";
      layout.append(playerColumn, recommendationSection);
      app.replaceChildren(layout);
      try {
        frame.src = getGameUrl(game);
      } catch (error) {
        app.innerHTML = "";
        const message = document.createElement("div");
        message.className = "not-found";
        message.textContent = error.message;
        app.append(message);
        return;
      }
      if (game.type === "online") {
        statusTimer = window.setTimeout(() => {
          if (usingFallback) return;
          recordOnlineStatus("blocked", "No response · may be blocked");
          if (game.fallback) useLocalFallback();
        }, 15000);
      }
    }

    document.getElementById("theaterButton").addEventListener("click", event => {
      document.body.classList.toggle("theater");
      playerSettings.theaterMode = document.body.classList.contains("theater");
      PlaygroundStorage.setSettings(playerSettings);
      event.currentTarget.setAttribute("aria-pressed", String(document.body.classList.contains("theater")));
    });
    document.getElementById("reloadButton").addEventListener("click", () => {
      if (!frame || !currentGame) return;
      frame.src = getGameUrl(currentGame);
    });
    document.getElementById("fullscreenButton").addEventListener("click", () => {
      const target = frame || document.documentElement;
      if (!document.fullscreenElement) target.requestFullscreen?.();
      else document.exitFullscreen?.();
    });
    document.getElementById("masterVolume").addEventListener("input", event => setMasterVolume(event.target.value));
    document.getElementById("muteButton").addEventListener("click", () => {
      setMasterVolume(activeVolume === 0 ? lastNonZeroVolume : 0, false);
    });
    document.getElementById("resumeButton").addEventListener("click", resetIdleTimer);
    ["pointerdown", "keydown", "touchstart"].forEach(type => document.addEventListener(type, resetIdleTimer, { passive: true }));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        savedTitle = document.title;
        document.title = "👀 Come back when you're ready — Playground";
        mutedBeforeSwitch = activeVolume;
        setCompatibleMediaVolume(0);
      } else {
        document.title = savedTitle;
        if (mutedBeforeSwitch !== null) setCompatibleMediaVolume(mutedBeforeSwitch);
        mutedBeforeSwitch = null;
        resetIdleTimer();
      }
    });
    document.addEventListener("keydown", event => {
      if (event.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT|BUTTON/.test(event.target.tagName)) return;
      const bindings = playerSettings.bindings || {};
      if (event.key.toLowerCase() === String(bindings.mute || "m").toLowerCase()) {
        setMasterVolume(activeVolume === 0 ? lastNonZeroVolume : 0, false);
      } else if (event.key.toLowerCase() === String(bindings.theater || "t").toLowerCase()) {
        document.getElementById("theaterButton").click();
      }
      if (playerSettings.panicKey !== "off" && event.key === playerSettings.panicKey) {
        event.preventDefault();
        setCompatibleMediaVolume(0);
        location.href = "index.html";
        return;
      }
      if (playerSettings.scrollLock && document.activeElement === frame &&
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
    });
    document.getElementById("masterVolume").value = String(activeVolume);
    document.getElementById("masterVolumeValue").value = `${activeVolume}%`;
    document.getElementById("muteButton").textContent = activeVolume === 0 ? "Unmute" : "Mute";
    document.getElementById("muteButton").setAttribute("aria-pressed", String(activeVolume === 0));
    document.getElementById("muteButton").setAttribute("aria-label", activeVolume === 0 ? "Unmute compatible game audio" : "Mute compatible game audio");
    document.getElementById("fpsOverlay").hidden = !playerSettings.showFps;
    document.body.classList.toggle("theater", playerSettings.theaterMode);
    document.getElementById("theaterButton").setAttribute("aria-pressed", String(playerSettings.theaterMode));
    const debugPanel = document.getElementById("playerDebug");
    const debugQuery = new URLSearchParams(location.search).get("debug") === "1";
    debugPanel.hidden = !debugQuery;
    let frameCount = 0;
    let fpsStart = performance.now();
    function updateFps(now) {
      frameCount += 1;
      if (now - fpsStart >= 500) {
        const fps = Math.round(frameCount * 1000 / (now - fpsStart));
        const memory = performance.memory ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : "n/a";
        const text = `Portal FPS: ${fps} · JS heap: ${memory}`;
        document.getElementById("fpsOverlay").textContent = text;
        document.getElementById("playerDebugMetrics").textContent = text;
        frameCount = 0;
        fpsStart = now;
      }
      requestAnimationFrame(updateFps);
    }
    if (playerSettings.showFps || debugQuery) requestAnimationFrame(updateFps);
    document.getElementById("debugReload").addEventListener("click", () => {
      if (frame && currentGame) frame.src = getGameUrl(currentGame);
    });
    document.getElementById("debugCrash").addEventListener("click", () => renderCrash(new Error("Debug test crash; no game code was executed.")));
    document.addEventListener("keydown", event => {
      if (event.shiftKey && event.key === "~") {
        debugPanel.hidden = !debugPanel.hidden;
        event.preventDefault();
      }
    });
    document.getElementById("theaterButton").addEventListener("keydown", event => {
      if (event.key === "Escape" && document.fullscreenElement) document.exitFullscreen?.();
    });
    document.addEventListener("portal:bosskey-open", () => {
      bossPreviousVolume = activeVolume;
      setCompatibleMediaVolume(0);
    });
    document.addEventListener("portal:bosskey-close", () => {
      if (bossPreviousVolume !== null) setCompatibleMediaVolume(bossPreviousVolume);
      bossPreviousVolume = null;
    });
    resetIdleTimer();

    const id = Number.parseInt(new URLSearchParams(location.search).get("id"), 10);
    PlaygroundNetworkUI.showLoading(app, "Loading game…");
    PlaygroundNetworkUI.fetch("games.json")
      .then(response => {
        if (!response.ok) throw new Error(`Could not load games.json (${response.status}).`);
        return response.json();
      })
      .then(games => {
        if (!Array.isArray(games) || !Number.isInteger(id) || id < 0 || !games[id]) {
          throw new Error("That game could not be found.");
        }
        render(games[id], games, id);
      })
      .catch(error => {
        if (error.message !== "That game could not be found.") {
          PlaygroundNetworkUI.showError(app, error, () => {
            location.href = `loading.html?from=${encodeURIComponent(`play.html?id=${id}`)}`;
          });
          return;
        }
        const message = document.createElement("div");
        message.className = "not-found";
        const text = document.createElement("p");
        text.textContent = error.message;
        const home = document.createElement("a");
        home.href = "index.html";
        home.textContent = "Back to the game library";
        message.append(text, home);
        app.replaceChildren(message);
      });
