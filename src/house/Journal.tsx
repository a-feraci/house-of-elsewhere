import {quests,questStatus,type Quest} from './quests'
import type {Progress} from './places'
export default function Journal({data,claim}:{data:Progress;claim:(q:Quest)=>void}){
 return <div className="quest-journal"><h2>The memory register</h2><p>Recover fragments. Follow the residents’ stories. Quest rewards are local practice credits, never account wallet credits.</p>
 {['Main story','Side quests'].map(type=><section key={type}><h3>{type}</h3>{quests.filter(q=>q.type===type).map(q=>{
 const status=questStatus(q,data);return <article key={q.id} className={'quest '+status.toLowerCase().replace(' ','-')}><div><strong>{status==='Locked'?'Undiscovered request':q.title}</strong><p>{status==='Locked'?'Talk to residents to discover this quest.':q.description}</p></div><div><small>{status} · +{q.reward} CR</small>{status==='Ready'&&<button onClick={()=>claim(q)}>Claim credits</button>}</div></article>
 })}</section>)}</div>
}
