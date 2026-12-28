// OGP 画像 (1200x630) を Satori + resvg で生成する共通処理
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import * as fontkit from 'fontkit';
import fs from 'node:fs';
import path from 'node:path';
import { phrases, type Phrase } from './phrases';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

// global.css の :root と同じ色
const C = {
    ink: '#141414',
    sub: '#595959',
    line: '#b9b9b9',
    accent: '#c92a10',
};

// ---- フォント (Satori は woff2 非対応のため woff を使う。初回だけ読み込む) ----
const ROOT = process.cwd();
const readFont = (pkg: string, file: string) =>
    fs.readFileSync(
        path.join(ROOT, 'node_modules/@fontsource', pkg, 'files', file)
    );

type Font = {
    name: string;
    data: Buffer;
    weight: 500 | 700 | 900;
    style: 'normal';
};
let fontsCache: Font[] | undefined;
function loadFonts(): Font[] {
    fontsCache ??= [
        {
            name: 'Zen Kaku Gothic New',
            data: readFont(
                'zen-kaku-gothic-new',
                'zen-kaku-gothic-new-japanese-500-normal.woff'
            ),
            weight: 500,
            style: 'normal',
        },
        {
            name: 'Zen Kaku Gothic New',
            data: readFont(
                'zen-kaku-gothic-new',
                'zen-kaku-gothic-new-japanese-700-normal.woff'
            ),
            weight: 700,
            style: 'normal',
        },
        {
            name: 'Zen Old Mincho',
            data: readFont(
                'zen-old-mincho',
                'zen-old-mincho-japanese-900-normal.woff'
            ),
            weight: 900,
            style: 'normal',
        },
    ];
    return fontsCache;
}

let titleFont: any;
// 幅の計測に使う。fontkit は woff だと参照のたびに圧縮を展開し直して遅いため、一度で展開される woff2 を渡す
const getTitleFont = () =>
    (titleFont ??= fontkit.create(
        readFont('zen-old-mincho', 'zen-old-mincho-japanese-900-normal.woff2')
    ));

/** Satori の要素ツリーを PNG にする */
async function renderPng(tree: unknown): Promise<Buffer> {
    const svg = await satori(tree as any, {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        fonts: loadFonts(),
    });
    return new Resvg(svg, {
        fitTo: { mode: 'width', value: OG_WIDTH },
        // 文字は Satori がパスに変換済みなので、システムフォントの読み込みを省く
        font: { loadSystemFonts: false },
    })
        .render()
        .asPng();
}

/** Satori の要素ツリーを PNG のレスポンスにする */
export async function pngResponse(tree: unknown): Promise<Response> {
    return new Response(new Uint8Array(await renderPng(tree)), {
        headers: { 'Content-Type': 'image/png' },
    });
}

// ---- 要素ツリーを組み立てる小さなヘルパー ----
type Style = Record<string, string | number>;
const h = (type: string, style: Style = {}, ...children: unknown[]) => ({
    type,
    props: { style: { display: 'flex', ...style }, children: children.flat() },
});
const span = (style: Style, children: string) => ({
    type: 'span',
    props: { style, children },
});

// ---- 見出しの折り返し ----
// Satori は日本語を文字単位で折り返すため、語句に分けたうえで、
// 各行の幅が揃う位置で改行する (text-wrap: balance 相当)
const SPACE_EM = 0.28;

/** 語句を maxWidth に収まる最少の行数に分け、そのうえで最長の行ができるだけ短くなるようにする */
function balanceLines(
    list: Phrase[],
    size: number,
    maxWidth: number
): Phrase[][] {
    const font = getTitleFont();
    const w = list.map(
        (p) => (font.layout(p.text).advanceWidth / font.unitsPerEm) * size
    );
    const lineWidth = (a: number, b: number) => {
        let sum = 0;
        for (let i = a; i < b; i++)
            sum += w[i] + (i < b - 1 && list[i].space ? SPACE_EM * size : 0);
        return sum;
    };
    const n = list.length;
    for (let lines = 1; lines <= n; lines++) {
        // best[k][i]: 先頭 i 語を k 行に分けたときの最長行の幅の最小値
        const best = Array.from({ length: lines + 1 }, () =>
            Array(n + 1).fill(Infinity)
        );
        const from = Array.from({ length: lines + 1 }, () =>
            Array(n + 1).fill(-1)
        );
        best[0][0] = 0;
        for (let k = 1; k <= lines; k++)
            for (let i = 1; i <= n; i++)
                for (let j = k - 1; j < i; j++) {
                    const lw = lineWidth(j, i);
                    if (lw > maxWidth) continue;
                    const v = Math.max(best[k - 1][j], lw);
                    if (v < best[k][i]) {
                        best[k][i] = v;
                        from[k][i] = j;
                    }
                }
        if (best[lines][n] === Infinity) continue;
        const out: Phrase[][] = [];
        for (let k = lines, i = n; k > 0; i = from[k][i], k--)
            out.unshift(list.slice(from[k][i], i));
        return out;
    }
    // 1 語だけで maxWidth を超える場合は 1 語 1 行にする
    return list.map((p) => [p]);
}

