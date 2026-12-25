import {monthKey,type Standing} from './rewards';
import { createClient } from '@supabase/supabase-js';

const url=import.meta.env.TEST_ACCOUNTS?window.location.origin:import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const db=url && key ? createClient(url,key,{
  auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},
}) : null;
export const google=!!db && import.meta.env.VITE_GOOGLE_LOGIN==='true';
export const email=!!db && import.meta.env.VITE_EMAIL_LOGIN==='true';

export type Student={study_stage?:string|null;first_name:string;last_name:string;alias:string;institution:string;campus:string|null;avatar:number;competing:boolean;photo_revision?:string|null;photo_shared?:boolean};
export type School={id:string;label:string;campuses:string[]};
export type Result={id:string;case_id:string;system_id:string;finished_at:string;version:string;passed:number;criteria:number;outcome:string;xp:number};
export type Position={place:number;handle:string;points:number;mine:boolean};

export async function rpc<T=void>(name:string,params:Record<string,unknown>={}) {
  if (!db) throw new Error('Sin conexión');
  const {data,error}=await db.rpc(name,params);
  if(error) throw error;
  return data as T;
}

export async function readResults(user:string) {
  const results:Result[]=[];
  const size=200;
  while(true){
    const {data,error}=await db!.from('attempts')
      .select('id,case_id,system_id,finished_at,version,passed,criteria,outcome,xp')
      .eq('user_id',user).not('finished_at','is',null)
      .order('finished_at',{ascending:false}).order('id').range(results.length,results.length+size-1);
    if(error) throw error;
    results.push(...data);
    if(data.length<size) return results;
  }
}

// An ordered write queue per attempt. Retrying a lost response uses the same
// sequence number. The server refuses changes to an already recorded sequence.
export class Game {
  private writes=Promise.resolve();
  private choices:string[]=[];
  private saved=0;
  constructor(private id:string){}
  register(choice:string) {
    this.choices.push(choice);
    this.writes=this.writes.then(()=>this.flush()).catch(()=>{/* Retry before delivery. */});
  }
  private async flush(){
    while(this.saved<this.choices.length){
      await rpc('game_action',{game:this.id,seq:this.saved+1,choice:this.choices[this.saved]});
      this.saved++;
    }
  }
  async finish(){
    await this.writes;
    await this.flush();
    await rpc('game_finish',{game:this.id,action_count:this.choices.length});
    return this.id;
  }
}

export async function standings(profile:Student|null):Promise<Standing[]> {
  if(!profile?.competing)return [];
  const scopes=profile.campus?['global','school','campus']:['global','school'];
  if(profile.study_stage)scopes.push("stage");
  const current=monthKey(new Date());
  return Promise.all(scopes.map(async scope=>{
    try{
      const board=await rpc<Position[]>('league',{period:'month',scope});
      return {scope,place:board.find(r=>r.mine)?.place,month:current};
    }catch{return {scope,unavailable:true,month:current}}
  }));
}
