document.documentElement.classList.add("js");
// Decides whether things may move. The system's "reduce motion" setting is
// the default, and the button at the top overrides it for this browser.
const calm = new (class extends EventTarget {
  #system = matchMedia("(prefers-reduced-motion: reduce)");
  #choice = null;

  constructor() {
    super();
    try { this.#choice = localStorage.getItem("engineering-motion"); } catch { /* storage is blocked: follow the system */ }
    this.#system.addEventListener("change", () => this.#apply());
    this.#apply();
  }

  get matches() { return this.#choice ? this.#choice === "off" : this.#system.matches; }

  toggle() {
    this.#choice = this.matches ? "on" : "off";
    try { localStorage.setItem("engineering-motion", this.#choice); } catch { /* lasts until the page is closed */ }
    this.#apply();
  }

  #apply() {
    document.documentElement.classList.toggle("still", this.matches);
    this.dispatchEvent(new Event("change"));
  }
})();
