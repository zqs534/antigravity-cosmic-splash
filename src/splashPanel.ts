import * as vscode from 'vscode';
import { CosmicSplashConfig } from './config';
import { buildSplashHtml } from './splashHtml';

interface SplashWebviewMessage {
  type?: string;
}

const HOST_FALLBACK_BUFFER_MS = 1800;

let activePanel: vscode.WebviewPanel | undefined;
let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

function clearFallbackTimer(): void {
  if (fallbackTimer !== undefined) {
    clearTimeout(fallbackTimer);
    fallbackTimer = undefined;
  }
}

/**
 * Disposes any currently open cosmic splash panel and cancels its fallback timer.
 */
export function disposeSplashPanel(): void {
  clearFallbackTimer();
  const panel = activePanel;
  activePanel = undefined;
  if (panel) {
    panel.dispose();
  }
}

/**
 * Opens (or replaces) the full-bleed cosmic stardust Webview splash panel.
 */
export function showSplashPanel(config: CosmicSplashConfig): void {
  disposeSplashPanel();

  const panelTitle = config.titleText.trim() || 'Cosmic Splash';
  const panel = vscode.window.createWebviewPanel(
    'cosmicSplash.panel',
    panelTitle,
    {
      viewColumn: vscode.ViewColumn.Active,
      preserveFocus: false,
    },
    {
      enableScripts: true,
      retainContextWhenHidden: false,
      localResourceRoots: [],
    }
  );

  activePanel = panel;

  const messageDisposable = panel.webview.onDidReceiveMessage((msg: SplashWebviewMessage) => {
    if (msg && (msg.type === 'finished' || msg.type === 'skipped')) {
      if (activePanel === panel) {
        disposeSplashPanel();
      } else {
        panel.dispose();
      }
    }
  });

  panel.onDidDispose(() => {
    messageDisposable.dispose();
    if (activePanel === panel) {
      activePanel = undefined;
      clearFallbackTimer();
    }
  });

  panel.webview.html = buildSplashHtml({
    durationMs: config.durationMs,
    particleCount: config.particleCount,
    titleText: config.titleText,
  });

  // Host-side safety timeout in case Chromium throttles requestAnimationFrame in an unfocused window
  fallbackTimer = setTimeout(() => {
    if (activePanel === panel) {
      disposeSplashPanel();
    }
  }, config.durationMs + HOST_FALLBACK_BUFFER_MS);
}
