chrome.storage.sync.get(["reviewHour", "reviewMinute", "openAgeHours"], (data) => {
  document.getElementById("reviewHour").value = data.reviewHour ?? 20;
  document.getElementById("reviewMinute").value = data.reviewMinute ?? 0;
  document.getElementById("openAgeHours").value = data.openAgeHours ?? 24;
});

document.getElementById("save").addEventListener("click", () => {
  const reviewHour = parseInt(document.getElementById("reviewHour").value);
  const reviewMinute = parseInt(document.getElementById("reviewMinute").value);
  const openAgeHours = parseInt(document.getElementById("openAgeHours").value);

  chrome.storage.sync.set({ reviewHour, reviewMinute, openAgeHours }, () => {
    chrome.runtime.sendMessage({ type: "rescheduleReview" });
    alert("Settings saved and daily review rescheduled!");
  });
});

