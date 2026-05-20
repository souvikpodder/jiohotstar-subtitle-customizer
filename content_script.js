(() => {
  const api = typeof browser !== "undefined" ? browser : chrome;

  const DEFAULT_OPTIONS = {
    fontFamily: "Roboto",
    fontSize: 0,
    fontWeight: 400,
    fontColor: "#FFFFFF",
    noWatermark: true,
    fontPosition: 0,
    subtitleBg: { enabled: false, color: "#000000", opacity: 0 },
    edgeStyle: { style: "none", color: "black" }
  };

  const STYLE_ID = "jiohotstar-subtitle-customizer-style";
  const SUBTITLE_TEXT_CLASS = "jiohotstar-subtitle-customizer-text";
  const SUBTITLE_CONTAINERS = [".shaka-text-container", ".subtitle-container"];
  const SUBTITLE_TEXT_SELECTORS = [
    `.shaka-text-container span:not(.${SUBTITLE_TEXT_CLASS})`,
    `.subtitle-container span:not(.${SUBTITLE_TEXT_CLASS})`,
    `.${SUBTITLE_TEXT_CLASS}`
  ];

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
    }
  });

  const hexToRgb = (hex = "#000000") => {
    const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);

    if (!match) {
      return { r: 0, g: 0, b: 0 };
    }

    return {
      r: parseInt(match[1], 16),
      g: parseInt(match[2], 16),
      b: parseInt(match[3], 16)
    };
  };

  const getOptions = async () => {
    const result = await api.storage.local.get(["options"]);
    return mergeOptions(result.options || {});
  };

  const getFontFamilyCss = (fontFamily = DEFAULT_OPTIONS.fontFamily) => {
    const safeFont = String(fontFamily || DEFAULT_OPTIONS.fontFamily).replace(/[";{}]/g, "");
    return `"${safeFont}", sans-serif`;
  };

  const getEdgeCss = ({ style, color = "black" } = {}) => {
    if (!style || style === "none") {
      return "text-shadow: none !important;";
    }

    if (style === "outline") {
      return `text-shadow: ${color} 0 0 2px, ${color} 0 0 2px, ${color} 0 0 2px, ${color} 0 0 2px !important;`;
    }

    if (style === "dropShadow") {
      return `text-shadow: ${color} 2px 2px 2.5px, ${color} 2px 2px 3.5px !important;`;
    }

    return "";
  };

  const getOrCreateStyle = () => {
    let style = document.getElementById(STYLE_ID);

    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      document.documentElement.appendChild(style);
    }

    return style;
  };

  const wrapSubtitleTextNodes = () => {
    const containers = document.querySelectorAll(SUBTITLE_CONTAINERS.join(", "));

    containers.forEach((container) => {
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          if (!node.nodeValue || !node.nodeValue.trim()) {
            return NodeFilter.FILTER_REJECT;
          }

          const parent = node.parentElement;
          if (!parent || parent.classList.contains(SUBTITLE_TEXT_CLASS) || parent.matches(".shaka-text-container span, .subtitle-container span") || parent.closest("#jiohotstar-subtitle-customizer-dualsubtitle")) {
            return NodeFilter.FILTER_REJECT;
          }

          return NodeFilter.FILTER_ACCEPT;
        }
      });

      const nodes = [];
      while (walker.nextNode()) {
        nodes.push(walker.currentNode);
      }

      nodes.forEach((node) => {
        const span = document.createElement("span");
        span.className = SUBTITLE_TEXT_CLASS;
        node.parentNode.insertBefore(span, node);
        span.appendChild(node);
      });
    });
  };

  const applyOptions = async () => {
    const options = await getOptions();
    const background = options.subtitleBg || DEFAULT_OPTIONS.subtitleBg;
    const { r, g, b } = hexToRgb(background.color);
    const opacity = background.enabled ? Number(background.opacity || 0) : 0;
    const positionOffset = Math.min(Math.max(Number(options.fontPosition || 0), -10), 10);
    const subtitleBottom = 10 + positionOffset;
    wrapSubtitleTextNodes();
    const subtitleTextSelector = SUBTITLE_TEXT_SELECTORS.join(", ");

    getOrCreateStyle().textContent = `
      .shaka-text-container,
      .subtitle-container {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        bottom: ${subtitleBottom}% !important;
      }

      .shaka-text-container div:not(#jiohotstar-subtitle-customizer-dualsubtitle),
      .subtitle-container div {
        background: transparent !important;
        bottom: ${subtitleBottom}% !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        text-align: center !important;
        transform: none !important;
      }

      ${subtitleTextSelector} {
        display: inline !important;
        width: auto !important;
        max-width: 100% !important;
        visibility: visible !important;
        opacity: 1 !important;
        color: ${options.fontColor || "#FFFFFF"} !important;
        font-family: ${getFontFamilyCss(options.fontFamily)} !important;
        font-weight: ${Number(options.fontWeight || 400)} !important;
        font-size: ${28 + Number(options.fontSize || 0)}px !important;
        line-height: 1.35 !important;
        background-color: rgba(${r}, ${g}, ${b}, ${opacity}) !important;
        box-decoration-break: clone !important;
        -webkit-box-decoration-break: clone !important;
        border-radius: ${opacity > 0 ? "0.35rem" : "0"} !important;
        padding: ${opacity > 0 ? "0.08em 0.3em" : "0"} !important;
        ${getEdgeCss(options.edgeStyle)}
      }

      .watermark-content {
        display: ${options.noWatermark ? "none" : ""} !important;
      }

      #jiohotstar-subtitle-customizer-settings,
      #jiohotstar-subtitle-customizer-settings-toggle,
      #jiohotstar-subtitle-customizer-dualsubtitle {
        display: none !important;
      }
    `;
  };

  const scheduleApply = () => {
    window.setTimeout(() => applyOptions().catch(console.error), 0);
  };

  if (api.storage.onChanged) {
    api.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.options) {
        scheduleApply();
      }
    });
  }

  new MutationObserver(scheduleApply).observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  scheduleApply();
})();



