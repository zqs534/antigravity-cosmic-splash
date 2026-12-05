import * as vscode from 'vscode';
import { getLocalDateKey, getSplashConfig } from './config';
import { disposeSplashPanel, showSplashPanel } from './splashPanel';

const LAST_PLAYED_DATE_KEY = 'cosmicSplash.lastPlayedDate';

/**
 * Extension activation entry point triggered on `onStartupFinished`.
 */
export function activate(context: vscode.ExtensionContext): void {
  const previewCommand = vscode.commands.registerCommand('cosmicSplash.preview', () => {
    const config = getSplashConfig();
    showSplashPanel(config);
  });

  context.subscriptions.push(
    previewCommand,
    new vscode.Disposable(() => {
      disposeSplashPanel();
    })
  );

  const startupConfig = getSplashConfig();
  if (!startupConfig.enabled) {
    return;
  }

  const todayKey = getLocalDateKey();
  if (startupConfig.playOncePerDay) {
    const lastPlayedDate = context.globalState.get<string>(LAST_PLAYED_DATE_KEY);
    if (lastPlayedDate === todayKey) {
      return;
    }
  }

  void context.globalState.update(LAST_PLAYED_DATE_KEY, todayKey);
  showSplashPanel(startupConfig);
}

/**
 * Cleans up any active Webview resources when the extension deactivates.
 */
export function deactivate(): void {
  disposeSplashPanel();
}
