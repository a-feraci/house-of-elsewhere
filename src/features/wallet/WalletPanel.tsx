import type { Wallet } from './useWallet'
import { brand } from '../../components/brand'
import './wallet.css'

export default function WalletPanel({wallet,member,onMembership}:{wallet:Wallet;member:boolean;onMembership:()=>void}) {
  return <div className="wallet-panel">
    <div className="wallet-card">
      <img src={brand.mark} alt="" aria-hidden="true"/>
      <div className="wallet-label">Available fictional credits</div>
      <div className="wallet-balance">{wallet.balance===null?'—':wallet.balance.toLocaleString()} <span>CR</span></div>
      <p>For use inside Elsewhere only. No real-world monetary value.</p>
    </div>
    {!member?<><p>Activate your membership to establish your persistent credit wallet.</p><button className="primary" onClick={onMembership}>Open membership terminal</button></>:wallet.loading?<p role="status">Connecting to the wallet…</p>:wallet.error?<><p className="wallet-error" role="alert">{wallet.error}</p><p>Verify the wallet migration in Supabase and try again.</p><button className="primary" onClick={wallet.refresh}>Retry</button></>:<>
      <div className="ledger-head"><h3>Transaction history</h3><button className="hud-button" onClick={wallet.refresh}>Refresh</button></div>
      <div className="ledger">
        {wallet.transactions.length?wallet.transactions.map(tx=><div className="ledger-row" key={tx.id}><div><strong>{tx.reason==='welcome_credit'?'Welcome credit':tx.reason.replaceAll('_',' ')}</strong><small>{new Date(tx.created_at).toLocaleString()}</small></div><div className={tx.delta>0?'positive':'negative'}>{tx.delta>0?'+':''}{tx.delta.toLocaleString()} CR<small>Balance {tx.balance_after.toLocaleString()}</small></div></div>):<p>No recorded transactions.</p>}
      </div>
    </>}
  </div>
}
