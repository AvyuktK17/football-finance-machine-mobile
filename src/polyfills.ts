if (typeof (globalThis as any).DOMException === "undefined") {
  class DOMExceptionPolyfill extends Error {
    constructor(message = "", name = "DOMException") {
      super(message);
      this.name = name;
    }
  }

  (globalThis as any).DOMException = DOMExceptionPolyfill;
}
