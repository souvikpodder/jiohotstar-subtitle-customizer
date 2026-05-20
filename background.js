const DEFAULT_OPTIONS = {
  fontFamily: "Roboto",
  fontSize: 0,
  fontWeight: 400,
  fontColor: "#FFFFFF",
  noWatermark: true,
  fontPosition: 0,
  subtitleBg: {
    enabled: false,
    color: "#000000",
    opacity: 0
  },
  edgeStyle: {
    style: "none",
    color: "black"
  },
  dualSubtitle: {
    enabled: false,
    primaryLang: "th",
    secondaryLang: "en"
  }
};

const mergeOptions = (stored = {}) => ({
  ...DEFAULT_OPTIONS,
  ...stored,
  subtitleBg: {
    ...DEFAULT_OPTIONS.subtitleBg,
    ...(stored.subtitleBg || {})
  },
  edgeStyle: {
    ...DEFAULT_OPTIONS.edgeStyle,
    ...(stored.edgeStyle || {})
  },
  dualSubtitle: {
    ...DEFAULT_OPTIONS.dualSubtitle,
    ...(stored.dualSubtitle || {}),
    enabled: false
  }
});

const initializeOptions = async () => {
  const { options } = await browser.storage.local.get("options");
  await browser.storage.local.set({ options: mergeOptions(options || {}) });
};

browser.runtime.onInstalled.addListener(initializeOptions);
browser.runtime.onStartup.addListener(initializeOptions);
