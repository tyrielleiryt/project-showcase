const overlay = document.getElementById("modalOverlay");
const box = document.getElementById("modalBox");
function hideLoaderIfVisible() {
  const loader = document.getElementById("globalLoader");
  if (!loader) return;
  loader.classList.add("hidden");
}
export function openModal(html, large = false) {
  hideLoaderIfVisible();
  box.innerHTML = html + `
    <div id="modalLoadingOverlay" class="modal-loading-overlay hidden">
      <div class="spinner"></div>
      <div class="modal-loading-text">Loading…</div>
    </div>
  `;
  box.classList.toggle("large", large);
  overlay.classList.remove("hidden");
}
export function showModalLoader(text = "Loading…") {
  const el = document.getElementById("modalLoadingOverlay");
  if (!el) return;
  el.querySelector(".modal-loading-text").textContent = text;
  el.classList.remove("hidden");
}
export function hideModalLoader() {
  const el = document.getElementById("modalLoadingOverlay");
  if (!el) return;
  el.classList.add("hidden");
}
export function closeModal() {
  box.innerHTML = "";
  box.classList.remove("large");
  overlay.classList.add("hidden");
}
window.openModal = openModal;
window.closeModal = closeModal;
overlay.classList.add("hidden");
box.innerHTML = "";
box.classList.remove("large");
