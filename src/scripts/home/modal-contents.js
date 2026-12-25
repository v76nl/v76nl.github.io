// モーダルに表示する中身 (所属・制作物・外部リンクの確認)
import { escHtml, ICONS } from '../common.js';
import { closeModal, openModal } from './modal.js';

const linkButton = (url, icon, label, className = 'modal-btn', attrs = '') =>
    `<a href="${escHtml(url)}" target="_blank" rel="noopener noreferrer" class="${className}" ${attrs}>${ICONS[icon]} ${label}</a>`;

function openOrgModal(org, trigger) {
    const projects = org.projects
        .map(
            (p) => `
            <div class="modal-project">
                <div class="modal-project-name">${escHtml(p.name)}</div>
                ${p.role ? `<div class="modal-project-role">${escHtml(p.role)}</div>` : ''}
            </div>`
        )
        .join('');
    openModal({
        title: org.name,
        contentHtml: `<div class="modal-project-list">${projects}</div>`,
        footerHtml: org.url ? linkButton(org.url, 'external', '公式HP') : '',
        trigger,
    });
}

function openWorkModal(work, trigger) {
    const images = work.images
        .map(
            (src) =>
                `<img class="modal-work-image" src="${escHtml(src)}" alt="" loading="lazy" />`
        )
        .join('');
    const tags = work.tags
        .map(
            (t) =>
                `<span class="tag" data-color="${escHtml(t.color)}">${escHtml(t.name)}</span>`
        )
        .join('');
    const contentHtml = `
        ${images ? `<div class="modal-work-images">${images}</div>` : ''}
        <p class="modal-work-text">${escHtml(work.text)}</p>
        ${tags ? `<div class="modal-work-tags">${tags}</div>` : ''}
    `;
    const footerHtml =
        (work.url ? linkButton(work.url, 'external', 'Webページ') : '') +
        (work.github
            ? linkButton(
                  work.github,
                  'github',
                  'GitHub',
                  'modal-btn modal-btn--ghost'
              )
            : '');
    openModal({ title: work.title, contentHtml, footerHtml, trigger });
}

// 活動記録の外部リンクは、開く前に行き先を確認する
function openExternalConfirm(link) {
    const url = link.href;
    const footer = openModal({
        title: link.textContent.trim(),
        contentHtml: `
            <p class="modal-confirm-text">外部サイトを新しいタブで開きます</p>
            <p class="modal-url">${escHtml(url)}</p>
        `,
        footerHtml: `
            <button type="button" class="modal-btn modal-btn--ghost" data-modal-cancel>キャンセル</button>
            ${linkButton(url, 'external', '開く', 'modal-btn', 'data-modal-confirm')}
        `,
        trigger: link,
    });
    footer
        .querySelector('[data-modal-cancel]')
        .addEventListener('click', closeModal);
    const confirm = footer.querySelector('[data-modal-confirm]');
    confirm.addEventListener('click', closeModal);
    confirm.focus();
}

document.querySelectorAll('.activity-link[data-external]').forEach((link) => {
    link.addEventListener('click', (e) => {
        // Ctrl/Cmd/Shift クリックや中クリックはブラウザの動作に任せる
        if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
            return;
        e.preventDefault();
        openExternalConfirm(link);
    });
});

document.querySelectorAll('.work-detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        const work = window.worksDetailData[btn.dataset.workIndex];
        if (work) openWorkModal(work, btn);
    });
});

document.querySelectorAll('.org-card-modal').forEach((card) => {
    const open = (e) => {
        if (e.target.closest('a')) return;
        e.preventDefault();
        openOrgModal(window.organizationsData[card.dataset.orgIndex], card);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') open(e);
    });
});
