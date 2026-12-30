const { look: chosen, embed } = document.documentElement.dataset;
export const look = chosen || "cloth", isFrench = look === "french", isBeside = embed === "yes" && parent !== window;
