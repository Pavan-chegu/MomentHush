import { session, type WebContents } from 'electron';

let cameraConsentGranted = false;

export function setCameraConsentGranted(granted: boolean): void {
  cameraConsentGranted = granted;
}

export function isCameraConsentGranted(): boolean {
  return cameraConsentGranted;
}

export function isTrustedAppUrl(url: string, devServerUrl?: string): boolean {
  if (!url) return false;
  if (url.startsWith('file://')) return true;
  if (devServerUrl && url.startsWith(devServerUrl)) return true;
  return false;
}

/**
 * Configure Electron media permission handling so camera access is ONLY
 * granted to MomentHush's own bundled/dev page AND only after explicit user consent.
 */
export function configureMediaPermissions(devServerUrl?: string): void {
  session.defaultSession.setPermissionRequestHandler(
    (wc: WebContents, permission: string, callback: (granted: boolean) => void, details) => {
      const requestingUrl = details?.requestingUrl || wc?.getURL() || '';
      const isMedia = permission === 'media';
      const isTrusted = isTrustedAppUrl(requestingUrl, devServerUrl);

      if (isMedia && isTrusted && cameraConsentGranted) {
        callback(true);
        return;
      }

      callback(false);
    }
  );

  session.defaultSession.setPermissionCheckHandler(
    (wc, permission, requestingOrigin) => {
      if (permission !== 'media') return false;
      const origin = requestingOrigin || wc?.getURL() || '';
      return isTrustedAppUrl(origin, devServerUrl) && cameraConsentGranted;
    }
  );
}
