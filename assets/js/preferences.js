(() => {
  const palettes = {
    mint: "#00f5d4",
    blue: "#58a6ff",
    violet: "#b78cff",
    amber: "#ffc46b"
  };
  window.applyPlaygroundPreferences = () => {
    const settings = window.PlaygroundStorage?.getSettings();
    if (!settings) return;
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.colorMode = settings.colorMode;
    document.documentElement.dataset.reduceMotion = String(settings.reduceMotion);
    document.documentElement.dataset.hideHud = String(settings.hideHud);
    document.documentElement.dataset.lightweight = String(settings.lightweightMode);
    document.documentElement.dataset.compactGrid = String(settings.compactGrid);
    document.documentElement.style.setProperty("--user-accent", palettes[settings.accentColor] || palettes.mint);
    document.documentElement.style.fontSize = `${settings.hudScale}%`;
  };
  window.applyPlaygroundPreferences();
})();
