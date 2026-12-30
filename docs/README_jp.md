<br />
<p align="center">
    <img src="../logos/logo,transparent.png" alt="hero" width="250" height="250">
  <h2 align="center" style="font-weight: 600">Illustrate Viewer</h2>
  <p align="center">
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases/latest"><img src="https://img.shields.io/github/v/release/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/stargazers"><img src="https://img.shields.io/github/stars/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases"><img src="https://img.shields.io/github/downloads/NineNightMeow/Illustrate-viewer/total?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/LICENSE"><img src="https://img.shields.io/github/license/NineNightMeow/Illustrate-viewer?style=flat-square" /></a>
    <a href="https://github.com/NineNightMeow"><img src="https://img.shields.io/badge/%F0%9F%8E%89_Create_by_Natsuki-pink?style=flat-square" /></a>
  </p>

  <p align="center">
    オープンソースで軽量かつモダンな、イラスト管理・閲覧アプリです。
    <br />
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/" target="blank"><strong>🌎 GitHub リポジトリ</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/releases" target="blank"><strong>📦️ ダウンロード</strong></a>&nbsp;&nbsp;&nbsp;&nbsp;
  </p>

<p align="center">
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/README.md" target="blank"><strong>🇨🇳 简体中文</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/docs/README_jp.md" target="blank"><strong>🇯🇵 日本語</strong></a>&nbsp;&nbsp;|&nbsp;&nbsp;
    <a href="https://github.com/NineNightMeow/Illustrate-viewer/blob/main/docs/README_en.md" target="blank"><strong>🇺🇸 English</strong></a>&nbsp;&nbsp;&nbsp;&nbsp;
    <br />
  </p>
</p>

