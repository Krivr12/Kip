// Runs before first paint so dark-theme users never see a light flash. Mirrors applyTheme() and
// applyDisplayPrefs() in src/ui/theme.ts. A separate file because the CSP allows scripts from 'self' only.
(function () {
  try {
    var root = document.documentElement;
    var saved = localStorage.getItem("kip-theme");
    var dark =
      saved === "dark" || (saved !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    root.dataset.theme = dark ? "dark" : "light";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0C0E14" : "#F3F5F9");
    if (localStorage.getItem("kip-reduce-motion") === "on") root.classList.add("reduce-motion");
    if (
      localStorage.getItem("kip-reduce-transparency") === "on" ||
      window.matchMedia("(prefers-reduced-transparency: reduce)").matches
    ) {
      root.classList.add("reduce-transparency");
    }
  } catch (e) {
    // Storage blocked: main.tsx applies the theme once the app loads.
  }
})();
