export function setupTabs() {
  const tabButtons = document.querySelectorAll(".tab-button");
  const tabContents = document.querySelectorAll(".tab-content");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      tabButtons.forEach((btn) => btn.classList.remove("button-active"));
      button.classList.add("button-active");

      tabContents.forEach((content) => content.classList.add("hidden"));

      const targetId = button.dataset.target;
      const targetContent = document.getElementById(targetId);
      if (targetContent) targetContent.classList.remove("hidden");
    });
  });
}
