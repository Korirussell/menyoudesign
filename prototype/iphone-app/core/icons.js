const LINES = {
  mic: "M9 6Q9 3 12 3Q15 3 15 6V11Q15 14 12 14Q9 14 9 11Z M5.5 11.5C5.5 20 18.5 20 18.5 11.5 M12 18V21",
  talk: "M8 4.5H16Q20.5 4.5 20.5 9V11.5Q20.5 16 16 16H11.5L7 20V16Q3.5 15.5 3.5 11.5V9Q3.5 4.5 8 4.5Z M8.5 10.3V10.4M12 10.3V10.4M15.5 10.3V10.4",
  camera: "M4 8.5H7.5L9 6H15L16.5 8.5H20V19H4Z M15.4 13.5C15.4 9 8.6 9 8.6 13.5C8.6 18 15.4 18 15.4 13.5Z",
  feed: "M4 7H20M4 12H20M4 17H14",
  table: "M5.5 4H9.5Q11 4 11 5.5V9.5Q11 11 9.5 11H5.5Q4 11 4 9.5V5.5Q4 4 5.5 4Z M14.5 4H18.5Q20 4 20 5.5V9.5Q20 11 18.5 11H14.5Q13 11 13 9.5V5.5Q13 4 14.5 4Z M5.5 13H9.5Q11 13 11 14.5V18.5Q11 20 9.5 20H5.5Q4 20 4 18.5V14.5Q4 13 5.5 13Z M14.5 13H18.5Q20 13 20 14.5V18.5Q20 20 18.5 20H14.5Q13 20 13 18.5V14.5Q13 13 14.5 13Z",
  house: "M4 11L12 4L20 11M6.5 9.5V19H17.5V9.5M10 19V14H14V19",
  pin: "M12 21C7.5 16 5.5 13 5.5 10C5.5 1.4 18.5 1.4 18.5 10C18.5 13 16.5 16 12 21Z M14.2 10C14.2 7.1 9.8 7.1 9.8 10C9.8 12.9 14.2 12.9 14.2 10Z",
  bill: "M6 3.5H18V20.5L16 19.1L14 20.5L12 19.1L10 20.5L8 19.1L6 20.5Z M9.5 8.5H14.5M9.5 12.5H14.5",
  picture: "M4 4H20V20H4Z M4 15.5H20M8.5 12.5C8.5 7.8 15.5 7.8 15.5 12.5 M13.6 8C13.6 5.9 10.4 5.9 10.4 8C10.4 10.1 13.6 10.1 13.6 8Z",
  close: "M6 6L18 18M18 6L6 18",
  back: "M15 5L8 12L15 19",
  more: "M4.2 12H5.8M11.2 12H12.8M18.2 12H19.8"
};
const SOLID = {
  play: "M8 5.5V18.5L18.5 12Z",
  pause: "M7 5.5H10V18.5H7Z M14 5.5H17V18.5H14Z",
  stop: "M8.5 7H15.5Q17 7 17 8.5V15.5Q17 17 15.5 17H8.5Q7 17 7 15.5V8.5Q7 7 8.5 7Z"
};

export const icon = (name, size = 24) => SOLID[name]
  ? `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SOLID[name]}" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`
  : `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name === "more" ? 2.6 : 1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${LINES[name]}"/></svg>`;
