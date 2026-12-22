'use strict'
// One instance per worker. Termination releases the entire HarfBuzz heap.
async function instantiateFont(bytes,weight){
  const response=await fetch('harfbuzz-subset.wasm')
  if(!response.ok)throw Error()
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer())
  const hb=instance.exports
  hb._initialize()
  const ptr=hb.malloc(bytes.length)
  if(!ptr)throw Error()
  new Uint8Array(hb.memory.buffer,ptr,bytes.length).set(bytes)
  const blob=hb.hb_blob_create(ptr,bytes.length,1,0,0)
  const face=hb.hb_face_create(blob,0)
  const input=hb.hb_subset_input_create_or_fail()
  if(!input)throw Error()
  hb.hb_subset_input_keep_everything(input)
  hb.hb_subset_input_pin_all_axes_to_default(input,face)
  // OpenType tag "wght".
  if(!hb.hb_subset_input_pin_axis_location(input,face,0x77676874,weight))throw Error()
  const result=hb.hb_subset_or_fail(face,input)
  if(!result)throw Error()
  const output=hb.hb_face_reference_blob(result)
  const size=hb.hb_blob_get_length(output)
  if(!size)throw Error()
  return new Uint8Array(hb.memory.buffer,hb.hb_blob_get_data(output,0),size).slice()
}
self.onmessage=async({data})=>{
  try{
    const bytes=await instantiateFont(data.bytes,data.weight)
    self.postMessage(bytes,[bytes.buffer])
  }catch{self.postMessage(null)}
}
