const tabListEl = document.getElementById("tabList");
const noneEl = document.getElementById("none");
const batchActionsEl = document.getElementById("batchActions");
let oldTabsGlobal = [];

// Request old tabs from background script
chrome.runtime.sendMessage({ type: "getOldTabs" }, (response) => {
  oldTabsGlobal = response.oldTabs || [];

  if (oldTabsGlobal.length === 0) {
    noneEl.style.display = "block";
    return;
  }

  batchActionsEl.style.display = "flex";

  oldTabsGlobal.forEach(tab => {
    const div = document.createElement("div");
    div.className = "tab-item";
    div.innerHTML = `
      <span class="title" title="${tab.title}">${tab.title}</span>
      <button data-id="${tab.id}" data-action="bookmark">🔖</button>
      <button data-id="${tab.id}" data-action="close">❌</button>
      <button data-id="${tab.id}" data-action="ignore">🙈</button>
    `;
    tabListEl.appendChild(div);
  });
});

// Handle per-tab actions
tabListEl.addEventListener("click", (e) => {
  if (e.target.tagName !== "BUTTON") return;
  const tabId = Number(e.target.getAttribute("data-id"));
  const action = e.target.getAttribute("data-action");

  if (action === "bookmark") {
    chrome.tabs.get(tabId, (t) => {
      if (t) chrome.bookmarks.create({ title: t.title, url: t.url });
    });

  } else if (action === "close") {
    chrome.tabs.remove(tabId);

  } else if (action === "ignore") {
    e.target.parentElement.remove();
    checkEmptyList();
  }
});

// Batch actions
document.getElementById("bookmarkAll").addEventListener("click", () => {
  oldTabsGlobal.forEach(tab => {
    chrome.bookmarks.create({ title: tab.title, url: tab.url });
  });
});

document.getElementById("closeAll").addEventListener("click", () => {
  const ids = oldTabsGlobal.map(t => t.id);
  chrome.tabs.remove(ids);
});

// Archive All with organized folder structure
document.getElementById("archiveAll").addEventListener("click", () => {
  const todayStr = new Date().toISOString().split("T")[0]; // e.g., "2025-08-09"

  // Step 1: Find or create "Archived Tabs" parent folder
  chrome.bookmarks.search({ title: "Archived Tabs" }, (results) => {
    let parentFolderId;

    if (results && results.length > 0) {
      parentFolderId = results[0].id;
      createDateFolder(parentFolderId, todayStr);
    } else {
      chrome.bookmarks.create({ title: "Archived Tabs" }, (parentFolder) => {
        parentFolderId = parentFolder.id;
        createDateFolder(parentFolderId, todayStr);
      });
    }
  });

  function createDateFolder(parentId, dateName) {
    // Step 2: Create subfolder for today's date
    chrome.bookmarks.create({ parentId: parentId, title: dateName }, (dateFolder) => {
      // Step 3: Add each old tab into the date folder
      oldTabsGlobal.forEach(tab => {
        chrome.bookmarks.create({
          parentId: dateFolder.id,
          title: tab.title,
          url: tab.url
        });
      });

      // Step 4: Close old tabs
      const ids = oldTabsGlobal.map(t => t.id);
      chrome.tabs.remove(ids);
    });
  }
});

function checkEmptyList() {
  if (tabListEl.children.length === 0) {
    batchActionsEl.style.display = "none";
    noneEl.style.display = "block";
  }
}

