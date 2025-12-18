export type LineProfile = {
  userId: string;
  displayName?: string;
  pictureUrl?: string;
  email?: string;
};

// 初心者でもローカルで動かせるようにするユーティリティ
// Vite の環境変数: import.meta.env.VITE_DISABLE_LINE
export async function initLineOrMock(): Promise<LineProfile> {
  try {
    // Vite の env は文字列。'true' の比較で判定
    if ((import.meta as any).env?.VITE_DISABLE_LINE === "true") {
      console.log('[LINE MOCK] VITE_DISABLE_LINE=true, using mock profile');
      const mock: LineProfile = {
        userId: 'local_test_user',
        displayName: 'Local Test',
        pictureUrl: '',
        email: 'local@test.example',
      };
      return mock;
    }

    // 本来の LIFF 初期化処理（プロジェクト実装に置き換えてください）
    // 例:
    // const liff = await import('@line/liff');
    // await liff.init({ liffId: import.meta.env.VITE_LIFF_ID });
    // const p = await liff.getProfile();
    // return { userId: p.userId, displayName: p.displayName, pictureUrl: p.pictureUrl };

    throw new Error('LIFF init not implemented. Set VITE_DISABLE_LINE=true to use mock.');
  } catch (err) {
    console.error('[initLineOrMock] Initialization failed:', err);
    throw err;
  }
}
