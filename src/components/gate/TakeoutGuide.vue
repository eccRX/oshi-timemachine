<script setup lang="ts">
/*
  書き出しガイド：1 ステップを 1 駅にした路線図（上の乗車券の「発／着」と同じ表現）。メール待ちの区間は点線で描く。
  スクリーンショット：src/assets/guide/<file>.(png|jpg|jpeg|webp) に置き、STEPS の shots で名前を指定する（同じ画像を複数の手順で使ってよい）。
  スマホ用は <file>-sp.* を別に置ける（幅 600px 以下で使用）。画像がないものは dev では置き場所を表示し、本番では何も出さない。
  画像には押す場所の枠と、1 つの手順で 2 か所押すときは順番の番号を描き込んである（個人情報はモザイク済み）。
  ボタン名は Google の日本語 UI と公式ヘルプ（support.google.com/accounts/answer/3024190?hl=ja）に合わせている。UI が変わったら確認し直すこと。
*/
const files = import.meta.glob<string>('../../assets/guide/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})
const byName = new Map(Object.entries(files).map(([p, url]) => [p.split('/').pop()!.replace(/\.\w+$/, ''), url]))
const DEV = import.meta.env.DEV

interface Shot {
  /** src/assets/guide/ のファイル名（拡張子なし） */
  file: string
  alt: string
}
interface Step {
  title: string
  /** 「」で囲んだ部分は画面上のボタン名として太字にする */
  body: string
  note?: string
  /** 押す順に並べる */
  shots?: Shot[]
  link?: { href: string; text: string }
  /** この駅のあとは待ち時間：路線を点線にする */
  wait?: string
}

const STEPS: Step[] = [
  {
    title: 'Google アカウントを開く',
    body: 'YouTube の右上にある自分のアイコンを押し、「Google アカウント」を押します。視聴履歴を見たいアカウントでログインしているか確認してください。',
    note: 'スマホの YouTube アプリから始める場合や近道したい場合は、ブラウザで下のリンクを開くと手順 4 の画面に直接進めます。',
    shots: [{ file: 'account-menu', alt: 'アイコンを押すと出るメニューの「Google アカウント」' }],
    link: { href: 'https://takeout.google.com/', text: 'takeout.google.com' },
  },
  {
    title: '「データとプライバシー」を開く',
    body: 'Google アカウントの画面で、左のメニューにある「データとプライバシー」を押します。',
    note: 'スマホでは、画面の上に横並びになったタブの中にあります。',
    shots: [{ file: 'account-nav', alt: 'Google アカウントのメニューの「データとプライバシー」' }],
  },
  {
    title: '「データをダウンロード」を押す',
    body: 'ページを下のほうまでスクロールし、「ツール」の欄にある「データをダウンロード」を押します。',
    shots: [{ file: 'account-download', alt: 'ツールの欄の「データをダウンロード」' }],
  },
  {
    title: 'YouTube だけを選ぶ',
    body: '最初はすべてのサービスにチェックが入っています。「選択をすべて解除」を押してから、一覧の下のほうにある「YouTube と YouTube Music」にだけチェックを入れます。',
    shots: [
      { file: 'export-deselect', alt: '① 新しいエクスポートの作成の「選択をすべて解除」' },
      { file: 'export-youtube-check', alt: '② 「YouTube と YouTube Music」のチェックボックス' },
    ],
  },
  {
    title: '中身を「履歴」だけにする',
    body: '「YouTube と YouTube Music」の欄にある「YouTube のすべてのデータが含まれます」を押し、出てきた一覧で「履歴」以外のチェックを外して「OK」を押します。',
    note: 'アップロードした動画などまで含めると、ファイルが大きくなり時間もかかります。',
    shots: [
      { file: 'export-youtube-content', alt: '① 「YouTube のすべてのデータが含まれます」のボタン' },
      { file: 'export-history-only', alt: '② 「履歴」だけにチェックが入っている一覧' },
    ],
  },
  {
    title: '履歴の形式を JSON にする（おすすめ）',
    body: '同じ欄の「複数の形式」を押し、「履歴」の形式を HTML から JSON に変えて「OK」を押します。',
    note: 'HTML のままでも読み込めます。JSON のほうがファイルが半分以下の大きさになり、読み込みも速くなります。',
    shots: [
      { file: 'export-youtube-format', alt: '① 「複数の形式」のボタン' },
      { file: 'export-history-json', alt: '② 形式の設定で「履歴」を JSON にしたところ' },
    ],
  },
  {
    title: '書き出しをリクエストする',
    body: 'ページ下の「次のステップ」を押します。エクスポート先は「ダウンロード リンクをメールで送信」、頻度は「1 回のエクスポート」、ファイル形式は「.zip」のまま変えずに、いちばん下の「エクスポートを作成」を押します。',
    shots: [
      { file: 'export-next', alt: 'サービス一覧のいちばん下の「次のステップ」' },
      { file: 'export-options', alt: 'エクスポート先・頻度・ファイル形式が初期設定のままの画面' },
    ],
  },
  {
    title: 'メールが届くのを待つ',
    body: '準備ができると、Google からダウンロード リンクの入ったメールが届きます。このページはいったん閉じてかまいません。',
    note: '履歴だけなら早ければ数分で届きます。データの量によっては数時間〜数日かかることもあります。',
    wait: 'メール待ち',
  },
  {
    title: 'ファイルをダウンロードする',
    body: 'Google から届くメール（見出しは「お使いのアカウント データ」）の「Google データ エクスポートのリクエストを管理する」を押し、開いたページの「ダウンロード」を押します。本人確認のため、Google アカウントのパスワードをもう一度聞かれることがあります。',
    note: 'ダウンロードできるのは約 7 日間（期限の日付はメールに書かれています）、5 回までです。',
    shots: [{ file: 'mail-manage', alt: 'Google からのメールの「Google データ エクスポートのリクエストを管理する」ボタン' }],
  },
  {
    title: '展開して、ここで読み込む',
    body: 'ダウンロードした zip を展開し、「Takeout」→「YouTube と YouTube Music」→「履歴」の順に開いて、watch-history.json（または watch-history.html）をこのページの乗車券にドロップするか、「ファイルを選ぶ」から選びます。',
    note: 'スマホでは、iPhone は「ファイル」アプリで zip をタップ、Android は「Files by Google」などで zip を開いて展開できます。',
    shots: [{ file: 'ticket', alt: 'このページの乗車券の、ファイルを入れる場所' }],
    link: { href: '#ticket', text: '乗車券へ戻る' },
  },
]

const steps = STEPS.map((s, i) => {
  const shots = (s.shots ?? [])
    .map((x) => ({ ...x, pc: byName.get(x.file), sp: byName.get(`${x.file}-sp`) }))
    .filter((x) => x.pc || DEV)
  return { ...s, n: i + 1, parts: s.body.split(/(「[^」]+」)/).filter(Boolean), shots }
})
</script>

<template>
  <section class="guide" aria-labelledby="guide-title">
    <h2 id="guide-title">履歴ファイルの取り出しかた</h2>
    <p class="lead">
      Google の「データ エクスポート」で、YouTube の視聴履歴だけを書き出します。操作は数分、あとはメールを待つだけです。
    </p>

    <ol class="line">
      <li v-for="s in steps" :key="s.n" class="stop" :class="{ wait: s.wait }">
        <span class="num dot" aria-hidden="true">{{ s.n }}</span>
        <div class="text">
          <h3>{{ s.title }}</h3>
          <p>
            <template v-for="(p, k) in s.parts" :key="k">
              <b v-if="p.startsWith('「')" class="ui">{{ p }}</b>
              <template v-else>{{ p }}</template>
            </template>
          </p>
          <p v-if="s.note" class="note">{{ s.note }}</p>
          <p v-if="s.link" class="go">
            <a
              :href="s.link.href"
              v-bind="s.link.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}"
              >{{ s.link.text }}</a
            >
          </p>
          <p v-if="s.wait" class="waitlabel dot">{{ s.wait }}</p>
        </div>
        <div v-if="s.shots.length" class="pics">
          <template v-for="x in s.shots" :key="x.file">
            <figure v-if="x.pc" class="pic">
              <!-- 1.5x：スクリーンショットの文字が本文と同じくらいの大きさで表示される密度。
                   スマホでは縮んで字が小さくなるので、押すと原寸で開けるようにする -->
              <a :href="x.pc" target="_blank" rel="noopener">
                <picture>
                  <source v-if="x.sp" media="(max-width: 600px)" :srcset="`${x.sp} 1.5x`" />
                  <img :src="x.pc" :srcset="`${x.pc} 1.5x`" :alt="x.alt" loading="lazy" decoding="async" />
                </picture>
              </a>
            </figure>
            <div v-else class="pic slot">
              <span>スクリーンショット未配置</span>
              <code>src/assets/guide/{{ x.file }}.png</code>
              <span class="alt">{{ x.alt }}</span>
            </div>
          </template>
        </div>
      </li>
    </ol>

    <div class="trouble">
      <h3>うまくいかないとき</h3>
      <dl>
        <dt>フォルダ名が違う</dt>
        <dd>
          フォルダ名は Google アカウントの表示言語で変わります（英語なら「YouTube and YouTube Music」→「history」）。ファイル名はどの言語でも
          watch-history です。
        </dd>
        <dt>watch-history が見つからない・中身が少ない</dt>
        <dd>
          YouTube の再生履歴がオフだった期間は記録されていません。ブランド アカウントで YouTube を見ている場合は、データ
          エクスポートの画面でそのアカウントに切り替えてから書き出してください。
        </dd>
        <dt>リンクが開けない</dt>
        <dd>ダウンロード リンクは約 7 日で切れます。手順 1 からもう一度書き出してください。</dd>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.guide {
  max-width: 920px;
  margin-top: 56px;
}
h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 900;
}
.lead {
  margin: 6px 0 28px;
  color: var(--text-secondary);
  max-width: 36em;
}

