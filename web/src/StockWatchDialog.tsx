import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Bell, Check, X} from 'lucide-react';
import {periodNames,type PlanPeriod} from './tradeBookClient';
import {marketAnalysisRequest} from './marketAnalysisClient';
import {OperandEditor,ruleText,scannerApi} from './ScannerPanel';
import {operand,operators,type Rule} from './scanner';
import {signalGroups} from './stockWatchSignals';
import './stock-watch.css';

type Draft={name:string;rules:Rule[];periods:PlanPeriod[];join:string;live:boolean;lookback:number};
type Monitor={id:string;name:string;enabled:boolean;last_error?:string;plan:Draft&{scope:{kind:string;symbols?:string[]}}};
type Props={symbol:string;stockName?:string;initialPeriod:PlanPeriod;onClose:()=>void;onPush:(id:string)=>void};
type Tab='signals'|'ai'|'saved';

export default function StockWatchDialog({symbol,stockName,initialPeriod,onClose,onPush}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const aiRequest=useRef<AbortController|null>(null);
 const submission=useRef({key:'',id:''});
 const lock=useRef(false);
 const [tab,setTab]=useState<Tab>('signals'),[group,setGroup]=useState('MACD'),[index,setIndex]=useState(0);
 const [period,setPeriod]=useState(initialPeriod),[live,setLive]=useState(false);
 const [interval,setIntervalSeconds]=useState(120),[eventMode,setEventMode]=useState('on_enter');
 const [custom,setCustom]=useState<Rule>({left:{...operand('PRICE'),line:'close'},op:'cross_above',right:operand('SMA')});
 const [instruction,setInstruction]=useState(''),[draft,setDraft]=useState<Draft|null>(null);
 const [items,setItems]=useState<Monitor[]>([]),[reading,setReading]=useState(true),[readError,setReadError]=useState(''),[attempt,reload]=useState(0);
 const [busy,setBusy]=useState(''),[error,setError]=useState(''),[created,setCreated]=useState('');
 const market=symbol.startsWith('US.')?'US':'CN';
 const signal=signalGroups[group]?.[index];
 const preset:Draft={name:signal?group+' · '+signal.label:'自定义条件',rules:[signal?.rule||custom],periods:[period],live,lookback:1,join:'all'};
 const plan=tab==='ai'?draft:preset;
 useEffect(()=>{
   const el=dialog.current;el?.showModal();return ()=>{aiRequest.current?.abort();el?.close()};
 },[]);
 useEffect(()=>{
   const control=new AbortController();
   setReading(true);
   scannerApi('monitors','GET',undefined,control.signal).then(r=>{
     if(!control.signal.aborted){
       setItems((r.items as Monitor[]).filter(m=>m.plan.scope.kind==='symbols'&&m.plan.scope.symbols?.length===1&&m.plan.scope.symbols[0]===symbol));
       setReadError('');
     }
   }).catch(e=>{if(!control.signal.aborted)setReadError(e.message)}).finally(()=>{if(!control.signal.aborted)setReading(false)});
   return ()=>control.abort();
 },[symbol,attempt]);
 async function act(kind:string,fn:()=>Promise<void>){
   if(lock.current)return;
   lock.current=true;setBusy(kind);setError('');
   try{await fn()}catch(e){if((e as Error).name!=='AbortError')setError((e as Error).message)}
   finally{lock.current=false;setBusy('')}
 }
 function selectTab(next:Tab){setTab(next);setError('');setCreated('');if(next==='saved')reload(n=>n+1)}
 function generate(){
   return act('ai',async()=>{
     const controller=new AbortController();aiRequest.current=controller;setDraft(null);
     const result=await marketAnalysisRequest<Draft>({symbol,period,mode:'regular',watch_instruction:instruction.trim()},controller.signal);
     if(!controller.signal.aborted)setDraft(result);
   });
 }
 function start(){
   if(!plan)return;
   return act('save',async()=>{
     const body={symbol,plan,interval_seconds:interval,event_mode:eventMode};
     const key=JSON.stringify(body);
     if(submission.current.key!==key)submission.current={key,id:Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')};
     const monitor:Monitor=await scannerApi('stock-watches','POST',{...body,request_id:submission.current.id});
     setItems(old=>[monitor,...old.filter(m=>m.id!==monitor.id)]);setCreated(monitor.id);setTab('saved');reload(n=>n+1);
   });
 }
 const tabs:[Tab,string][]=[['signals','选择信号'],['ai','AI 设置'],['saved','我的提醒']];
 const close=()=>{if(busy!=='save'&&busy!=='toggle')onClose()};
 return createPortal(<dialog ref={dialog} className="stock-watch-dialog" aria-labelledby="watch-heading"
    onCancel={e=>{e.preventDefault();close()}} onKeyDown={e=>e.stopPropagation()}>
   <header className="watch-head"><div className="watch-heading"><Bell size={20}/><h2 id="watch-heading">个股盯盘</h2></div>
     <button type="button" aria-label="关闭盯盘" disabled={busy==='save'||busy==='toggle'} onClick={close}><X size={18}/></button>
   </header>
   <p className="watch-symbol"><strong>{stockName||symbol}</strong>{stockName&&stockName!==symbol&&<span>{symbol}</span>}</p>
   <nav aria-label="盯盘功能">{tabs.map(([key,label])=><button key={key} disabled={!!busy} aria-pressed={tab===key} onClick={()=>selectTab(key)}>{label}{key==='saved'&&items.length>0?' ('+items.length+')':''}</button>)}</nav>
   <div className="watch-body">
   {tab==='signals'&&<>
     <div className="watch-fields"><label>指标<select aria-label="指标" value={group} onChange={e=>{setGroup(e.target.value);setIndex(0)}}>{[...Object.keys(signalGroups),'自定义'].map(g=><option key={g}>{g}</option>)}</select></label>
       <label>K 线周期<select aria-label="K 线周期" value={period} onChange={e=>setPeriod(e.target.value as PlanPeriod)}>{Object.entries(periodNames).map(([p,label])=><option key={p} value={p}>{label}</option>)}</select></label></div>
     {signal?<fieldset className="watch-choices"><legend>触发信号</legend><div>{signalGroups[group].map((s,i)=><button type="button" key={s.label} aria-pressed={index===i} onClick={()=>setIndex(i)}>{s.label}{index===i&&<Check size={14}/>}</button>)}</div></fieldset>:
       <div className="watch-custom"><OperandEditor market={market} label="观察指标" value={custom.left} onChange={left=>setCustom({...custom,left})}/>
       <label>比较方式<select value={custom.op} onChange={e=>setCustom({...custom,op:e.target.value})}>{Object.entries(operators).map(([op,label])=><option key={op} value={op}>{label}</option>)}</select></label>
       <OperandEditor market={market} label="比较对象" value={custom.right} onChange={right=>setCustom({...custom,right})}/></div>}
     <p className="watch-summary">{periodNames[period]}{live?'盘中':'收盘'} · {signal?.detail||ruleText(custom)}</p>
   </>}
   {tab==='ai'&&<><label>描述提醒条件<textarea rows={3} maxLength={1200} value={instruction} disabled={!!busy} onChange={e=>{setInstruction(e.target.value);setDraft(null)}} placeholder="例如：15 分钟收盘出现 MACD 底部结构，且 KDJ 的 K 值低于 20 时提醒我"/></label>
     <button className="watch-generate" disabled={!!busy||!instruction.trim()} onClick={generate}>{busy==='ai'?'正在生成…':draft?'重新生成条件':'生成条件'}</button>
     {draft&&<div className="watch-summary"><strong>{draft.name}</strong><p>{draft.periods.map(p=>periodNames[p]).join('、')} · {draft.live?'盘中预览':'收盘确认'} · {draft.join==='all'?'全部满足':'任一满足'} · 最近 {draft.lookback} 根</p>
       <ul>{draft.rules.map((r,i)=><li key={i}>{ruleText(r)}</li>)}</ul></div>}</>}
   {tab!=='saved'&&<details className="watch-options"><summary>提醒设置</summary>
     {tab==='signals'&&<label>确认时机<select value={live?'live':'close'} onChange={e=>setLive(e.target.value==='live')}><option value="close">收盘确认</option><option value="live">盘中预览</option></select></label>}
     <label>重复提醒<select value={eventMode} onChange={e=>setEventMode(e.target.value)}><option value="on_enter">进入条件时一次</option><option value="each_bar">每根命中 K 线一次</option></select></label>
     <label>检查间隔<select value={interval} onChange={e=>setIntervalSeconds(Number(e.target.value))}>{[30,60,120,300,900].map(n=><option key={n} value={n}>{n<60?n+' 秒':n/60+' 分钟'}</option>)}</select></label>
   </details>}
   {tab==='saved'&&<>{created&&<p role="status" className="watch-summary">提醒已启动，可在下方配置推送。</p>}
     {readError&&<p role="alert">{readError} <button onClick={()=>reload(n=>n+1)}>重新读取</button></p>}
     {reading&&!items.length&&<p role="status">正在读取提醒…</p>}
     {!reading&&!items.length&&!readError&&<p>这只股票还没有提醒。</p>}
     {items.map(m=><article className="watch-item" key={m.id}><div><strong>{m.plan.name}</strong><small>{m.plan.periods.map(p=>periodNames[p]).join('、')} · {m.enabled?'运行中':'已暂停'}</small></div>
       <div className="watch-item-actions"><button disabled={!!busy} onClick={()=>onPush(m.id)}>配置推送</button>
       <button disabled={!!busy} onClick={()=>act('toggle',async()=>{await scannerApi('monitors/'+m.id+'/'+(m.enabled?'pause':'start'),'POST');reload(n=>n+1)})}>{m.enabled?'暂停':'恢复'}</button></div>
       {m.last_error&&<small role="alert">{m.last_error}</small>}</article>)}</>}
   {error&&<p role="alert" className="watch-error">{error}</p>}</div>
   {tab!=='saved'&&<footer><small>{tab==='signals'||draft?'仅跟踪 '+symbol:''}</small><button className="watch-start" disabled={!!busy||!plan} onClick={start}>{busy==='save'?'正在启动…':'启动提醒'}</button></footer>}
 </dialog>,document.body);
}

