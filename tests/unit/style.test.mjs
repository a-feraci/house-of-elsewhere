import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultLook,readProgress,fresh} from '../../src/house/places.ts'
import {normalizeStyle,scale,settings,sliders,palettes} from '../../src/house/style.ts'

test('legacy appearance and inventory survive new defaults',()=>{
  const old={...fresh(),owned:['bunny'],look:{style:'Cascade',hair:'#9826ff',skin:'#764134',eyes:'#345632',shape:'Straight',outfit:'Gala',carry:'bunny'}}
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(old)}})
    const next=readProgress('fixture')
    assert.deepEqual(next.look,{...defaultLook,...old.look})
    assert.deepEqual(next.owned,old.owned)
  }finally{
    if(storage)Object.defineProperty(globalThis,'localStorage',storage)
    else delete globalThis.localStorage
  }
})
test('all slider inputs stay within bounds',()=>{
  for(const key in sliders){
    for(const [n,expected] of [[-5,0],[20,20],[104,100],[NaN,settings[key]]]){
      assert.equal(normalizeStyle({[key]:n})[key],expected)
    }
  }
  assert.equal(scale(50,.5),1)
})
test('bare makeup clears each cosmetic without changing the face or wardrobe',()=>{
  const cleared={...defaultLook,...palettes.Eclipse,...palettes.Bare}
  for(const k of ['lipstick','shadow','blush','liner','lashes','freckles'])assert.equal(cleared[k],0)
  for(const k of ['hair','eyes','shape','outfit','jaw','lips'])assert.equal(cleared[k],defaultLook[k])
})
