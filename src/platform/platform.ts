/**
 * Platform abstraction. All device features (haptics, share, file save) go through here
 * so a Capacitor implementation can replace the web one later without touching screens.
 */

export type HapticKind = "light" | "medium" | "success";

export interface ShareFileOptions {
  filename: string;
  mimeType: string;
  content: string | Blob;
  title?: string;
}

export interface Platform {
  /** Short vibration for meaningful actions. No-op where unsupported. Caller checks the user's haptics setting. */
  haptic(kind?: HapticKind): void;
  /** Share a file via the native share sheet when available; otherwise falls back to saving it. */
  shareFile(options: ShareFileOptions): Promise<"shared" | "saved" | "cancelled">;
  /** Download a file to the device. */
  saveFile(options: ShareFileOptions): void;
}

const HAPTIC_MS: Record<HapticKind, number | number[]> = {
  light: 10,
  medium: 20,
  success: [10, 40, 10],
};

function toFile({ filename, mimeType, content }: ShareFileOptions): File {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  return new File([blob], filename, { type: mimeType });
}

const webPlatform: Platform = {
  haptic(kind = "light") {
    // iOS Safari does not implement navigator.vibrate; this is a safe no-op there.
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(HAPTIC_MS[kind]);
    }
  },

  saveFile(options) {
    const file = toFile(options);
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = options.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async shareFile(options) {
    const file = toFile(options);
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: options.title ?? options.filename });
        return "shared";
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
        // Any other failure: fall through to a plain download.
      }
    }
    this.saveFile(options);
    return "saved";
  },
};

export const platform: Platform = webPlatform;
