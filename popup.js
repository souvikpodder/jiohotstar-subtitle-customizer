(() => {
  const api = typeof browser !== "undefined" ? browser : chrome;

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

  const FONT_FAMILIES = [
    "Roboto",
    "Arial",
    "Verdana",
    "Tahoma",
    "Georgia",
    "Times New Roman",
    "Courier New"
  ];

  const FONT_WEIGHTS = [300, 400, 500, 600, 700, 800, 900];
  const TEXT_COLORS = ["#FFFFFF", "#FACC15", "#93C5FD", "#86EFAC", "#FCA5A5"];
  const BACKGROUND_COLORS = ["#000000", "#111827", "#1E3A8A", "#3F1D1D", "#064E3B"];
  const EDGE_COLORS = ["black", "#111827", "#1E3A8A", "#7F1D1D", "white"];

  const controls = {};
  let currentOptions = DEFAULT_OPTIONS;
  let isLoading = true;

  const storageGet = async (keys) => api.storage.local.get(keys);
  const storageSet = async (value) => api.storage.local.set(value);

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

  const clamp = (value, min, max) => Math.min(Math.max(Number(value), min), max);

  const loadOptions = async () => {
    const { options } = await storageGet("options");
    currentOptions = mergeOptions(options || {});
    await storageSet({ options: currentOptions });
    renderOptions();
  };

  const saveOptions = async (patch) => {
    currentOptions = mergeOptions({
      ...currentOptions,
      ...patch,
      subtitleBg: {
        ...currentOptions.subtitleBg,
        ...(patch.subtitleBg || {})
      },
      edgeStyle: {
        ...currentOptions.edgeStyle,
        ...(patch.edgeStyle || {})
      }
    });

    await storageSet({ options: currentOptions });
    renderOptions();
  };

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
    }
  };

  const updateSwatches = (groupName, activeValue) => {
    document.querySelectorAll(`[data-swatch-group="${groupName}"]`).forEach((button) => {
      button.classList.toggle("is-active", button.dataset.value === activeValue);
    });
  };

  const renderOptions = () => {
    isLoading = true;

    controls.fontFamily.value = currentOptions.fontFamily;
    controls.fontWeight.value = String(currentOptions.fontWeight);
    controls.fontSize.value = String(currentOptions.fontSize);
    controls.fontPosition.value = String(currentOptions.fontPosition);
    controls.subtitleBgEnabled.checked = Boolean(currentOptions.subtitleBg.enabled);
    controls.subtitleBgOpacity.value = String(currentOptions.subtitleBg.opacity);
    controls.edgeStyle.value = currentOptions.edgeStyle.style;
    controls.noWatermark.checked = Boolean(currentOptions.noWatermark);

    setText("fontSizeValue", `+${currentOptions.fontSize}px`);
    setText("fontPositionValue", `${currentOptions.fontPosition}%`);
    setText("subtitleBgOpacityValue", `${Math.round(currentOptions.subtitleBg.opacity * 100)}%`);

    updateSwatches("fontColor", currentOptions.fontColor);
    updateSwatches("subtitleBgColor", currentOptions.subtitleBg.color);
    updateSwatches("edgeColor", currentOptions.edgeStyle.color);

    controls.subtitleBgOpacity.disabled = !currentOptions.subtitleBg.enabled;
    document.getElementById("subtitleBackgroundColors").classList.toggle("is-disabled", !currentOptions.subtitleBg.enabled);
    document.getElementById("edgeColorSection").classList.toggle("is-disabled", currentOptions.edgeStyle.style === "none");

    isLoading = false;
  };

  const createOption = (value, label = value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  };

  const createSwatch = (groupName, value, title) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "swatch";
    button.dataset.swatchGroup = groupName;
    button.dataset.value = value;
    button.title = title;
    button.style.background = value;
    button.addEventListener("click", () => {
      if (groupName === "fontColor") {
        saveOptions({ fontColor: value });
      } else if (groupName === "subtitleBgColor") {
        saveOptions({ subtitleBg: { color: value, enabled: true } });
      } else if (groupName === "edgeColor") {
        saveOptions({ edgeStyle: { color: value } });
      }
    });
    return button;
  };

  const bindControls = () => {
    controls.fontFamily = document.getElementById("fontFamily");
    controls.fontWeight = document.getElementById("fontWeight");
    controls.fontSize = document.getElementById("fontSize");
    controls.fontPosition = document.getElementById("fontPosition");
    controls.subtitleBgEnabled = document.getElementById("subtitleBgEnabled");
    controls.subtitleBgOpacity = document.getElementById("subtitleBgOpacity");
    controls.edgeStyle = document.getElementById("edgeStyle");
    controls.noWatermark = document.getElementById("noWatermark");

    FONT_FAMILIES.forEach((font) => controls.fontFamily.appendChild(createOption(font)));
    FONT_WEIGHTS.forEach((weight) => controls.fontWeight.appendChild(createOption(String(weight), String(weight))));
    TEXT_COLORS.forEach((color) => document.getElementById("fontColors").appendChild(createSwatch("fontColor", color, `Text ${color}`)));
    BACKGROUND_COLORS.forEach((color) => document.getElementById("subtitleBackgroundColors").appendChild(createSwatch("subtitleBgColor", color, `Background ${color}`)));
    EDGE_COLORS.forEach((color) => document.getElementById("edgeColors").appendChild(createSwatch("edgeColor", color, `Edge ${color}`)));

    controls.fontFamily.addEventListener("change", () => saveOptions({ fontFamily: controls.fontFamily.value }));
    controls.fontWeight.addEventListener("change", () => saveOptions({ fontWeight: Number(controls.fontWeight.value) }));
    controls.fontSize.addEventListener("input", () => {
      if (!isLoading) {
        saveOptions({ fontSize: clamp(controls.fontSize.value, 0, 100) });
      }
    });
    controls.fontPosition.addEventListener("input", () => {
      if (!isLoading) {
        saveOptions({ fontPosition: clamp(controls.fontPosition.value, -10, 10) });
      }
    });
    controls.subtitleBgEnabled.addEventListener("change", () => saveOptions({ subtitleBg: { enabled: controls.subtitleBgEnabled.checked } }));
    controls.subtitleBgOpacity.addEventListener("input", () => {
      if (!isLoading) {
        saveOptions({ subtitleBg: { opacity: clamp(controls.subtitleBgOpacity.value, 0, 1), enabled: true } });
      }
    });
    controls.edgeStyle.addEventListener("change", () => saveOptions({ edgeStyle: { style: controls.edgeStyle.value } }));
    controls.noWatermark.addEventListener("change", () => saveOptions({ noWatermark: controls.noWatermark.checked }));
    document.getElementById("resetOptions").addEventListener("click", () => saveOptions(DEFAULT_OPTIONS));
  };

  document.addEventListener("DOMContentLoaded", async () => {
    bindControls();
    await loadOptions();
  });
})();
