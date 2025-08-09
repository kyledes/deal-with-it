let tabData = {};
let SETTINGS = {
  reviewHour: 17, // default: 5 PM
  reviewMinute: 15,
  openAgeHours: 24 // tabs older than 24 hours will be reviewed
};

// Load settings from storage
chrome.storage.sync.get(["reviewHour", "reviewMinute", "openAgeHours"], (data) => {
  SETTINGS = { ...SETTINGS, ...data };
  scheduleDailyReview();
});

// Track tab creation
chrome.tabs.onCreated.addListener((tab) => {
  tabData[tab.id] = {
    openTime: Date.now(),
    lastActive: Date.now(),
    active: false
  };
});

// Track tab activation changes
chrome.tabs.onActivated.addListener((activeInfo) => {
  const now = Date.now();
  for (const [id, info] of Object.entries(tabData)) {
    if (parseInt(id) === activeInfo.tabId) {
      info.active = true;
      info.lastActive = now;
    } else {
      info.active = false;
    }
  }
});

// Clean up when tabs are closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete tabData[tabId];
});

// Schedule the daily alarm
function scheduleDailyReview() {
  chrome.alarms.clear("dailyReview", () => {
    const now = new Date();
    const alarmTime = new Date();
    alarmTime.setHours(SETTINGS.reviewHour, SETTINGS.reviewMinute, 0, 0);

    // If the time today has passed, schedule for tomorrow
    if (alarmTime <= now) {
      alarmTime.setDate(alarmTime.getDate() + 1);
    }

    const delayMinutes = (alarmTime.getTime() - now.getTime()) / 60000;

    chrome.alarms.create("dailyReview", { delayInMinutes: delayMinutes, periodInMinutes: 1440 }); // Repeat daily
  });
}

// When alarm triggers, open a review UI
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "dailyReview") {
    // Open popup.html (or a dedicated review.html) in a new window
    chrome.windows.create({
      url: "popup.html", // Or a special review page
      type: "popup",
      width: 500,
      height: 600
    });
  }
});

// For use by popup.js to get current tabData
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "getOldTabs") {
    const cutoff = Date.now() - SETTINGS.openAgeHours * 60 * 60 * 1000;
    chrome.tabs.query({}, (tabs) => {
      const oldTabs = tabs.filter(tab => {
        const info = tabData[tab.id];
        return info && info.openTime < cutoff;
      });
      sendResponse({ oldTabs });
    });
    return true; // Keep channel open for async sendResponse
  }
});