![images](https://github.com/NineNightMeow/Illustrate-viewer/raw/main/image.png)

---

中学校に入ったばかりの頃から、いろいろなイラストを集め始めました。最初は数十枚、数百枚だったコレクションも、時間とともに数千枚規模へと増えていきました。それと同時に、絵柄や作者も多様になり、保存時の分かりにくいファイル名も増えていきました。その頃には、すべてを一枚ずつ開いて分類し、名前を変更するのはもう間に合わない状態でした。

その後、自分も絵を描くようになると、制作中に参考資料や目当てのデザイン案を探したい場面で、この問題はさらに深刻になりました。SAI2 や CAD を開く前に、フォルダーの中を長時間探し回らなければならなかったのです。

そこで、イラストを収集する人や絵を描く人の視点に立った軽量なアプリは作れないだろうか、と考え始めました。こうして Illustrate Viewer の原点となる設計思想が生まれました。

---
## ✨ 特徴

- 🖼️ ローカル優先の画像ライブラリ・参考画像管理
- 📂 インポートやコピー不要で、ローカルフォルダーを直接閲覧
- 📚 複数のライブラリを管理し、すばやく切り替え
- 🗂️ 仮想化ギャラリーで大量の画像もスムーズに閲覧
- 👀 クイックプレビューと高機能な画像ビューアー
- 🪟 最前面表示、拡大縮小、移動、透明度調整に対応した独立参照ウィンドウ
- ❤️ お気に入り、コレクション、タグ、スマートコレクション
- 🔍 画像検索と複数条件による絞り込み
- 🎨 メインカラー解析、カラーピッカー、画像の色情報
- 🧬 画像フィンガープリントと類似・重複画像の検出
- ℹ️ 画像サイズ、形式、透明度などのメタデータ情報
- 🌓 Light/Dark/System テーマの切り替え
- 🌈 複数のテーマアクセントカラー
- 💎 Liquid Glass インターフェース効果
- 🖼️ アプリ背景のカスタマイズ
- ⌨️ キーボードショートカットとショートカット一覧ページ
- 🌏 簡体字中国語/繁体字中国語/English/日本語
- 💾 ローカル SQLite メタデータストレージ
- 🔒 クラウドサービスに依存せずローカルで動作
- 🚀 Vue 3 + TypeScript + Tauri 2 による軽量設計

## 0.1.1

スキャンが途中で失敗しても、お気に入り、タグ、コレクションを保持します。ギャラリーの空白とプレビューのずれを修正し、スマートコレクションの条件編集と解析の進捗表示に対応しました。[更新内容と復元手順（中国語）](RELEASE_NOTES_v0.1.1.md)

## 📢 Todo リスト

- [x] 🖼️ ローカルフォルダーの画像ライブラリ
- [x] 🗂️ 仮想化画像ギャラリー
- [x] 👀 Quick Preview
- [x] 🔎 Full Viewer
- [x] 🪟 独立 Reference Window
- [x] ❤️ お気に入り機能
- [x] 📁 コレクション機能
- [x] 🏷️ タグ機能
- [x] ✨ スマートコレクション
- [x] 🔍 検索と複合フィルター
- [x] 🎨 メインカラー解析とカラーピッカー
- [x] ℹ️ 画像メタデータ解析
- [x] 🧬 類似・重複画像の基本検出
- [x] 🌓 Light/Dark/System Mode
- [x] 🌈 テーマアクセントカラー
- [x] 🖼️ カスタム背景
- [x] 💎 Liquid Glass
- [x] ⌨️ キーボードショートカット
- [x] 🤟 多言語対応
- [x] ⚡ サムネイルキャッシュとタスクキュー
- [x] 🛡️ データベース移行と復旧保護
- [x] 🖥️ DPI 対応と参照ウィンドウ位置・サイズの復元
- [x] 🚀 大規模ライブラリ向けの仮想化とパフォーマンス最適化
- [ ] 🧪 10,000 枚以上の画像を使った、より包括的な実環境パフォーマンス検証
- [ ] 🤖 ローカルモデル / AI による自動タグ付け
- [ ] 🧠 画像内容に基づくスマート分類とおすすめ
- [ ] 🔎 自然言語による画像検索
- [ ] 🧬 Embedding / ベクトル類似度検索
- [ ] 🏷️ キャラクター、衣装、構図、シーンなどのタグを自動生成
- [ ] 🧹 AI を活用したタグ整理と重複除去
- [ ] 🌐 Pixiv（ピクシブ）作品検索
- [ ] 👤 Pixiv のイラストレーター / ユーザー検索
- [ ] 🖼️ Pixiv の検索結果を参考資料ワークフローへすばやく追加
- [ ] 🔗 外部画像ソース検索の統合エントリーポイント
- [ ] 📥 外部画像を任意でダウンロードし、ローカルへ保存するワークフロー
- [ ] 🧩 プラグイン / Provider 拡張インターフェース
- [ ] ☁️ 任意で利用できるデバイス間メタデータ同期
- [ ] 🖥️ マルチモニター / 混在 DPI 環境での、より包括的な検証
- [ ] 📦 正式リリースと今後のアップデート機構
- [ ] 🖥️ クロスプラットフォーム対応（Windows / macOS / Linux）
- [ ] ❀ ペンディスプレイ向けの専用最適化（？）

---

## 📦️ インストール

### 1. Windows クライアントのインストール

本プロジェクトの [Releases](https://github.com/NineNightMeow/Illustrate-viewer/releases) ページから最新版をダウンロードしてください。

現在、Windows 版は次の形式で提供されています。

- `.exe`：NSIS インストーラー。ほとんどのユーザーにおすすめです
- `.msi`：Windows Installer パッケージ

ダウンロード後、インストーラーをそのまま実行してください。

> 現在のバージョンは主に Windows x64 向けです。

### 2. システム要件

- Windows 10 バージョン 1809 以降
- Windows 11
- x64 アーキテクチャ
- Microsoft Edge WebView2 Runtime

比較的新しい Windows システムの多くには、WebView2 Runtime が標準で含まれています。

Illustrate Viewer をアンインストールしても、ユーザー設定やローカルメタデータは自動的には削除されません。

---

## 🖼️ 基本的な使い方

1. Illustrate Viewer を起動します。

2. **フォルダーを開く** をクリックし、ローカルの画像フォルダーをライブラリとして選択します。

3. ギャラリーで画像を閲覧し、検索、フィルター、タグ、コレクションなどの機能を使ってライブラリを整理します。

4. 画像をダブルクリックすると Viewer が開きます。

5. ギャラリーでは、次のキーを使用できます。

   - `Space`：画像をクイックプレビュー
   - `S`：お気に入りに追加 / お気に入りから削除
   - `B`：独立参照ウィンドウを開く
   - `Ctrl + F`：検索欄へすばやくフォーカス
   - `Ctrl + マウスホイール`：ギャラリーのサムネイルサイズを調整

6. 設定では、次の項目を変更できます。

   - アプリの言語
   - Light/Dark/System Mode
   - テーマアクセントカラー
   - カスタム背景
   - Liquid Glass
   - キーボードショートカット一覧

---

## ⚙️ 開発

#### 1. プロジェクトをクローン

```sh
git clone https://github.com/NineNightMeow/Illustrate-viewer.git
cd Illustrate-viewer
```
#### 2. 依存関係をインストール

このプロジェクトでは、フロントエンドの依存関係を pnpm で管理しています。
```sh
pnpm install
```

#### 3. フロントエンド開発環境を起動

```sh
pnpm dev
```
#### 4. Tauri デスクトップ開発環境を起動
```sh
pnpm tauri dev
```

---

## 🔧 クライアントのビルド

Releases ページに適切なインストーラーがない場合は、自分でビルドすることもできます。

#### 1. 開発環境を準備

あらかじめ次のツールをインストールしてください。

- Node.js
- pnpm
- Rust
- Cargo
- Tauri に必要な Windows 開発環境
#### 2. 依存関係をインストール
```sh
pnpm install
```
#### 3. 型チェック
```sh
pnpm typecheck
```
#### 4. フロントエンドをビルド
```sh
pnpm build
```

#### 5. Windows クライアントをビルド
```sh
pnpm tauri build
```

ビルド完了後、通常は次のディレクトリにインストーラーが生成されます。
```
src-tauri/target/release/bundle/
```
__この中の__：
```
nsis/
```
では、`.exe` インストーラーを生成できます。

__また__：
```
msi/
```
では、`.msi` インストーラーを生成できます。

---

## ⭐ プロジェクトを応援する

Illustrate Viewer が、イラスト制作、デザイン、参考画像の整理に役立った場合は、ぜひプロジェクトに Star ⭐ をお願いします。

皆さまの応援が、プロジェクトをさらに改善していく力になります。
（クロスプラットフォーム版を鋭意開発中です！ x）

---

## ✅ フィードバック

使用中に問題が発生した場合や、新機能の提案がある場合は、Issue または Pull Request をお気軽にお送りください。

Issue：[こちらからどうぞ owo](https://github.com/NineNightMeow/Illustrate-viewer/issues)

バグを報告する際は、次の情報を添えることをおすすめします。

- Illustrate Viewer のバージョン
- Windows のバージョン
- 問題を再現する手順
- 関連するスクリーンショット
- 必要なエラーログ

これらの情報があると、問題をより早く特定できます。
