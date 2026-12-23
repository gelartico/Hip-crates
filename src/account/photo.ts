import {db} from './backend';

export async function photoRequest(method:'GET'|'PUT'|'DELETE',revision:string|null,body?:Blob,group?:{period:string;scope:string}){
  const {data}=await db!.auth.getSession();
  if(!data.session)throw Error();
  const params=new URLSearchParams(group);
  if(revision)params.set('revision',revision);
  const response=await fetch('/api/photo?'+params,{
    method,body,cache:'no-store',headers:{Authorization:'Bearer '+data.session.access_token,
      ...(body?{'Content-Type':'application/octet-stream'}:{})}
  });
  if(!response.ok)throw Error();
  if(method==='GET')return response.blob();
}

export async function ownPhoto(user:string){
  const {data,error}=await db!.storage.from('student-photos').download(user+'.jpg',{},{cache:'no-store'});
  if(error)throw error;
  return data;
}

// File extensions and declared MIME types are not proof of raster content.
// Require a matching file signature AND a successful native decode.
export async function openRaster(file:File){
  if(!file.size||file.size>20_000_000)throw Error();
  const bytes=new Uint8Array(await file.slice(0,32).arrayBuffer());
  const signature=String.fromCharCode(...bytes);
  const valid=signature.startsWith('\xff\xd8\xff')||signature.startsWith('\x89PNG\r\n\x1a\n')||
    /^RIFF[\s\S]{4}WEBP/.test(signature)||/^[\s\S]{4}ftyp(heic|heix|hevc|hevx|mif1|avif)/.test(signature);
  if(!valid)throw Error();
  const src=URL.createObjectURL(file);
  try{
    const image=new Image();
    image.src=src;
    await image.decode();
    if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>50_000_000)throw Error();
    return image;
  }finally{URL.revokeObjectURL(src)}
}

export type Crop={x:number;y:number;zoom:number};
export function rectangle(image:HTMLImageElement,{x,y,zoom}:Crop){
  const w=image.naturalWidth,h=image.naturalHeight;
  const side=Math.min(w,h)/zoom;
  return {side,left:(w-side)*x,top:(h-side)*y,w,h};
}
export function draw(canvas:HTMLCanvasElement,image:HTMLImageElement,crop:Crop){
  const {side,left,top}=rectangle(image,crop);
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#f6f5f0';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,left,top,side,side,0,0,canvas.width,canvas.height);
}
export async function compress(image:HTMLImageElement,crop:Crop){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=Math.max(1,Math.min(256,Math.floor(rectangle(image,crop).side)));
  draw(canvas,image,crop);
  for(const quality of [.9,.78,.62,.48]){
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
    if(blob?.type==='image/jpeg'&&blob.size<=100_000)return blob;
  }
  throw Error();
}