/* 路線：番号の丸が駅、丸どうしを縦線でつなぐ */
.line {
  list-style: none;
  margin: 0;
  padding: 0;
}
.stop {
  --dot: 34px;
  position: relative;
  display: grid;
  grid-template-columns: var(--dot) minmax(0, 1fr);
  column-gap: 16px;
  padding-bottom: 30px;
}
.stop::before {
  content: '';
  position: absolute;
  left: calc(var(--dot) / 2 - 1px);
  top: var(--dot);
  bottom: 0;
  border-left: 2px solid var(--text-primary);
}
.stop:last-child::before {
  display: none;
}
.stop.wait::before {
  border-left-style: dashed;
  opacity: 0.6;
}
.num {
  width: var(--dot);
  height: var(--dot);
  border-radius: 50%;
  border: 2px solid var(--text-primary);
  background: var(--surface-1);
  display: grid;
  place-items: center;
  font-size: 16px;
  line-height: 1;
}
.text {
  min-width: 0;
  max-width: 34em;
}
h3 {
  margin: 4px 0 4px;
  font-size: 16px;
  font-weight: 700;
}
.text p {
  margin: 0;
  font-size: 14.5px;
  color: var(--text-secondary);
}
.ui {
  color: var(--text-primary);
  font-weight: 700;
}
.text .note {
  margin-top: 6px;
  font-size: 13px;
  color: var(--text-tertiary);
}
.go {
  margin-top: 8px !important;
}
.go a {
  color: var(--text-primary);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}
