// Resolve the tools used by every media renderer. The project is developed on Windows too, so
// prefer its local server virtual environment and find the installed Chrome/ffmpeg executables.
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const firstExisting = (paths) => paths.find((path) => path && existsSync(path));

export function renderTools(here) {
  const root = resolve(here, "..", "..");
  const isWindows = process.platform === "win32";
  const isMac = process.platform === "darwin";
  const chromeCandidates = isWindows
    ? [
        join(process.env.PROGRAMFILES ?? "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
        join(process.env["PROGRAMFILES(X86)"] ?? "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
        join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
      ]
    : isMac
      ? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
      : ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  const pythonCandidates = isWindows
    ? [join(root, "server", ".venv", "Scripts", "python.exe")]
    : [join(root, "server", ".venv", "bin", "python")];

  return {
    chrome: process.env.WISPRCARE_CHROME || firstExisting(chromeCandidates) || (isWindows ? "chrome" : isMac ? "Google Chrome" : "google-chrome"),
    ffmpeg: process.env.WISPRCARE_FFMPEG || "ffmpeg",
    python: process.env.WISPRCARE_PYTHON || firstExisting(pythonCandidates) || (isWindows ? "python" : "python3"),
    pythonEnv: { ...process.env, WISPRCARE_FFMPEG: process.env.WISPRCARE_FFMPEG || "ffmpeg" },
  };
}
