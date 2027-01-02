/* Void Vera 1-Step Email Capture Module (API Spec 03 Pre-Wire)
 * Zero-dependency Light Editorial gate for /tools/* exports.
 * Instant local download when endpoint is unset; optional 1-step capture when live.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.VVEmailCapture = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var STORAGE_KEY = "vv_export_unlocked";
  var STYLE_ID = "vv-email-capture-style";
  var MODAL_ID = "vv-export-gate-modal";
  var ACADEMIC_TOOLS = { "zotero-bibtex-to-bases": 1, "bibtex-batch-to-bases": 1 };
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var ACADEMIC_DOMAIN_RE = /(?:\.edu|\.ac\.[a-z]{2,}|\.edu\.[a-z]{2,})$/i;

  var GATE_CSS = [
    ".vv-gate-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(250,250,250,0.94);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;overflow-y:auto;}",
    ".vv-gate-card{width:100%;max-width:520px;background:#FFFFFF;color:#111827;border:1px solid #E5E7EB;border-radius:12px;padding:24px;box-sizing:border-box;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-variant-numeric:tabular-nums;}",
    ".vv-gate-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:0 0 8px;}",
    ".vv-gate-title{margin:0;font-size:20px;line-height:1.3;font-weight:700;color:#111827;}",
    ".vv-gate-close{min-width:48px;min-height:48px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#111827;font-size:20px;line-height:1;cursor:pointer;flex:0 0 auto;}",
    ".vv-gate-sub{margin:0 0 16px;font-size:14px;line-height:1.55;color:#4B5563;}",
    ".vv-gate-row{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 12px;}",
    ".vv-gate-input{flex:1 1 220px;min-width:0;min-height:48px;padding:0 14px;border:1px solid #E5E7EB;border-radius:8px;background:#FFFFFF;color:#111827;font-size:15px;box-sizing:border-box;}",
    ".vv-gate-submit{flex:0 0 auto;min-height:48px;padding:0 18px;border:1px solid #111827;border-radius:8px;background:#111827;color:#FFFFFF;font-size:14px;font-weight:600;cursor:pointer;box-sizing:border-box;}",
    ".vv-gate-skip{width:100%;min-height:48px;padding:0 16px;border:1px solid #E5E7EB;border-radius:8px;background:#FAFAFA;color:#111827;font-size:14px;font-weight:500;cursor:pointer;box-sizing:border-box;}",
    ".vv-gate-input:focus-visible,.vv-gate-submit:focus-visible,.vv-gate-skip:focus-visible,.vv-gate-close:focus-visible,.vv-gate-link:focus-visible{outline:2px solid #2563EB;outline-offset:2px;}",
    ".vv-gate-status{margin:8px 0 0;min-height:20px;font-size:13px;color:#B91C1C;}",
    ".vv-gate-foot{margin:12px 0 0;padding-top:12px;border-top:1px solid #E5E7EB;font-size:12px;line-height:1.5;color:#4B5563;}",
    ".vv-gate-link{color:#2563EB;text-decoration:underline;text-underline-offset:3px;font-variant-numeric:tabular-nums;}",
    ".vv-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;}",
    ".vv-hp{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;}",
    "@media(max-width:560px){.vv-gate-card{padding:18px;}.vv-gate-submit{width:100%;}}"
  ].join("\n");

  function isValidEmail(raw) {
    if (typeof raw !== "string") return false;
    var clean = raw.trim().toLowerCase();
    return clean.length >= 5 && clean.length <= 254 && EMAIL_RE.test(clean);
  }

  function classifyTrack(email, toolSlug) {
    var slug = typeof toolSlug === "string" ? toolSlug.trim().toLowerCase() : "";
    if (ACADEMIC_TOOLS[slug]) return "academic_lab";
    var clean = typeof email === "string" ? email.trim().toLowerCase() : "";
    var domain = clean.indexOf("@") > 0 ? clean.slice(clean.lastIndexOf("@") + 1) : "";
    return ACADEMIC_DOMAIN_RE.test(domain) ? "academic_lab" : "bundle_79";
  }

  function resolveEndpoint(explicit, doc, win) {
    if (typeof explicit === "string" && explicit.trim()) return explicit.trim();
    if (win && typeof win.VV_CAPTURE_ENDPOINT === "string" && win.VV_CAPTURE_ENDPOINT.trim()) {
      return win.VV_CAPTURE_ENDPOINT.trim();
    }
    if (doc && typeof doc.querySelector === "function") {
      var meta = doc.querySelector('meta[name="vv-capture-endpoint"]');
      var content = meta && meta.getAttribute ? meta.getAttribute("content") : "";
      if (content && content.trim()) return content.trim();
    }
    return "";
  }

  function readUtm(urlStr) {
    try {
      var u = new URL(urlStr || "https://voidvera.com/tools/");
      return {
        utmSource: u.searchParams.get("utm_source"),
        utmCampaign: u.searchParams.get("utm_campaign")
      };
    } catch (e) {
      return { utmSource: null, utmCampaign: null };
    }
  }

  function buildCapturePayload(email, toolSlug, pageUrl) {
    var utm = readUtm(pageUrl);
    return {
      email: String(email || "").trim().toLowerCase(),
      toolSlug: String(toolSlug || "unknown-tool").trim().toLowerCase(),
      pageUrl: String(pageUrl || "https://voidvera.com/tools/"),
      utmSource: utm.utmSource,
      utmCampaign: utm.utmCampaign
    };
  }

  function readUnlocked(storage) {
    try {
      return Boolean(storage && storage.getItem(STORAGE_KEY) === "1");
    } catch (e) {
      return false;
    }
  }

  function writeUnlocked(storage) {
    try {
      if (storage) storage.setItem(STORAGE_KEY, "1");
    } catch (e) {
      /* Ignore private-mode storage denial. */
    }
  }

  function submitCapture(params) {
    var hp = typeof params.companyWebsite === "string" ? params.companyWebsite.trim() : "";
    if (hp.length > 0) {
      return Promise.resolve({ kind: "err", code: "BOT_REJECTED", message: "Submission rejected." });
    }
    if (isValidEmail(params.email) === false) {
      return Promise.resolve({ kind: "err", code: "INVALID_EMAIL", message: "Enter a valid work or university email." });
    }
    var endpoint = typeof params.endpoint === "string" ? params.endpoint.trim() : "";
    if (endpoint.length === 0) {
      return Promise.resolve({ kind: "ok", exportAllowed: true, track: classifyTrack(params.email, params.toolSlug), queuedEmailId: "local-bypass" });
    }
    var fetchFn = params.fetchFn || (typeof fetch === "function" ? fetch : null);
    if (fetchFn === null) {
      return Promise.resolve({ kind: "err", code: "SERVER_ERROR", message: "Fetch API unavailable." });
    }
    var payload = buildCapturePayload(params.email, params.toolSlug, params.pageUrl);
    return fetchFn(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().then(function (data) {
        if (res.ok && data && data.kind === "ok" && data.exportAllowed === true) {
          writeUnlocked(params.storage);
          return data;
        }
        return {
          kind: "err",
          code: (data && data.code) || "SERVER_ERROR",
          message: (data && data.message) || "Email service unavailable. Use Download without email below."
        };
      });
    }).catch(function () {
      return { kind: "err", code: "SERVER_ERROR", message: "Network error. Use Download without email below." };
    });
  }

  function injectStyles(doc) {
    if (doc.getElementById(STYLE_ID)) return;
    var style = doc.createElement("style");
    style.id = STYLE_ID;
    style.textContent = GATE_CSS;
    doc.head.appendChild(style);
  }

  function buildGateMarkup() {
    return (
      '<form id="vv-export-gate" class="vv-gate-card" novalidate>' +
        '<div class="vv-gate-head">' +
          '<h3 id="vv-gate-heading" class="vv-gate-title">Download your .base export and free Bases Lite Vault</h3>' +
          '<button type="button" id="vv-gate-close" class="vv-gate-close" aria-label="Close">&times;</button>' +
        '</div>' +
        '<p class="vv-gate-sub">Your files stay in this browser. Enter your email to download now and receive the free 12-note Bases Lite Vault ZIP.</p>' +
        '<div class="vv-gate-row">' +
          '<label for="vv-email" class="vv-sr-only">Work or university email</label>' +
          '<input id="vv-email" name="email" type="email" class="vv-gate-input" required autocomplete="email" placeholder="you@university.edu" />' +
          '<button type="submit" id="vv-gate-submit" class="vv-gate-submit">Send export and download</button>' +
        '</div>' +
        '<button type="button" id="vv-gate-skip" class="vv-gate-skip">Download without email</button>' +
        '<input type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true" class="vv-hp" />' +
        '<p id="vv-gate-status" class="vv-gate-status" role="status" aria-live="polite"></p>' +
        '<p class="vv-gate-foot">Zero tracking pixels in your vault. Unsubscribe in 1 click. ' +
          '<a class="vv-gate-link" href="/starter-vaults/">All 15 Starter Vaults ($79)</a> · ' +
          '<a class="vv-gate-link" href="/academic-lab/invoice/">Lab PO Invoice ($249 / $490)</a>.' +
        '</p>' +
      '</form>'
    );
  }

  function openGateModal(opts, endpoint) {
    var doc = opts.document || document;
    var win = opts.window || window;
    injectStyles(doc);
    var old = doc.getElementById(MODAL_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    var wrap = doc.createElement("div");
    wrap.id = MODAL_ID;
    wrap.className = "vv-gate-backdrop";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-labelledby", "vv-gate-heading");
    wrap.innerHTML = buildGateMarkup();
    doc.body.appendChild(wrap);

    var form = wrap.querySelector("#vv-export-gate");
    var emailEl = wrap.querySelector("#vv-email");
    var hpEl = wrap.querySelector('input[name="company_website"]');
    var statusEl = wrap.querySelector("#vv-gate-status");
    var submitBtn = wrap.querySelector("#vv-gate-submit");
    var closeBtn = wrap.querySelector("#vv-gate-close");
    var skipBtn = wrap.querySelector("#vv-gate-skip");

    function closeModal() {
      doc.removeEventListener("keydown", onKey);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    function onKey(ev) {
      if (ev.key === "Escape") closeModal();
    }
    doc.addEventListener("keydown", onKey);
    closeBtn.addEventListener("click", closeModal);
    skipBtn.addEventListener("click", function () {
      closeModal();
      opts.onExport({ kind: "bypass", reason: "user_skipped" });
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      statusEl.textContent = "";
      submitBtn.disabled = true;
      submitCapture({
        email: emailEl.value,
        companyWebsite: hpEl.value,
        toolSlug: opts.toolSlug,
        pageUrl: win.location ? win.location.href : "https://voidvera.com/tools/",
        endpoint: endpoint,
        fetchFn: opts.fetchFn,
        storage: opts.storage || win.localStorage
      }).then(function (res) {
        submitBtn.disabled = false;
        if (res.kind === "ok") {
          closeModal();
          opts.onExport({ kind: "captured", track: res.track, queuedEmailId: res.queuedEmailId });
          return;
        }
        statusEl.textContent = res.message;
        emailEl.focus();
      });
    });
    emailEl.focus();
  }

  function requestExport(opts) {
    var win = opts.window || (typeof window !== "undefined" ? window : null);
    var doc = opts.document || (typeof document !== "undefined" ? document : null);
    var storage = opts.storage || (win ? win.localStorage : null);
    var endpoint = resolveEndpoint(opts.endpoint, doc, win);

    if (endpoint.length === 0) {
      opts.onExport({ kind: "bypass", reason: "endpoint_unset" });
      return { kind: "bypass", reason: "endpoint_unset" };
    }
    if (readUnlocked(storage)) {
      opts.onExport({ kind: "bypass", reason: "already_unlocked" });
      return { kind: "bypass", reason: "already_unlocked" };
    }
    openGateModal(opts, endpoint);
    return { kind: "gated", endpoint: endpoint };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    GATE_CSS: GATE_CSS,
    isValidEmail: isValidEmail,
    classifyTrack: classifyTrack,
    resolveEndpoint: resolveEndpoint,
    buildCapturePayload: buildCapturePayload,
    submitCapture: submitCapture,
    requestExport: requestExport
  };
});
