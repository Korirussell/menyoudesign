export const shown = (seconds, tenths = false) => {
  const whole = tenths ? Math.floor(seconds * 10) / 10 : Math.floor(seconds), rest = whole % 60;
  return `${Math.floor(whole / 60)}:${tenths ? rest.toFixed(1).padStart(4, "0") : String(rest).padStart(2, "0")}`;
};

export class Clock {
  constructor(el, { from = 0, rate = 1 } = {}) {
    Object.assign(this, { el, from, rate, began: performance.now(), running: true });
  }

  get seconds() { return this.running ? this.from + ((performance.now() - this.began) / 1000) * this.rate : this.final; }

  tick() { if (this.running) this.el.textContent = shown(this.seconds, true); }

  stop(at = this.seconds) {
    this.final = at;
    this.running = false;
    this.el.textContent = shown(this.final, true);
    this.el.classList.add("stopped");
    return this.final;
  }

  hide() {
    this.running = false;
    this.el.classList.add("off");
  }
}
