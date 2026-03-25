(function bootstrapChatBooster() {
  if (window.__CHATBOOSTER_LOADED__) {
    return;
  }
  window.__CHATBOOSTER_LOADED__ = true;

  const DEFAULT_CONFIG = {
    enabled: true,
    minTurnsBeforeBoost: 20,
    keepRecentTurns: 12,
    loadMoreTurns: 8,
    mutationDebounceMs: 120,
    turnSelector: 'section[data-testid^="conversation-turn-"]',
    bannerId: "chatbooster-banner"
  };

  const state = {
    config: { ...DEFAULT_CONFIG },
    loadedExtraTurns: 0,
    lastPathname: location.pathname,
    observer: null,
    syncTimer: 0
  };

  function sanitizeNumber(value, fallback, minimum) {
    const parsed = Number.parseInt(String(value), 10);
    if (!Number.isFinite(parsed)) {
      return fallback;
    }
    return Math.max(minimum, parsed);
  }

  function sanitizeConfig(candidate) {
    const nextConfig = {
      ...DEFAULT_CONFIG,
      ...candidate
    };

    nextConfig.enabled = candidate?.enabled !== false;
    nextConfig.minTurnsBeforeBoost = sanitizeNumber(
      nextConfig.minTurnsBeforeBoost,
      DEFAULT_CONFIG.minTurnsBeforeBoost,
      1
    );
    nextConfig.keepRecentTurns = sanitizeNumber(
      nextConfig.keepRecentTurns,
      DEFAULT_CONFIG.keepRecentTurns,
      1
    );
    nextConfig.loadMoreTurns = sanitizeNumber(
      nextConfig.loadMoreTurns,
      DEFAULT_CONFIG.loadMoreTurns,
      1
    );
    nextConfig.mutationDebounceMs = sanitizeNumber(
      nextConfig.mutationDebounceMs,
      DEFAULT_CONFIG.mutationDebounceMs,
      16
    );

    return nextConfig;
  }

  function getStoredConfig() {
    return new Promise((resolve) => {
      if (!chrome?.storage?.sync) {
        resolve({ ...DEFAULT_CONFIG });
        return;
      }

      chrome.storage.sync.get(DEFAULT_CONFIG, (storedConfig) => {
        resolve(sanitizeConfig(storedConfig));
      });
    });
  }

  function getTurns() {
    return Array.from(document.querySelectorAll(state.config.turnSelector)).filter((turn) => turn.isConnected);
  }

  function scheduleSync() {
    clearTimeout(state.syncTimer);
    state.syncTimer = window.setTimeout(syncConversation, state.config.mutationDebounceMs);
  }

  function resetForRouteChange() {
    state.loadedExtraTurns = 0;
    state.lastPathname = location.pathname;
    restoreAllTurns();
  }

  function setTurnCollapsed(turn, shouldCollapse) {
    const isCollapsed = turn.dataset.chatboosterCollapsed === "1";

    if (shouldCollapse && !isCollapsed) {
      turn.dataset.chatboosterCollapsed = "1";
      turn.dataset.chatboosterDisplay = turn.style.display || "";
      turn.style.display = "none";
      return;
    }

    if (!shouldCollapse && isCollapsed) {
      turn.style.display = turn.dataset.chatboosterDisplay || "";
      delete turn.dataset.chatboosterCollapsed;
      delete turn.dataset.chatboosterDisplay;
    }
  }

  function restoreAllTurns() {
    for (const turn of getTurns()) {
      setTurnCollapsed(turn, false);
    }
    updateBanner(0, 0);
  }

  function getBanner() {
    let banner = document.getElementById(state.config.bannerId);
    if (banner) {
      return banner;
    }

    banner = document.createElement("div");
    banner.id = state.config.bannerId;
    banner.className = "chatbooster-banner";
    banner.innerHTML = [
      '<div class="chatbooster-copy">',
      '<div class="chatbooster-title">ChatBooster active</div>',
      '<div class="chatbooster-status"></div>',
      "</div>",
      '<div class="chatbooster-actions">',
      '<button class="chatbooster-button chatbooster-button--secondary" data-action="show-all" type="button">Show all</button>',
      '<button class="chatbooster-button chatbooster-button--primary" data-action="load-more" type="button">Load older</button>',
      "</div>"
    ].join("");

    banner.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      const action = target.dataset.action;
      if (action === "load-more") {
        loadOlderTurns();
      }
      if (action === "show-all") {
        showAllTurns();
      }
    });

    return banner;
  }

  function updateBanner(hiddenCount, totalTurns) {
    const banner = getBanner();
    const status = banner.querySelector(".chatbooster-status");
    const loadMoreButton = banner.querySelector('[data-action="load-more"]');

    if (!(status instanceof HTMLElement) || !(loadMoreButton instanceof HTMLButtonElement)) {
      return;
    }

    if (hiddenCount <= 0) {
      banner.hidden = true;
      return;
    }

    banner.hidden = false;
    status.textContent = `Collapsed ${hiddenCount} older turns. Showing ${totalTurns - hiddenCount} of ${totalTurns}.`;
    loadMoreButton.textContent = `Load ${Math.min(state.config.loadMoreTurns, hiddenCount)} older`;
  }

  function ensureBannerPosition(turns, hiddenCount) {
    const banner = getBanner();
    if (hiddenCount <= 0) {
      banner.hidden = true;
      return;
    }

    const anchorTurn = turns[hiddenCount] || turns[0];
    if (!anchorTurn || !anchorTurn.parentElement) {
      return;
    }

    if (banner.parentElement !== anchorTurn.parentElement || banner.nextSibling !== anchorTurn) {
      anchorTurn.parentElement.insertBefore(banner, anchorTurn);
    }
  }

  function syncConversation() {
    if (state.lastPathname !== location.pathname) {
      resetForRouteChange();
    }

    if (!state.config.enabled) {
      restoreAllTurns();
      return;
    }

    const turns = getTurns();
    if (turns.length < state.config.minTurnsBeforeBoost) {
      restoreAllTurns();
      return;
    }

    const visibleTurns = Math.min(
      turns.length,
      state.config.keepRecentTurns + state.loadedExtraTurns
    );
    const hiddenCount = Math.max(0, turns.length - visibleTurns);

    for (let index = 0; index < turns.length; index += 1) {
      setTurnCollapsed(turns[index], index < hiddenCount);
    }

    ensureBannerPosition(turns, hiddenCount);
    updateBanner(hiddenCount, turns.length);
  }

  function getScrollElement() {
    return document.scrollingElement || document.documentElement;
  }

  function loadOlderTurns() {
    const scrollElement = getScrollElement();
    const previousHeight = scrollElement.scrollHeight;
    state.loadedExtraTurns += state.config.loadMoreTurns;
    syncConversation();
    const nextHeight = scrollElement.scrollHeight;
    scrollElement.scrollTop += nextHeight - previousHeight;
  }

  function showAllTurns() {
    state.loadedExtraTurns = Number.MAX_SAFE_INTEGER;
    syncConversation();
  }

  function startObserver() {
    if (state.observer) {
      return;
    }

    state.observer = new MutationObserver(() => {
      scheduleSync();
    });

    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }

  function applyConfig(nextConfig) {
    state.config = sanitizeConfig(nextConfig);
    state.loadedExtraTurns = 0;
    scheduleSync();
  }

  function watchStorage() {
    if (!chrome?.storage?.onChanged) {
      return;
    }

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "sync") {
        return;
      }

      const partialConfig = {};
      let hasRelevantChange = false;

      for (const key of Object.keys(DEFAULT_CONFIG)) {
        if (!(key in changes)) {
          continue;
        }
        partialConfig[key] = changes[key].newValue;
        hasRelevantChange = true;
      }

      if (!hasRelevantChange) {
        return;
      }

      applyConfig({
        ...state.config,
        ...partialConfig
      });
    });
  }

  async function init() {
    state.config = await getStoredConfig();
    startObserver();
    watchStorage();
    scheduleSync();
    window.addEventListener("popstate", scheduleSync);
    window.addEventListener("hashchange", scheduleSync);
  }

  init();
})();
