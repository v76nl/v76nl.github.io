# v76nl.github.io

[v76nl.github.io](https://v76nl.github.io/)

個人的な制作物管理を兼ねたポートフォリオサイト。

## ページ

- メイン

    https://v76nl.github.io/

- 拡張機能一覧

    https://v76nl.github.io/univ-extensions/

- QRコード (対面で見せる用。サイト内からのリンクはなく、URL で直接開く)

    https://v76nl.github.io/qr/

- ブログ

    https://v76nl.github.io/blog/

## 技術スタック

- フレームワーク: Astro 7
- スタイリング: CSS
- フォント: Fontsource のフォントを、サイトで使う文字だけに絞ったサブセット(woff2)にし、画面に出る文字を含むファイルだけが読み込まれるように分けてセルフホスト (Zen 角ゴシック, Zen Old Mincho)。`src/` 内の文字を走査して `scripts/subset-fonts.mjs` が生成し、`pnpm dev` / `pnpm build` の前と GitHub Actions のデプロイ時に自動で実行される。生成物は `src/generated/` に出力され git 管理しない。文字を追加しても手作業は不要。元のフォントに無い文字は代替フォントで表示され、生成時に注意が出る。手動で実行する場合は `pnpm fonts`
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

OGP画像はタイトル・日付・タグから自動で生成される (`/blog/hoge-fuga/og.png`、下書きの記事は生成しない)。見出しは語句の切れ目で折り返し、長いタイトルは3行に収まるまで文字を小さくする。トップ用の画像には `src/data/home.yaml` の自己紹介の一文が入る。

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

### 配色と文字サイズ

色は白、黒、朱色を基本にし、`src/styles/global.css` の `:root` にある変数 (`--ink`, `--sub`, `--line`, `--accent`) を使う。朱色 (`--accent`) は、選択中やホバーなど注意を引く所だけに使う。共有画像の色は `src/utils/og.ts` に同じ値を書いている。

共通の文字サイズも同じ所の変数 (`--fs-xs` 〜 `--fs-2xl`) にある。12px 未満は使わない。

| 変数       | サイズ | 用途                         |
| ---------- | ------ | ---------------------------- |
| `--fs-xs`  | 12px   | 目次の小見出し・キャプション |
| `--fs-sm`  | 14px   | タグ・日付・ボタン           |
| `--fs-lg`  | 18px   | 記事の小見出し               |
| `--fs-xl`  | 20px   | QRコードの拡大表示の見出し   |
| `--fs-2xl` | 24px   | 記事とQRページの見出し       |

### データの更新・アセットの追加について

- **トップページの構成**: `src/data/home.yaml` に、縦書きの自己紹介、「学ぶ・つくる・集まる」、制作物の区画を書く。制作物は `works.yaml` の `title` で指定し、見つからないとビルドが失敗する
- **自己紹介の一文**: 1項目が縦書きの1行になる。改行の位置がブラウザで変わらないよう、行はここで固定する。`work` を付けた言葉に触れると、その作品の画像に替わる
- **制作物**: `src/data/works.yaml` を編集する。`lead` は一覧に出す短い説明、`notes` は受賞や技術名などの補足。押すと開く説明には `detail.text` を使い、なければ `description` を使う
- **所属**: `src/data/organizations.yaml` を編集する。`projects` があれば押すと活動の一覧が開き、なければ公式サイトへのリンクになる。リンクが複数あるときは、`url` の代わりに `links` に `label` と `url` を並べる
- **ブログ・活動記録**: 公開済み (`draft` でない) のブログ記事と、`src/data/activities.yaml` のうち `url` のある項目が、日付の新しい順に並ぶ
- **拡張機能**: `src/data/univ-extensions.yaml` を編集する
- **画像アセット**: 制作物のサムネイル等の画像は `src/assets/` に配置し、YAML には `assets/ファイル名.webp` のように記述。PNG は `node scripts/optimize-images.mjs` で WebP(最大幅1200px)に変換できる(元の PNG は削除される)
- **表示していないデータ**: `src/data/skills.yaml` (技能) と `profile.yaml` の `tagline`・`about` は、今のデザインでは使っていない

## ディレクトリ構成

```text
.
├── .prettierrc                  - Prettierの設定
├── astro.config.mjs             - Astroの設定 (Sitemap等)
├── tsconfig.json                - TypeScriptの設定 (Astroの型定義)
├── public/                      - 静的配信ファイル
│   └── assets/                  - アイコン等の画像アセット
└── src/
    ├── assets/                  - ビルド時に最適化する画像 (制作物と記事の画像)
    ├── components/
    │   ├── top/                 - トップページの部品 (自己紹介, 制作物, 詳しい説明)
    │   ├── BackLink.astro       - 戻るリンク
    │   ├── Footer.astro         - フッター
    │   ├── IconLink.astro       - アイコン付きリンク
    │   ├── PageSection.astro    - 見出しを左、中身を右に置く区画
    │   ├── PhraseText.astro     - 見出しを語句の切れ目でだけ折り返すように出力
    │   ├── PostMeta.astro       - 記事の公開日・文字数・推定読了時間
    │   ├── SiteHeader.astro     - 上部のメニュー
    │   ├── TagList.astro        - タグの一覧
    │   └── WorkImage.astro      - 制作物の画像 (画面幅ごとのサイズを出力)
    ├── data/                    - YAML形式のデータソース
    │   ├── home.yaml            - トップページの構成
    │   ├── works.yaml           - 制作物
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
    │   ├── common.js            - 共通の処理と定数 (アイコン, 出現アニメーション)
    │   └── top/                 - トップページのスクリプト (画像の切り替え, 詳しい説明の開閉)
    ├── styles/
    │   ├── global.css           - 共通スタイル
    │   ├── blog.css             - ブログ専用スタイル
    │   ├── top.css              - トップページ専用スタイル
    │   ├── qr.css               - QRコードページ専用スタイル
    │   └── univ-extensions.css  - 拡張機能一覧ページ専用スタイル
    └── utils/
        ├── blog.js              - ブログ記事取得ユーティリティ
        ├── data.js              - ビルド用YAML読み込みユーティリティ
        ├── markdown-images.mjs  - 記事画像の sizes 付与とキャプション
        ├── og.ts                - OGP画像の描画 (Satori)
        └── phrases.ts           - 見出しを語句の切れ目で分ける (OGP画像・記事タイトル)
```
