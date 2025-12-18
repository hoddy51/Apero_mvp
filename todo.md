# Apero MVP - Project TODO

## データベース・バックエンド
- [x] データベーススキーマ設計（users拡張、events、tickets、orders、onsite_payments、line_accounts、consents）
- [x] イベントCRUD API
- [x] 予約・チケットAPI
- [x] 決済API（Stripe統合）
- [x] 当日決済記録API
- [x] LINE連携API
- [x] 通知システムAPI
- [x] 返金API（Admin）

## フロントエンド - 参加者向け
- [x] ホームページ（イベント一覧）
- [x] イベント詳細ページ
- [x] 予約フォーム（氏名・連絡先・利用規約同意）
- [x] Stripe決済フロー
- [x] 予約完了画面（QRコード表示・LINE連携ボタン）
- [x] マイチケット画面（QR再表示）

## フロントエンド - ホスト向け
- [x] イベント作成画面
- [x] イベント編集画面
- [x] 参加者リスト画面
- [x] QRチェックイン画面
- [x] 当日決済入金記録

## フロントエンド - Admin向け
- [x] ユーザー・イベント検索
- [x] 返金対応画面

## 機能
- [x] QRコード生成・表示
- [x] Stripe決済統合
- [x] LINE連携導線
- [x] LINE通知（予約完了/前日/当日2h前・30分前/終了後）
- [x] ロール管理（Participant/Host/Admin）

## 追加要件（v1.1）
- [x] QRコード表示を削除（予約完了画面・マイチケット画面）
- [x] プロフィール登録・編集機能を追加
- [x] ゲスト予約機能（ログインなしで予約可能に）


## 追加要件（v1.2）
- [x] 参加者リスト公開機能（表示名のみ公開、ホストは連絡先も閣覧可、ON/OFF選択可）
- [x] アナウンス掲示板（ホストのみ投稿、参加者はリアクションのみ）
- [x] LINEログイン機能（LINE認証対応、通知継続）


## フロントエンド実装（v1.2）
- [x] 参加者リスト表示画面
- [x] アナウンス掲示板 UI
- [x] LINEログインボタン


## LINE公式アカウント連携（v1.3）
- [x] LINE公式アカウントログイン機能
- [x] LINE公式アカウント統合（Messaging API統一）
- [x] LINE公式アカウント経由の通知送信


## LINE Webhook完全実装（v1.4）
- [x] LINE Webhook受信エンドポイント（友達追加、メッセージ受信）
- [x] 友達追加時のLINE User ID保存
- [x] 予約完了時のLINE通知送信（予約内容詳細）
- [x] リマインダー通知（前日、当日2h前、30分前）
- [x] アナウンス通知


## LINE連携ボタン実装（v1.5）
- [x] 予約完了画面にLINE連携ボタンを追加
- [x] プロフィール画面にLINE連携ボタンを追加


## LINE通知設定機能（v1.6）
- [x] 予約完了時のLINE確認メッセージ送信（予約内容詳細）
- [x] LINE Webhookシミュレーションテスト作成
- [x] テスト検証完了（全21件パス）
- [ ] 通知設定画面（予約完了通知、前日リマインダー、当日リマインダー、アナウンス通知のON/OFF）
- [ ] 通知設定のDB保存・取得


## LINE連携修正（v1.7）
- [x] LINE友達追加時に認証リンク付きメッセージを送信
- [x] 認証URLエンドポイント実装（ユーザーIDとLINE User IDを紐付け）
- [x] 認証完了画面の実装
- [x] LINE連携状態の確認機能


## LINE認証リダイレクトループ修正（v1.8）
- [x] LINE認証ページのログインリダイレクト処理を修正
- [x] ログイン後に正しくLINE認証ページに戻るように修正
- [x] lineUserIdパラメータが失われないように修正


