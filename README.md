# Antigravity Cosmic Splash

A non-intrusive, zero-dependency **cosmic stardust particle** startup splash animation extension for **Antigravity IDE** and **VS Code**.

## Features

- **Standard Extension Architecture**: Activates on `onStartupFinished` and displays a full-bleed Webview splash without modifying any IDE core files.
- **Zero External Dependencies & Instant First Frame**: 100% self-contained inline HTML5 Canvas 2D renderer with pre-rendered offscreen glow sprites, additive (`lighter`) blending, and HiDPI (`devicePixelRatio`) support.
- **Three-Phase Choreography (~2.8s)**:
  1. **Stardust Convergence (`0.0s – 0.9s`)**: Particles float weightlessly and spiral inward with tapered velocity trails.
  2. **Star Ring & Wordmark Reveal (`0.9s – 2.0s`)**: Particles coalesce into a tilted 3D luminous star ring while the custom wordmark (`ANTIGRAVITY`) fades in with a starlight sheen sweep.
  3. **Interstellar Dissipation (`2.0s – 2.8s`)**: The ring expands outward, decelerates, and smoothly fades away before returning seamlessly to your editor.
- **Interactive**: Subtle 3D mouse parallax; press `Esc`, `Space`, or click anywhere to skip immediately.

## Settings

- `cosmicSplash.enabled` (`boolean`, default `true`): Enable or disable the startup splash animation.
- `cosmicSplash.durationMs` (`number`, default `2800`): Total duration in milliseconds (`800`–`15000`).
- `cosmicSplash.particleDensity` (`"low" | "medium" | "high"`, default `"medium"`): Particle density preset.
- `cosmicSplash.titleText` (`string`, default `"ANTIGRAVITY"`): Center wordmark text (leave empty to show only the star ring).
- `cosmicSplash.playOncePerDay` (`boolean`, default `false`): Play automatically only on the first startup each local calendar day.

## Command

- **Cosmic Splash: Preview Startup Animation** (`cosmicSplash.preview`) — Preview the animation anytime from the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).

## Install from VSIX

1. Open the Extensions view in Antigravity IDE (`Ctrl+Shift+X`).
2. Click the `...` (More Actions) menu at the top-right of the Extensions panel.
3. Choose **Install from VSIX...** and select `antigravity-cosmic-splash-1.0.0.vsix`.
