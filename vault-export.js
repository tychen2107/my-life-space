export function enableVaultExport(source, getAccount, readRows) {
  const query = new URLSearchParams(location.search);
  const token = query.get('vaultRequest');
  const date = query.get('asOf');
  const opener = window.opener;
  if (!/^[a-f0-9-]{36}$/.test(token || '') || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
  const vaultPath = () => {
    try {
      return opener.location.origin === location.origin &&
        /^\/little-vault\/(?:index\.html)?$/.test(opener.location.pathname);
    } catch { return false; }
  };
  const requestKey = `little_vault_request_v3:${token}`;
  function liveRequest() {
    try {
      const request = JSON.parse(localStorage.getItem(requestKey));
      if (request?.source !== source || request.date !== date || !(request.expires > Date.now()) ||
          !/^\d{5,40}$/.test(request.googleId || '')) return null;
      if (vaultPath() && opener.vaultCloudLinkIdentity?.()?.googleId !== request.googleId) return null;
      return request;
    } catch {
      return null;
    }
  }
  const canUseChannel = typeof BroadcastChannel === 'function';
  const validConnection = () => (vaultPath() || canUseChannel) && Boolean(liveRequest());
  const sameAccount = (a, b) => a && b && a.uid === b.uid && a.googleId === b.googleId && a.scope === b.scope;

  const panel = document.createElement('section');
  panel.style.cssText = 'position:fixed;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);width:min(92vw,28rem);padding:12px;border:1px solid #a0b8bc;border-radius:16px;background:#fdfbf0;color:#304852;z-index:10000;box-shadow:0 4px 20px #1233';
  const label = document.createElement('p');
  const labels = { fx: '外幣帳本餘額', funds: '基金原幣剩餘成本', policies: '外幣保單已繳保費合計' };
  label.textContent = `小金庫要求帶入截至 ${date} 的${labels[source]}。`;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '驗證帳號並允許預覽';
  panel.append(label, button);
  document.body.append(panel);
  if (!validConnection()) {
    label.textContent = '找不到有效的小金庫連線。請回到小金庫重新開啟；如果使用桌面 App，請改用同一個 Chrome 瀏覽器開啟兩邊。';
    button.remove();
    return;
  }
  button.onclick = async () => {
    if (!validConnection()) {
      label.textContent = '這次連線已結束，請回到小金庫重新開啟。';
      return;
    }
    if (document.querySelector('#privacyLock[open]')) return;
    const account = getAccount();
    if (!account) {
      label.textContent = '請先登入原本的 Google 帳號，等資料載入後再按一次。';
      return;
    }
    if (account.googleId !== liveRequest()?.googleId) {
      label.textContent = '帳號不同：請改用與小金庫相同的 Google 帳號。未讀取或傳送帳本資料。';
      return;
    }
    const authorized = () => sameAccount(getAccount(), account) &&
      validConnection() && liveRequest()?.googleId === account.googleId && !document.querySelector('#privacyLock[open]');
    button.disabled = true;
    try {
      await account.verify();
      if (!authorized()) throw new Error('帳號或視窗狀態已變更');
      const rows = readRows(date);
      if (!authorized()) throw new Error('帳號或視窗狀態已變更');
      const response = { type: 'vault-source-v3', source, token, date, uid: account.uid, googleId: account.googleId, rows };
      if (vaultPath()) opener.postMessage(response, location.origin);
      else {
        const channel = new BroadcastChannel(requestKey);
        channel.postMessage(response);
        channel.close();
      }
      label.textContent = '已送出預覽。請切回小金庫繼續。';
      window.close();
    } catch {
      label.textContent = '驗證或讀取未完成。請確認登入帳號、網路和彈出式視窗設定後再試。';
      button.disabled = false;
    }
  };
}