/** 見出しの文字サイズと行分けを決める。長いタイトルは maxLines 行に収まるまで小さくする */
function fitTitle(
    str: string,
    maxWidth: number,
    sizes: { max: number; min: number },
    maxLines: number
) {
    const list = phrases(str);
    let size = sizes.max;
    let lines = balanceLines(list, size, maxWidth);
    while (lines.length > maxLines && size > sizes.min) {
        size -= 2;
        lines = balanceLines(list, size, maxWidth);
    }
    return { size, lines };
}

// ---- 共通の枠 ----
const PADDING_X = 72;

/** サイトと同じく、上に名前とメニュー、その下に線を引く */
const page = (
    author: string,
    menu: { text: string; color: string },
    ...children: unknown[]
) =>
    h(
        'div',
        {
            width: '100%',
            height: '100%',
            flexDirection: 'column',
            padding: `48px ${PADDING_X}px 52px`,
            backgroundColor: '#fff',
            fontFamily: 'Zen Kaku Gothic New',
            fontWeight: 500,
            fontSize: 26,
            color: C.ink,
        },
        h(
            'div',
            {
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                paddingBottom: 20,
                borderBottom: `2px solid ${C.ink}`,
                lineHeight: 1.2,
            },
            span({ ...MINCHO, fontSize: 44 }, author),
            span({ color: menu.color }, menu.text)
        ),
        ...children
    );

const MINCHO = { fontFamily: 'Zen Old Mincho', fontWeight: 900 };

// ---- トップページの OGP ----
type StatementPart = { text: string; work?: unknown };
export type TopOgInput = {
    statement: StatementPart[][];
    author: string;
    site: string;
};

/** トップページの自己紹介。小さく表示されても読めるよう、横書きで大きく組む */
export function topOgTree({ statement, author, site }: TopOgInput) {
    const first = statement.flat().find((part) => part.work);
    return page(
        author,
        { text: site, color: C.sub },
        h(
            'div',
            {
                ...MINCHO,
                flex: 1,
                flexDirection: 'column',
                justifyContent: 'flex-end',
                fontSize: 54,
                lineHeight: 1.3,
                gap: 10,
            },
            ...statement.map((line) =>
                h(
                    'div',
                    {},
                    ...line.map((part) =>
                        span(
                            {
                                color: part === first ? C.accent : C.ink,
                                borderBottom: `4px solid ${
                                    part === first
                                        ? C.accent
                                        : part.work
                                          ? C.line
                                          : 'transparent'
                                }`,
                            },
                            part.text
                        )
                    )
                )
            )
        )
    );
}

// ---- ブログ記事の OGP ----
export type BlogOgInput = {
    title: string;
    date: string;
    tags: string[];
    author: string;
    site: string;
};

export function blogOgTree({ title, date, tags, author, site }: BlogOgInput) {
    const { size, lines } = fitTitle(
        title,
        OG_WIDTH - PADDING_X * 2,
        { max: 76, min: 44 },
        3
    );
    return page(
        author,
        { text: 'ブログ', color: C.accent },
        h(
            'div',
            {
                ...MINCHO,
                flex: 1,
                flexDirection: 'column',
                justifyContent: 'center',
                fontSize: size,
                lineHeight: 1.4,
            },
            ...lines.map((line) =>
                h(
                    'div',
                    {},
                    ...line.map((p, i) =>
                        span(
                            {
                                marginRight:
                                    p.space && i < line.length - 1
                                        ? `${SPACE_EM}em`
                                        : 0,
                            },
                            p.text
                        )
                    )
                )
            )
        ),
        h(
            'div',
            { justifyContent: 'space-between', color: C.sub },
            h(
                'div',
                { gap: 28 },
                ...[date, ...tags].map((text) => span({}, text))
            ),
            span({}, site)
        )
    );
}
