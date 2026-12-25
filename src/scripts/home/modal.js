// 所属・制作物・外部リンクの確認で共有するモーダル
const modal = document.getElementById('org-modal');
const titleEl = document.getElementById('modal-title');
const contentEl = document.getElementById('modal-content');
const footerEl = document.getElementById('modal-footer');
const closeBtn = document.getElementById('modal-close');
const FOCUSABLE =
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
let lastTrigger = null;

const isOpen = () => modal.classList.contains('is-open');

/** モーダルを開き、フッターの要素を返す */
export function openModal({ title, contentHtml, footerHtml, trigger }) {
    titleEl.textContent = title;
    contentEl.innerHTML = contentHtml;
    footerEl.innerHTML = footerHtml;
    lastTrigger = trigger;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.modal-container').scrollTop = 0;
    closeBtn.focus();
    return footerEl;
}

export function closeModal() {
    if (!isOpen()) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (document.contains(lastTrigger)) lastTrigger.focus();
    lastTrigger = null;
}

closeBtn.addEventListener('click', closeModal);
document.getElementById('modal-overlay').addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
    if (e.key !== 'Tab' || !isOpen()) return;
    const items = [...modal.querySelectorAll(FOCUSABLE)];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
    }
});
