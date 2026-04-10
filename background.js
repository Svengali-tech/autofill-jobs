// Service worker — currently minimal. 
// Future: could handle API calls here to avoid CORS issues on certain sites.

chrome.runtime.onInstalled.addListener(() => {
  console.log("[AutoFill Jobs] Extension installed.");
});
