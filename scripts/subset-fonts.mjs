// サイトで実際に使っている文字だけを含む日本語フォントを生成する。
// src/ 内の文字を走査し、@fontsource のフル日本語フォントからサブセット化して
// src/generated/fonts/ に woff2 と fonts.css を出力する(生成物は git 管理しない)。
// 文字を「よく使う組」と「残り」のファイルに分け、unicode-range で指定する。
// ブラウザは画面に出る文字を含むファイルだけを読むので、表示を欠けさせずに通信量を減らせる。
// dev / build の前に自動で実行され、使用文字が変わらなければ再生成を省く。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';

const OUT_DIR = 'src/generated/fonts';
const SCAN_DIR = 'src';
const SCAN_EXT = new Set([
    '.astro',
    '.md',
    '.mdx',
    '.yaml',
    '.yml',
    '.ts',
    '.js',
    '.mjs',
    '.json',
    '.css',
]);
// 走査から除く(生成物そのものと、フォントの文字を含まない場所)
const SCAN_SKIP = new Set(['generated']);

// 名前が一覧の見出しになるデータ
const LIST_FILES = new Set(['activities.yaml', 'organizations.yaml']);

const FAMILIES = [
    {
        family: 'Zen Kaku Gothic New',
        pkg: 'zen-kaku-gothic-new',
        // 本文、メニュー、小見出し
        weights: { 400: 'pages', 500: 'menu', 700: 'headings' },
    },
    {
        family: 'Zen Old Mincho',
        pkg: 'zen-old-mincho',
        // 記事や所属の一覧、見出し
        weights: { 700: 'titles', 900: 'headings' },
    },
];

// @fontsource の latin と同じ範囲。この範囲は latin 用の小さいフォントに任せる
const LATIN_RANGE =
    'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

// 文章に出てこなくても欠けさせたくない文字(ひらがな・カタカナ・全角英数記号)
const BASE_RANGES = [
    [0x3000, 0x303f],
    [0x3040, 0x309f],
    [0x30a0, 0x30ff],
    [0xff01, 0xff5e],
];

function walk(dir, files = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
            if (!SCAN_SKIP.has(entry.name))
                walk(path.join(dir, entry.name), files);
        } else if (SCAN_EXT.has(path.extname(entry.name))) {
            files.push(path.join(dir, entry.name));
        }
    }
    return files;
}

const isJapanese = (ch) => ch.codePointAt(0) >= 0x80;
const sortChars = (chars) => [...chars].sort();

