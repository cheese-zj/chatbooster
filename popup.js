const DEFAULT_CONFIG = {
  enabled: true,
  minTurnsBeforeBoost: 20,
  keepRecentTurns: 12,
  loadMoreTurns: 8
};

const form = document.getElementById("settings-form");
const enabledInput = document.getElementById("enabled");
const minTurnsInput = document.getElementById("minTurnsBeforeBoost");
const keepRecentInput = document.getElementById("keepRecentTurns");
const loadMoreInput = document.getElementById("loadMoreTurns");
const resetButton = document.getElementById("reset-button");
const status = document.getElementById("status");

function sanitizeNumber(value, fallback, minimum) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(minimum, parsed);
}

function sanitizeConfig(candidate) {
  return {
    enabled: candidate?.enabled !== false,
    minTurnsBeforeBoost: sanitizeNumber(
      candidate?.minTurnsBeforeBoost,
      DEFAULT_CONFIG.minTurnsBeforeBoost,
      1
    ),
    keepRecentTurns: sanitizeNumber(
      candidate?.keepRecentTurns,
      DEFAULT_CONFIG.keepRecentTurns,
      1
    ),
    loadMoreTurns: sanitizeNumber(
      candidate?.loadMoreTurns,
      DEFAULT_CONFIG.loadMoreTurns,
      1
    )
  };
}

function setStatus(message, tone = "") {
  status.textContent = message;
  if (tone) {
    status.dataset.tone = tone;
    return;
  }
  delete status.dataset.tone;
}

function setFormValues(config) {
  enabledInput.checked = config.enabled;
  minTurnsInput.value = String(config.minTurnsBeforeBoost);
  keepRecentInput.value = String(config.keepRecentTurns);
  loadMoreInput.value = String(config.loadMoreTurns);
  syncDisabledState();
}

function syncDisabledState() {
  const disabled = !enabledInput.checked;
  minTurnsInput.disabled = disabled;
  keepRecentInput.disabled = disabled;
  loadMoreInput.disabled = disabled;
}

function getFormValues() {
  return sanitizeConfig({
    enabled: enabledInput.checked,
    minTurnsBeforeBoost: minTurnsInput.value,
    keepRecentTurns: keepRecentInput.value,
    loadMoreTurns: loadMoreInput.value
  });
}

function saveConfig(config) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.set(config, () => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      resolve();
    });
  });
}

function loadConfig() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(DEFAULT_CONFIG, (storedConfig) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
        return;
      }
      resolve(sanitizeConfig(storedConfig));
    });
  });
}

enabledInput.addEventListener("change", () => {
  syncDisabledState();
  setStatus(enabledInput.checked ? "Boosting is ready." : "Boosting is paused until you re-enable it.");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const nextConfig = getFormValues();
  setFormValues(nextConfig);
  setStatus("Saving settings...");

  try {
    await saveConfig(nextConfig);
    setStatus("Saved. Open ChatGPT tabs update automatically.", "success");
  } catch (error) {
    setStatus(`Could not save settings: ${error.message}`, "error");
  }
});

resetButton.addEventListener("click", async () => {
  setFormValues(DEFAULT_CONFIG);
  setStatus("Restoring defaults...");

  try {
    await saveConfig(DEFAULT_CONFIG);
    setStatus("Defaults restored.", "success");
  } catch (error) {
    setStatus(`Could not restore defaults: ${error.message}`, "error");
  }
});

async function init() {
  setStatus("Loading settings...");

  try {
    const storedConfig = await loadConfig();
    setFormValues(storedConfig);
    setStatus("Ready.");
  } catch (error) {
    setFormValues(DEFAULT_CONFIG);
    setStatus(`Could not load settings: ${error.message}`, "error");
  }
}

init();
