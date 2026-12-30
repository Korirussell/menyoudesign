const PRINTED = {
  "#F0B4CB": ["#F1D3D0", "#6E1423"], "#F0B09A": ["#F3D9C6", "#7D2412"], "#F4D888": ["#F3E6B8", "#3B2B12"], "#EFC27E": ["#F0DDB9", "#5A2F0C"],
  "#C5D5A8": ["#DAE1C8", "#17402B"], "#DADB9E": ["#E7E6C3", "#3C4115"], "#AFCFE8": ["#CFDDE8", "#152C52"], "#A8D3CE": ["#CFE2DD", "#0F4142"],
  "#CBC6C0": ["#E2DFD9", "#262322"], "#BCC4CE": ["#D8DDE3", "#1F2C3D"], "#EFE3CF": ["#F8F5EC", "#9C1420"], "#DDD0E8": ["#E6DDEA", "#40204F"]
};
export const print = (cloth) => PRINTED[cloth] || PRINTED["#EFE3CF"];
