# YOHAKU Logに保存（Safari機能拡張）

noteやWebページを開いてツールバーのボタンを押すと、記事のタイトル・URL・本文（全文）が入った画面が開きます。確かめて「保存」を押すと、YOHAKU Logに直接保存されます。

- 文字数の上限はありません（ショートカットやブックマークレットのように、URLに本文を詰めないため）。
- 文字を選択してからボタンを押すと、選んだ部分だけを入れます。
- noteは見出し・箇条書き・引用をMarkdownにして取り込み、カテゴリは自動で「note」になります。
- 同じURLの記事がもう登録されていると、お知らせが出ます。
- 最初の1回だけ、YOHAKU Logと同じメールアドレスとパスワードでログインします。ログインの情報は、この機能拡張の中にだけ保存されます。

## ファイル

| ファイル | 役割 |
|---|---|
| `manifest.json` | 機能拡張の設定 |
| `popup.html` / `popup.css` / `popup.js` | ボタンを押すと開く画面と、ログイン・保存の処理 |
| `extract.js` | 開いているページから本文を取り出す処理 |
| `config.js` | 保存先（Supabase）の接続先 |
| `icons/` | アイコン |

## Macで組み立てる

### 1. Xcodeのプロジェクトに変換する

ターミナルで、このリポジトリを置いた場所に移動してから実行します。

```bash
git pull
```

```bash
xcrun safari-web-extension-converter safari-extension --app-name "YOHAKU Log" --bundle-identifier jp.yohaku.dailylearnings --project-location ~/Desktop/YOHAKU-Log-Extension --no-open
```

`~/Desktop/YOHAKU-Log-Extension/YOHAKU Log/YOHAKU Log.xcodeproj` ができるので、ダブルクリックしてXcodeで開きます。

### 2. 署名の設定

1. Xcodeの左の一覧でいちばん上の「YOHAKU Log」を選びます。
2. 「TARGETS」にある4つ（iOS・macOSのアプリと、それぞれの Extension）を1つずつ選び、「Signing & Capabilities」の「Team」に自分のApple IDを選びます。
   - Apple IDが出ないときは、Xcode → Settings → Accounts で「＋」からApple IDを追加します。

### 3. MacのSafariで使う

1. Xcodeの上の欄で「YOHAKU Log (macOS)」を選び、▶（Run）を押します。小さなアプリが開いたら閉じてかまいません。
2. Safari → 設定 → 詳細 で「Web開発者用の機能を表示」をオンにします。
3. Safari → 設定 → 開発者 で「未署名の機能拡張を許可」をオンにします。
   - 有料のApple Developer Programに入っていない場合、Safariを再起動するたびにこの操作が必要です。
4. Safari → 設定 → 機能拡張 で「YOHAKU Logに保存」にチェックを入れます。
5. ツールバーにしおりのアイコンが出ます。noteの記事を開いて押し、「すべてのWebサイトで許可」か「このWebサイトで許可」を選びます。

### 4. iPhoneのSafariで使う

1. iPhoneをMacにケーブルでつなぎます。
2. iPhoneの 設定 → プライバシーとセキュリティ → デベロッパモード をオンにします（再起動されます）。
3. Xcodeの上の欄で「YOHAKU Log (iOS)」と自分のiPhoneを選び、▶（Run）を押します。
   - 「信頼されていないデベロッパ」と出たら、iPhoneの 設定 → 一般 → VPNとデバイス管理 で自分のApple IDを「信頼」します。
4. iPhoneの 設定 → アプリ → Safari → 機能拡張 →「YOHAKU Log」をオンにし、「その他のWebサイト」を「許可」にします。
5. Safariで記事を開き、アドレスバーの左のアイコン（ぁあ または パズルのピース）から「YOHAKU Logに保存」を選びます。

> 有料のApple Developer Programに入っていない場合、iPhoneに入れた機能拡張は7日で使えなくなります。そのときは、もう一度手順4の3（▶）を実行してください。

## 中身を直したとき

このフォルダのファイルを直したら、Xcodeで▶を押し直すだけで反映されます（変換し直す必要はありません）。変換したプロジェクトは、このフォルダのファイルをそのまま参照しています。
