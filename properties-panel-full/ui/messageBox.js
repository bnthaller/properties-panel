// Message box elements are wired at init-time
let messageBoxModal, messageBoxText, messageBoxOkButton;

export function initMessageBox() {
  messageBoxModal = document.getElementById("messageBoxModal");
  messageBoxText = document.getElementById("messageBoxText");
  messageBoxOkButton = document.getElementById("messageBoxOkButton");

  if (messageBoxModal) {
    messageBoxModal.classList.add("hidden");
    if (messageBoxText) messageBoxText.textContent = "";
  }

  if (messageBoxOkButton) {
    messageBoxOkButton.addEventListener("click", () => {
      if (messageBoxModal) messageBoxModal.classList.add("hidden");
      if (messageBoxText) messageBoxText.textContent = "";
    });
  }
}

export function showMessageBox(message) {
  if (messageBoxText) messageBoxText.textContent = message;
  if (messageBoxModal) messageBoxModal.classList.remove("hidden");
}