/* 待ち時間の区間：駅間を長めにとって、点線の横にラベルを置く */
.stop.wait {
  padding-bottom: 64px;
}
.text .waitlabel {
  position: absolute;
  left: calc(var(--dot) + 16px);
  bottom: 22px;
  font-size: 12.5px;
  color: var(--text-tertiary);
}

/* スクリーンショット：本文の下に押す順で縦に並べる。横幅の広い画面の切り抜きが多いので、横並びにすると文字が読めない */
.pics {
  grid-column: 2;
  display: grid;
  gap: 10px;
  justify-items: start;
  margin-top: 12px;
  max-width: 600px;
}
.pic {
  margin: 0;
  max-width: 100%;
}
.pic img {
  display: block;
  max-width: 100%;
  height: auto;
  border: 1px solid var(--line);
  border-radius: 6px;
}
.slot {
  width: min(100%, 400px);
  display: grid;
  gap: 4px;
  place-content: center;
  text-align: center;
  aspect-ratio: 16 / 10;
  padding: 12px;
  border: 2px dashed var(--line);
  border-radius: 6px;
  font-size: 12.5px;
  color: var(--text-tertiary);
}
.slot code {
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}
.slot .alt {
  font-size: 12px;
}
.trouble {
  margin-top: 8px;
  padding: 16px 18px;
  background: var(--surface-1);
  border: 1px solid var(--line);
  border-radius: 6px;
  max-width: 640px;
}
.trouble h3 {
  margin: 0 0 8px;
  font-size: 15px;
}
dl {
  margin: 0;
  font-size: 13.5px;
}
dt {
  font-weight: 700;
  margin-top: 8px;
}
dd {
  margin: 2px 0 0;
  color: var(--text-secondary);
}
</style>
