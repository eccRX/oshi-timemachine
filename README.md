# 視聴履歴分析

https://rireki.tsukasa-oshi.org/

Google Takeout で書き出した YouTube の視聴履歴（`watch-history.html` か `watch-history.json`）を読み込んで、期間・チャンネル・時間帯ごとの視聴の傾向を集計する Web サイトです。結果の一部は X に投稿できる画像にできます。

## プライバシー

- 履歴ファイルの読み込みと集計は、すべてブラウザの中（Web Worker）で行います。サーバーへの送信・保存はしません。ページを閉じるとデータは残りません。
- ブラウザに保存するのは表示テーマの設定だけです。
- アクセス数の集計に Vercel Web Analytics を使っています。Cookie は使わず、ページが開かれたことだけを記録します。履歴の内容は送られません。
- シェア画像には動画タイトルや視聴時刻は入りません。チャンネル名を伏せることもできます。

## 使い方

1. [Google Takeout](https://takeout.google.com/) で「YouTube と YouTube Music」の「履歴」だけを書き出します（手順はサイト上のガイドに書いてあります）。
2. 届いた圧縮ファイルを展開し、`YouTube と YouTube Music/履歴/` にある `watch-history.html` か `watch-history.json` をサイトにドロップします。

圧縮ファイル（.zip／.tgz）のままでは読み込めません。アカウントの言語によってフォルダ名は変わります。

## 開発

必要なもの：Node.js、pnpm

```sh
pnpm install
pnpm dev      # 開発サーバー
pnpm check    # lint・型チェック・テスト
pnpm build    # dist/ に出力
```

- 環境変数 `VITE_SITE_URL` に公開 URL を設定すると、OG タグ・canonical・シェア画像の URL に使われます（未設定のときは相対 URL）。
- 書き出しガイドのスクリーンショットは `src/assets/guide/<名前>.(png|jpg|jpeg|webp)` に置き、`TakeoutGuide.vue` の `STEPS` の `shots` で名前を指定します（ビルド時に取り込まれます）。スマホ用は `<名前>-sp.*` を別に置けます。個人情報が写っている部分は、置く前に必ず隠してください。
- 比較やシェアで「全員見ているグループ」をまとめて選ぶ機能のグループ一覧（`src/core/classify/units.ts`）は `node scripts/units.mjs <channels.json>` で生成します（`{ channels: [{ id, name, group }] }` 形式の JSON）。
- `tests/real/` は手元に実際の Takeout データ（`Takeout/`）があるときだけ動き、ふだんはスキップされます。

## 技術スタック

Vue 3、TypeScript、Vite、Tailwind CSS、Vitest。Vercel にデプロイしています。
