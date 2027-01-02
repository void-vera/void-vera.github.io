/**
 * Void Vera Privacy-Safe Static UTM Attribution Module (VV-API-SPEC-04)
 *
 * Zero-dependency, cookie-free, PII-free static JS module that preserves
 * utm_source, utm_medium, and utm_campaign across /tools/*, /compare/,
 * /starter-vaults/, and /academic-lab/invoice/ outbound CTA links so human
 * CTR (>1% on >=200 impressions) is cleanly measurable.
 *
 * Privacy & air-gap guarantees:
 * - Zero cookies, zero localStorage, zero network requests, zero third-party SDKs.
 * - Uses sessionStorage only (same-tab lifecycle) and respects DNT / GPC.
 * - Excludes synthetic probes (?vv_probe=1 or headless probe UAs) per Spec 04 s6.3.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.VoidVeraUTM = api;
    if (root.document && typeof root.document.addEventListener === "function") {
      var boot = function () {
        api.init(root);
      };
      if (root.document.readyState === "loading") {
        root.document.addEventListener("DOMContentLoaded", boot, { once: true });
      } else {
        boot();
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STORAGE_KEY = "vv_utm_attribution_v1";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
  var MAX_VAL_LEN = 64;
  var SAFE_VAL_RE = /[^a-zA-Z0-9._-]/g;

  var FIRST_PARTY_HOSTS = {
    "voidvera.com": true,
    "www.voidvera.com": true,
    "tg.voidvera.com": true,
  };

  var OUTBOUND_CTA_HOSTS = {
    "buy.polar.sh": true,
    "polar.sh": true,
    "github.com": true,
    "gitlab.com": true,
  };

  function sanitizeUtmValue(raw) {
    if (typeof raw !== "string") return "";
    var cleaned = raw.trim().replace(SAFE_VAL_RE, "").slice(0, MAX_VAL_LEN);
    return cleaned;
  }

  function isTrackedPagePath(pathname) {
    if (typeof pathname !== "string") return false;
    var p = pathname.split("?")[0].split("#")[0];
    if (p === "/tools" || p.indexOf("/tools/") === 0) return true;
    if (p === "/compare" || p === "/compare/") return true;
    if (p === "/starter-vaults" || p === "/starter-vaults/") return true;
    if (p === "/academic-lab/invoice" || p === "/academic-lab/invoice/") return true;
    return false;
  }

  function isPrivacyOptOut(win) {
    if (!win || !win.navigator) return false;
    var nav = win.navigator;
    if (nav.doNotTrack === "1" || nav.doNotTrack === "yes") return true;
    if (win.doNotTrack === "1") return true;
    if (nav.globalPrivacyControl === true) return true;
    return false;
  }

  function isSyntheticProbe(win) {
    if (!win) return false;
    try {
      var search = (win.location && win.location.search) || "";
      if (search && search.indexOf("vv_probe=1") !== -1) return true;
      var ua = (win.navigator && win.navigator.userAgent) || "";
      if (/HeadlessChrome|Playwright|Puppeteer|PhantomJS|curl\//i.test(ua)) {
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  }

  function parseUtmsFromSearch(search) {
    var out = {};
    if (typeof search !== "string" || !search) return out;
    var params;
    try {
      params = new URLSearchParams(search.charAt(0) === "?" ? search.slice(1) : search);
    } catch (_) {
      return out;
    }
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var key = UTM_KEYS[i];
      var val = sanitizeUtmValue(params.get(key) || "");
      if (val) out[key] = val;
    }
    return out;
  }

  function hasAnyUtm(obj) {
    if (!obj || typeof obj !== "object") return false;
    for (var i = 0; i < UTM_KEYS.length; i++) {
      if (obj[UTM_KEYS[i]]) return true;
    }
    return false;
  }

  function readSessionUtms(storage) {
    if (!storage || typeof storage.getItem !== "function") return {};
    try {
      var raw = storage.getItem(STORAGE_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      var out = {};
      for (var i = 0; i < UTM_KEYS.length; i++) {
        var k = UTM_KEYS[i];
        var v = sanitizeUtmValue(parsed && parsed[k]);
        if (v) out[k] = v;
      }
      return out;
    } catch (_) {
      return {};
    }
  }

  function writeSessionUtms(storage, utms) {
    if (!storage || typeof storage.setItem !== "function") return false;
    if (!hasAnyUtm(utms)) return false;
    try {
      var clean = {};
      for (var i = 0; i < UTM_KEYS.length; i++) {
        var k = UTM_KEYS[i];
        if (utms[k]) clean[k] = sanitizeUtmValue(utms[k]);
      }
      storage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch (_) {
      return false;
    }
  }

  function resolveActiveUtms(search, storage) {
    var fromUrl = parseUtmsFromSearch(search);
    var fromSession = readSessionUtms(storage);
    var merged = {};
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      var val = fromUrl[k] || fromSession[k] || "";
      if (val) merged[k] = val;
    }
    if (hasAnyUtm(fromUrl)) {
      writeSessionUtms(storage, merged);
    }
    return merged;
  }

  function isEligibleCtaLink(href, hasDataCta, baseOrigin) {
    if (typeof href !== "string") return false;
    var trimmed = href.trim();
    if (!trimmed || trimmed.charAt(0) === "#") return false;
    if (/^(mailto:|tel:|javascript:|data:|blob:)/i.test(trimmed)) return false;

    var parsed;
    try {
      parsed = new URL(trimmed, baseOrigin || "https://voidvera.com");
    } catch (_) {
      return false;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;

    var host = parsed.hostname.toLowerCase();
    if (OUTBOUND_CTA_HOSTS[host]) return true;
    if (FIRST_PARTY_HOSTS[host]) {
      if (hasDataCta) return true;
      if (isTrackedPagePath(parsed.pathname)) return true;
      if (parsed.pathname === "/academic-lab" || parsed.pathname === "/academic-lab/") {
        return true;
      }
    }
    return Boolean(hasDataCta);
  }

  function decorateHref(href, utms, baseOrigin) {
    if (!hasAnyUtm(utms)) return href;
    var parsed;
    try {
      parsed = new URL(href, baseOrigin || "https://voidvera.com");
    } catch (_) {
      return href;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return href;

    var changed = false;
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var k = UTM_KEYS[i];
      if (utms[k] && !parsed.searchParams.has(k)) {
        parsed.searchParams.set(k, utms[k]);
        changed = true;
      }
    }
    if (!changed) return href;

    var isRelative = !/^https?:\/\//i.test(href.trim());
    if (isRelative) {
      return parsed.pathname + parsed.search + parsed.hash;
    }
    return parsed.toString();
  }

  function applyToDocument(doc, utms, baseOrigin) {
    if (!doc || typeof doc.querySelectorAll !== "function") return 0;
    if (!hasAnyUtm(utms)) return 0;
    var anchors = doc.querySelectorAll("a[href]");
    var updated = 0;
    for (var i = 0; i < anchors.length; i++) {
      var a = anchors[i];
      var href = a.getAttribute("href");
      var hasDataCta = Boolean(a.getAttribute("data-cta"));
      if (!isEligibleCtaLink(href, hasDataCta, baseOrigin)) continue;
      var nextHref = decorateHref(href, utms, baseOrigin);
      if (nextHref !== href) {
        a.setAttribute("href", nextHref);
        updated += 1;
      }
    }
    return updated;
  }

  function computeCtrGate(impressions, clicks) {
    var imp = Number(impressions) || 0;
    var clk = Number(clicks) || 0;
    var ctr = imp > 0 ? clk / imp : 0;
    return {
      impressions: imp,
      clicks: clk,
      ctr: ctr,
      meetsFreezeExit: imp >= 200 && ctr > 0.01,
    };
  }

  function init(win) {
    if (!win || !win.location || !win.document) {
      return { active: false, reason: "no_dom", utms: {}, decorated: 0 };
    }
    if (isPrivacyOptOut(win)) {
      return { active: false, reason: "privacy_opt_out", utms: {}, decorated: 0 };
    }
    if (isSyntheticProbe(win)) {
      return { active: false, reason: "synthetic_probe", utms: {}, decorated: 0 };
    }

    var storage = null;
    try {
      storage = win.sessionStorage || null;
    } catch (_) {
      storage = null;
    }

    var utms = resolveActiveUtms(win.location.search || "", storage);
    var pathname = win.location.pathname || "/";
    if (!isTrackedPagePath(pathname)) {
      return { active: true, reason: "session_only", utms: utms, decorated: 0 };
    }

    var origin = win.location.origin || "https://voidvera.com";
    var decorated = applyToDocument(win.document, utms, origin);
    return { active: true, reason: "decorated", utms: utms, decorated: decorated };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    UTM_KEYS: UTM_KEYS.slice(),
    sanitizeUtmValue: sanitizeUtmValue,
    isTrackedPagePath: isTrackedPagePath,
    isPrivacyOptOut: isPrivacyOptOut,
    isSyntheticProbe: isSyntheticProbe,
    parseUtmsFromSearch: parseUtmsFromSearch,
    readSessionUtms: readSessionUtms,
    writeSessionUtms: writeSessionUtms,
    resolveActiveUtms: resolveActiveUtms,
    isEligibleCtaLink: isEligibleCtaLink,
    decorateHref: decorateHref,
    applyToDocument: applyToDocument,
    computeCtrGate: computeCtrGate,
    init: init,
  };
});
