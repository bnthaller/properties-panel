// categories.js

import { CATEGORY_METADATA } from "../data/constants.js";
import { showToast } from "../ui/toast.js";
import { CATEGORY_SCHEMAS } from "./categorySchemas.js";

let availableCategoriesDropdown;
let appliedCategoriesBody;
let categoryViewBody;

// Single source of truth for toggle-only categories
const TOGGLE_CATEGORIES = new Set([
  "Annex 2 DAL",
  "Annex 3 RCCD",
  "Corporate DAL",
  "NFE",
  "Proprietary",
  "TRL Index",
]);

export function initCategories() {
  availableCategoriesDropdown = document.getElementById("availableCategoriesDropdown");
  appliedCategoriesBody = document.getElementById("appliedCategoriesBody");
  categoryViewBody = document.getElementById("categoryViewBody");

  if (availableCategoriesDropdown) {
    availableCategoriesDropdown.addEventListener("change", handleAddCategory);
  }
  if (appliedCategoriesBody) {
    appliedCategoriesBody.addEventListener("click", handleAppliedTableClick);
  }

  // Load external schemas into CATEGORY_METADATA (preserves existing behavior)
  Object.entries(CATEGORY_SCHEMAS).forEach(([name, schema]) => {
    CATEGORY_METADATA[name] = schema;
  });
}

/* ---------- Rendering ---------- */

