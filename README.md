# v76nl.github.io

[v76nl.github.io](https://v76nl.github.io/)

個人的な制作物管理を兼ねたポートフォリオサイト。

## ページ

- メイン

    https://v76nl.github.io/

- 拡張機能一覧

    https://v76nl.github.io/univ-extensions/

- QRコード

    https://v76nl.github.io/qr/

- ブログ

    https://v76nl.github.io/blog/

## 技術スタック

- フレームワーク: Astro 7
- スタイリング: CSS
- フォント: Fontsource のフォントを、サイトで使う文字だけに絞ったサブセット(woff2)にしてセルフホスト (Zen 角ゴシック, Zen Old Mincho)。`src/` 内の文字を走査して `scripts/subset-fonts.mjs` が生成し、`pnpm dev` / `pnpm build` の前と GitHub Actions のデプロイ時に自動で実行される。生成物は `src/generated/` に出力され git 管理しない。文字を追加しても手作業は不要。元のフォントに無い文字は代替フォントで表示され、生成時に注意が出る。手動で実行する場合は `pnpm fonts`
- フォーマッター: Prettier (`prettier-plugin-astro`)
- SEO: `@astrojs/sitemap`
- OGP画像生成: Satori (`satori`, `@resvg/resvg-js`)。描画処理は `src/utils/og.ts` にまとめている。トップ用は `/og-image.png`、ブログ記事用は記事ごとに `/blog/<slug>/og.png` をビルド時に生成する
- ライブラリ: qrcode (ビルド時インラインSVG生成)
- パッケージマネージャー: pnpm

## 実行方法

| コマンド       | 実行内容                     |
| -------------- | ---------------------------- |
| `pnpm install` | 依存パッケージのインストール |
| `pnpm dev`     | 開発サーバーの起動           |
| `pnpm build`   | プロダクションビルド         |
| `pnpm format`  | コード自動整形 (Prettier)    |

### ブログ記事の追加

`src/content/blog/` に Markdown ファイルを追加する。ファイル名がそのまま URL になる (`hoge-fuga.md` → `/blog/hoge-fuga/`)。

OGP画像はタイトル・日付・タグから自動で生成される (`/blog/hoge-fuga/og.png`、下書きの記事は生成しない)。見出しは語句の切れ目で折り返し、長いタイトルは3行に収まるまで文字を小さくする。画像内のアイコンは `src/assets/avatar.jpg` (GitHub のアイコンを保存したもの) なので、アイコンを変えたらこのファイルも差し替える。

```md
---
title: 'タイトル'
description: '概要 (省略可)'
date: 2026-11-05
tags: ['タグ'] # 省略可
draft: false # true で非公開。開発サーバーでだけ見られる (省略可)
---
```

記事の画像は `src/assets/blog/<slug>/` に置き、記事から相対パスで参照する。ビルド時に画面幅ごとのサイズ (srcset) が自動で作られる。写真は EXIF などのメタデータを消し、長辺 1440px 程度の WebP にしてから置く。画像のタイトルに書いた文は、画像の下に小さくキャプションとして表示される (処理は `src/utils/markdown-images.mjs`)。

```md
![代替テキスト](../../assets/blog/hoge-fuga/photo.webp 'キャプション (省略可)')
```

見出し (`##`) が2つ以上ある記事には目次が自動で付く (`###` はその下に字下げして並ぶ)。画面幅が 1240px 以上なら本文の右に固定して表示し、いま読んでいる見出しを色で示す。それより狭い画面では本文の前に折りたたんで置く。

### 文字サイズ

文字サイズは `src/styles/global.css` の `:root` にある変数 (`--fs-xs` 〜 `--fs-2xl`, `--fs-page-title`) を使う。値を直接書かない。12px 未満は使わない。

| 変数        | サイズ | 用途                           |
| ----------- | ------ | ------------------------------ |
| `--fs-xs`   | 12px   | タグ・バッジ・日付などメタ情報 |
| `--fs-sm`   | 14px   | 補助テキスト・ボタン           |
| `--fs-base` | 16px   | 本文                           |
| `--fs-lg`   | 18px   | カードの見出し                 |
| `--fs-xl`   | 20px   | モーダルの見出し               |
| `--fs-2xl`  | 24px   | 小さめのページ見出し           |

### データの更新・アセットの追加について

- **データ**: `src/data/works.yaml` または `src/data/univ-extensions.yaml` を編集
- **自己紹介**: `src/data/profile.yaml` の `about` は語句ごとの配列で書く。日本語と英数字の間には自動で余白を入れる(句読点やかっこの直後は入れない)。表示は本のような両端揃えで、右端をそろえるため文字単位で折り返す
- **活動記録**: `src/data/activities.yaml` の項目に、公開済み(`draft` でない)のブログ記事が自動で加わり、日付の新しい順に並ぶ。記事の日付は `YYYY.MM` で表示する。外部サイトへのリンクは、クリックすると行き先の URL を示す確認ダイアログを出してから新しいタブで開く (Ctrl/Cmd クリックなどはブラウザの動作のまま)
- **画像アセット**: 制作物のサムネイル等の画像は `public/assets/` に配置し、YAML には `assets/ファイル名.webp` のように記述。PNG は `node scripts/optimize-images.mjs` で WebP(最大幅1200px)に変換できる(元の PNG は削除される)
- **オススメ**: `works.yaml` の `tags` に `オススメ` を付けた作品は、一覧の先頭に並ぶ。タグは金色で表示され、フィルターバーでも「すべて」の次に強調される
- **技能の軌道図**: 習熟度(`level`)ごとに輪を分け、内側ほどチップを大きくする。輪はCSSでゆっくり公転し、ホバー・フォーカス中はJSで速度をなめらかに落として止める。項目にカーソルを合わせると中央に名前を表示する(切り替え時は短くフェード)。幅800px以下では索引風のリストに切り替わる
- **技能のアイコン**: `src/data/skills.yaml` の `icon` に [Simple Icons](https://simpleicons.org/) の slug を書くと、軌道図にそのロゴを表示する(`simple-icons` パッケージ。SVG は CC0、ロゴの商標は各社に帰属)。多色のロゴは `logo: 'logos:visual-studio-code'` のように Iconify のセット(`logos` は CC0、`skill-icons` は MIT)から指定でき、画像ファイルは `image`(`public/` 以下のパス)で指定できる。どれもない項目は `monogram`(省略時は名前の先頭2文字)を円の中に表示する。WSL のアイコンは Microsoft の WSL リポジトリ(MIT)の画像
- **制作物の詳細モーダル**: `works.yaml` の作品に `detail` を書くと、カードをタップしたときに詳細がモーダルで開く(GitHub などのリンクボタンはモーダルを開かず、そのリンクだけが動く)。`detail` がない作品は従来どおり

    ```yaml
    detail:
        text: '4文程度の説明'
        images: # 省略するとサムネイルを表示
            - 'assets/画像1.webp'
            - 'assets/画像2.webp'
    ```

## ディレクトリ構成

```text
.
├── .prettierrc                  - Prettierの設定
├── astro.config.mjs             - Astroの設定 (Sitemap等)
├── tsconfig.json                - TypeScriptの設定 (Astroの型定義)
├── public/                      - 静的配信ファイル
│   └── assets/                  - サムネイル等の画像アセット
└── src/
    ├── assets/                  - ビルド時に最適化する画像 (アイコン, 記事の画像)
    ├── components/
    │   ├── home/                - トップページの各セクション (所属, 技能, 制作物, 活動記録)
    │   ├── BackLink.astro       - 戻るリンク
    │   ├── Footer.astro         - フッター
    │   ├── IconLink.astro       - アイコン付きリンク
    │   ├── PageHeader.astro     - 下層ページのヘッダー
    │   ├── PhraseText.astro     - 見出しを語句の切れ目でだけ折り返すように出力
    │   ├── PostMeta.astro       - 記事の公開日・文字数・推定読了時間
    │   └── TagList.astro        - タグの一覧
    ├── data/                    - YAML形式のデータソース
    │   ├── works.yaml           - 制作物・人物データ
    │   └── univ-extensions.yaml - 開発した拡張機能データ
    ├── content/
    │   └── blog/                - ブログ記事 (Markdown)
    ├── content.config.ts        - ブログのコレクション定義
    ├── layouts/
    │   └── Layout.astro         - 全体の共通レイアウト (Fontsource, OGPタグ)
    ├── pages/
    │   ├── index.astro          - トップページ
    │   ├── og-image.png.ts      - Satoriによる動的OGP画像エンドポイント
    │   ├── blog/
    │   │   ├── index.astro      - ブログ記事一覧
    │   │   └── [slug].astro     - ブログ記事ページ
    │   ├── qr/
    │   │   └── index.astro      - QRコード表示ページ
    │   └── univ-extensions/
    │       └── index.astro      - 拡張機能一覧ページ
    ├── scripts/
    │   ├── common.js            - 共通の処理と定数 (テーマ, タグの色, アイコン等)
    │   └── home/                - トップページのスクリプト (モーダル, フィルター, 軌道図等)
    ├── styles/
    │   ├── global.css           - 共通スタイル
    │   ├── blog.css             - ブログ専用スタイル
    │   ├── index.css            - トップページ専用スタイル
    │   ├── qr.css               - QRコードページ専用スタイル
    │   └── univ-extensions.css  - 拡張機能一覧ページ専用スタイル
    └── utils/
        ├── blog.js              - ブログ記事取得ユーティリティ
        ├── data.js              - ビルド用YAML読み込みユーティリティ
        ├── markdown-images.mjs  - 記事画像の sizes 付与とキャプション
        ├── og.ts                - OGP画像の描画 (Satori)
        └── phrases.ts           - 見出しを語句の切れ目で分ける (OGP画像・記事タイトル)
```
