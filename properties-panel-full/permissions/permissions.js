import { edmsUsers, permissionGroups } from "../data/constants.js";
import { showMessageBox } from "../ui/messageBox.js";
import { showToast } from "../ui/toast.js";

// Internal state
let usersTableBody;
let permissionGroupsTableBody;
let permissionLevelDropdownContainer;
let actionButtonsContainer, applyActionButton, cancelActionButton;
let addUsersActionButtons, addUsersApplyButton, addUsersCancelButton;

let addGroupsModal, addGroupsModalCloseButton, addGroupsModalTableBody, addGroupsApplyButton, addGroupsCancelButton;
// NEW: modal search elements
let addGroupsModalSearchInput, clearAddGroupsModalSearch;

let groupSearchInput, userSearchInput, clearGroupSearchButton, clearUserSearchButton;
let manageAccessDropdown;

let userCheckboxes;
let groupCheckboxes;

let isCreatingNewGroup = false;
let newGroupNameInputRef = null;
let newGroupPermissionCheckboxes = {};
let selectedUsersForAction = new Set();
let currentlySelectedGroupRow = null;
let selectedGroupForRemoval = null;

const allUsers = []; // populated from edmsUsers with random groups
let currentDisplayedPermissions = []; // groups and users currently in the main table

// NEW: cache + selection state for the Add Groups modal (to preserve selections across filtering)
let modalGroupsCache = []; // [{ name, ... }]
let modalSelectionState = {}; // { [groupName]: { selected: boolean, level: 'Full Control'|'Contribute'|'Read'|'' } }

export function initPermissions() {
  // Cache DOM
  manageAccessDropdown = document.getElementById("manageAccessDropdown");
  usersTableBody = document.querySelector("#usersTable tbody");
  permissionGroupsTableBody = document.querySelector("#permissionGroupsTableBody tbody");
  permissionLevelDropdownContainer = document.getElementById("permissionLevelDropdownContainer");

  actionButtonsContainer = document.getElementById("actionButtonsContainer");
  applyActionButton = document.getElementById("applyActionButton");
  cancelActionButton = document.getElementById("cancelActionButton");

  addUsersActionButtons = document.getElementById("addUsersActionButtons");
  addUsersApplyButton = document.getElementById("addUsersApplyButton");
  addUsersCancelButton = document.getElementById("addUsersCancelButton");

  addGroupsModal = document.getElementById("addGroupsModal");
  addGroupsModalCloseButton = document.getElementById("addGroupsModalCloseButton");
  addGroupsModalTableBody = document.getElementById("addGroupsModalTableBody");
  addGroupsApplyButton = document.getElementById("addGroupsApplyButton");
  addGroupsCancelButton = document.getElementById("addGroupsCancelButton");

  // NEW: modal search
  addGroupsModalSearchInput = document.getElementById("addGroupsModalSearchInput");
  clearAddGroupsModalSearch = document.getElementById("clearAddGroupsModalSearch");

  groupSearchInput = document.getElementById("groupSearchInput");
  userSearchInput = document.getElementById("userSearchInput");
  clearGroupSearchButton = document.getElementById("clearGroupSearch");
  clearUserSearchButton = document.getElementById("clearUserSearch");

  // Build randomized group membership for users
  assignRandomGroupsToUsers();

  // Seed initial displayed groups
  currentDisplayedPermissions = permissionGroups
    .filter((g) =>
      ["Corporate_Admins", "Corporate_Data Management", "Corporate_IT", "Corporate_Project Management"].includes(g.name)
    )
    .map((g) => ({ ...g, type: "group" }));

  // Initial render
  populateMainPermissionGroupsTable(currentDisplayedPermissions);
  generateUsers(allUsers, false);

  // Events
  manageAccessDropdown.addEventListener("change", toggleCheckboxStates);
  manageAccessDropdown.addEventListener("click", () => manageAccessDropdown.classList.add("dropdown-outline"));
  manageAccessDropdown.addEventListener("blur", () => manageAccessDropdown.classList.remove("dropdown-outline"));

  applyActionButton.addEventListener("click", () => {
    const selectedAction = manageAccessDropdown.value;
    if (selectedAction === "create-group-users") addSelectedUsersToPermissionGroups();
    else if (selectedAction === "edit-permission-level") applyEditPermissionLevel();
    else if (selectedAction === "remove-groups-users") removeSelectedGroupOrUser();
  });

  cancelActionButton.addEventListener("click", () => {
    const selectedAction = manageAccessDropdown.value;
    if (selectedAction === "create-group-users") cancelAddUsers();
    else if (selectedAction === "edit-permission-level") cancelEditPermissionLevel();
    else if (selectedAction === "remove-groups-users") {
      groupCheckboxes.forEach((cb) => (cb.checked = false));
      selectedGroupForRemoval = null;
      manageAccessDropdown.value = "";
      toggleCheckboxStates();
      generateUsers(allUsers, false);
    }
  });

  addUsersApplyButton.addEventListener("click", addSelectedUsersToPermissionGroups);
  addUsersCancelButton.addEventListener("click", cancelAddUsers);

  addGroupsModalCloseButton.addEventListener("click", closeAddGroupsModal);
  addGroupsCancelButton.addEventListener("click", closeAddGroupsModal);
  addGroupsApplyButton.addEventListener("click", addSelectedGroupsToPermissionGroupsFromModal);

  groupSearchInput.addEventListener("input", () => populateMainPermissionGroupsTable(currentDisplayedPermissions));
  userSearchInput.addEventListener("input", () => generateUsers(allUsers, getUserCheckboxEnableState()));

  clearGroupSearchButton.addEventListener("click", () => {
    groupSearchInput.value = "";
    populateMainPermissionGroupsTable(currentDisplayedPermissions);
  });
  clearUserSearchButton.addEventListener("click", () => {
    userSearchInput.value = "";
    generateUsers(allUsers, getUserCheckboxEnableState());
  });

  // NEW: modal search listeners
  if (addGroupsModalSearchInput) {
    addGroupsModalSearchInput.addEventListener("input", handleModalSearchInput);
  }
  if (clearAddGroupsModalSearch) {
    clearAddGroupsModalSearch.addEventListener("click", () => {
      addGroupsModalSearchInput.value = "";
      handleModalSearchInput();
    });
  }
}

