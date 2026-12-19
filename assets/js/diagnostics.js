(() => {
  const storageKey = "playground-debug-log";
  let consoleCapture = false;
  const originalConsole = {};

  function readEntries() {
    try {
      const entries = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
      return Array.isArray(entries) ? entries : [];
    } catch {
      return [];
    }
  }

  function record(type, detail) {
    const entries = readEntries();
    entries.push({
      time: new Date().toISOString(),
      page: location.pathname.split("/").pop() || "index.html",
      type: String(type).slice(0, 60),
      detail: String(detail || "Unknown error").slice(0, 240)
    });
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(entries.slice(-30)));
    } catch (error) {
      console.warn("Could not save this tab's diagnostics.", error);
    }
  }

  function startConsoleCapture() {
    if (consoleCapture) return;
    ["log", "warn", "error"].forEach(level => {
      originalConsole[level] = console[level];
      console[level] = (...args) => {
        originalConsole[level].apply(console, args);
        record(`console.${level}`, args.map(value => {
          if (value instanceof Error) return value.stack || value.message;
          if (typeof value === "string") return value;
          try { return JSON.stringify(value); } catch { return String(value); }
        }).join(" ").slice(0, 240));
      };
    });
    consoleCapture = true;
  }

  function stopConsoleCapture() {
    if (!consoleCapture) return;
    Object.entries(originalConsole).forEach(([level, method]) => { console[level] = method; });
    consoleCapture = false;
  }

  window.addEventListener("error", event => record("JavaScript error", event.message));
  window.addEventListener("unhandledrejection", event => record("Unhandled promise", event.reason?.message || event.reason));
  window.addEventListener("offline", () => record("Network", "Browser reports offline."));

  window.PlaygroundDiagnostics = Object.freeze({
    record,
    entries: readEntries,
    startConsoleCapture,
    stopConsoleCapture,
    clear() {
      try {
        sessionStorage.removeItem(storageKey);
        return true;
      } catch (error) {
        console.warn("Could not clear this tab's diagnostics.", error);
        return false;
      }
    }
  });
})();
