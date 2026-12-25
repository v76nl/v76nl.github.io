// 制作物のタグフィルター
import { observeElements } from '../common.js';

const filterBar = document.getElementById('filter-bar');
if (filterBar) {
    filterBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.filter-btn');
        if (!btn) return;
        document
            .querySelectorAll('.filter-btn')
            .forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const selected = btn.dataset.tag;
        document.querySelectorAll('.work-card').forEach((card) => {
            const cardTags = card.dataset.tags
                ? card.dataset.tags.split(',')
                : [];
            const show = selected === 'all' || cardTags.includes(selected);
            card.classList.toggle('hidden', !show);
        });
        setTimeout(observeElements, 50);
    });
}
