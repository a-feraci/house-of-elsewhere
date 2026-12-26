import {useState} from 'react'
import {simulateVip} from './vipMath'
export default function RtpLab({rows,bet}:{rows:3|4;bet:number}){
  const [rounds,setRounds]=useState(10000),[report,show]=useState<ReturnType<typeof simulateVip>|null>(null)
  return <div className="rtp-lab"><h3>RTP simulator</h3><p>Seeded, isolated test. No credits, meters or saved rounds are changed.</p>
    <label>Sample size <select value={rounds} onChange={e=>{setRounds(+e.target.value);show(null)}}>{[1000,10000,100000].map(n=><option key={n} value={n}>{n.toLocaleString()}</option>)}</select></label>
    <button onClick={()=>show(simulateVip(rows,bet,rounds))}>Run RTP test · {bet} CR</button>
    {report&&<div className="rtp-results" role="status"><div>Base line return <b>{report.baseRtp.toFixed(2)}%</b></div><div>Line hit rate <b>{report.hitRate.toFixed(2)}%</b></div><div>Observed paid-in return <b>{report.observedRtp?.toFixed(2)??'—'}%</b></div><div>Credits paid / staked <b>{report.paid.toLocaleString()} / {report.staked.toLocaleString()}</b></div><div>Free spins used / awarded <b>{report.freeUsed.toLocaleString()} / {report.freeAwarded.toLocaleString()}</b></div><div>Free spins still queued <b>{report.queued.toLocaleString()}</b></div><p>Observed return includes all VIP bonuses and free spins; if the free-spin queue grows, this sample is not a stable long-run RTP. Base return assumes every board costs the same stake.</p></div>}
  </div>
}
