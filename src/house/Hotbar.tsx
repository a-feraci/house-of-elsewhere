import {inventoryIcon,inventoryName,type Slot,type Progress,type InventoryItem} from './places'
export default function Hotbar({data,activateSlot,selected}:{data:Progress;activateSlot:(i:number)=>void;selected:InventoryItem|null}){
  return <div className="quickbar" aria-label="Quick inventory">
    <div className="quick-label">{selected?inventoryName(selected):'Inventory · 1–5'}</div>
    <div className="quick-slots">{data.slots.map((id:Slot,i)=><button key={i} className={id&&id===selected?'chosen':''} aria-pressed={!!id&&id===selected} disabled={!id} onClick={()=>activateSlot(i)} aria-label={'Slot '+(i+1)+': '+(id?inventoryName(id):'Empty')} title={id?inventoryName(id):'Assign in Inventory'}>
      <small>{i+1}</small><span>{id?inventoryIcon[id]:'·'}</span>
    </button>)}</div>
  </div>
}
