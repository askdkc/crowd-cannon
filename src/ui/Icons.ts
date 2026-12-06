// Small monochrome interface pictograms on a shared 24-unit grid.
const glyphs: Record<string, string> = {
  volume: '<path d="M3 9h4l5-4v14l-5-4H3zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  play: '<path fill="currentColor" stroke="none" d="M4 2l17 10L4 22z"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  gamepad:
    '<path d="M7.5 6h9c2 0 3 1 3.5 3l1.2 6.2c.6 3-2.2 4.6-4.2 2.6L15 16H9l-2.1 1.8c-2.1 2-4.8.4-4.1-2.6L4 9c.4-2 1.5-3 3.5-3zM6 11h5m-2.5-2.5v5m7-3h.1m2 2h.1"/>',
  bridge:
    '<path d="M2 18h20M2 15h20M6 5v16M18 5v16M2 13q3-1 4-7 6 12 12 0 1 6 4 7M9 11v4m3-3v3m3-4v4"/>',
  hostile: '<path d="M12 2l8.5 4.8v8.7L12 21l-8.5-5.5V6.8zM7 9l5 3 5-3m-9 4 4 3 4-3m-4-1v4"/>',
  squad: '<path d="M12 4l4 2.4v4.3L12 13l-4-2.3V6.4zM4 20v-2l4-3 4 2 4-2 4 3v2zM3 9l2-1m14 0 2 1"/>',
  keyboard:
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2M8 15h8"/>',
  close: '<path d="M5 5l14 14M19 5L5 19"/>',
  rotate: '<path d="M20 8a8 8 0 1 0 0 8m0-13v5h-5"/>',
};
export function installIcons() {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      glyphs[el.dataset.icon!] +
      '</svg>';
  });
}