function renderCategoryViewReadOnly(meta) {
  categoryViewBody.innerHTML = "";

  if (meta && Array.isArray(meta.fields)) {
    meta.fields.forEach((f) => {
      const tr = document.createElement("tr");
      const displayValue = f.type === "checkbox" ? (f.value ? "Yes" : "No") : escapeHtml(f.value ?? "");
      tr.innerHTML = `
        <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${f.name}</td>
        <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${displayValue}</td>
      `;
      categoryViewBody.appendChild(tr);
    });
    return;
  }

  // Legacy schema fallback
  Object.entries(meta || {}).forEach(([field, value]) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${field}</td>
      <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${escapeHtml(value)}</td>
    `;
    categoryViewBody.appendChild(tr);
  });
}

function renderCategoryViewEditable(categoryName, meta) {
  categoryViewBody.innerHTML = "";

  if (meta && Array.isArray(meta.fields)) {
    meta.fields.forEach((f, idx) => {
      const tr = document.createElement("tr");
      const isRequired = !!f.required;
      const requiredOutlineStyle = isRequired ? 'style="outline: 2px solid #FF5722; outline-offset: 2px;"' : "";

      let editorHtml = "";
      if (f.type === "select") {
        const optionsHtml = (f.options || [])
          .map((opt) => `<option value="${escapeAttr(opt)}"${opt === f.value ? " selected" : ""}>${escapeHtml(opt)}</option>`)
          .join("");
        editorHtml = `
          <select data-field-index="${idx}" data-field-type="select" ${requiredOutlineStyle}
                  class="w-full px-2 py-1 border border-gray-300 rounded text-[12px]">
            ${optionsHtml}
          </select>
        `;
      } else if (f.type === "date") {
        editorHtml = `
          <input data-field-index="${idx}" data-field-type="date" type="text" placeholder="MM/DD/YYYY"
                 class="w-full px-2 py-1 border border-gray-300 rounded text-[12px]"
                 ${requiredOutlineStyle} value="${escapeAttr(f.value ?? "")}">
        `;
      } else if (f.type === "checkbox") {
        editorHtml = `
          <input data-field-index="${idx}" data-field-type="checkbox" type="checkbox"
                 ${requiredOutlineStyle} ${f.value ? "checked" : ""}>
        `;
      } else {
        editorHtml = `
          <input data-field-index="${idx}" data-field-type="text" type="text"
                 class="w-full px-2 py-1 border border-gray-300 rounded text-[12px]"
                 ${requiredOutlineStyle} value="${escapeAttr(f.value ?? "")}">
        `;
      }

      tr.innerHTML = `
        <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${isRequired ? "*" : ""}${f.name}</td>
        <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${editorHtml}</td>
      `;
      categoryViewBody.appendChild(tr);
    });

    const btnRow = document.createElement("tr");
    btnRow.innerHTML = `
      <td class="py-2 px-3" colspan="2">
        <div class="w-full flex justify-end gap-2">
          <button id="cvApplyBtn" class="action-btn view-edit-btn">Apply</button>
          <button id="cvCancelBtn" class="action-btn view-edit-btn">Cancel</button>
        </div>
      </td>
    `;
    categoryViewBody.appendChild(btnRow);

    const applyBtn = document.getElementById("cvApplyBtn");
    const cancelBtn = document.getElementById("cvCancelBtn");
    const originalMeta = deepClone(meta);

    applyBtn.addEventListener("click", () => {
      const inputs = categoryViewBody.querySelectorAll("[data-field-index]");
      inputs.forEach((el) => {
        const idx = Number(el.getAttribute("data-field-index"));
        const t = el.getAttribute("data-field-type");
        if (t === "checkbox") meta.fields[idx].value = el.checked;
        else meta.fields[idx].value = el.value;
      });

      const isToggleCat = !!meta.__toggleCategory || TOGGLE_CATEGORIES.has(categoryName);
      if (isToggleCat) {
        const firstField = meta.fields[0];
        const isEnabled = firstField && firstField.type === "checkbox" ? !!firstField.value : true;
        if (!isEnabled) {
          removeAppliedCategoryRow(categoryName);
          if (availableCategoriesDropdown) insertOptionSorted(availableCategoriesDropdown, categoryName);
          if (categoryViewBody) categoryViewBody.innerHTML = "";
          showToast(`"${categoryName}" has been removed from Applied Categories.`, "success");
          return;
        }
      }

      CATEGORY_METADATA[categoryName] = meta;
      renderCategoryViewReadOnly(meta);
      showToast(`Changes applied to "${categoryName}".`, "success");
    });

    cancelBtn.addEventListener("click", () => {
      CATEGORY_METADATA[categoryName] = originalMeta;
      renderCategoryViewReadOnly(originalMeta);
      showToast(`Edits discarded for "${categoryName}".`, "info");
    });

    return;
  }

  // Legacy schema (fallback)
  Object.entries(meta || {}).forEach(([field, value]) => {
    const tr = document.createElement("tr");
    const isDesc = field.toLowerCase() === "description";
    const editorHtml = isDesc
      ? `<textarea data-field="${field}" class="w-full px-2 py-1 border border-gray-300 rounded text-[12px]" rows="3">${escapeHtml(value)}</textarea>`
      : `<input data-field="${field}" type="text" class="w-full px-2 py-1 border border-gray-300 rounded text-[12px]" value="${escapeAttr(value)}">`;
    tr.innerHTML = `
      <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${field}</td>
      <td class="py-2 px-3 border-b border-gray-200 text-[12px]">${editorHtml}</td>
    `;
    categoryViewBody.appendChild(tr);
  });

  const btnRow = document.createElement("tr");
  btnRow.innerHTML = `
    <td class="py-2 px-3" colspan="2">
      <div class="w-full flex justify-end gap-2">
        <button id="cvApplyBtn" class="action-btn view-edit-btn">Apply</button>
        <button id="cvCancelBtn" class="action-btn view-edit-btn">Cancel</button>
      </div>
    </td>
  `;
  categoryViewBody.appendChild(btnRow);

  const applyBtn = document.getElementById("cvApplyBtn");
  const cancelBtn = document.getElementById("cvCancelBtn");
  const originalMeta = { ...meta };

  applyBtn.addEventListener("click", () => {
    const inputs = categoryViewBody.querySelectorAll("[data-field]");
    const updated = {};
    inputs.forEach((el) => {
      const key = el.getAttribute("data-field");
      updated[key] = el.value;
    });
    CATEGORY_METADATA[categoryName] = updated;
    renderCategoryViewReadOnly(updated);
    showToast(`Changes applied to "${categoryName}".`, "success");
  });

  cancelBtn.addEventListener("click", () => {
    renderCategoryViewReadOnly(originalMeta);
    showToast(`Edits discarded for "${categoryName}".`, "info");
  });
}

/* ---------- Actions / Events ---------- */

function handleAddCategory() {
  const selectedOption = availableCategoriesDropdown.options[availableCategoriesDropdown.selectedIndex];
  const categoryName = selectedOption.textContent.trim();

  if (categoryName && categoryName !== "Select a category" && !isCategoryAlreadyApplied(categoryName)) {
    const newRow = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.className = "py-2 px-3 border-b border-gray-200 text-[12px]";
    nameCell.textContent = categoryName;

    const actionsCell = document.createElement("td");
    actionsCell.className = "py-2 px-3 border-b border-gray-200 text-[12px] actions-cell";
    actionsCell.innerHTML = `
      <button class="action-btn view-edit-btn">View</button>
      <button class="action-btn view-edit-btn">Edit</button>
      <button class="action-btn delete-btn">Delete</button>
    `;

    newRow.appendChild(nameCell);
    newRow.appendChild(actionsCell);
    appliedCategoriesBody.appendChild(newRow);

    // keep rows sorted
    const rows = Array.from(appliedCategoriesBody.querySelectorAll("tr"));
    rows.sort((a, b) => {
      const nameA = (a.querySelector("td:first-child")?.textContent || "").trim();
      const nameB = (b.querySelector("td:first-child")?.textContent || "").trim();
      return nameA.localeCompare(nameB);
    });
    appliedCategoriesBody.innerHTML = "";
    rows.forEach((row) => appliedCategoriesBody.appendChild(row));

    // remove from dropdown
    selectedOption.remove();
    availableCategoriesDropdown.value = "";
  }
}

function handleAppliedTableClick(e) {
  const target = e.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.classList.contains("delete-btn")) {
    const row = target.closest("tr");
    if (!row) return;
    const categoryName = (row.querySelector("td:first-child")?.textContent || "").trim();

    const confirmed = window.confirm(`Are you sure you want to delete "${categoryName}"?`);
    if (!confirmed) {
      showToast(`Deletion canceled for "${categoryName}".`, "info");
      return;
    }

    row.remove();
    if (availableCategoriesDropdown && categoryName) {
      insertOptionSorted(availableCategoriesDropdown, categoryName);
    }
    if (categoryViewBody) categoryViewBody.innerHTML = "";
    showToast(`"${categoryName}" has been deleted.`, "success");
  }

  if (target.classList.contains("view-edit-btn") && target.textContent.trim() === "View") {
    const row = target.closest("tr");
    const categoryName = (row.querySelector("td:first-child")?.textContent || "").trim();
    const meta = CATEGORY_METADATA[categoryName] || buildFallbackMetadata(categoryName);
    renderCategoryViewReadOnly(meta);
  }

  if (target.classList.contains("view-edit-btn") && target.textContent.trim() === "Edit") {
    const row = target.closest("tr");
    const categoryName = (row.querySelector("td:first-child")?.textContent || "").trim();
    const meta = CATEGORY_METADATA[categoryName] || buildFallbackMetadata(categoryName);
    renderCategoryViewEditable(categoryName, meta);
  }
}

/* ---------- Utilities ---------- */

function isCategoryAlreadyApplied(categoryName) {
  const rows = appliedCategoriesBody.querySelectorAll("tr");
  for (let row of rows) {
    const cellText = row.querySelector("td")?.textContent?.trim();
    if (cellText && cellText.toLowerCase() === categoryName.toLowerCase()) return true;
  }
  return false;
}

function insertOptionSorted(selectEl, text) {
  const newOpt = document.createElement("option");
  newOpt.textContent = text;

  const options = Array.from(selectEl.options);
  let startIdx = 0;
  if (options.length > 0 && options[0].disabled) startIdx = 1;

  let inserted = false;
  for (let i = startIdx; i < options.length; i++) {
    const optText = (options[i].textContent || "").trim();
    if (text.localeCompare(optText) < 0) {
      selectEl.insertBefore(newOpt, options[i]);
      inserted = true;
      break;
    }
  }
  if (!inserted) selectEl.appendChild(newOpt);
}

function removeAppliedCategoryRow(categoryName) {
  const rows = appliedCategoriesBody.querySelectorAll("tr");
  for (const row of rows) {
    const name = (row.querySelector("td:first-child")?.textContent || "").trim();
    if (name.toLowerCase() === categoryName.toLowerCase()) {
      row.remove();
      break;
    }
  }
}

function buildFallbackMetadata(categoryName) {
  return { Category: categoryName };
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function escapeAttr(str) {
  return escapeHtml(str).replaceAll("'", "&#39;");
}
