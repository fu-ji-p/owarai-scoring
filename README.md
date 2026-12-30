# お笑い採点

家族6人で使う Web アプリです。ログイン後のメニューから2つの機能を選べます。

- **お笑い採点**: M-1・R-1・キングオブコントを採点して、結果を比べる
- **正解は一年後クイズ**: お正月に今年の出来事を予想して、1年かけて答え合わせする

- 公開先: https://fu-ji-p.github.io/owarai-scoring/
- データ: Supabase（無料プランは 1 週間ほど使わないと一時停止します。大会の前にダッシュボードで止まっていないか確認してください）
- 変更履歴: [CHANGELOG.md](CHANGELOG.md)

## ホーム画面に追加する

- **iPhone**: Safari で開く → 共有ボタン → 「ホーム画面に追加」
- **Android**: Chrome で開く → 右上の︙ → 「ホーム画面に追加」または「アプリをインストール」

## 開発

```bash
npm install
npm run dev
```

`.env` に `VITE_SUPABASE_URL` と `VITE_SUPABASE_ANON_KEY` が必要です（`.env.example` を参照）。
Supabase の表は `supabase/migration.sql`（お笑い採点）と `supabase/predictions.sql`（クイズ）を SQL Editor で実行して作ります。
`main` に push すると GitHub Actions が GitHub Pages に公開します。

## バージョン管理の手順

更新のたびに次を行います。

1. `CHANGELOG.md` の先頭に新しいバージョンの変更点を書く
2. `package.json` の `version` を上げる（機能追加はマイナー、不具合修正はパッチ）
3. コミットして `vX.Y.Z` のタグを付ける
4. `git push --follow-tags` で公開する

アプリ画面の下に表示されるバージョン番号は `package.json` から自動で入ります。
