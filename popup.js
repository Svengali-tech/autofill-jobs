function TabSwitcher() {
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
  });
});
}

let experiences = [];

function renderExperiences() {
  const list = document.getElementById("exp-list");
  list.innerHTML = "";
  experiences.forEach((exp, i) => {
    const block = document.createElement("div");
    block.className = "exp-block";
    block.innerHTML = `
      <button class="remove-btn" data-i="${i}">✕ remove</button>
      <input type="text" placeholder="Job Title" value="${exp.title || ""}" data-field="title" data-i="${i}" />
      <input type="text" placeholder="Company" value="${exp.company || ""}" data-field="company" data-i="${i}" />
      <div class="row">
        <input type="text" placeholder="Start (YYYY-MM)" value="${exp.start || ""}" data-field="start" data-i="${i}" />
        <input type="text" placeholder="End (YYYY-MM or Present)" value="${exp.end || ""}" data-field="end" data-i="${i}" />
      </div>
      <input type="text" placeholder="Location" value="${exp.location || ""}" data-field="location" data-i="${i}" />
      <textarea placeholder="Key achievements & responsibilities..." data-field="description" data-i="${i}">${exp.description || ""}</textarea>
    `;
    list.appendChild(block);
  });

function removeButton() {
  list.querySelectorAll(".remove-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      experiences.splice(Number(btn.dataset.i), 1);
      renderExperiences();
    });
  });
}

function liveUpdate() {
  list.querySelectorAll("input, textarea").forEach(el => {
    el.addEventListener("input", () => {
      const i = Number(el.dataset.i);
      experiences[i][el.dataset.field] = el.value;
    });
  });
}

document.getElementById("add-exp").addEventListener("click", () => {
  experiences.push({ title: "", company: "", start: "", end: "Present", location: "", description: "" });
  renderExperiences();
});

document.getElementById("save-exp").addEventListener("click", () => {
  chrome.storage.local.get(["profile"], result => {
    const profile = result.profile || {};
    profile.experience = experiences;
    chrome.storage.local.set({ profile }, () => {
      showStatus("exp-status", "Saved ✓");
    });
  });
});


function showStatus(id, message) {
  const el = document.getElementById(id);
  el.textContent = message;
  setTimeout(() => { el.textContent = ""; }, 2500);
}

document.getElementById("save-profile").addEventListener("click", () => {
  const skillsRaw = document.getElementById("skills").value;
  const skills = skillsRaw.split(",").map(s => s.trim()).filter(Boolean);

  chrome.storage.local.get(["profile"], result => {
    const existing = result.profile || {};
    const profile = {
      ...existing,
      personal: {
        firstName:  document.getElementById("firstName").value,
        lastName:   document.getElementById("lastName").value,
        email:      document.getElementById("email").value,
        phone:      document.getElementById("phone").value,
        city:       document.getElementById("city").value,
        state:      document.getElementById("state").value,
        zip:        document.getElementById("zip").value,
        country:    document.getElementById("country").value,
        linkedin:   document.getElementById("linkedin").value,
        github:     document.getElementById("github").value,
        website:    document.getElementById("website").value,
      },
      summary: document.getElementById("summary").value,
      skills,
      education: [{
        degree:  document.getElementById("degree").value,
        school:  document.getElementById("school").value,
        year:    document.getElementById("gradYear").value,
        gpa:     document.getElementById("gpa").value,
      }],
      salary: {
        min: Number(document.getElementById("salaryMin").value) || 0,
        max: Number(document.getElementById("salaryMax").value) || 0,
      },
      meta: {
        ...(existing.meta || {}),
        authorized:       document.getElementById("authorized").value,
        requireSponsorship: document.getElementById("sponsorship").value,
        noticePeriod:     document.getElementById("noticePeriod").value,
      }
    };

    chrome.storage.local.set({ profile }, () => {
      showStatus("profile-status", "Saved ✓");
    });
  });
});

document.getElementById("save-settings").addEventListener("click", () => {
  const apiKey = document.getElementById("apiKey").value.trim();

  chrome.storage.local.get(["profile"], result => {
    const profile = result.profile || {};
    profile.meta = {
      ...(profile.meta || {}),
      veteran:    document.getElementById("veteran").value,
      disability: document.getElementById("disability").value,
      gender:     document.getElementById("gender").value,
      ethnicity:  document.getElementById("ethnicity").value,
    };

    const updates = { profile };
    if (apiKey) updates.apiKey = apiKey;

    chrome.storage.local.set(updates, () => {
      showStatus("settings-status", "Saved ✓");
    });
  });
});

function loadSavedData() {
  chrome.storage.local.get(["profile", "apiKey"], result => {
    const p = result.profile;
    if (!p) return;

    const set = (id, val) => { const el = document.getElementById(id); if (el && val) el.value = val; };

    if (p.personal) {
      set("firstName", p.personal.firstName);
      set("lastName",  p.personal.lastName);
      set("email",     p.personal.email);
      set("phone",     p.personal.phone);
      set("city",      p.personal.city);
      set("state",     p.personal.state);
      set("zip",       p.personal.zip);
      set("country",   p.personal.country);
      set("linkedin",  p.personal.linkedin);
      set("github",    p.personal.github);
      set("website",   p.personal.website);
    }

    set("summary",    p.summary);
    set("skills",     (p.skills || []).join(", "));
    set("salaryMin",  p.salary?.min);
    set("salaryMax",  p.salary?.max);

    if (p.education?.[0]) {
      set("degree",   p.education[0].degree);
      set("school",   p.education[0].school);
      set("gradYear", p.education[0].year);
      set("gpa",      p.education[0].gpa);
    }

    if (p.meta) {
      set("authorized",   p.meta.authorized);
      set("sponsorship",  p.meta.requireSponsorship);
      set("noticePeriod", p.meta.noticePeriod);
      set("veteran",      p.meta.veteran);
      set("disability",   p.meta.disability);
      set("gender",       p.meta.gender);
      set("ethnicity",    p.meta.ethnicity);
    }

    if (p.experience) {
      experiences = p.experience;
      renderExperiences();
    }

    if (result.apiKey) {
      document.getElementById("apiKey").value = result.apiKey;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  TabSwitcher();
  loadSavedData();
});
}
