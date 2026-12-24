export const CAMERA_PROFILES = {
  'low-load': { label: 'Low load', width: 640, height: 480 },
  standard: { label: 'Higher detail', width: 1280, height: 720 },
} as const;

export type CameraProfile = keyof typeof CAMERA_PROFILES;

export function cameraConstraints(profile: CameraProfile): MediaStreamConstraints {
  const { width, height } = CAMERA_PROFILES[profile];
  return {
    audio: false,
    video: {
      width: { ideal: width, max: width },
      height: { ideal: height, max: height },
      frameRate: { ideal: 30, max: 30 },
      facingMode: 'user',
    },
  };
}
