# かる足くん ホームページ

更新するのは `content/` だけです。

- `content/site.json` … 料金・電話・予約URL・FAQ・note URL・代表の資格（全ページに反映）
- `content/hero.json` … トップの4枚スライドと、その下の6つの共感カード
- `content/journal/*.md` … 読みもの（1ファイル1記事。監修者は `supervisor: 氏名` を追加）
- `content/events.json` … イベント。開催日を過ぎると、次の生成時に「開催レポート」へ移動

## 生成とデプロイ

このフォルダで `npm run deploy`。
初回だけ、プロジェクトの権限を持つアカウントを `firebase login:use メールアドレス` で選んでください。

## GitHubからの自動公開

`main` に変更が入ると、`.github/workflows/deploy.yml` がサイトを生成して Firebase Hosting に公開する。
リポジトリの Settings → Secrets and variables → Actions に、Firebaseのサービスアカウントの鍵（JSON全体）を `FIREBASE_SERVICE_ACCOUNT_KARUASHIKUN` という名前で登録しておく。鍵のファイルはリポジトリに入れない。

## 検索の設定

- 記事の先頭に `seoTitle:` `seoDescription:` を書くと、検索結果用の題名と説明だけを変えられる（画面の見出しはそのまま）
- `noindex: true` を書いた記事は検索に出ない。`foot-health.md` は専門職の監修が済んだら、この行を消す
- `static/googlee52a3381c48c77c6.html` は Search Console の確認ファイル。消すと所有権の確認が外れる

## イベントの書式

```json
[{ "slug": "2027-04-salon", "title": "", "date": "2027-04-10", "time": "10:00～11:30", "status": "open",
   "host": "", "venue": "", "address": "", "target": "", "capacity": "", "fee": "", "apply": "", "deadline": "", "cancel": "", "notes": "", "body": "" }]
```

`status` は open / full / cancelled。空の項目は表示されません。

## 正式公開（検索に載せる）とき

1. 事業者確認（代表の文章・資格・料金・写真の権利・健康記事の監修）を終える
2. `site.json` の `noindex` を `false`、`siteUrl` を本番ドメインに変更
3. karuashi.jp をこのサイトに切り替える場合、`contactForm` と `currentPrivacy` は現行サイトを指しているため、**切り替え前に**新しいフォームと個人情報方針を用意する

## トップのスライドとカード（content/hero.json）

- `seconds` … 自動で切り替わる秒数
- `image` … PC用の横長写真（`static/assets/名前-1000.webp` `-1600` `-2200` の3サイズ、16:9）
- `imageSp` … スマートフォン用の写真（`-480.webp` `-900.webp`、横:縦=1.17:1）。正方形の専用写真ができたら、この名前で差し替える
- `article` … 関連する読みものができたら `check-your-shoes/` のように書く。`null` の間はリンクを出さない

## アクセス解析（content/site.json の ga）

Google アナリティクスの測定ID（G-から始まる文字列）を `ga` に入れると計測が始まり、個人情報の取り扱いページの文章も自動で切り替わる。`null` の間は何も送らない。

| イベント | 内容 |
|---|---|
| hero_view | スライドの表示（hero: trip / desk / stand / walk、by: first / auto / user） |
| cta_click | 「足裏測定について」のクリック（place、hero） |
| theme_read | カードなどから読みものへ（theme） |
| reservation_open / booking_open / tel_tap | 予約ページ、予約サイト（TimeRex）、電話 |

実際の測定・個別指導・アフターケアの件数は、サイトからは分からないので予約台帳で数える。
