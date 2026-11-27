// input.js — keyboard and mouse for one player. Space / ArrowUp / click
// jumps, holding ArrowDown (or the DUCK button) ducks, R restarts from an
// end screen, M mutes. Intents are edge-triggered for jumps (one press =
// one jump) and level-triggered for ducking, so holding the key keeps the
// turkey low. The on-screen buttons exist for mouse-only players.
export function createInput(callbacks) {
  const state = { duckHeld: false, jumpQueued: false };

  function queueJump() {
    state.jumpQueued = true;
    if (callbacks.onJump) callbacks.onJump();
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      event.preventDefault();
      queueJump();
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      event.preventDefault();
      state.duckHeld = true;
      if (callbacks.onDuckStart) callbacks.onDuckStart();
    } else if (event.code === 'KeyR') {
      if (callbacks.onRestart) callbacks.onRestart();
    } else if (event.code === 'KeyM') {
      if (callbacks.onMute) callbacks.onMute();
    } else if (event.code === 'Enter') {
      if (callbacks.onConfirm) callbacks.onConfirm();
    }
  }

  function onKeyUp(event) {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      state.duckHeld = false;
      if (callbacks.onDuckEnd) callbacks.onDuckEnd();
    }
  }

  function onPointerDown(event) {
    // Clicks on the canvas jump; clicks on a button are the button's own.
    if (event.target.closest('button')) return;
    event.preventDefault();
    queueJump();
  }

  function bindButton(id, down, up) {
    const button = document.getElementById(id);
    if (!button) return;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      down();
    });
    if (up) {
      button.addEventListener('pointerup', up);
      button.addEventListener('pointerleave', up);
      button.addEventListener('pointercancel', up);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('pointerdown', onPointerDown);
  bindButton('btn-jump', () => queueJump());
  bindButton(
    'btn-duck',
    () => {
      state.duckHeld = true;
      if (callbacks.onDuckStart) callbacks.onDuckStart();
    },
    () => {
      state.duckHeld = false;
      if (callbacks.onDuckEnd) callbacks.onDuckEnd();
    },
  );

  return {
    /** True while the duck key or button is held down. */
    get duckHeld() {
      return state.duckHeld;
    },
    /** True once per queued jump; reading it consumes it. */
    takeJump() {
      const queued = state.jumpQueued;
      state.jumpQueued = false;
      return queued;
    },
  };
}
