import { initMessageBox } from "./ui/messageBox.js";
import { setupTabs } from "./ui/tabs.js";
import { initPermissions } from "./permissions/permissions.js";
import { initCategories } from "./categories/categories.js";

// Simple widget entrance animation & close
function animateWidgetIn() {
  const widget = document.getElementById("widgetContainer");
  if (!widget) return;
  widget.style.opacity = "0";
  widget.style.transform = "translateY(20px)";
  setTimeout(() => {
    widget.style.transition = "opacity 0.5s ease-out, transform 0.5s ease-out";
    widget.style.opacity = "1";
    widget.style.transform = "translateY(0)";
  }, 100);
}

function wireCloseButton() {
  const widget = document.getElementById("widgetContainer");
  const closeButton = document.getElementById("closeButton");
  if (closeButton && widget) {
    closeButton.addEventListener("click", () => {
      widget.style.display = "none";
      console.log("Widget closed");
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  animateWidgetIn();
  wireCloseButton();

  // Initialize shared UI primitives
  initMessageBox();

  // Tabs
  setupTabs();

  // Feature areas
  initPermissions();
  initCategories();
});
