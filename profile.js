// Stored in chrome.storage.local — never leaves the browser except for the Claude API call.
function getDefaultProfile() {}

const DEFAULT_PROFILE = {
  personal: {
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    city: "",
    state: "",
    zip: "",
    country: "United States",
    linkedin: "",
    github: "",
    website: "",
  },
  summary: "",
  experience: [
    {
      title: "",
      company: "",
      start: "",       // "YYYY-MM"
      end: "",         // "YYYY-MM" or "Present"
      location: "",
      description: "",
    }
  ],
  education: [
    {
      degree: "",
      school: "",
      year: "",
      gpa: "",
    }
  ],
  skills: [],
  salary: {
    min: 0,
    max: 0,
    current: 0,
  },
  meta: {
    authorized: "Yes",          // US work authorization
    requireSponsorship: "No",
    veteran: "No",
    disability: "Prefer not to say",
    gender: "Prefer not to say",
    ethnicity: "Prefer not to say",
    howDidYouHear: "Online job board",
    noticePeriod: "2 weeks",
    willingToRelocate: "No",
    remotePreference: "Remote or Hybrid",
  }
};
