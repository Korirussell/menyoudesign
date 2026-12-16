import { render as mount } from "../vendor/preact.js";
import { parse, render } from "./template.js";

export class Component {
  constructor(host, html) {
    this.host = host;
    this.tree = parse(html);
    this.state = {};
    this.queued = false;
  }

  setState(patch) {
    this.state = { ...this.state, ...(typeof patch === "function" ? patch(this.state) : patch) };
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      this.paint();
    });
  }

  paint() {
    mount(render(this.tree, this.renderVals()), this.host);
  }
}