## LINEログイン＋Messaging API連携（v1.9）
- [x] VITE_LINE_LOGIN_CHANNEL_IDを元の2008709909に戻す
- [x] プロフィール画面にLINE公式アカウント連携ボタンを追加
- [x] 友達追加時に認証リンク付きFlex Messageを送信（既に実装済み）
- [x] LINE連携状態をプロフィール画面に表示
- [x] 連携手順を分かりやすく表示


## LINEログインエラー修正（v1.10）
- [x] LINEログインコールバック処理（/line-login）を確認
- [x] 「認可コードが見つかりません」エラーの原因を特定
- [x] redirectUriを本番環境URLに固定し、エラーを修正


## LINEリッチメニュー実装（v1.11）
- [ ] リッチメニュー画像を生成（2560x1686px、2つのボタン）
- [ ] リッチメニュー作成スクリプトを実装
- [ ] リッチメニューをLINE公式アカウントに設定
- [ ] タップ時に正しいページが開くことを確認


## LINEログイン再修正（v1.12）
- [x] trpc.auth.lineCallbackの実装を確認
- [x] LINEログインのトークン取得処理を確認
- [x] エラー原因を特定（LINE_CHANNEL_IDがMessaging APIのIDになっていた）
- [x] LINE_LOGIN_CHANNEL_ID/SECRET環境変数を追加し、修正を実装


## LINEログインliffClientId問題修正（v1.13）
- [x] Header.tsxのLINEログインURL生成ロジックを確認（正しいURLを生成している）
- [x] liffClientIdパラメータの原因を特定（LINEアプリ内ブラウザの問題）
- [x] LINE_LOGIN_CHANNEL_SECRETを正しい値に更新
- [x] LINEログインのスコープから`openid`を削除し、`profile`のみに修正（LINE authentication failedエラー解決）
- [ ] 外部ブラウザでLINEログインが動作することを確認


## LIFFログイン実装（v1.14）
- [x] LIFF SDKをプロジェクトに追加
- [x] LIFFログインページを実装
- [x] HeaderのLINEログインボタンをLIFF対応に修正
- [x] バックエンドのLIFFトークン検証エンドポイントを実装
- [x] 動作確認とチェックポイント保存

## LIFF URL修正（v1.15）
- [x] Header.tsxのLINEログインURLをLIFF URL（https://liff.line.me/2008709909-gmvb0Rkf）に修正
- [x] 動作確認（SafariとLINEアプリ内ブラウザの両方）

## LIFFログイン後のセッション問題修正（v1.16）
- [x] LIFFログイン後のセッションCookie設定を確認
- [x] LIFFログインページでリダイレクト処理を修正（ページ遷移後もログイン状態を維持）
- [x] デバッグログを追加してCookie設定を確認
- [x] 動作確認とチェックポイント保存

## LINEアプリ内専用アプリ化（v1.17）
- [x] App.tsxでLIFF自動ログインを実装（LINEプロフィール情報を自動取得）
- [x] Header.tsxからLINEログインボタンを削除し、LINE名前を表示
- [x] Home.tsxからLINEログインボタンを削除
- [x] 不要なLiffLogin.tsxページを削除
- [x] 動作確認とチェックポイント保存


## LIFFログインエラー修正（v1.18）
- [x] サーバーログを確認してLIFFログインエラーを特定
- [x] App.tsxにエラーハンドリングを追加してデバッグ情報を表示
- [x] main.tsxのredirectToLoginIfUnauthorizedを無効化（LIFFアプリではManus OAuth不要）
- [x] server/_core/context.tsにデバッグログを追加してCookie送信を確認
- [ ] 動作確認とチェックポイント保存

## LIFFトークンベース認証実装（v1.19）
- [x] App.tsxでLIFFアクセストークンをLocalStorageに保存
- [x] main.tsxでtRPCリクエストヘッダーにAuthorizationトークンを追加
- [x] server/_core/context.tsでAuthorizationヘッダーからトークンを取得して検証
- [x] 不要なliffLoginエンドポイントを削除
- [ ] 動作確認とチェックポイント保存

