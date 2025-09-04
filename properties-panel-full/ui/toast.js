let toastContainer = null;

function ensureToastContainer() {
  if (toastContainer) return toastContainer;
  toastContainer = document.createElement("div");
  toastContainer.className = "fixed bottom-4 right-4 z-[2000] space-y-2 pointer-events-none";
  document.body.appendChild(toastContainer);
  return toastContainer;
}

export function showToast(message, type = "info", durationMs = 2600) {
  ensureToastContainer();
  const toast = document.createElement("div");

  let bg = "bg-gray-800";
  if (type === "success") bg = "bg-green-600";
  if (type === "warning") bg = "bg-yellow-600";
  if (type === "error") bg = "bg-red-600";

  toast.className =
    `${bg} text-white px-3 py-2 rounded shadow-lg text-sm ` +
    `opacity-0 translate-y-2 transition-opacity transition-transform duration-200 pointer-events-auto`;
  toast.textContent = message;

  toastContainer.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove("opacity-0", "translate-y-2");
    toast.classList.add("opacity-100", "translate-y-0");
  });

  const remove = () => {
    toast.classList.remove("opacity-100", "translate-y-0");
    toast.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => toast.remove(), 200);
  };

  const timer = setTimeout(remove, durationMs);

  toast.addEventListener("click", () => {
    clearTimeout(timer);
    remove();
  });
}
