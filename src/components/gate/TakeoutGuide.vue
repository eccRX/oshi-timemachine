<script setup lang="ts">
/*
  書き出しガイド：1 ステップを 1 駅にした路線図（上の乗車券の「発／着」と同じ表現）。メール待ちの区間は点線で描く。
  スクリーンショット：src/assets/guide/step-<n>.(png|jpg|jpeg|webp) に置く。スマホ用は step-<n>-sp.* を別に置ける（幅 600px 以下で使用）。
  build 時に import.meta.glob が取り込むので、コードの変更は不要。画像がないステップは dev では置き場所（入れるべきファイル名つき）を表示し、本番では何も出さない。
  ボタン名は Google の日本語 UI と公式ヘルプ（support.google.com/accounts/answer/3024190?hl=ja）に合わせている。UI が変わったら確認し直すこと。
*/
const files = import.meta.glob<string>('../../assets/guide/step-*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
  query: '?url',
})
const byName = new Map(Object.entries(files).map(([p, url]) => [p.split('/').pop()!.replace(/\.\w+$/, ''), url]))
const DEV = import.meta.env.DEV

interface Step {
  title: string
  /** 「」で囲んだ部分は画面上のボタン名として太字にする */
  body: string
  note?: string
  /** スクリーンショットの代替テキスト。ないステップには画像を置かない */
  shot?: string
  link?: { href: string; text: string }
  /** この駅のあとは待ち時間：路線を点線にする */
  wait?: string
}

const STEPS: Step[] = [
  {
    title: 'Google データ エクスポートを開く',
    body: '視聴履歴を見たい Google アカウントでログインした状態で開きます。Google アカウントの管理画面からもたどれますが、このリンクが近道です。',
    link: { href: 'https://takeout.google.com/', text: 'takeout.google.com' },
  },
  {
    title: 'YouTube だけを選ぶ',
    body: '最初はほとんどのサービスにチェックが入っています。「選択をすべて解除」を押してから、一覧の下のほうにある「YouTube と YouTube Music」にだけチェックを入れます。',
    shot: 'サービス一覧で「YouTube と YouTube Music」だけにチェックが入っている画面',
  },
  {
    title: '中身を「履歴」だけにする',
    body: '「YouTube と YouTube Music」の欄にある「YouTube のすべてのデータが含まれます」を押し、出てきた一覧で「履歴」以外のチェックを外して「OK」を押します。',
    note: 'アップロードした動画などまで含めると、ファイルが大きくなり時間もかかります。',
    shot: '含めるデータの一覧で「履歴」だけにチェックが入っている画面',
  },
  {
    title: '履歴の形式を JSON にする（おすすめ）',
    body: '同じ欄の「複数の形式」を押し、「履歴」の形式を HTML から JSON に変えて「OK」を押します。',
    note: 'HTML のままでも読み込めます。JSON のほうがファイルが半分以下の大きさになり、読み込みも速くなります。',
    shot: '形式の設定で「履歴」が JSON になっている画面',
  },
  {
    title: '書き出しをリクエストする',
    body: 'ページ下の「次のステップ」を押します。配信方法は「ダウンロード リンクをメールで送信」、「1 回限りのアーカイブ」、ファイル形式は「.zip」のまま、「エクスポートを作成」を押します。',
    shot: '配信方法とファイル形式を選び、「エクスポートを作成」を押す画面',
  },
  {
    title: 'メールが届くのを待つ',
    body: '準備ができると、Google からダウンロード リンクの入ったメールが届きます。このページはいったん閉じてかまいません。',
    note: '履歴だけなら早ければ数分で届きます。データの量によっては数時間〜数日かかることもあります。',
    wait: 'メール待ち',
  },
  {
    title: 'ファイルをダウンロードする',
    body: 'メールの「アーカイブをダウンロード」を押します。本人確認のため、Google アカウントのパスワードをもう一度聞かれることがあります。',
    note: 'リンクの有効期限は約 7 日、ダウンロードできるのは 5 回までです。',
    shot: 'メールの「アーカイブをダウンロード」ボタン',
  },
  {
    title: '展開して、ここで読み込む',
    body: 'ダウンロードした zip を展開し、「Takeout」→「YouTube と YouTube Music」→「履歴」の順に開いて、watch-history.json（または watch-history.html）を乗車券に入れます。',
    note: 'スマホでは、iPhone は「ファイル」アプリで zip をタップ、Android は「Files by Google」などで zip を開いて展開できます。',
    shot: '展開したフォルダの中の watch-history.json',
    link: { href: '#ticket', text: '乗車券へ戻る' },
  },
]

const steps = STEPS.map((s, i) => {
  const n = i + 1
  return {
    ...s,
    n,
    parts: s.body.split(/(「[^」]+」)/).filter(Boolean),
    pc: byName.get(`step-${n}`),
    sp: byName.get(`step-${n}-sp`),
  }
})
</script>

<template>
  <section class="guide" aria-labelledby="guide-title">
    <h2 id="guide-title">履歴ファイルの取り出しかた</h2>
    <p class="lead">
      Google の「データ エクスポート」で、YouTube の視聴履歴だけを書き出します。操作は数分、あとはメールを待つだけです。
    </p>

    <ol class="line">
      <li v-for="s in steps" :key="s.n" class="stop" :class="{ wait: s.wait, shot: s.shot && (s.pc || DEV) }">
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
        <figure v-if="s.shot && s.pc" class="pic">
          <picture>
            <source v-if="s.sp" media="(max-width: 600px)" :srcset="s.sp" />
            <img :src="s.pc" :alt="s.shot" loading="lazy" decoding="async" />
          </picture>
        </figure>
        <div v-else-if="s.shot && DEV" class="pic slot">
          <span>スクリーンショット未配置</span>
          <code>src/assets/guide/step-{{ s.n }}.png</code>
          <span class="alt">{{ s.shot }}</span>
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

/* スクリーンショット：狭い画面では本文の下、広い画面では右に並べる */
.pic {
  grid-column: 2;
  margin: 12px 0 0;
  max-width: 460px;
}
.pic img {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid var(--line);
  border-radius: 6px;
}
.slot {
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
@media (min-width: 860px) {
  .stop.shot {
    grid-template-columns: var(--dot) minmax(0, 1fr) minmax(0, 400px);
  }
  .stop.shot .pic {
    grid-column: 3;
    grid-row: 1;
    margin: 4px 0 0;
  }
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
