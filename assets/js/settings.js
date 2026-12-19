(() => {
  const profileInput = document.getElementById("profileName");
  const profileForm = document.getElementById("profileForm");
  const profileMessage = document.getElementById("profileMessage");
  const licenseSearch = document.getElementById("licenseSearch");
  const licenseList = document.getElementById("licenseList");
  const licenseCount = document.getElementById("licenseCount");
  const favoritesCount = document.getElementById("favoritesCount");
  const recentCount = document.getElementById("recentCount");
  const settingsMessage = document.getElementById("settingsMessage");
  const saveCode = document.getElementById("saveCode");
  const debugOutput = document.getElementById("debugOutput");
  const connectionCheckStatus = document.getElementById("connectionCheckStatus");
  let games = [];

  function measurePageFps(duration = 500) {
    return new Promise(resolve => {
      let frames = 0;
      const start = performance.now();
      function tick(now) {
        frames += 1;
        if (now - start >= duration) resolve(Math.round(frames * 1000 / (now - start)));
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  profileInput.value = PlaygroundStorage.getProfileName();
  let settings = PlaygroundStorage.getSettings();
  function applyPreferences() {
    window.applyPlaygroundPreferences();
    document.querySelectorAll("[data-setting]").forEach(input => {
      const key = input.dataset.setting;
      if (input.type === "checkbox") input.checked = Boolean(settings[key]);
      else input.value = input.tagName === "SELECT" && ["compactGrid"].includes(key)
        ? String(settings[key]) : settings[key];
      const output = input.parentElement.querySelector("output");
      if (output) output.value = `${input.value}${key === "fov" ? "°" : "%"}`;
    });
    document.getElementById("clearHistory").addEventListener("click", () => {
      if (!PlaygroundStorage.clearRecent()) {
        settingsMessage.textContent = "Could not clear recently played in this browser.";
        return;
      }
      updateSavedCounts();
      settingsMessage.textContent = "Recently played history cleared.";
    });
    document.querySelectorAll("[data-bind]").forEach(button => {
      button.textContent = settings.bindings?.[button.dataset.bind] || "—";
    });
    const saveKey = document.getElementById("saveKey");
    const saveValue = document.getElementById("saveValue");
    function refreshSaveKeys() {
      const selected = saveKey.value;
      saveKey.replaceChildren();
      let keys = [];
      try {
        keys = Object.keys(localStorage).filter(key => key.startsWith("playground-") && key !== "playground-debug-log").sort();
      } catch (error) {
        connectionCheckStatus.textContent = `Local storage unavailable: ${error.message}`;
      }
      keys.forEach(key => {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = key;
        saveKey.append(option);
      });
      if (keys.includes(selected)) saveKey.value = selected;
      loadSaveValue();
    }
    function loadSaveValue() {
      if (!saveKey.value) {
        saveValue.value = "";
        return;
      }
      try {
        saveValue.value = localStorage.getItem(saveKey.value) || "";
      } catch (error) {
        saveValue.value = `Unable to read this value: ${error.message}`;
      }
    }
    saveKey.addEventListener("change", loadSaveValue);
    document.getElementById("saveInspectorRefresh").addEventListener("click", refreshSaveKeys);
    document.getElementById("saveInspectorWrite").addEventListener("click", () => {
      if (!saveKey.value.startsWith("playground-")) return;
      try {
        JSON.parse(saveValue.value);
        localStorage.setItem(saveKey.value, saveValue.value);
        connectionCheckStatus.textContent = "Portal save value updated.";
        refreshSaveKeys();
      } catch (error) {
        connectionCheckStatus.textContent = `Save value must be valid JSON: ${error.message}`;
      }
    });
    document.getElementById("saveInspectorDelete").addEventListener("click", () => {
      if (!saveKey.value.startsWith("playground-")) return;
      try {
        localStorage.removeItem(saveKey.value);
        connectionCheckStatus.textContent = "Selected portal save key removed.";
        refreshSaveKeys();
      } catch (error) {
        connectionCheckStatus.textContent = `Could not remove save: ${error.message}`;
      }
    });
    refreshSaveKeys();
    document.getElementById("muteAll").setAttribute("aria-pressed", String(settings.masterVolume === 0));
    document.getElementById("muteAll").textContent = settings.masterVolume === 0 ? "Unmute portal" : "Mute portal";
  }

  function parseSettingValue(input) {
    if (input.type === "checkbox") return input.checked;
    if (input.type === "range") return Number(input.value);
    if (input.dataset.setting === "compactGrid") return input.value === "true";
    return input.value;
  }
  function saveSettings() {
    if (!PlaygroundStorage.setSettings(settings)) {
      settingsMessage.textContent = "Could not save settings in this browser.";
      return;
    }
    applyPreferences();
    settingsMessage.textContent = "Settings saved on this device.";
  }
  document.querySelectorAll("[data-setting]").forEach(input => {
    input.addEventListener("input", () => {
      settings[input.dataset.setting] = parseSettingValue(input);
      saveSettings();
    });
    input.addEventListener("change", () => {
      settings[input.dataset.setting] = parseSettingValue(input);
      saveSettings();
    });
  });
  applyPreferences();
  document.getElementById("resetSettings").addEventListener("click", () => {
    PlaygroundStorage.setSettings({});
    settings = PlaygroundStorage.getSettings();
    saveSettings();
  });
  document.getElementById("muteAll").addEventListener("click", () => {
    settings.masterVolume = settings.masterVolume === 0 ? 80 : 0;
    saveSettings();
  });
  document.querySelectorAll("[data-bind]").forEach(button => {
    button.addEventListener("click", () => {
      button.classList.add("listening");
      button.textContent = "Press a key";
      const capture = event => {
        event.preventDefault();
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        if (key === "Escape") {
          button.textContent = settings.bindings[button.dataset.bind];
        } else {
          settings.bindings = { ...settings.bindings, [button.dataset.bind]: key };
        }
        document.removeEventListener("keydown", capture);
        button.classList.remove("listening");
        saveSettings();
      };
      document.addEventListener("keydown", capture, { once: true });
    });
  });
  function exportSave() {
    saveCode.value = JSON.stringify(PlaygroundStorage.exportData());
    saveCode.focus();
    saveCode.select();
    settingsMessage.textContent = "Save code exported. Copy it somewhere safe or download a backup.";
    const blob = new Blob([saveCode.value], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "playground-save.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }
  async function importSave(text) {
    try {
      PlaygroundStorage.importData(JSON.parse(text));
      settings = PlaygroundStorage.getSettings();
      profileInput.value = PlaygroundStorage.getProfileName();
      updateSavedCounts();
      applyPreferences();
      settingsMessage.textContent = "Save imported on this device.";
    } catch (error) {
      settingsMessage.textContent = error.message || "Could not import that save.";
    }
  }
  document.getElementById("exportSave").addEventListener("click", exportSave);
  document.getElementById("importSaveCode").addEventListener("click", () => importSave(saveCode.value));
  document.getElementById("importSaveFile").addEventListener("change", async event => {
    const [file] = event.target.files;
    if (file) await importSave(await file.text());
    event.target.value = "";
  });
  function updateSavedCounts() {
    favoritesCount.textContent = PlaygroundStorage.getFavorites().length;
    recentCount.textContent = PlaygroundStorage.getRecent().length;
  }

  function makeLicenseCard(game) {
    const card = document.createElement("article");
    card.className = "license-card";
    card.append(PlaygroundStorage.createIcon(game, "game-icon"));
    const details = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = game.title;
    const license = document.createElement("p");
    license.textContent = game.license || "License not identified";
    const isVerified = game.license && !/unverified|not declared|not identified/i.test(game.license);
    const status = document.createElement("span");
    status.className = `license-status${isVerified ? " verified" : ""}`;
    status.textContent = isVerified ? "License listed" : "Check upstream terms";
    const source = game.licenseSource || game.repository;
    if (source) {
      const link = document.createElement("a");
      link.href = source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "License / source";
      details.append(title, license, status, document.createTextNode(" "), link);
    } else {
      details.append(title, license, status);
    }
    card.append(details);
    return card;
  }

  function renderLicenses() {
    const query = licenseSearch.value.trim().toLowerCase();
    const filtered = games.filter(game => `${game.title} ${game.license || ""} ${game.category}`.toLowerCase().includes(query));
    licenseList.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No games match this license search.";
      licenseList.append(empty);
    } else {
      filtered.forEach(game => licenseList.append(makeLicenseCard(game)));
    }
    licenseCount.textContent = `${filtered.length} of ${games.length} games`;
  }

  profileForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = profileInput.value.trim().slice(0, 32);
    if (!name) {
      profileMessage.textContent = "Enter a display name first.";
      return;
    }
    if (PlaygroundStorage.setProfileName(name)) {
      profileInput.value = name;
      profileMessage.textContent = `Saved locally as ${name}.`;
    } else {
      profileMessage.textContent = "This browser could not save the name.";
    }
  });
  document.getElementById("clearSavedData").addEventListener("click", () => {
    if (!window.confirm("Clear your saved name, favorites, history, and game status from this browser?")) return;
    if (PlaygroundStorage.clearSavedData()) {
      profileInput.value = "Guest";
      settings = PlaygroundStorage.getSettings();
      applyPreferences();
      profileMessage.textContent = "Local Playground data cleared.";
      updateSavedCounts();
    } else {
      profileMessage.textContent = "This browser could not clear saved data.";
    }
  });
  function renderDiagnostics() {
    const entries = PlaygroundDiagnostics.entries();
    debugOutput.textContent = entries.length ? JSON.stringify(entries, null, 2) : "No client-side errors recorded in this tab.";
  }
  document.getElementById("runConnectionCheck").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    connectionCheckStatus.textContent = "Checking game catalog…";
    try {
      const start = performance.now();
      const response = await PlaygroundNetworkUI.fetch(`games.json?debug=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`Catalog request returned ${response.status}.`);
      const catalog = await response.json();
      if (!Array.isArray(catalog)) throw new Error("Catalog response is not a JSON array.");
      const latency = Math.round(performance.now() - start);
      const fps = await measurePageFps();
      PlaygroundDiagnostics.record("Connection check", `Catalog reachable (${catalog.length} games).`);
      connectionCheckStatus.textContent = `Connection OK — catalog returned ${catalog.length} games.`;
      const memory = performance.memory ? `${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB JS heap` : "Memory unavailable";
      document.getElementById("performanceMetrics").textContent = `FPS: ${fps} · ${memory} · Catalog latency: ${latency} ms`;
    } catch (error) {
      PlaygroundDiagnostics.record("Connection check failed", error.message);
      connectionCheckStatus.textContent = `Connection failed: ${error.message}`;
    } finally {
      renderDiagnostics();
      button.disabled = false;
    }
  });
  document.getElementById("copyDebugLog").addEventListener("click", async () => {
    const text = JSON.stringify(PlaygroundDiagnostics.entries(), null, 2);
    try {
      await navigator.clipboard.writeText(text);
      connectionCheckStatus.textContent = "Diagnostics copied to clipboard.";
    } catch {
      debugOutput.textContent = text || "No diagnostics to copy.";
      connectionCheckStatus.textContent = "Clipboard unavailable; diagnostics are shown below for manual copying.";
    }
  });
  document.getElementById("clearDebugLog").addEventListener("click", () => {
    connectionCheckStatus.textContent = PlaygroundDiagnostics.clear()
      ? "Diagnostics cleared for this tab."
      : "Could not clear diagnostics.";
    renderDiagnostics();
  });
  document.getElementById("captureConsole").addEventListener("click", event => {
    const enabled = event.currentTarget.getAttribute("aria-pressed") !== "true";
    event.currentTarget.setAttribute("aria-pressed", String(enabled));
    event.currentTarget.textContent = enabled ? "Stop console capture" : "Capture console";
    if (enabled) PlaygroundDiagnostics.startConsoleCapture();
    else PlaygroundDiagnostics.stopConsoleCapture();
    connectionCheckStatus.textContent = enabled ? "Console messages are captured in this tab only." : "Console capture stopped.";
  });
  renderDiagnostics();
  if (location.hash === "#debug") document.querySelector(".debug-panel details").open = true;
  licenseSearch.addEventListener("input", renderLicenses);
  updateSavedCounts();
  PlaygroundNetworkUI.showLoading(licenseList, "Loading license directory…");
  PlaygroundNetworkUI.fetch("games.json")
    .then(response => {
      if (!response.ok) throw new Error(`Could not load game catalog (${response.status}).`);
      return response.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Game catalog must be an array.");
      games = data;
      renderLicenses();
    })
    .catch(error => {
      licenseCount.textContent = "Catalog unavailable";
      PlaygroundNetworkUI.showError(licenseList, error, () => {
        location.href = "loading.html?from=settings.html";
      });
    });
})();