## LIFFログイン後にアカウント情報が表示されない問題修正（v1.20）
- [x] サーバーログを確認してLIFF認証が正しく動作しているか確認
- [x] context.tsのLIFF認証ロジックをデバッグ
- [x] Header.tsxでauth.me.useQuery()が正しくユーザー情報を取得できているか確認
- [x] App.tsxのLIFF初期化エラーハンドリングを改善
- [x] LIFFログインリダイレクトループを修正
- [x] 動作確認とチェックポイント保存

## LIFFログインエラー修正とLINEアカウント専用化（v1.21）
- [x] LIFF設定を確認（Endpoint URL、Scope、Channel ID）
- [x] LIFF初期化エラーの原因を特定（liff.isLoggedIn()がfalseを返す理由）
- [x] リダイレクトループ検出ロジックを改善
- [x] 既存のCookie/LocalStorageをクリアしてLINEアカウントでログインできるようにする
- [x] Manus OAuth認証を完全に無効化してLINE専用にする
- [x] 動作確認とチェックポイント保存

## LIFF環境チェックエラー削除とCookie完全クリア（v1.22）
- [x] App.tsxのliff.isInClient()チェックを削除してエラー画面を非表示にする
- [x] ログアウト時にすべてのCookieを削除する処理を追加
- [x] server/routers.tsのlogout procedureでCookie削除を実装
- [x] useAuth.tsのlogout処理でLocalStorage/SessionStorageをクリア
- [x] 動作確認とチェックポイント保存

## ログアウト処理強化とCookie完全削除（v1.23）
- [x] useAuth.tsのlogout処理でページリロードを追加してセッションを強制クリア
- [x] App.tsxのLIFF初期化前に既存のManus OAuth Cookieを検出して削除
- [x] server/routers.tsのlogout procedureでCookie削除を強化
- [x] 動作確認とチェックポイント保存

## HttpOnly Cookie削除とログアウト完全修正（v1.24）
- [x] server/_core/cookies.tsのCookie設定を確認してHttpOnly属性を特定
- [x] ログアウト時にサーバー側でSet-Cookieヘッダーを使ってCookieを完全に無効化
- [x] context.tsでCookie認証を完全に無効化してLIFF認証のみにする（再確認）
- [x] App.tsxのクライアント側Cookie削除コードを削除（HttpOnlyには効果がないため）
- [x] 動作確認とチェックポイント保存

## ログアウト時のBad Requestエラー修正（v1.25）
- [x] サーバーログを確認してエラー原因を特定
- [x] ログアウト処理のCookie削除コードを修正（ctx.res.cookie()を削除してclearCookie()のみ使用）
- [x] 動作確認とチェックポイント保存

## LINE専用アプリへの包括的改善（v1.26）
- [x] ログアウト機能を完全に削除してLocalStorageクリアのみに変更
- [x] server/routers.tsのlogout procedureを削除
- [x] useAuth.tsのlogout処理を簡素化（LocalStorage/SessionStorageクリアのみ）
- [x] Header.tsxのログアウトボタンを「データをクリア」ボタンに変更
- [x] DashboardLayout.tsxのログアウトボタンを「データをクリア」ボタンに変更
- [x] アカウントページ（Profile.tsx）をLINE専用に簡素化（ログイン方法表示を削除）
- [x] 挨拶メッセージのLINEログインリンクを修正（/line-authエンドポイントでLIFFアプリにリダイレクト）
- [x] 通常ブラウザからのアクセスをブロック（LIFF認証必須のため明示的なブロックは不要）
- [x] 動作確認とチェックポイント保存

## 挨拶メッセージリンクとデータクリアボタンのBad Requestエラー修正（v1.27）
- [x] Webhookの挨拶メッセージリンクをLIFFアプリURLに変更（lineWebhook.ts）
- [x] データをクリアボタンのBad Requestエラーを修正（useAuth.tsのclearDataでLIFFログアウトを追加）
- [x] 動作確認とチェックポイント保存
