window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * InputManager normalizes keyboard and pointer (mouse/touch) input
   * into the game's logical coordinate space.
   */
  class InputManager {
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.pointer = {
        x: logicalWidth / 2,
        y: logicalHeight / 2,
        isDown: false,
      };

      this.keys = new Set();
      this.listeners = {
        pointerDown: [],
        pointerMove: [],
        pointerUp: [],
        keyDown: [],
      };

      this._bindEvents();
    }

    on(eventName, callback) {
      if (this.listeners[eventName]) {
        this.listeners[eventName].push(callback);
      }
    }

    _emit(eventName, payload) {
      const list = this.listeners[eventName];
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        list[i](payload);
      }
    }

    _toLogicalCoords(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.logicalWidth / (rect.width || 1);
      const scaleY = this.logicalHeight / (rect.height || 1);
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    }

    _bindEvents() {
      this.canvas.addEventListener("pointerdown", (e) => {
        const pos = this._toLogicalCoords(e.clientX, e.clientY);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        this.pointer.isDown = true;
        this._emit("pointerDown", { x: pos.x, y: pos.y, button: e.button });
      });

      window.addEventListener("pointermove", (e) => {
        const pos = this._toLogicalCoords(e.clientX, e.clientY);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        this._emit("pointerMove", { x: pos.x, y: pos.y, isDown: this.pointer.isDown });
      });

      window.addEventListener("pointerup", (e) => {
        if (!this.pointer.isDown) return;
        const pos = this._toLogicalCoords(e.clientX, e.clientY);
        this.pointer.x = pos.x;
        this.pointer.y = pos.y;
        this.pointer.isDown = false;
        this._emit("pointerUp", { x: pos.x, y: pos.y });
      });

      window.addEventListener("keydown", (e) => {
        this.keys.add(e.code);
        this._emit("keyDown", { code: e.code, key: e.key, event: e });
      });

      window.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });
    }

    isKeyDown(code) {
      return this.keys.has(code);
    }
  }

  ns.InputManager = InputManager;
})(window.PhysicsPlayground);
