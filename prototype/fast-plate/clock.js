export const took = (seconds) => {
  const whole = Math.max(1, Math.round(seconds));
  if (whole < 60) return `${whole} ${whole === 1 ? "second" : "seconds"}`;
  const minutes = Math.round(whole / 60);
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
};

export class Clock {
  constructor({ from = 0, rate = 1 } = {}) {
    Object.assign(this, { from, rate, began: performance.now(), running: true });
  }

  get seconds() { return this.running ? this.from + ((performance.now() - this.began) / 1000) * this.rate : this.final; }

  stop(at = this.seconds) {
    this.final = at;
    this.running = false;
    return at;
  }
}
