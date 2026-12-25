export const THEMES = {
    pastel: {
        '--hue-bg': 222,
        '--hue-primary': 194,
        '--hue-pink': 338,
        '--hue-yellow': 50,
        '--hue-lavender': 268,
        '--hue-mint': 162,
    },
    ocean: {
        '--hue-bg': 215,
        '--hue-primary': 200,
        '--hue-pink': 20,
        '--hue-yellow': 45,
        '--hue-lavender': 240,
        '--hue-mint': 175,
    },
    sunset: {
        '--hue-bg': 240,
        '--hue-primary': 30,
        '--hue-pink': 350,
        '--hue-yellow': 55,
        '--hue-lavender': 280,
        '--hue-mint': 140,
    },
    forest: {
        '--hue-bg': 160,
        '--hue-primary': 145,
        '--hue-pink': 20,
        '--hue-yellow': 62,
        '--hue-lavender': 290,
        '--hue-mint': 175,
    },
};

export const ACTIVE_THEME = 'pastel';

export function applyTheme(name) {
    const theme = THEMES[name];
    if (!theme) return;
    const root = document.documentElement;
    for (const [prop, value] of Object.entries(theme)) {
        root.style.setProperty(prop, String(value));
    }
}

export function escHtml(str) {
    if (str == null) return '';
    return String(str).replace(
        /[&<>"']/g,
        (c) =>
            ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            })[c]
    );
}

export const FEATURED_TAG = 'オススメ';

// global.css の .tag[data-color] と og.ts の TAG_COLORS の数に合わせる
const TAG_COLOR_COUNT = 5;
const tagColorMap = {};
let tagColorCounter = 0;
export function getTagColor(tag) {
    if (tag === FEATURED_TAG) return 'featured';
    if (!(tag in tagColorMap)) {
        tagColorMap[tag] = tagColorCounter % TAG_COLOR_COUNT;
        tagColorCounter++;
    }
    return tagColorMap[tag];
}

/**
 * テキストブロック（配列）の境界におけるスペース（和欧文間アキ・英単語間アキ）を CSS margin クラスで適用する共通関数
 */
export function getTextBlocks(blocks) {
    if (!Array.isArray(blocks)) return [];

    return blocks.map((block, i) => {
        const text = String(block).trim();
        const prev = String(blocks[i - 1] ?? '').trim();

        const isLatinStart = /^[A-Za-z0-9]/.test(text);
        const isJapaneseStart = /^[^\x00-\x7F]/.test(text);
        const prevIsLatin = /[A-Za-z0-9]$/.test(prev);
        // 句読点やかっこの直後は字面に余白があるので、英数字との間をあけない
        const prevIsJapanese =
            /[^\x00-\x7F]$/.test(prev) && !/[、。，．「」『』（）]$/.test(prev);

        const visualSpaceBefore =
            (prevIsJapanese && isLatinStart) ||
            (prevIsLatin && isJapaneseStart);
        const literalSpaceBefore = prevIsLatin && isLatinStart;

        return {
            text,
            visualSpaceBefore,
            literalSpaceBefore,
        };
    });
}

export const ICONS = {
    github: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.605-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12z"/></svg>`,
    x: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"/></svg>`,
    external: `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
};

const ENTER_DURATION = 500;
const ENTER_STAGGER = 70;
const ENTER_MAX_DELAY = 420;

/**
 * .fade-up の要素を、画面に入ったときに出現させる
 * 同時に入った要素だけを並び順にずらす。ホバー用の transition と競合しないよう、Web Animations で動かす
 */
export function observeElements() {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    const observer = new IntersectionObserver(
        (entries) => {
            entries
                .filter((entry) => entry.isIntersecting)
                .forEach(({ target }, i) => {
                    observer.unobserve(target);
                    target.classList.add('visible');
                    if (calm.matches) return;
                    target.animate(
                        [
                            { opacity: 0, transform: 'translateY(28px)' },
                            { opacity: 1, transform: 'translateY(0)' },
                        ],
                        {
                            duration: ENTER_DURATION,
                            delay: Math.min(i * ENTER_STAGGER, ENTER_MAX_DELAY),
                            easing: 'ease-out',
                            fill: 'backwards',
                        }
                    );
                });
        },
        { threshold: 0.08 }
    );

    document.querySelectorAll('.fade-up').forEach((el) => observer.observe(el));
}
