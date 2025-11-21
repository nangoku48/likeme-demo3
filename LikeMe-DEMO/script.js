// ★重要: ご自身のAPI Keyに書き換えてください
const XUMM_API_KEY = 'bedbb175-1ab7-4fc8-a321-08d00ad4a1a5';

// ★重要: 投票(投げ銭)の送り先アドレス（ハッカソン用ダミーアドレスなど）
// 自分の別のアドレスか、友人のアドレスを入れておくとテストしやすいです
const VOTE_DESTINATION_ADDRESS = 'rPT1Sjq2YGrWUwDzkFaaZgVuz5o8p57F53'; 

let xumm = null;

document.addEventListener('DOMContentLoaded', async () => {
    console.log("App Initializing...");

    // --- 1. Xaman SDKの初期化 ---
    try {
        if (typeof Xumm !== 'undefined') {
            xumm = new Xumm(XUMM_API_KEY);
            console.log("Xaman SDK Loaded");
        } else {
            console.error("Xaman SDKが見つかりません。HTMLで読み込んでいますか？");
            return;
        }
    } catch (e) {
        console.error("SDK初期化エラー:", e);
    }

    // --- 2. 現在のログイン状態をチェック ---
    // Xamanはリロードしてもログイン状態をSDKがある程度覚えてくれます
    let currentAccount = null;
    try {
        const state = await xumm.user.account;
        if (state) {
            currentAccount = state;
        }
    } catch (e) {
        console.log("未ログイン状態です");
    }

    // URLパラメータがあればそちらを優先（ページ遷移直後など）
    const params = new URLSearchParams(window.location.search);
    const urlAccount = params.get("account");
    if (urlAccount) currentAccount = urlAccount;

    // --- 3. UIの表示切り替え ---
    updateUI(currentAccount);

    // --- 4. ボタンのイベント設定 ---

    // (A) ログイン接続ボタン (home.html)
    const connectBtn = document.getElementById('connectBtn');
    if (connectBtn) {
        connectBtn.addEventListener('click', async () => {
            try {
                // ★ここでXamanの認証（QRコード表示）が走ります
                const result = await xumm.authorize();
                
                if (result && result.me && result.me.account) {
                    // 成功したら、そのアドレスを持ってHomeへ再描画
                    window.location.href = `home.html?account=${result.me.account}`;
                }
            } catch (e) {
                console.error("Login Error:", e);
                alert("接続がキャンセルされたか、エラーが発生しました。");
            }
        });
    }

    // (B) ログアウトボタン (共通)
    const logoutButtons = document.querySelectorAll(".logout-btn");
    logoutButtons.forEach(btn => {
        btn.addEventListener('click', async () => {
            await xumm.logout();
            window.location.href = 'home.html';
        });
    });

    // (C) ★ハッカソン重要機能: 投票ボタン (profile.html)
    const voteBtns = document.querySelectorAll('.vote-btn');
    voteBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            if (!currentAccount) return alert("先にウォレット接続してください！");
            
            // 投票処理を実行
            handleVoteTransaction();
        });
    });
});


/**
 * 画面の表示をログイン状態に合わせて更新する関数
 */
function updateUI(account) {
    const addressElements = document.querySelectorAll("#connectedAddress");
    const connectBtn = document.getElementById('connectBtn');
    const logoutButtons = document.querySelectorAll(".logout-btn");

    if (account) {
        // ログイン中
        const shortAddr = `${account.substring(0, 4)}...${account.substring(account.length - 4)}`;
        addressElements.forEach(el => {
            el.textContent = shortAddr;
            el.style.color = "#ff4757";
            el.style.fontWeight = "bold";
        });

        if (connectBtn) connectBtn.style.display = 'none';
        logoutButtons.forEach(btn => btn.style.display = 'inline-block');

        // リンク引継ぎ
        updateLinks(account);
    } else {
        // 未ログイン
        addressElements.forEach(el => el.textContent = "未接続");
        if (connectBtn) connectBtn.style.display = 'inline-block';
        logoutButtons.forEach(btn => btn.style.display = 'none');
    }
}

/**
 * リンクにアカウント情報を付与する関数
 */
function updateLinks(account) {
    const links = document.querySelectorAll('a');
    links.forEach(link => {
        if (link.href.includes('.html')) {
            const separator = link.href.includes('?') ? '&' : '?';
            if (!link.href.includes('account=')) {
                link.href = `${link.href}${separator}account=${account}`;
            }
        }
    });
}

/**
 * ★ハッカソン用: 実際にテストネットで1 XRPを送る（投票する）処理
 */
async function handleVoteTransaction() {
    try {
        // ペイロード（取引内容）の作成
        const payload = {
            txjson: {
                TransactionType: 'Payment',
                Destination: VOTE_DESTINATION_ADDRESS, // 送り先
                Amount: '1000000' // 1 XRP = 1,000,000 drops
            }
        };

        // SDKを使って署名リクエストを作成
        // ユーザーのスマホに「署名しますか？」と通知が行く、またはPC画面にQRが出る
        const created = await xumm.payload.create(payload);

        if (created) {
            // ポップアップなどでXamanを開く
            const subscription = await xumm.xapp.openSignRequest(created);
            
            // 署名結果を待つ必要があればここに処理を追加できますが、
            // いったん「署名画面を開いた」ところまででOKとします
            console.log("Sign request created:", created);
        }
    } catch (e) {
        console.error("Vote Error:", e);
        alert("投票トランザクションの作成に失敗しました。コンソールを確認してください。");
    }
}