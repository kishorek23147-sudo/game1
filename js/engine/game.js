window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Core Game controller managing the animation loop, fixed-delta clamping,
   * pause state, FPS tracking, and level transitions.
   */
  class Game {
    constructor(canvas, container, levels, callbacks = {}) {
      this.logicalWidth = 960;
      this.logicalHeight = 540;

      this.renderer = new ns.Renderer(canvas, container, this.logicalWidth, this.logicalHeight);
      this.input = new ns.InputManager(canvas, this.logicalWidth, this.logicalHeight);
      this.levels = levels;
      this.callbacks = callbacks;

      this.currentLevelIndex = 0;
      this.currentLevel = null;

      this.isPaused = false;
      this.isRunning = false;
      this.rafId = null;
      this.lastTimestamp = 0;

      // FPS measurement
      this.fpsFrames = 0;
      this.fpsTimer = 0;
      this.currentFps = 60;

      this._bindInput();
    }

    _bindInput() {
      this.input.on("pointerDown", (pos) => {
        if (!this.isPaused && this.currentLevel) {
          this.currentLevel.onPointerDown(pos);
        }
      });

      this.input.on("pointerMove", (pos) => {
        if (!this.isPaused && this.currentLevel) {
          this.currentLevel.onPointerMove(pos);
        }
      });

      this.input.on("pointerUp", (pos) => {
        if (!this.isPaused && this.currentLevel) {
          this.currentLevel.onPointerUp(pos);
        }
      });

      this.input.on("keyDown", (evt) => {
        if (evt.code === "Space") {
          evt.event.preventDefault();
          this.togglePause();
        } else if (evt.code === "KeyR") {
          this.resetLevel();
        } else if (evt.code === "KeyG") {
          this.toggleGrid();
        } else if (this.currentLevel && !this.isPaused) {
          this.currentLevel.onKeyDown(evt);
        }
      });
    }

    loadLevel(index) {
      if (index < 0 || index >= this.levels.length) return;
      this.currentLevelIndex = index;
      this.currentLevel = this.levels[index];
      this.currentLevel.onComplete = (summary) => {
        if (this.callbacks.onLevelComplete) {
          this.callbacks.onLevelComplete(this.currentLevelIndex, summary);
        }
      };
      this.currentLevel.onFail = () => {
        if (this.callbacks.onLevelFail) {
          this.callbacks.onLevelFail(this.currentLevelIndex);
        }
      };
      this.currentLevel.init();

      if (this.callbacks.onLevelChange) {
        this.callbacks.onLevelChange(this.currentLevelIndex, this.currentLevel.getInfo());
      }
    }

    resetLevel() {
      if (this.currentLevel) {
        this.currentLevel.reset();
        if (this.callbacks.onReset) {
          this.callbacks.onReset();
        }
      }
    }

    togglePause() {
      this.isPaused = !this.isPaused;
      if (this.callbacks.onPauseChange) {
        this.callbacks.onPauseChange(this.isPaused);
      }
    }

    toggleGrid() {
      this.renderer.showGrid = !this.renderer.showGrid;
      if (this.callbacks.onGridChange) {
        this.callbacks.onGridChange(this.renderer.showGrid);
      }
    }

    resize() {
      this.renderer.resize();
    }

    start() {
      if (this.isRunning) return;
      this.isRunning = true;
      this.lastTimestamp = performance.now();

      if (!this.currentLevel && this.levels.length > 0) {
        this.loadLevel(0);
      }

      const tick = (now) => {
        if (!this.isRunning) return;

        // Clamp dt to max 0.05s to prevent physics tunneling when tab loses focus
        const rawDt = (now - this.lastTimestamp) / 1000;
        const dt = Math.min(Math.max(rawDt, 0), 0.05);
        this.lastTimestamp = now;

        this._updateFps(rawDt);

        if (!this.isPaused && this.currentLevel) {
          this.currentLevel.update(dt, this.input);
          if (this.callbacks.onHudUpdate) {
            this.callbacks.onHudUpdate(this.currentLevelIndex, this.currentLevel);
          }
        }

        this._render();
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    }

    stop() {
      this.isRunning = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _updateFps(rawDt) {
      this.fpsFrames += 1;
      this.fpsTimer += rawDt;
      if (this.fpsTimer >= 0.5) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
        this.fpsFrames = 0;
        this.fpsTimer = 0;
        if (this.callbacks.onFpsUpdate) {
          this.callbacks.onFpsUpdate(this.currentFps);
        }
      }
    }

    _render() {
      this.renderer.clear();
      this.renderer.drawGrid(40);
      if (this.currentLevel) {
        this.currentLevel.render(this.renderer.ctx, this.renderer);
      }
    }
  }

  ns.Game = Game;
})(window.PhysicsPlayground);