// コメントは画面に出ないので、組を決めるときは除く
const stripComments = (source) =>
    source
        .replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '')
        .replace(/^\s*(?:\/\/|#).*$/gm, '');

const matches = (source, pattern) => source.match(pattern)?.join('') ?? '';

// ファイルの中の文字が、どの組で使われるかを大まかに見分ける。
// 漏れた文字も「残り」のファイルから表示されるので、見た目は変わらない
function classify(file, source) {
    const ext = path.extname(file);
    // 記事の本文は文字の種類が多いので、ほかのページと分ける
    if (ext === '.md' || ext === '.mdx') {
        const title = matches(source, /^title:.*$/gm);
        const headings = matches(source, /^#{1,6} .*$|\*\*.+?\*\*/gm);
        // タイトル、概要、タグなど、記事一覧に出る部分
        const meta = matches(source, /^---[\s\S]*?^---/m);
        return { titles: title, headings: title + headings, pages: meta };
    }
    const text = stripComments(source);
    if (ext === '.astro') return { menu: text, headings: text, pages: text };
    if (path.basename(file) === 'home.yaml') {
        return { headings: text, pages: text };
    }
    const names = matches(text, /^[\s-]*(?:title|name|label):.*$/gm);
    return {
        titles: LIST_FILES.has(path.basename(file)) ? names : '',
        headings: names,
        pages: text,
    };
}

function collectChars() {
    const used = new Set();
    const main = {
        menu: new Set(),
        titles: new Set(),
        headings: new Set(),
        pages: new Set(),
    };
    const add = (set, str) => {
        for (const ch of str) if (isJapanese(ch)) set.add(ch);
    };
    for (const file of walk(SCAN_DIR)) {
        const source = fs.readFileSync(file, 'utf8');
        add(used, source);
        for (const [name, str] of Object.entries(classify(file, source))) {
            add(main[name], str);
        }
    }
    const all = new Set(used);
    for (const [from, to] of BASE_RANGES) {
        for (let cp = from; cp <= to; cp++) all.add(String.fromCodePoint(cp));
    }
    const groups = Object.fromEntries(
        Object.entries(main).map(([name, chars]) => [
            name,
            [
                { suffix: '', chars: sortChars(chars) },
                {
                    suffix: '-rest',
                    chars: sortChars(all).filter((ch) => !chars.has(ch)),
                },
            ],
        ])
    );
    return { used: sortChars(used), all: sortChars(all), groups };
}

// 並べ替え済みの文字を CSS の unicode-range にする
function unicodeRange(chars) {
    const ranges = [];
    for (const cp of chars
        .map((ch) => ch.codePointAt(0))
        .sort((a, b) => a - b)) {
        const last = ranges.at(-1);
        if (last && last[1] === cp - 1) last[1] = cp;
        else ranges.push([cp, cp]);
    }
    const hex = (cp) => cp.toString(16).toUpperCase();
    return ranges
        .map(([from, to]) =>
            from === to ? `U+${hex(from)}` : `U+${hex(from)}-${hex(to)}`
        )
        .join(',');
}

const fontFace = ({ family, weight, file, range }) => `@font-face {
    font-family: '${family}';
    font-style: normal;
    font-display: swap;
    font-weight: ${weight};
    src: url('./${file}') format('woff2');
    unicode-range: ${range};
}
`;

const fontFile = (pkg, subset, weight) =>
    `node_modules/@fontsource/${pkg}/files/${pkg}-${subset}-${weight}-normal.woff2`;

const { used, all, groups } = collectChars();
const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify(groups))
    .update(fs.readFileSync(new URL(import.meta.url)))
    .update(
        FAMILIES.flatMap((f) =>
            Object.keys(f.weights).map(
                (w) => fs.statSync(fontFile(f.pkg, 'japanese', w)).size
            )
        ).join(',')
    )
    .digest('hex');

const hashFile = path.join(OUT_DIR, '.hash');
if (
    fs.existsSync(hashFile) &&
    fs.readFileSync(hashFile, 'utf8') === hash &&
    fs.existsSync(path.join(OUT_DIR, 'fonts.css'))
) {
    console.log('[fonts] 使用文字に変更なし。サブセットを再利用します');
    process.exit(0);
}

fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// 元フォントに存在しない文字は豆腐や代替フォントになるため、気付けるよう警告する
const missing = new Set();
for (const { pkg, weights } of FAMILIES) {
    const ja = fontkit.openSync(
        fontFile(pkg, 'japanese', Object.keys(weights)[0])
    );
    const latin = fontkit.openSync(
        fontFile(pkg, 'latin', Object.keys(weights)[0])
    );
    for (const ch of used) {
        const cp = ch.codePointAt(0);
        if (!ja.hasGlyphForCodePoint(cp) && !latin.hasGlyphForCodePoint(cp)) {
            missing.add(ch);
        }
    }
}
if (missing.size) {
    console.warn(
        `[fonts] 注意: 次の文字は元のフォントに無く、代替フォントで表示されます: ${[...missing].join(' ')}`
    );
}

let css = '/* scripts/subset-fonts.mjs が生成する。直接編集しない */\n';
let total = 0;
for (const { family, pkg, weights } of FAMILIES) {
    for (const [weight, group] of Object.entries(weights)) {
        // 重なる文字は後に宣言した方が使われるので、latin を最後に置く
        const source = fs.readFileSync(fontFile(pkg, 'japanese', weight));
        for (const { suffix, chars } of groups[group]) {
            if (!chars.length) continue;
            const file = `${pkg}-ja-${weight}${suffix}.woff2`;
            const out = await subsetFont(source, chars.join(''), {
                targetFormat: 'woff2',
            });
            fs.writeFileSync(path.join(OUT_DIR, file), out);
            total += out.length;
            css += fontFace({
                family,
                weight,
                file,
                range: unicodeRange(chars),
            });
        }

        const file = `${pkg}-latin-${weight}.woff2`;
        fs.copyFileSync(
            fontFile(pkg, 'latin', weight),
            path.join(OUT_DIR, file)
        );
        total += fs.statSync(path.join(OUT_DIR, file)).size;
        css += fontFace({ family, weight, file, range: LATIN_RANGE });
    }
}
fs.writeFileSync(path.join(OUT_DIR, 'fonts.css'), css);
fs.writeFileSync(hashFile, hash);
console.log(
    `[fonts] ${all.length}文字で生成しました (woff2 合計 ${Math.round(total / 1000)}KB)`
);