/* ---------- Helpers & Rendering ---------- */

function assignRandomGroupsToUsers() {
  edmsUsers.forEach((u) => {
    const user = { name: u.name ?? u, groups: [] };
    const userGroups = new Set();
    const numGroups = Math.floor(Math.random() * 3) + 1; // 1..3

    while (userGroups.size < numGroups) {
      const idx = Math.floor(Math.random() * permissionGroups.length);
      userGroups.add(permissionGroups[idx].name);
    }
    user.groups = Array.from(userGroups);
    allUsers.push(user);
  });
}

function generateUsers(usersToDisplay, enableCheckboxes = false) {
  usersTableBody.innerHTML = "";
  const term = (userSearchInput.value || "").toLowerCase();
  const filtered = usersToDisplay.filter((u) => u.name.toLowerCase().includes(term));

  filtered.forEach((user) => {
    const disabledAttr = enableCheckboxes ? "" : "disabled";
    const opacityClass = enableCheckboxes ? "" : "opacity-50 cursor-not-allowed";
    const isChecked = selectedUsersForAction.has(user.name) ? "checked" : "";

    const row = document.createElement("tr");
    row.dataset.groups = user.groups.join(",");
    row.innerHTML = `
      <td class="py-2 px-3 text-left user-checkbox-cell">
        <input type="checkbox" data-username="${user.name}" ${disabledAttr} ${isChecked} class="${opacityClass}">
      </td>
      <td class="py-2 px-3 text-left">${user.name}</td>
    `;
    usersTableBody.appendChild(row);
  });

  userCheckboxes = document.querySelectorAll('#usersTable tbody input[type="checkbox"]');
  userCheckboxes.forEach((checkbox) => {
    checkbox.removeEventListener("change", handleUserCheckboxChange);
    checkbox.addEventListener("change", handleUserCheckboxChange);
  });

  clearUserSearchButton.style.display = userSearchInput.value.length > 0 ? "block" : "none";
}

