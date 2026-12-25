// スクロールヒントは、所属セクションが見え始めたら隠す
const scrollHint = document.querySelector('.hero-scroll-hint');

// 表示アニメーションが終わってから監視を始める
scrollHint.addEventListener(
    'animationend',
    () => {
        new IntersectionObserver(
            (entries) => {
                entries.forEach(({ isIntersecting }) => {
                    scrollHint.style.pointerEvents = isIntersecting
                        ? 'none'
                        : 'auto';
                    scrollHint.style.opacity = isIntersecting ? '0' : '1';
                });
            },
            { threshold: 0.1 }
        ).observe(document.getElementById('organizations'));
    },
    { once: true }
);
