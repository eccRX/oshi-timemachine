// グループ（ユニット・事務所）ごとのチャンネル ID。全員を見ているグループは、比較やシェアでまとめて選べる。
// 手で管理する一覧。入れるのはメンバー本人のチャンネルだけで、副チャンネル・公式・切り抜き・トピックは入れない
// （「全員見ている」の判定がそれらに引きずられて、本人を全部見ていてもボタンが出なくなるため）。
// ID は実在を確かめたものだけを書く。名簿の一部しか分からない大きな事務所（にじさんじ・ホロライブ全体など）は、
// 全員と言えないので入れない
export interface Unit {
  name: string
  ids: string[]
}

export const UNITS: Unit[] = [
  { name: 'V.W.P', ids: [
    'UCQ1U65-CQdIoZ2_NA4Z4F7A', // 花譜
    'UCfBkUgaJ6eqYA9_TX2cmq9A', // 理芽
    'UCE7gtjLeZKNXLp5YURzYYeg', // 春猿火
    'UCah4_WVjmr8XA7i5aigwV-Q', // ヰ世界情緒
    'UC7Gow-kNHq21oejSIDg9PAg', // 幸祜
  ] },
  { name: '少女革命計画', ids: [
    'UCPzB4ROWho13wC9ngTCz1hA', // 御莉姫
    'UC0w13AZfaxfatdHdF-bhN3Q', // 佳鏡院
    'UCzArdRlyB498Ksl8BIiD6ZA', // 硝子宮
    'UCTZyqEU7dSXbc4b-NBolgMg', // 氷夏至
    'UC1GH6W6CzBUCR_3oHegiBGw', // 美古途
    'UC9tOWVNzMaXDD5SxKP1zAug', // 夕凪機
  ] },
  { name: '心世紀', ids: [
    'UCPzB4ROWho13wC9ngTCz1hA', // 御莉姫
    'UC0w13AZfaxfatdHdF-bhN3Q', // 佳鏡院
    'UCzArdRlyB498Ksl8BIiD6ZA', // 硝子宮
  ] },
  { name: '罪十罰', ids: [
    'UCTZyqEU7dSXbc4b-NBolgMg', // 氷夏至
    'UC1GH6W6CzBUCR_3oHegiBGw', // 美古途
    'UC9tOWVNzMaXDD5SxKP1zAug', // 夕凪機
  ] },
  { name: 'ホロライブ 2期生', ids: [
    'UC1opHUrw8rvnsadT-iGp7Cg', // 湊あくあ
    'UCXTpFs_3PqI41qX2d9tL2Rw', // 紫咲シオン
    'UC7fk0CB07ly8oSl0aqKkqFg', // 百鬼あやめ
    'UC1suqwovbL1kzsoaZgFZLKg', // 癒月ちょこ
    'UCvzGlP9oQwU--Y0r9id_jnA', // 大空スバル
  ] },
  { name: 'ホロライブ 3期生', ids: [
    'UC1DCedRgGHBdm81E1llLhOQ', // 兎田ぺこら
    'UCvInZx9h3jC2JzsIzoOebWg', // 不知火フレア
    'UCdyqAaZDKHXg4Ahi7VENThQ', // 白銀ノエル
    'UCCzUftO8KOVkV4wQG1vkUvg', // 宝鐘マリン
  ] },
  { name: 'holoX', ids: [
    'UCENwRMx5Yh42zWpzURebzTw', // ラプラス・ダークネス
    'UCs9_O1tRPMQTHQ-N_L6FU2g', // 鷹嶺ルイ
    'UC6eWCld0KwmyHFbAqK3V-Rw', // 博衣こより
    'UCIBY1ollUsauvVi4hW4cumw', // 沙花叉クロヱ
    'UC_vMYWcDjmfdpH6r4TTn1MQ', // 風真いろは
  ] },
  { name: 'ReGLOSS', ids: [
    'UCMGfV7TVTmHhEErVJg1oHBQ', // 火威青
    'UCWQtYtq9EOB4-I5P-3fh8lA', // 音乃瀬奏
    'UCtyWhCj3AqKh2dXctLkDtng', // 一条莉々華
    'UCdXAk5MpyLD8594lm_OvtGQ', // 儒烏風亭らでん
    'UC1iA6_NT4mtAcIII6ygrvCw', // 轟はじめ
  ] },
  { name: 'hololive English -Justice-', ids: [
    'UCW5uhrG1eCBYditmhL0Ykjw', // Elizabeth Rose Bloodflame
    'UCDHABijvPBnJm7F-KlNME3w', // Gigi Murin
    'UCvN5h1ShZtc7nly3pezRayg', // Cecilia Immergreen
    'UCl69AEx4MdqMZH7Jtsm7Tig', // Raora Panthera
  ] },
  // メンバーの本人チャンネルだけ（副チャンネル・公式・ユニットのチャンネルは入れない）。VALIS の MYU は個人チャンネルがない
  { name: 'KAMITSUBAKI', ids: [
    'UCQ1U65-CQdIoZ2_NA4Z4F7A',
    'UCfBkUgaJ6eqYA9_TX2cmq9A',
    'UCE7gtjLeZKNXLp5YURzYYeg',
    'UCah4_WVjmr8XA7i5aigwV-Q',
    'UC7Gow-kNHq21oejSIDg9PAg',
    'UCBLGjbYv6-xxju1i44RjnnA',
    'UCO6mA1hC3Gv9jEoCTITjAQw',
    'UC4mTp4T_DkmnFuhAlqNBnHA',
    'UCTZyqEU7dSXbc4b-NBolgMg',
    'UCPzB4ROWho13wC9ngTCz1hA',
    'UC0w13AZfaxfatdHdF-bhN3Q',
    'UCzArdRlyB498Ksl8BIiD6ZA',
    'UC1GH6W6CzBUCR_3oHegiBGw',
    'UC9tOWVNzMaXDD5SxKP1zAug',
    'UCdnKpUAm-dcxUFi81w8x8Cg',
    'UCJ0PCT2OVrvWGfSdrpG5Stw',
    'UCUHTdqEOFW_X4wGPOIayzkg',
    'UC8QBbRXJ9-_y2ho3z3qnALg',
    'UCRvkXFtB70ZADg4L6A8L3wQ',
  ] },
  { name: 'ななしいんく', ids: [
    'UCXp7sNC0F_qkjickvlYkg-Q',
    'UC_hjHmi-ODGhHlSzD16p5Pw',
    'UCW98GVLrx8lG_ddOts3cl4g',
    'UC0Owc36U9lOyi9Gx9Ic-4qg',
    'UC2kyQhzGOB-JPgcQX9OMgEw',
    'UCYTz3uIgwVY3ZU-IQJS8r3A',
    'UCwePpiw1ocZRSNSkpKvVISw',
    'UCDh2bWI5EDu7PavqwICkVpA',
    'UC3EhsuKdEkI99TWZwZgWutg',
    'UCmqrvfLMws-GLGHQcB5dasg',
    'UChXm-xAYPfygrbyLo2yCASQ',
    'UCW8WKciBixmaqaGqrlTITRQ',
    'UC2hc-00y-MSR6eYA4eQ4tjQ',
    'UC_WOBIopwUih0rytRnr_1Ag',
    'UCFsWaTQ7kT76jNNGeGIKNSA',
    'UC4PrHgUcAtOoj_LKmUL-uLQ',
    'UCqskJ0nmw-_eweWfsKvbrzQ',
    'UCkpqb53xiOvOgNYEbNpFSyw',
    'UCGyywYAJd2O5Y7yUyr7qBRQ',
    'UCrt4cTM_sWH0iySLMkwwYLQ',
    'UCBhfuPYgo5ALbn6WmTXwHwg',
    'UCuX1NOTF2wZVXo8WP1q7uLw',
    'UCTbEua7o1f8I7EMBQlLjTpQ',
    'UCLK0cRXu3PY7cPbdWiVYemA',
    'UCpFy8D37SUStmeWh38NuppA',
    'UC4oIghT3W9Y99nyiNCTXwlg',
    'UCuDfldiO-ujdFC-36eYMl2g',
    'UCoXWDfyKkziR0C01Zp559-Q',
    'UCiWkgRl4asSN5kRUSWgRLWQ',
    'UCnuAMfQpNCNT6ZHAL60kHwA',
  ] },
  { name: 'すぺしゃりて', ids: [
    'UCwBmSNUOWnowsju5YG7dT6g',
    'UCej9K_bcaQdvDh49RkHYsUw',
    'UCez6PoUm-tuIzHLXiXDGKWg',
    'UCzhJ4os46kPnx3FCBdQ2oog',
    'UCFaGKEDWe9_jOmWMsyatxSw',
    'UC_bxkbJzxRKssMf52wVbssw',
    'UC9Vq5c7FKEHLstvmSAsogXQ',
    'UC5UPG3fV3zzuq-JLPw-XdWQ',
    'UCm4QiJHdsgz9PshJkGMSk5w',
    'UCkeECSuB4aRbUyQrgR2SJOQ',
    'UCK_lMxHpJFGCGz3gXJgaoQw',
    'UC5KnT0tNsYVVh44lQj-S1JQ',
    'UCIPYZHEvSEEpEIQQBt--yNA',
    'UCuGD1paDrwhDP-PJteOh-UA',
    'UC2BJwSA_iewqrMHX9rrO59g',
    'UCf-QRi_9sjik_BZBn7lFY_Q',
    'UCR2Sp9fMxurwtmXQneAMTVg',
    'UC4OAmxLab5tVF094Sgry6hw',
    'UCdIa_1lEL5c5RrGgIKptQrw',
    'UC-O0yAOb7iu1I_XcF_2Pfhg',
    'UCPXWk2EYjlwaCj6p-XnLbUg',
    'UCTqk8vac-qpZC8bn029lk6A',
  ] },
  { name: 'ハコネクト', ids: [
    'UCIQsiulMw70eRex4cXRAx2A',
    'UCI-aDQ7k0Ghd9JlFv_qzB7w',
    'UCt0-gubsgxcYTGc8MsJSaHw',
    'UCf0XdGC_TkebEQfoo63lg3A',
    'UC85oUgXc5EUMdwkBh3FyWOg',
    'UCCuEq93a1ZVy4Hex16WnVuA',
    'UCXuXvC53isoiOUJKpUMSfLQ',
    'UCewpvF9-zQyndzbB7t55XnA',
    'UCFIPVDm8SejRZHkuVOzBmpA',
    'UCaGGU-1koAVWS1x_-xIiyOQ',
    'UCxu7SxO5GaB9tDgDIaNGMNA',
    'UCKqRDf_aLT9kQkuLWkC0HWw',
    'UCfc4mTWCuWOQP9lHB19Tt4Q',
    'UCXtBTX9FKmRWN0OpHfbB2Ew',
    'UCDC7peoZ2tlm406-0l8iLYw',
    'UClFSJcAQo0tm5ZnVZX-Kiag',
    'UCHZiV_ewlnKeFcP0raBiD7Q',
    'UCZVbzYgAUSRVWKG3x1Jo0bg',
    'UCLV3boO-B73b0i6ydxje93g',
    'UCjF9JwcBLA3S_J43c6g7Hxg',
    'UCMj1xLqFVcVOH1EzB-2Pcqg',
    'UC_LVLHe-RBBEhvWwcwOhRHQ',
  ] },
  { name: 'ぶいぱい', ids: [
    'UCh2G4R2nto3ckemjB_2Tt4g',
    'UCP4g36UtLmGuqEUUIPLa1fg',
    'UCdWQytF_syOGwaQQuxwklxg',
    'UCK6vZrTlPNCrWzXHIgwDy4Q',
    'UCSiTkTBwIMwsAetwwzgFyBg',
    'UCWtr2UnCkvyFZnzKBQqG3lg',
    'UCQoK32rBoWhHTBIWOYsYC4Q',
    'UClhLb5qSZy0Gvn3c-HuaInQ',
    'UCEiB6vkUtWsBwYsAF7ukKXw',
    'UCPxSh63XjfSYJbkBLxM3fSw',
    'UCGPSbXH61y4l85L9XTUl2mA',
    'UCyD-4021fig0lxKSYK9DL-g',
    'UCsrH_eLD23MzxZAmbGMr0SQ',
    'UCXUtikLthPFa5DDmgT3naGA',
    'UCcrBog_CXR9gIsZH2u_Mj2A',
    'UC-FPAg1abIzzaXuxGKLUVXQ',
    'UCaRgPx8b0t6EjYwwzomXCpA',
    'UCRjiAP_0KdYHGdMUBkpLVTw',
    'UCycU4fDdw0-SXsyjj2tvMVg',
  ] },
  { name: 'Varium', ids: [
    'UCyVypf7vg9KqoDiXkDIvetg',
    'UCxOTQ01cBN86_QX3jbNnW7g',
    'UC_1Gq60351AILDqzA7R9wFw',
    'UCdQ9LnNR6DTj52nrpRggexg',
    'UCulpRaJyJGOZc6ieSO5qt0A',
    'UCLS28fzx6TqoccWmjzrG2YA',
    'UCDOiw6Z_yVE65XtgtcjJj5w',
    'UCoqSuOp1CpewXVdlA5SLvKg',
    'UC2f11iZvrPBtA_S1LE2soeA',
    'UCPqswBEjZm3FdvOzPyDw9wg',
    'UCrS80YZ_-a_BaH_d8XL-3og',
    'UCZjjxaAK8FIB50pjYQ1BwRg',
    'UCvj_cfALhRaO8dxa0Q6bgfg',
    'UCV0YFbQEkDoWewu-LOlLwdA',
  ] },
  { name: 'のりプロ', ids: [
    'UCuycJ_IsA5ESbTYhe05ozqQ',
    'UCCXME7oZmXB2VFHJbz5496A',
    'UC8NZiqKx6fsDT3AVcMiVFyA',
    'UCWIPfdcux1WxuX5yZLPJDww',
    'UC16P6nSFhimmcjQKrdOx2IQ',
    'UCJtDr_tuvwv-lfN4Gejd5hQ',
    'UCDwPMymmju4GZV7kZcL2vIQ',
    'UCCB4kCxfVMdudYmF6nTnMUQ',
    'UCSCmu_VjL4RR7rBjrvSAwSg',
    'UCDd-NcDZGw5gwxPsTXj9IFQ',
    'UCiLFvfLfq5MpS-x2vCy2Amg',
    'UCy951eHJiaOED-G2hsR4CjA',
  ] },
  { name: '無原唱レコード', ids: [
    'UCE4W22kKQQVdrA2KTiyZ_cA',
    'UCHefdkPE5A4EqGHgDhrVfzw',
    'UCnYrx-hDfnlBVuO8D8L2ByQ',
    'UCw9_unaq1z9CJXeFOZm-MfQ',
    'UCpa3ff1zCBfEqua3xD9pXsg',
    'UC1FnOvfv5G6EkFIdUmbGGPg',
    'UCbbiAbKAOszYbezcIYD4R3Q',
    'UCoAL7HKxjpPGuA1G4bdfHTQ',
    'UCfpcs6jK285d1TJWFhjej-Q',
    'UC8nI5_ywGQRJp0ExVt04ypQ',
    'UC0GjuNwvlcnNM4ZB71P8crA',
  ] },
  { name: '.LIVE', ids: [
    'UCMzxQ58QL4NNbWghGymtHvw',
    'UCUZ5AlC3rTlM-rA2cj5RP6w',
    'UCP9ZgeIJ3Ri9En69R0kJc9Q',
    'UCLhUvJ_wO9hOvv_yYENu4fQ',
    'UCz6Gi81kE6p5cdW1rT0ixqw',
    'UCyb-cllCkMREr9de-hoiDrg',
    'UCSlcMof1GIPvH6H_VcknCbQ',
    'UCtM5G3bS7zM8bv6p-OwoNTw',
    'UCcd4MSYH7bPIBEUqmBgSZQw',
    'UC6TyfKcsrPwBsBnx2QobVLQ',
  ] },
  { name: 'Mixstgirls', ids: [
    'UCc_r_D9M7BGFpwXZnFaxEww',
    'UCjN-1QSJtD6RdRGXTf9L1Sw',
    'UC6BCNzMKS01UZT90lrwA1bw',
    'UC1AqiQjSbkS_b--haYNkLrw',
    'UCVAyRbZsu5lrv2_xvgliB2Q',
    'UCAoKkBp0Qj0xW0NEOp7G4hw',
    'UCi9O6GC9DvnrXqQfgXrNaYg',
  ] },
  { name: 'すたすぺ', ids: [
    'UCK1LV4tWw1Jvd1RybbrzCSQ',
    'UCVdjdUcW-UU9NVDU512XFQw',
    'UCgyxG91nNr1hO4nsu2b6GxQ',
    'UCTz_x6-9E2Mc8vSvPXPXBXg',
    'UC2toBGGpb84zYhDngC1JrHg',
    'UCngztUozkhq6zTYADKXaqVg',
    'UCnbHLvX22bGLXJOAa_pqMMA',
  ] },
  { name: 'にゃんたじあ！', ids: [
    'UCDbDNd7hniszuAFH9pM-3Wg',
    'UCU8dA_oneCC6YnJ18HOQalA',
    'UCwjGLaiIe39nsuXdxKE7MhA',
    'UC2ixjT9UHeAvaXh1VWpZqDQ',
    'UCDV5jA1Cgg53EdmsB8zYQpA',
    'UCzXYQeroiCQoNRGOoqZ7yAw',
    'UCTEoGGp5G9AFbNOb3nmrY3w',
  ] },
  { name: 'パレプロ', ids: [
    'UChpkyQ3O21OnkcMcgCoNHCg',
    'UCIaZylf5L9MsCMOJX3BdTEg',
    'UCGndc74kfWb_A-8hZBG534Q',
    'UCnrJK-sb3gSn3kRLkmpmzaw',
    'UCbNEgJIF_ADD9e8-q7SoxCg',
    'UCn4XvlTXjGSvDynpxpOYZPQ',
    'UCay6Y3oEoiC6ZEE2G0UZu_A',
  ] },
  { name: 'REJECT', ids: [
    'UCYKf7Bcd5QhZHvkQQ96GXsw',
    'UCCPzd0N-lCyQp1Il_U8kTSw',
    'UCA8nozgxzH7O_w5I_1l0JXg',
    'UCez5D_dtExDJzQOAzg1k1RQ',
  ] },
  { name: 'ライブユニオン', ids: [
    'UC7XCjKxBEct0uAukpQXNFPw',
    'UC1nqXaKzG4hd1SRFVra16gw',
    'UC-M0Poxo4VXMxdIzinqWOig',
    'UCAplyWK80Y6_YTkb3CCDk1Q',
  ] },
  { name: 'Lumiere', ids: [
    'UCBA2EDiX5euSTM2Ic3gKqIw',
    'UCj7MuC7AKq4rJDDDVsChUCA',
    'UC4T3wk3O6H3M3XoS-VhVypQ',
  ] },
  { name: 'うおむすめ', ids: [
    'UCoXnzHGJbwAFoPzjUbkC6cw',
    'UC9qEMAQQes2PNcBXYSF-X7g',
    'UCUceQpufooVwkqcKPjepFLw',
  ] },
  { name: 'ささやきネシオロジ', ids: [
    'UCgiMdL8481qb6_gJpCJ6Mxg',
    'UC2MK0tFpHk1WNXqnSiMhhtQ',
    'UCKC_WUVw52XJQjjdG47xclQ',
  ] },
  { name: 'すずみあ', ids: [
    'UCeTb2MQrm8UBChlecw7pQOA',
    'UCo3zRhsnXIieauvm6c-xwkA',
  ] },
  { name: 'るみぷろ', ids: [
    'UCin40B5inoY5PHk_Z2MDIvw',
    'UC5k10NU6ES_BuV3KxD4MMXg',
  ] },
  { name: '一二三', ids: [
    'UCXN-ZRdGnFtLiJ8EY1i_alg',
    'UCQHCHIoeu0FRJTJNMG2_Ezw',
  ] },
]
