import {useCallback,useRef,useState} from 'react'
import AvatarPreview from './AvatarPreview'
import {inspectVrm,MAX_VRM_BYTES} from './vrmFile'
import type {AvatarState} from './useAvatar'
import type {LocalAvatar} from './modelStore'
import type {Expression} from './vrmAvatar'
import './avatar.css'
const expressions:Expression[]=['neutral','happy','angry','sad','surprised','relaxed']
export default function AvatarLab({avatar,worldStatus}:{avatar:AvatarState;worldStatus:string}){
 const [candidate,setCandidate]=useState<LocalAvatar|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false)
 const [preview,setPreview]=useState<{file:Blob;error:string|null}|null>(null)
 const [walking,setWalking]=useState(false),[portrait,setPortrait]=useState(false),[expression,setExpression]=useState<Expression>('neutral')
 const [confirmRemove,setConfirmRemove]=useState(false)
 const selection=useRef(0),fileInput=useRef<HTMLInputElement>(null)
 const chosen=candidate??avatar.record
 const currentFile=chosen?.file
 const onResult=useCallback((err:string|null)=>{if(currentFile)setPreview({file:currentFile,error:err})},[currentFile])
 const isReady=preview?.file===currentFile&&preview?.error===null
 const previewError=preview?.file===currentFile?preview?.error:null
 async function inspect(file:File){
  const n=++selection.current
  setError('');setLoading(true)
  try{
   if(!file.name.toLowerCase().endsWith('.vrm'))throw Error('Choose a .vrm file exported from VRoid Studio.')
   if(file.size>MAX_VRM_BYTES)throw Error('This model exceeds the 32 MB preview limit.')
   const info=inspectVrm(await file.arrayBuffer())
   if(n!==selection.current)return
   setCandidate({file,name:file.name,info,enabled:false})
  }catch(err){if(n===selection.current)setError(err instanceof Error?err.message:'Could not inspect this file.')}
  finally{if(n===selection.current)setLoading(false)}
 }
 return <div className="avatar-lab">
  <header className="avatar-heading"><div><small>ELSEWHERE ATELIER</small><h2>Avatar Lab</h2><p>Import a VRoid character and walk the House in a new form.</p></div><span className="avatar-badge">VRM 0 / 1</span></header>
  <div className="avatar-lab-grid">
   <div className="avatar-stage">
    {chosen?<AvatarPreview file={chosen.file} walking={walking} expression={expression} portrait={portrait} onResult={onResult}/>:<div className="avatar-empty"><div className="avatar-orbit"><span>✧</span></div><strong>Awaiting a new form</strong><p>Choose a .vrm file to begin.</p></div>}
    {chosen&&<div className="avatar-preview-controls"><button aria-pressed={!portrait} onClick={()=>setPortrait(false)}>Full body</button><button aria-pressed={portrait} onClick={()=>setPortrait(true)}>Portrait</button><button aria-pressed={walking} onClick={()=>setWalking(v=>!v)}>{walking?'Stop walking':'Walk preview'}</button></div>}
    {chosen&&<label className="avatar-expression">Expression<select value={expression} onChange={e=>setExpression(e.target.value as Expression)}>{expressions.map(e=><option key={e} value={e}>{e[0].toUpperCase()+e.slice(1)}</option>)}</select></label>}
   </div>
   <div className="avatar-inspector">
    <label className="avatar-file">Import your VRM<input ref={fileInput} type="file" accept=".vrm,model/gltf-binary" disabled={!avatar.ready||loading} onChange={e=>{const file=e.target.files?.[0];if(file)void inspect(file);e.target.value=''}}/></label>
    <p className="avatar-note">Maximum 32 MB. Only self-contained VRM files; textures and model data stay on this browser.</p>
    {loading&&<p role="status">Inspecting file…</p>}
    {error&&<p className="avatar-error" role="alert">{error}</p>}
    {chosen&&<section className="avatar-details"><h3>{chosen.info.title}</h3><dl><dt>File</dt><dd>{chosen.name}</dd><dt>Format</dt><dd>VRM {chosen.info.version}</dd><dt>Size</dt><dd>{(chosen.info.bytes/1048576).toFixed(1)} MB</dd><dt>Preview</dt><dd>{previewError?'Could not load':isReady?'Ready':'Loading…'}</dd></dl>{previewError&&<p role="alert" className="avatar-error">{previewError}</p>}</section>}
    {candidate&&<div className="avatar-action"><button disabled={!isReady||loading} onClick={()=>{avatar.change({...candidate,enabled:true});setCandidate(null)}}>Equip this avatar</button><button onClick={()=>{setCandidate(null);setError('')}}>Cancel preview</button></div>}
    {!candidate&&avatar.record&&<div className="avatar-action">{avatar.record.enabled?<button onClick={()=>avatar.change({...avatar.record!,enabled:false})}>Restore original avatar</button>:<button disabled={!isReady} onClick={()=>avatar.change({...avatar.record!,enabled:true})}>Equip saved avatar</button>}
      {confirmRemove?<div><p>Remove this local model? Your original look is safe.</p><button onClick={()=>{avatar.change(null);setConfirmRemove(false)}}>Remove model</button><button onClick={()=>setConfirmRemove(false)}>Keep model</button></div>:<button onClick={()=>setConfirmRemove(true)}>Remove local file</button>}</div>}
    <p className="avatar-status" role="status">{avatar.status}<br/>{worldStatus}</p>
    <details><summary>How to export a character</summary><ol><li>Create an original avatar in VRoid Studio.</li><li>Use Export to save as a VRM file.</li><li>Import the file here, preview and equip it.</li></ol><p>Use only models you own or are allowed to use. Your imported appearance is separate from our existing wardrobe. Expression options depend on the expressions authored in the VRM file.</p></details>
   </div>
  </div>
 </div>
}
