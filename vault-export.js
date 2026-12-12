export function enableVaultExport(source, getAccount, readRows) {
  const query = new URLSearchParams(location.search);
  const token = query.get('vaultRequest');
  const date = query.get('asOf');
  const opener = window.opener;
  if (!opener || !/^[a-f0-9-]{36}$/.test(token || '') || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return;
  const vaultPath = () => {
    try {
      return opener.location.origin === location.origin &&
        /^\/little-vault\/(?:index\.html)?$/.test(opener.location.pathname);
    } catch { return false; }
  };
  if (!vaultPath()) return;

  const panel = document.createElement('section');
  panel.style.cssText = 'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);width:min(92vw,28rem);padding:12px;border:1px solid #a0b8bc;border-radius:16px;background:#fdfbf0;color:#304852;z-index:50;box-shadow:0 4px 20px #1233';
  const label = document.createElement('p');
  label.textContent = `小金庫要求帶入截至 ${date} 的${source === 'stocks' ? '持有成本合計' : '外幣帳本餘額'}。`;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '驗證帳號並允許預覽';
  panel.append(label, button);
  document.body.append(panel);
  button.onclick = async () => {
    if (!vaultPath() || document.querySelector('#privacyLock[open]')) return;
    const account = getAccount();
    if (!account) {
      label.textContent = '請先登入原本的 Google 帳號，等資料載入後再按一次。';
      return;
    }
    button.disabled = true;
    try {
      await account.verify();
      if (getAccount()?.uid !== account.uid || !vaultPath() || document.querySelector('#privacyLock[open]')) {
        throw new Error('帳號或視窗狀態已變更');
      }
      const rows = readRows(date);
      opener.postMessage({ type: 'vault-source-v1', source, token, date, uid: account.uid, rows }, location.origin);
      window.close();
    } catch {
      label.textContent = '驗證或讀取未完成。請確認登入帳號、網路和彈出式視窗設定後再試。';
      button.disabled = false;
    }
  };
}
