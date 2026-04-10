// Injected into job application pages. Detects form fields, calls Claude API,
// fills values using platform-aware strategies.

(function autofillJobs () {
  if (window.__autofillJobsLoaded) return;
  window.__autofillJobsLoaded = true;

  const HOST = window.location.hostname;
  const PLATFORM = detectPlatform(HOST);

  function detectPlatform(host) {
    if (host.includes("greenhouse.io"))     return "greenhouse";
    if (host.includes("lever.co"))          return "lever";
    if (host.includes("myworkday.com"))     return "workday";
    if (host.includes("ashbyhq.com"))       return "ashby";
    if (host.includes("icims.com"))         return "icims";
    if (host.includes("bamboohr.com"))      return "bamboohr";
    if (host.includes("jobvite.com"))       return "jobvite";
    if (host.includes("smartrecruiters"))   return "smartrecruiters";
    if (host.includes("taleo.net"))         return "taleo";
    return "generic";
  }

  function collectFields() {
    const selectors = "input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=file]):not([type=checkbox]):not([type=radio]), textarea, select";
    const elements = Array.from(document.querySelectorAll(selectors));

    return elements
      .filter(el => isVisible(el) && !isAlreadyFilled(el))
      .map(el => ({
        element: el,
        id: el.id || el.name || "",
        label: getLabel(el),
        type: el.tagName === "TEXTAREA" ? "textarea" : el.tagName === "SELECT" ? "select" : (el.type || "text"),
        options: el.tagName === "SELECT" ? Array.from(el.options).map(o => o.text) : [],
        placeholder: el.placeholder || "",
        value: el.value || "",
      }))
      .filter(f => f.label || f.id || f.placeholder);
  }

  function isVisible(el) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isAlreadyFilled(el) {
    return el.value && el.value.trim().length > 0;
  }

  function getLabel(el) {
    // 1. id
    if (el.id) {
      const label = document.querySelector(`label[for="${el.id}"]`);
      if (label) return cleanText(label.innerText);
    }

    // 2. aria-label
    if (el.getAttribute("aria-label")) return el.getAttribute("aria-label");

    // 3. aria-labelledby
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      const labelEl = document.getElementById(labelledBy);
      if (labelEl) return cleanText(labelEl.innerText);
    }

    // 4. Wrapping <label>
    const parentLabel = el.closest("label");
    if (parentLabel) return cleanText(parentLabel.innerText);

    // 5. Sibling or nearby text — walk up to find a label-like element
    const parent = el.parentElement;
    if (parent) {
      // Look for a label or div/span sibling before this input
      const siblings = Array.from(parent.children);
      for (const sib of siblings) {
        if (sib === el) break;
        if (["LABEL", "SPAN", "DIV", "P", "H1", "H2", "H3", "H4", "LEGEND"].includes(sib.tagName)) {
          const text = cleanText(sib.innerText);
          if (text && text.length < 80) return text;
        }
      }

      // Go one level higher
      const grandparent = parent.parentElement;
      if (grandparent) {
        const gpSiblings = Array.from(grandparent.children);
        for (const sib of gpSiblings) {
          if (sib.contains(el)) break;
          if (["LABEL", "SPAN", "DIV", "P", "LEGEND"].includes(sib.tagName)) {
            const text = cleanText(sib.innerText);
            if (text && text.length < 80) return text;
          }
        }
      }
    }

    // 6. Fallback to placeholder or name
    return el.placeholder || el.name || el.id || "";
  }

  function cleanText(text) {
    if (!text) return "";
    return text.replace(/\s+/g, " ").replace(/\*/g, "").trim();
  }


  function fillGeneric(el, value) {
    el.focus();
    el.value = value;
    el.dispatchEvent(new Event("input",  { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keyup",   { bubbles: true }));
    el.blur();
  }

  function fillReact(el, value) {
    const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype, "value"
    )?.set;
    const nativeTextareaSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype, "value"
    )?.set;

    const setter = el.tagName === "TEXTAREA" ? nativeTextareaSetter : nativeInputValueSetter;
    if (setter) {
      setter.call(el, value);
    } else {
      el.value = value;
    }

    el.dispatchEvent(new Event("input",  { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));

    const inputEvent = new InputEvent("input", { bubbles: true, cancelable: true, data: value });
    el.dispatchEvent(inputEvent);
  }

  // Select dropdown — matches by text or value
  function fillSelect(el, value) {
    const options = Array.from(el.options);
    const lower = value.toLowerCase();

    // Exact match first
    let match = options.find(o => o.text.toLowerCase() === lower || o.value.toLowerCase() === lower);
    // Partial match
    if (!match) match = options.find(o => o.text.toLowerCase().includes(lower) || lower.includes(o.text.toLowerCase()));
    // Yes/No/True/False normalization
    if (!match) {
      const yesTerms = ["yes", "true", "1", "authorized", "eligible"];
      const noTerms  = ["no", "false", "0", "not authorized", "ineligible"];
      if (yesTerms.includes(lower)) match = options.find(o => yesTerms.some(t => o.text.toLowerCase().includes(t)));
      if (noTerms.includes(lower))  match = options.find(o => noTerms.some(t => o.text.toLowerCase().includes(t)));
    }

    if (match) {
      el.value = match.value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  // Platform-specific fill dispatcher
  function fillField(el, value) {
    if (!value) return;
    const strValue = String(value);

    if (el.tagName === "SELECT") {
      fillSelect(el, strValue);
      return;
    }

    if (PLATFORM === "workday" || PLATFORM === "icims" || PLATFORM === "smartrecruiters") {
      fillReact(el, strValue);
    } else {
      fillGeneric(el, strValue);
    }
  }

  let workdayObserver = null;

  function setupWorkdayObserver(filledMap) {
    if (workdayObserver) workdayObserver.disconnect();

    workdayObserver = new MutationObserver(() => {
      const newFields = collectFields();
      if (newFields.length > 0) {
        newFields.forEach(f => {
          const val = filledMap[f.label] || filledMap[f.id];
          if (val) fillField(f.element, val);
        });
      }
    });

    workdayObserver.observe(document.body, { childList: true, subtree: true });
    // Stop after 5 minutes
    setTimeout(() => workdayObserver?.disconnect(), 300_000);
  }

  // Claude API call
  async function getFilledValues(fields, profile, jobContext) {
    const fieldDescriptions = fields.map(f => {
      let desc = `- Label: "${f.label}"`;
      if (f.id) desc += ` | ID/Name: "${f.id}"`;
      if (f.type === "select" && f.options.length) desc += ` | Options: [${f.options.slice(0, 10).join(", ")}]`;
      if (f.placeholder) desc += ` | Placeholder: "${f.placeholder}"`;
      desc += ` | Type: ${f.type}`;
      return desc;
    }).join("\n");

    const prompt = `You are filling out a real job application form on behalf of a candidate.

Candidate profile:
${JSON.stringify(profile, null, 2)}

${jobContext ? `Job context (title/company/description):\n${jobContext}\n` : ""}

Form fields detected on the page:
${fieldDescriptions}

Instructions:
- Return ONLY a valid JSON object. No explanation, no markdown fences.
- Keys must be the exact Label text of each field (not the ID).
- For textarea/cover letter/additional info fields: write 2-3 direct sentences. No fluff, no "I am excited to", no buzzwords.
- For salary fields: use the candidate's salary range formatted as a plain number (e.g. "175000").
- For select/dropdown fields: return a value that matches one of the listed options exactly.
- For "how did you hear": "Online job board"
- For EEO fields (gender, ethnicity, veteran, disability): use the meta values from the profile.
- For fields you cannot map: return null and they will be skipped.
- Do not invent information not in the profile.

Return format: { "Field Label": "value", ... }`;

    const apiKey = await getApiKey();
    if (!apiKey) throw new Error("No API key configured. Open the extension popup to add your key.");

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error?.message || "API error");
    }

    const data = await res.json();
    const text = data.content?.find(b => b.type === "text")?.text || "{}";
    const clean = text.replace(/```json|```/g, "").trim();
    return JSON.parse(clean);
  }

  async function getApiKey() {
    return new Promise(resolve => {
      chrome.storage.local.get(["apiKey"], result => resolve(result.apiKey || null));
    });
  }

  async function getProfile() {
    return new Promise(resolve => {
      chrome.storage.local.get(["profile"], result => resolve(result.profile || null));
    });
  }


  function extractJobContext() {
    const titleSelectors = ["h1", "[data-qa='job-title']", ".job-title", ".posting-headline h2", "[class*='jobTitle']"];
    for (const sel of titleSelectors) {
      const el = document.querySelector(sel);
      if (el && el.innerText.trim()) return el.innerText.trim().slice(0, 200);
    }
    return document.title?.slice(0, 200) || "";
  }

  function createButton() {
    if (document.getElementById("__autofill_btn")) return;

    const btn = document.createElement("div");
    btn.id = "__autofill_btn";
    btn.innerHTML = `
      <div id="__af_inner" style="
        position: fixed; bottom: 28px; right: 28px; z-index: 2147483647;
        display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      ">
        <div id="__af_toast" style="
          display: none; background: #1a1a1a; color: #e8e8e8; font-size: 12px;
          padding: 8px 14px; border-radius: 6px; max-width: 260px; line-height: 1.5;
          border: 1px solid #333; box-shadow: 0 4px 20px rgba(0,0,0,0.4);
        "></div>
        <button id="__af_main_btn" style="
          background: #c8ff00; color: #000; border: none; border-radius: 8px;
          padding: 11px 20px; font-size: 13px; font-weight: 700; cursor: pointer;
          box-shadow: 0 4px 24px rgba(200,255,0,0.35); letter-spacing: 0.03em;
          display: flex; align-items: center; gap: 8px; transition: all 0.15s;
          white-space: nowrap;
        ">
          <span id="__af_icon">⚡</span>
          <span id="__af_label">AutoFill</span>
        </button>
      </div>
    `;
    document.body.appendChild(btn);

    document.getElementById("__af_main_btn").addEventListener("click", runFill);
  }

  function setButtonState(state, message) {
    const btn   = document.getElementById("__af_main_btn");
    const label = document.getElementById("__af_label");
    const icon  = document.getElementById("__af_icon");
    const toast = document.getElementById("__af_toast");

    if (state === "loading") {
      btn.style.background = "#1a1a1a";
      btn.style.color = "#c8ff00";
      btn.style.border = "1px solid #c8ff00";
      icon.textContent = "⏳";
      label.textContent = "Filling...";
    } else if (state === "done") {
      btn.style.background = "#c8ff00";
      btn.style.color = "#000";
      btn.style.border = "none";
      icon.textContent = "✓";
      label.textContent = message || "Done";
      setTimeout(() => {
        icon.textContent = "⚡";
        label.textContent = "AutoFill";
      }, 3000);
    } else if (state === "error") {
      btn.style.background = "#ff4444";
      btn.style.color = "#fff";
      btn.style.border = "none";
      icon.textContent = "✗";
      label.textContent = "Error";
      if (message) {
        toast.style.display = "block";
        toast.textContent = message;
        setTimeout(() => { toast.style.display = "none"; }, 5000);
      }
      setTimeout(() => {
        btn.style.background = "#c8ff00";
        btn.style.color = "#000";
        icon.textContent = "⚡";
        label.textContent = "AutoFill";
      }, 4000);
    } else {
      btn.style.background = "#c8ff00";
      btn.style.color = "#000";
      icon.textContent = "⚡";
      label.textContent = "AutoFill";
    }
  }

  async function runFill() {
    setButtonState("loading");

    try {
      const profile = await getProfile();
      if (!profile) {
        setButtonState("error", "No profile found. Open the AutoFill Jobs extension popup to set up your profile.");
        return;
      }

      const fields = collectFields();
      if (!fields.length) {
        setButtonState("error", "No fillable fields detected on this page.");
        return;
      }

      const jobContext = extractJobContext();
      const filledMap = await getFilledValues(fields, profile, jobContext);

      let filledCount = 0;

      fields.forEach(f => {
        // Match by label first, then by id
        const value = filledMap[f.label] ?? filledMap[f.id] ?? null;
        if (value && value !== "null") {
          fillField(f.element, String(value));
          filledCount++;
        }
      });

      // For Workday: keep watching for new fields as user advances through steps
      if (PLATFORM === "workday") {
        setupWorkdayObserver(filledMap);
      }

      setButtonState("done", `${filledCount}/${fields.length} filled`);

    } catch (err) {
      console.error("[AutoFill Jobs]", err);
      setButtonState("error", err.message);
    }
  }

  // Small delay to let dynamic forms finish rendering
  setTimeout(createButton, 1500);

  // Re-inject button if SPA navigation swaps the DOM
  const navObserver = new MutationObserver(() => {
    if (!document.getElementById("__autofill_btn")) {
      setTimeout(createButton, 1500);
    }
  });
  navObserver.observe(document.body, { childList: true, subtree: false });

})();
