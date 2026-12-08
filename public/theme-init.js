// Runs before first paint so dark-theme users never see a light flash. Mirrors applyTheme() in src/ui/theme.ts.
// A separate file because the CSP allows scripts from 'self' only (no inline scripts).
(function () {
  try {
    var saved = localStorage.getItem("kip-theme");
    var dark =
      saved === "dark" || (saved !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0F0F0F" : "#F2F2F2");
  } catch (e) {
    // Storage blocked: main.tsx applies the theme once the app loads.
  }
})();