function handleUserCheckboxChange(e) {
  const userName = e.target.dataset.username;
  if (e.target.checked) selectedUsersForAction.add(userName);
  else selectedUsersForAction.delete(userName);
}

function getUserCheckboxEnableState() {
  return isCreatingNewGroup || manageAccessDropdown.value === "add-users";
}

function filterUsersBySelectedGroups(event) {
  const clicked = event.target;

  groupCheckboxes.forEach((cb) => {
    if (cb !== clicked) cb.checked = false;
  });

  const selectedGroupNames = [];
  if (clicked.checked) {
    const name = clicked.closest("tr").querySelector("td:nth-child(2)").textContent.trim();
    selectedGroupNames.push(name);
  }

  let filtered = [];
  if (selectedGroupNames.length === 0) filtered = allUsers;
  else filtered = allUsers.filter((u) => u.groups.some((g) => selectedGroupNames.includes(g)));

  generateUsers(filtered, false);
}

function populateMainPermissionGroupsTable(itemsToDisplay) {
  permissionGroupsTableBody.innerHTML = "";
  const term = (groupSearchInput.value || "").toLowerCase();
  const filtered = itemsToDisplay.filter((i) => i.name.toLowerCase().includes(term));

  filtered.forEach((item) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-2 px-3 text-left group-checkbox-cell"><input type="checkbox"></td>
      <td class="py-2 px-3">${item.name}</td>
      <td class="py-2 px-3 text-center"><input type="checkbox" ${item.fullControl ? "checked" : ""} disabled class="opacity-50 cursor-not-allowed"></td>
      <td class="py-2 px-3 text-center"><input type="checkbox" ${item.contribute ? "checked" : ""} disabled class="opacity-50 cursor-not-allowed"></td>
      <td class="py-2 px-3 text-center"><input type="checkbox" ${item.read ? "checked" : ""} disabled class="opacity-50 cursor-not-allowed"></td>
    `;
    permissionGroupsTableBody.appendChild(row);
  });

  groupCheckboxes = document.querySelectorAll('#permissionGroupsTableBody tbody td.group-checkbox-cell input[type="checkbox"]');
  groupCheckboxes.forEach((cb) => {
    cb.removeEventListener("change", handleMainGroupCheckboxChange);
    cb.addEventListener("change", handleMainGroupCheckboxChange);
  });

  clearGroupSearchButton.style.display = groupSearchInput.value.length > 0 ? "block" : "none";
}

function addEditableGroupRow() {
  removeEditableGroupRow();

  const newRow = document.createElement("tr");
  newRow.id = "newGroupCreationRow";
  newRow.innerHTML = `
    <td class="py-2 px-3 text-left group-checkbox-cell">
      <input type="checkbox" disabled class="opacity-50 cursor-not-allowed">
    </td>
    <td class="py-2 px-3">
      <input type="text" id="newGroupNameInput" placeholder="Enter new group name"
             class="px-2 py-1 border border-gray-300 rounded-md text-sm w-full new-group-input-outline">
    </td>
    <td class="py-2 px-3 text-center"><input type="checkbox" id="newGroupFullControl" disabled class="opacity-50 cursor-not-allowed"></td>
    <td class="py-2 px-3 text-center"><input type="checkbox" id="newGroupContribute" disabled class="opacity-50 cursor-not-allowed"></td>
    <td class="py-2 px-3 text-center"><input type="checkbox" id="newGroupRead" disabled class="opacity-50 cursor-not-allowed"></td>
  `;
  permissionGroupsTableBody.prepend(newRow);

  newGroupNameInputRef = document.getElementById("newGroupNameInput");
  newGroupPermissionCheckboxes = {
    fullControl: document.getElementById("newGroupFullControl"),
    contribute: document.getElementById("newGroupContribute"),
    read: document.getElementById("newGroupRead"),
  };

  newGroupNameInputRef.addEventListener("input", () => {
    const isNameEntered = newGroupNameInputRef.value.trim().length > 0;
    Object.values(newGroupPermissionCheckboxes).forEach((cb) => {
      cb.disabled = !isNameEntered;
      if (isNameEntered) cb.classList.remove("opacity-50", "cursor-not-allowed");
      else {
        cb.classList.add("opacity-50", "cursor-not-allowed");
        cb.checked = false;
      }
    });
    checkNewGroupPermissionAndEnableUsers();
  });

  const arr = [
    newGroupPermissionCheckboxes.fullControl,
    newGroupPermissionCheckboxes.contribute,
    newGroupPermissionCheckboxes.read,
  ];
  arr.forEach((cb) => {
    cb.addEventListener("change", (e) => {
      if (e.target.checked) {
        arr.forEach((other) => {
          if (other !== e.target) other.checked = false;
        });
      }
      checkNewGroupPermissionAndEnableUsers();
    });
  });
}

function checkNewGroupPermissionAndEnableUsers() {
  const hasName = newGroupNameInputRef && newGroupNameInputRef.value.trim().length > 0;
  const permSelected =
    newGroupPermissionCheckboxes.fullControl?.checked ||
    newGroupPermissionCheckboxes.contribute?.checked ||
    newGroupPermissionCheckboxes.read?.checked;

  generateUsers(allUsers, hasName && permSelected);
}

function removeEditableGroupRow() {
  const existing = document.getElementById("newGroupCreationRow");
  if (existing) existing.remove();
  newGroupNameInputRef = null;
  newGroupPermissionCheckboxes = {};
}

/* ---------- Add Groups Modal (with search) ---------- */

function showAddGroupsModal() {
  // Build base list (exclude already-present groups)
  const groupsForModal = permissionGroups.filter(
    (g) => !currentDisplayedPermissions.some((item) => item.name === g.name && item.type === "group")
  );

  // Sort the groups as before
  groupsForModal.sort((a, b) => {
    const prefixOrder = ["Annex 1", "Annex 2", "Annex 3", "Annex 4", "Corporate"];
    const getPrefix = (name) => {
      if (name.startsWith("Annex 1")) return "Annex 1";
      if (name.startsWith("Annex 2")) return "Annex 2";
      if (name.startsWith("Annex 3")) return "Annex 3";
      if (name.startsWith("Annex 4")) return "Annex 4";
      if (name.startsWith("Corporate")) return "Corporate";
      return name;
    };
    const iA = prefixOrder.indexOf(getPrefix(a.name));
    const iB = prefixOrder.indexOf(getPrefix(b.name));
    if (iA !== iB) return iA - iB;
    return a.name.localeCompare(b.name);
  });

  // Cache & reset selection state
  modalGroupsCache = groupsForModal;
  modalSelectionState = {}; // clear prior selections on open

  // Reset search UI
  if (addGroupsModalSearchInput) {
    addGroupsModalSearchInput.value = "";
  }
  if (clearAddGroupsModalSearch) {
    clearAddGroupsModalSearch.style.display = "none";
  }

  // Initial render
  renderAddGroupsModalTable(modalGroupsCache);

  // Show modal
  addGroupsModal.classList.remove("hidden");
}

function handleModalSearchInput() {
  const term = (addGroupsModalSearchInput.value || "").toLowerCase();
  if (clearAddGroupsModalSearch) {
    clearAddGroupsModalSearch.style.display = term.length > 0 ? "block" : "none";
  }
  const filtered = modalGroupsCache.filter((g) => g.name.toLowerCase().includes(term));
  renderAddGroupsModalTable(filtered);
}

function renderAddGroupsModalTable(list) {
  addGroupsModalTableBody.innerHTML = "";

  list.forEach((group) => {
    const state = modalSelectionState[group.name] || { selected: false, level: "" };

    const row = document.createElement("tr");
    row.innerHTML = `
      <td class="py-2 px-3 text-left group-checkbox-cell"><input type="checkbox"></td>
      <td class="py-2 px-3">${group.name}</td>
      <td class="py-2 px-3 text-center"><input type="checkbox"></td>
      <td class="py-2 px-3 text-center"><input type="checkbox"></td>
      <td class="py-2 px-3 text-center"><input type="checkbox"></td>
    `;
    addGroupsModalTableBody.appendChild(row);

    const selectCb = row.querySelector("td:nth-child(1) input");
    const full = row.querySelector("td:nth-child(3) input");
    const contrib = row.querySelector("td:nth-child(4) input");
    const read = row.querySelector("td:nth-child(5) input");

    // Restore state
    selectCb.checked = state.selected;

    const enablePerms = (enabled) => {
      [full, contrib, read].forEach((cb) => {
        cb.disabled = !enabled;
        cb.classList.toggle("opacity-50", !enabled);
        cb.classList.toggle("cursor-not-allowed", !enabled);
        if (!enabled) cb.checked = false;
      });
    };

    enablePerms(state.selected);

    if (state.level === "Full Control") full.checked = true;
    else if (state.level === "Contribute") contrib.checked = true;
    else if (state.level === "Read") read.checked = true;

    // Handlers
    selectCb.addEventListener("change", () => {
      modalSelectionState[group.name] = modalSelectionState[group.name] || { selected: false, level: "" };
      modalSelectionState[group.name].selected = selectCb.checked;

      if (!selectCb.checked) {
        modalSelectionState[group.name].level = "";
      }
      enablePerms(selectCb.checked);
    });

    const onPermChange = (changedCb, levelName) => {
      return () => {
        // Single select behavior
        [full, contrib, read].forEach((cb) => {
          if (cb !== changedCb) cb.checked = false;
        });

        // If a permission is chosen, ensure the row is selected
        if (changedCb.checked && !selectCb.checked) {
          selectCb.checked = true;
          enablePerms(true);
        }

        modalSelectionState[group.name] = modalSelectionState[group.name] || { selected: false, level: "" };
        modalSelectionState[group.name].selected = selectCb.checked;

        if (changedCb.checked) modalSelectionState[group.name].level = levelName;
        else modalSelectionState[group.name].level = "";
      };
    };

    full.addEventListener("change", onPermChange(full, "Full Control"));
    contrib.addEventListener("change", onPermChange(contrib, "Contribute"));
    read.addEventListener("change", onPermChange(read, "Read"));
  });
}

function addSelectedGroupsToPermissionGroupsFromModal() {
  const entries = Object.entries(modalSelectionState).filter(([, v]) => v.selected);
  let hasError = false;
  const addedGroupsInfo = [];

  // Validate permission levels
  for (const [groupName, st] of entries) {
    if (!st.level) {
      showMessageBox(`Please select a permission level for group: ${groupName}`);
      hasError = true;
      break; // show one message at a time (same behavior pattern as before)
    }
  }

  if (!hasError) {
    for (const [groupName, st] of entries) {
      const exists = currentDisplayedPermissions.some((i) => i.name === groupName && i.type === "group");
      if (!exists) {
        currentDisplayedPermissions.push({
          name: groupName,
          type: "group",
          fullControl: st.level === "Full Control",
          contribute: st.level === "Contribute",
          read: st.level === "Read",
        });
        addedGroupsInfo.push(`${groupName} (${st.level})`);
      }
    }

    if (addedGroupsInfo.length > 0) {
      showMessageBox(`The following groups have been added: \n${addedGroupsInfo.join("\n")}`);
    } else {
      showMessageBox("No new groups were added (they might already exist or no groups were selected with a permission level).");
    }

    // Re-populate main table & close modal
    populateMainPermissionGroupsTable(currentDisplayedPermissions);
    addGroupsModal.classList.add("hidden");
    manageAccessDropdown.value = "";
    toggleCheckboxStates();
  }
}

function closeAddGroupsModal() {
  addGroupsModal.classList.add("hidden");
  manageAccessDropdown.value = "";
  toggleCheckboxStates();
}

/* ---------- Other actions ---------- */

function addSelectedUsersToPermissionGroups() {
  let selectedPermissionLevel = "";

  if (isCreatingNewGroup) {
    if (newGroupPermissionCheckboxes.fullControl?.checked) selectedPermissionLevel = "full-control";
    else if (newGroupPermissionCheckboxes.contribute?.checked) selectedPermissionLevel = "contribute";
    else if (newGroupPermissionCheckboxes.read?.checked) selectedPermissionLevel = "read";
  } else {
    selectedPermissionLevel = document.getElementById("permissionLevelDropdown").value;
  }

  if (!selectedPermissionLevel) {
    showMessageBox("Please select a permission level.");
    return;
  }

  const selectedUserNames = Array.from(selectedUsersForAction);
  if (selectedUserNames.length === 0) {
    showMessageBox("Please select at least one user to add.");
    return;
  }

  if (isCreatingNewGroup) {
    const newGroupName = newGroupNameInputRef.value.trim();
    if (!newGroupName) {
      showMessageBox("Please enter a name for the new group.");
      return;
    }
    if (currentDisplayedPermissions.some((i) => i.name === newGroupName && i.type === "group")) {
      showMessageBox(`Group name "${newGroupName}" already exists. Please choose a different name.`);
      return;
    }

    const newGroup = {
      name: newGroupName,
      type: "group",
      fullControl: selectedPermissionLevel === "full-control",
      contribute: selectedPermissionLevel === "contribute",
      read: selectedPermissionLevel === "read",
    };
    currentDisplayedPermissions.push(newGroup);

    selectedUserNames.forEach((userName) => {
      const user = allUsers.find((u) => u.name === userName);
      if (user && !user.groups.includes(newGroup.name)) user.groups.push(newGroup.name);
    });

    showMessageBox(`New group "${newGroupName}" created and selected users added.`);
    populateMainPermissionGroupsTable(currentDisplayedPermissions);
  } else {
    selectedUserNames.forEach((userName) => {
      const userAlreadyInTable = currentDisplayedPermissions.some((i) => i.name === userName && i.type === "user");
      if (!userAlreadyInTable) {
        currentDisplayedPermissions.push({
          name: userName,
          type: "user",
          fullControl: selectedPermissionLevel === "full-control",
          contribute: selectedPermissionLevel === "contribute",
          read: selectedPermissionLevel === "read",
        });
      }
    });
    showMessageBox(`Selected users have been added.`);
    populateMainPermissionGroupsTable(currentDisplayedPermissions);
  }

  cancelAddUsers();
}

function cancelAddUsers() {
  selectedUsersForAction.clear();
  if (isCreatingNewGroup) {
    removeEditableGroupRow();
    isCreatingNewGroup = false;
  }
  manageAccessDropdown.value = "";
  toggleCheckboxStates();
  generateUsers(allUsers, false);
}

function applyEditPermissionLevel() {
  if (!currentlySelectedGroupRow) {
    showMessageBox("No group selected for editing permission level.");
    return;
  }

  const groupName = currentlySelectedGroupRow.querySelector("td:nth-child(2)").textContent.trim();
  const full = currentlySelectedGroupRow.querySelector("td:nth-child(3) input");
  const contrib = currentlySelectedGroupRow.querySelector("td:nth-child(4) input");
  const read = currentlySelectedGroupRow.querySelector("td:nth-child(5) input");

  let level = "";
  if (full.checked) level = "full-control";
  else if (contrib.checked) level = "contribute";
  else if (read.checked) level = "read";

  if (!level) {
    showMessageBox(`Please select a new permission level for "${groupName}".`);
    return;
  }

  const idx = currentDisplayedPermissions.findIndex((i) => i.name === groupName);
  if (idx !== -1) {
    currentDisplayedPermissions[idx].fullControl = level === "full-control";
    currentDisplayedPermissions[idx].contribute = level === "contribute";
    currentDisplayedPermissions[idx].read = level === "read";
    showMessageBox(`Permission level for "${groupName}" updated to "${level.replace("-", " ")}".`);
  } else {
    console.error("Item not found:", groupName);
    showMessageBox("Error: Could not update permission level. Item not found.");
  }

  cancelEditPermissionLevel();
}

function cancelEditPermissionLevel() {
  groupCheckboxes.forEach((cb) => (cb.checked = false));

  const allPermCbs = permissionGroupsTableBody.querySelectorAll('input[type="checkbox"]:not(.group-checkbox-cell input)');
  allPermCbs.forEach((cb) => {
    cb.disabled = true;
    cb.classList.add("opacity-50", "cursor-not-allowed");
    cb.classList.remove("dropdown-outline");
  });

  currentlySelectedGroupRow = null;
  manageAccessDropdown.value = "";
  toggleCheckboxStates();
  populateMainPermissionGroupsTable(currentDisplayedPermissions);
  generateUsers(allUsers, false);
}

function removeSelectedGroupOrUser() {
  if (!selectedGroupForRemoval) {
    showMessageBox("Please select a group or user to remove.");
    return;
  }

  const nameToRemove = selectedGroupForRemoval;
  const initialCount = currentDisplayedPermissions.length;
  currentDisplayedPermissions = currentDisplayedPermissions.filter((i) => i.name !== nameToRemove);

  if (currentDisplayedPermissions.length < initialCount) showMessageBox(`"${nameToRemove}" has been removed.`);
  else showMessageBox(`Error: "${nameToRemove}" could not be found or removed.`);

  selectedGroupForRemoval = null;
  populateMainPermissionGroupsTable(currentDisplayedPermissions);
  manageAccessDropdown.value = "";
  toggleCheckboxStates();
}

function toggleCheckboxStates() {
  const action = manageAccessDropdown.value;

  applyActionButton.textContent = "Apply";
  applyActionButton.classList.remove("remove-button-active");

  selectedUsersForAction.clear();
  addGroupsModal.classList.add("hidden");

  isCreatingNewGroup = false;
  removeEditableGroupRow();

  actionButtonsContainer.classList.add("hidden");
  applyActionButton.classList.add("hidden");
  cancelActionButton.classList.add("hidden");

  addUsersActionButtons.classList.add("hidden");
  addUsersApplyButton.classList.add("hidden");
  addUsersCancelButton.classList.add("hidden");

  permissionLevelDropdownContainer.classList.add("hidden");

  const allPermCbs = permissionGroupsTableBody.querySelectorAll('input[type="checkbox"]:not(.group-checkbox-cell input)');
  allPermCbs.forEach((cb) => {
    cb.disabled = true;
    cb.classList.add("opacity-50", "cursor-not-allowed");
    cb.classList.remove("dropdown-outline");
  });

  groupCheckboxes.forEach((cb) => {
    cb.checked = false;
    if (action === "add-users" || action === "add-groups" || action === "create-group-users") {
      cb.setAttribute("disabled", "true");
      cb.classList.add("opacity-50", "cursor-not-allowed");
    } else {
      cb.removeAttribute("disabled");
      cb.classList.remove("opacity-50", "cursor-not-allowed");
    }
  });

  if (action === "add-users") {
    generateUsers(allUsers, true);
    permissionLevelDropdownContainer.classList.remove("hidden");
    addUsersActionButtons.classList.remove("hidden");
    addUsersApplyButton.classList.remove("hidden");
    addUsersCancelButton.classList.remove("hidden");
  } else if (action === "add-groups") {
    generateUsers(allUsers, false);
    showAddGroupsModal();
  } else if (action === "create-group-users") {
    isCreatingNewGroup = true;
    addEditableGroupRow();
    generateUsers(allUsers, false);
    actionButtonsContainer.classList.remove("hidden");
    applyActionButton.classList.remove("hidden");
    cancelActionButton.classList.remove("hidden");
  } else if (action === "edit-permission-level") {
    generateUsers(allUsers, false);
    actionButtonsContainer.classList.remove("hidden");
    applyActionButton.classList.remove("hidden");
    cancelActionButton.classList.remove("hidden");
  } else if (action === "remove-groups-users") {
    groupCheckboxes.forEach((cb) => {
      cb.removeAttribute("disabled");
      cb.classList.remove("opacity-50", "cursor-not-allowed");
    });
    generateUsers(allUsers, false);
    actionButtonsContainer.classList.remove("hidden");
    applyActionButton.textContent = "Remove";
    applyActionButton.classList.remove("hidden");
    applyActionButton.classList.add("remove-button-active");
    cancelActionButton.classList.remove("hidden");
  } else {
    generateUsers(allUsers, false);
  }
}

function handleMainGroupCheckboxChange(event) {
  const clicked = event.target;
  const action = manageAccessDropdown.value;

  if (action === "edit-permission-level") {
    groupCheckboxes.forEach((cb) => {
      if (cb !== clicked) cb.checked = false;
    });

    const allPermCbs = permissionGroupsTableBody.querySelectorAll('input[type="checkbox"]:not(.group-checkbox-cell input)');
    allPermCbs.forEach((cb) => {
      cb.disabled = true;
      cb.classList.add("opacity-50", "cursor-not-allowed");
      cb.classList.remove("dropdown-outline");
    });

    if (clicked.checked) {
      currentlySelectedGroupRow = clicked.closest("tr");
      const permCbs = currentlySelectedGroupRow.querySelectorAll('td input[type="checkbox"]:not(.group-checkbox-cell input)');
      permCbs.forEach((cb) => {
        cb.disabled = false;
        cb.classList.remove("opacity-50", "cursor-not-allowed");
        cb.classList.add("dropdown-outline");
      });

      const full = currentlySelectedGroupRow.querySelector("td:nth-child(3) input");
      const contrib = currentlySelectedGroupRow.querySelector("td:nth-child(4) input");
      const read = currentlySelectedGroupRow.querySelector("td:nth-child(5) input");

      [full, contrib, read].forEach((cb) => {
        cb.removeEventListener("change", handleRowPermissionCheckboxChange);
        cb.addEventListener("change", handleRowPermissionCheckboxChange);
      });

      const groupName = currentlySelectedGroupRow.querySelector("td:nth-child(2)").textContent.trim();
      const filteredUsers = allUsers.filter((u) => u.groups.includes(groupName));
      generateUsers(filteredUsers, false);
    } else {
      currentlySelectedGroupRow = null;
      generateUsers(allUsers, false);
    }
  } else if (action === "remove-groups-users") {
    groupCheckboxes.forEach((cb) => {
      if (cb !== clicked) cb.checked = false;
    });
    if (clicked.checked) {
      selectedGroupForRemoval = clicked.closest("tr").querySelector("td:nth-child(2)").textContent.trim();
      const filteredUsers = allUsers.filter((u) => u.groups.includes(selectedGroupForRemoval));
      generateUsers(filteredUsers, false);
    } else {
      selectedGroupForRemoval = null;
      generateUsers(allUsers, false);
    }
  } else {
    filterUsersBySelectedGroups(event);
  }
}

function handleRowPermissionCheckboxChange(event) {
  const clicked = event.target;
  const row = clicked.closest("tr");
  const permCbs = row.querySelectorAll('td input[type="checkbox"]:not(.group-checkbox-cell input)');
  if (clicked.checked) {
    permCbs.forEach((cb) => {
      if (cb !== clicked) cb.checked = false;
    });
  }
}
