/** True inside the Capacitor Android app. */
export const isNative = (): boolean =>
  !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();

/** True inside the phone frame on a wide screen, where the guide beside the phone already explains the web version. */
export const inFrame = (): boolean => window.self !== window.top;

export const REPO = 'https://github.com/mallelavamshi/pillpath';
export const APK = `${REPO}/releases/latest/download/PillPath.apk`;
