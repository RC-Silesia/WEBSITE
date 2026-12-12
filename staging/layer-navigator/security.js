(function () {
  "use strict";
  function https(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
  }
  function localAsset(value) {
    return typeof value === "string" && !/[\u0000-\u0020\u007f]/.test(value) && /^(?:\.\/)?(?:assets|vendor)\/[A-Za-z0-9_./-]+$/.test(value) &&
      !value.split("/").includes("..") ? value : "";
  }
  function href(value) {
    if (typeof value !== "string" || /[\u0000-\u0020\u007f]/.test(value)) return "";
    if (/^#[a-z0-9-]+$/i.test(value)) return value;
    if (/^mailto:silesia@rotary\.org\.pl(?:\?subject=[^&<>"]*)?$/i.test(value)) return value;
    if (/^(?:\.\/)?newsletter\.html$/.test(value)) return value;
    return localAsset(value) || https(value);
  }
  function dimension(value) {
    return Number.isInteger(value) && value > 0 && value <= 20000 ? value : 1;
  }
  function color(value) {
    return /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value || "") ? value : "#17458f";
  }
  window.RCS_SECURITY = { https, href, localAsset, dimension, color };
})();
