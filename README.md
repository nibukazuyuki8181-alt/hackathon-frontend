# hackathon-frontend

UTTCハッカソン（Webコース）で開発している、**交渉型のフリマアプリ**のフロントエンドです。（サービス名は未定、仮称 WANTED）

バックエンド・設計書: https://github.com/nibukazuyuki8181-alt/hackathon-backend

## どんなアプリか

**出品した商品が、自分で買い手を探して金額を相談する。** 商品一覧のないフリマアプリです。
出品者は写真と「これ以上なら売る」金額だけ、購入者は欲しいものの文章と「これ以下なら買う」金額だけを入れます。条件の合う組み合わせが見つかると金額の相談が進み、人は最後に内容を確認して承認します。

## 技術構成

- React + TypeScript
- Firebase Authentication（ログイン）
- Vercel（公開）
- API の型はバックエンドの `docs/openapi.yaml` から自動生成（予定）

## 画面

ホーム、探しもの、出品、マイページの4つのタブで構成します。画面の方針は「1画面の情報は最小限」「主な操作は1画面に1つ」「AIらしい言葉や演出は出さない」です。

## 起動方法

Node.js 24 以上が必要です。

```
cp .env.example .env.local   # バックエンドのURLを設定
npm install
npm run dev                  # http://localhost:5173
npm run build                # 本番用のビルド
```

## ディレクトリ構成

```
src/styles/tokens.css  色・余白・角丸（デザイントークン）
src/texts/ja.ts        画面の文言
src/api/               バックエンドの呼び出し
src/components/        共通部品
src/pages/             画面
```
