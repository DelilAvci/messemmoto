// Platform detection utilities

export function isElectron(): boolean {
  // Check if running in Electron
  return !!(window as any).electron || navigator.userAgent.toLowerCase().includes('electron');
}

export function isCapacitor(): boolean {
  // Check if running in Capacitor (Android/iOS)
  return !!(window as any).Capacitor;
}

export function isNativeApp(): boolean {
  // Check if running in Electron or Capacitor
  return isElectron() || isCapacitor();
}

export function isBrowser(): boolean {
  // Check if running in a regular web browser
  return !isNativeApp();
}
