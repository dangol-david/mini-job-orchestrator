import { useState, useEffect, useCallback, useRef } from "react";

const C = {
  obs: "#0E0B07", esp: "#181310", wal: "#3D2F1F",
  cog: "#8A7055", par: "#F0EBE2", sig: "#00E87A",
  mar: "#7A1C1C", emb: "#C8780A", dim: "#2A2118",
};

let _id = 1;
const uid = () => `job_${String(_id++).padStart(4,"0")}_${Math.random().toString(36).slice(2,6)}`;
const now = () => new Date().toISOString();
const randomCost = () => +(Math.random()*0.049+0.001).toFixed(4);
const randomSleep = () => 1200 + Math.random()*1800;
const shouldFail = () => Math.random() < 0.15;

const TIER_LIMITS = { free:[3,30], core:[20,1], growth:[100,1], elite:[null,null] };
const STATUS_COLOR = { pending:C.emb, running:C.sig, completed:"#4ADE80", failed:C.mar, dead_letter:C.mar, cancelled:C.cog };
const STATUS_DOT = { pending:"◐", running:"◉", completed:"●", failed:"✕", dead_letter:"☠", cancelled:"○" };

const SAMPLE = [
  {job_type:"text_generation", payload:{prompt:"Write a product tagline"}},
  {job_type:"summarize",       payload:{doc:"Q3 earnings report..."}},
  {job_type:"classify",        payload:{input:"User feedback text"}},
  {job_type:"embed",           payload:{text:"Product description"}},
  {job_type:"extract",         payload:{url:"https://example.com"}},
];

function seedJobs() {
  const tiers = ["free","core","core","growth","elite"];
  const statuses = ["completed","completed","completed","failed","dead_letter","cancelled","completed","completed"];
  return Array.from({length:8}, (_,i) => ({
    id: uid(),
    client_id: `client_${String.fromCharCode(65+i)}`,
    tier: tiers[i % tiers.length],
    job_type: SAMPLE[i % SAMPLE.length].job_type,
    payload: SAMPLE[i % SAMPLE.length].payload,
    status: statuses[i],
    attempt_count: statuses[i]==="dead_letter" ? 3 : 1,
    cost_usd: statuses[i]==="completed" ? randomCost() : 0,
    last_error: statuses[i]==="failed"||statuses[i]==="dead_letter" ? "mock_execute transient failure" : null,
    created_at: now(), updated_at: now(),
    started_at: statuses[i]!=="pending"&&statuses[i]!=="cancelled" ? now() : null,
    completed_at: statuses[i]==="completed" ? now() : null,
    _nextAttempt: null,
  }));
}

const pill = (color, text) => (
  <span style={{fontSize:9,letterSpacing:1,color,border:`1px solid ${color}`,padding:"2px 6px",display:"inline-block"}}>{text}</span>
);

const StatusBadge = ({status}) => (
  <span style={{fontSize:9,color:STATUS_COLOR[status],border:`1px solid ${STATUS_COLOR[status]}`,padding:"2px 6px",letterSpacing:1}}>
    {STATUS_DOT[status]} {status.replace("_"," ").toUpperCase()}
  </span>
);

const SectionLabel = ({children}) => (
  <div style={{fontSize:9,letterSpacing:3,color:C.cog,marginBottom:10,borderBottom:`1px solid ${C.wal}`,paddingBottom:6}}>{children}</div>
);

const Card = ({children, style={}}) => (
  <div style={{background:C.esp,border:`1px solid ${C.wal}`,padding:16,...style}}>{children}</div>
);

const Btn = ({onClick,color=C.sig,children,style={}}) => (
  <button onClick={onClick} style={{background:"transparent",border:`1px solid ${color}`,color,padding:"7px 16px",fontSize:10,letterSpacing:1,cursor:"pointer",fontFamily:"inherit",transition:"all .15s",...style}}>{children}</button>
);

const Input = ({value,onChange,style={}}) => (
  <input value={value} onChange={onChange} style={{background:C.dim,border:`1px solid ${C.wal}`,color:C.par,padding:"7px 10px",fontSize:11,fontFamily:"inherit",outline:"none",width:"100%",...style}} />
);

const Select = ({value,onChange,children,style={}}) => (
  <select value={value} onChange={onChange} style={{background:C.dim,border:`1px solid ${C.wal}`,color:C.par,padding:"7px 10px",fontSize:11,fontFamily:"inherit",outline:"none",...style}}>{children}</select>
);

// ─── Dashboard ────────────────────────────────────────────────
function Dashboard({jobs}) {
  const cnt = s => jobs.filter(j=>j.status===s).length;
  const totalCost = jobs.reduce((a,j)=>a+j.cost_usd,0).toFixed(4);
  const recent = [...jobs].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,6);

  const stats = [
    {label:"TOTAL",       val:jobs.length,    color:C.par},
    {label:"PENDING",     val:cnt("pending"),  color:C.emb},
    {label:"RUNNING",     val:cnt("running"),  color:C.sig},
    {label:"COMPLETED",   val:cnt("completed"),color:"#4ADE80"},
    {label:"DEAD LETTER", val:cnt("dead_letter"),color:C.mar},
    {label:"TOTAL COST",  val:`$${totalCost}`, color:C.emb},
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:16}}>
      <SectionLabel>OVERVIEW</SectionLabel>
      <div style={{display:"flex",gap:10}}>
        {stats.map(s=>(
          <div key={s.label} style={{flex:1,background:C.esp,border:`1px solid ${C.wal}`,borderTop:`3px solid ${s.color}`,padding:14}}>
            <div style={{fontSize:26,fontWeight:700,color:s.color,fontFamily:"Georgia,serif",lineHeight:1}}>{s.val}</div>
            <div style={{fontSize:9,color:C.cog,letterSpacing:2,marginTop:4}}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{display:"flex",gap:14}}>
        <Card style={{flex:1}}>
          <SectionLabel>RECENT JOBS</SectionLabel>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <thead>
              <tr>{["ID","TYPE","TIER","STATUS","COST"].map(h=>(
                <th key={h} style={{textAlign:"left",padding:"7px 8px",color:C.cog,borderBottom:`1px solid ${C.wal}`,fontSize:9,letterSpacing:2,fontWeight:400}}>{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {recent.map(j=>(
                <tr key={j.id}>
                  <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`,color:C.cog,fontSize:10}}>{j.id.slice(0,18)}…</td>
                  <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`}}>{j.job_type}</td>
                  <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`}}>{pill(C.cog,j.tier)}</td>
                  <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`}}><StatusBadge status={j.status}/></td>
                  <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`,color:j.cost_usd>0?C.emb:C.wal}}>{j.cost_usd>0?`$${j.cost_usd}`:"-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card style={{width:170}}>
          <SectionLabel>BY STATUS</SectionLabel>
          {["pending","running","completed","failed","dead_letter","cancelled"].map(s=>(
            <div key={s} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <span style={{fontSize:9,color:STATUS_COLOR[s],letterSpacing:1}}>{s.replace("_"," ").slice(0,9).toUpperCase()}</span>
              <span style={{fontSize:16,color:STATUS_COLOR[s],fontFamily:"Georgia,serif"}}>{cnt(s)}</span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

// ─── Jobs List ────────────────────────────────────────────────
function JobList({jobs, onCancel, onSelect}) {
  const [fStatus,setFS] = useState("all");
  const [fTier,  setFT] = useState("all");
  const [page,   setPg] = useState(1);
  const PER = 7;

  const filtered = jobs.filter(j=>(fStatus==="all"||j.status===fStatus)&&(fTier==="all"||j.tier===fTier));
  const pages = Math.max(1,Math.ceil(filtered.length/PER));
  const visible = filtered.slice((page-1)*PER, page*PER);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <div style={{display:"flex",gap:8,alignItems:"center"}}>
        <SectionLabel>ALL JOBS</SectionLabel>
        <div style={{flex:1}}/>
        <Select value={fStatus} onChange={e=>{setFS(e.target.value);setPg(1);}}>
          <option value="all">All Status</option>
          {["pending","running","completed","failed","dead_letter","cancelled"].map(s=><option key={s} value={s}>{s}</option>)}
        </Select>
        <Select value={fTier} onChange={e=>{setFT(e.target.value);setPg(1);}}>
          <option value="all">All Tiers</option>
          {["free","core","growth","elite"].map(t=><option key={t} value={t}>{t}</option>)}
        </Select>
        <span style={{fontSize:10,color:C.cog}}>{filtered.length} results</span>
      </div>

      <Card>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <thead>
            <tr>{["JOB ID","CLIENT","TYPE","TIER","STATUS","ATTEMPTS","COST",""].map(h=>(
              <th key={h} style={{textAlign:"left",padding:"8px",color:C.cog,borderBottom:`1px solid ${C.wal}`,fontSize:9,letterSpacing:2,fontWeight:400}}>{h}</th>
            ))}</tr>
          </thead>
          <tbody>
            {visible.map(j=>(
              <tr key={j.id} onClick={()=>onSelect(j)} style={{cursor:"pointer"}}>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`,color:C.cog,fontSize:10}}>{j.id.slice(0,18)}…</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`}}>{j.client_id}</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`}}>{j.job_type}</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`}}>{pill(C.cog,j.tier)}</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`}}><StatusBadge status={j.status}/></td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`,textAlign:"center",color:j.attempt_count>1?C.emb:C.cog}}>{j.attempt_count}</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`,color:j.cost_usd>0?C.emb:C.wal}}>{j.cost_usd>0?`$${j.cost_usd}`:"-"}</td>
                <td style={{padding:"9px 8px",borderBottom:`1px solid ${C.dim}`}} onClick={e=>e.stopPropagation()}>
                  {j.status==="pending"&&<button onClick={()=>onCancel(j.id)} style={{background:"transparent",border:`1px solid ${C.mar}`,color:C.mar,padding:"3px 8px",fontSize:9,letterSpacing:1,cursor:"pointer",fontFamily:"inherit"}}>CANCEL</button>}
                </td>
              </tr>
            ))}
            {visible.length===0&&<tr><td colSpan={8} style={{padding:24,color:C.cog,textAlign:"center",borderBottom:`1px solid ${C.dim}`}}>No jobs match filters</td></tr>}
          </tbody>
        </table>
      </Card>

      {pages>1&&(
        <div style={{display:"flex",gap:8,justifyContent:"center"}}>
          <Btn color={C.cog} onClick={()=>setPg(p=>Math.max(1,p-1))} style={{padding:"5px 14px"}}>← PREV</Btn>
          <span style={{lineHeight:"30px",color:C.cog,fontSize:10}}>PAGE {page} / {pages}</span>
          <Btn color={C.cog} onClick={()=>setPg(p=>Math.min(pages,p+1))} style={{padding:"5px 14px"}}>NEXT →</Btn>
        </div>
      )}
    </div>
  );
}

// ─── Submit ───────────────────────────────────────────────────
function SubmitJob({onSubmit, jobs}) {
  const [form,setForm] = useState({client_id:"client_X",tier:"core",job_type:"text_generation",payload:'{"prompt":"Hello world"}'});
  const [msg, setMsg]  = useState(null);
  const [err, setErr]  = useState(null);
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const handle = () => {
    setMsg(null); setErr(null);
    let payload;
    try { payload = JSON.parse(form.payload); } catch { setErr("Invalid JSON payload"); return; }
    const r = onSubmit({...form,payload});
    if (r.error) setErr(r.error);
    else setMsg(`✓ Submitted — ${r.job_id}`);
  };

  const limits = {free:["3","30 days"],core:["20","24h"],growth:["100","24h"],elite:["∞","—"]};
  const window = TIER_LIMITS[form.tier][1];
  const used = window ? jobs.filter(j=>j.client_id===form.client_id&&j.tier===form.tier&&j.status!=="cancelled").length : 0;
  const max  = TIER_LIMITS[form.tier][0];

  return (
    <div style={{display:"flex",gap:16}}>
      <Card style={{flex:1}}>
        <SectionLabel>POST /jobs</SectionLabel>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          {[["CLIENT ID","client_id","text"],["PAYLOAD (JSON)","payload","textarea"]].map(([lbl,key,type])=>(
            <div key={key}>
              <div style={{fontSize:9,color:C.cog,letterSpacing:2,marginBottom:4}}>{lbl}</div>
              {type==="textarea"
                ? <textarea value={form[key]} onChange={e=>set(key,e.target.value)} style={{background:C.dim,border:`1px solid ${C.wal}`,color:C.par,padding:"7px 10px",fontSize:11,fontFamily:"inherit",outline:"none",width:"100%",height:80,resize:"vertical"}} />
                : <Input value={form[key]} onChange={e=>set(key,e.target.value)} />
              }
            </div>
          ))}
          {[["TIER","tier",["free","core","growth","elite"]],["JOB TYPE","job_type",["text_generation","summarize","classify","embed","extract"]]].map(([lbl,key,opts])=>(
            <div key={key}>
              <div style={{fontSize:9,color:C.cog,letterSpacing:2,marginBottom:4}}>{lbl}</div>
              <Select value={form[key]} onChange={e=>set(key,e.target.value)} style={{width:"100%"}}>
                {opts.map(o=><option key={o} value={o}>{o}</option>)}
              </Select>
            </div>
          ))}
          <Btn onClick={handle} style={{padding:10,fontSize:11,letterSpacing:2,marginTop:4}}>POST /jobs →</Btn>
          {msg&&<div style={{color:C.sig,fontSize:10,padding:"8px",background:C.dim}}>{msg}</div>}
          {err&&<div style={{color:C.mar,fontSize:10,padding:"8px",background:C.dim}}>✕ {err}</div>}
        </div>
      </Card>

      <div style={{width:210,display:"flex",flexDirection:"column",gap:12}}>
        <Card>
          <SectionLabel>TIER LIMITS</SectionLabel>
          {Object.entries(limits).map(([t,[lim,win]])=>(
            <div key={t} style={{marginBottom:10,padding:"8px",background:form.tier===t?C.dim:"transparent",borderLeft:form.tier===t?`2px solid ${C.sig}`:"2px solid transparent"}}>
              <div style={{display:"flex",justifyContent:"space-between"}}>
                <span style={{color:form.tier===t?C.par:C.cog,fontSize:10,letterSpacing:1}}>{t.toUpperCase()}</span>
                <span style={{color:form.tier===t?C.emb:C.wal,fontSize:18,fontFamily:"Georgia,serif",lineHeight:1}}>{lim}</span>
              </div>
              <div style={{fontSize:9,color:C.wal}}>per {win}</div>
            </div>
          ))}
        </Card>
        <Card>
          <SectionLabel>USAGE ESTIMATE</SectionLabel>
          <div style={{fontSize:9,color:C.cog,marginBottom:6}}>CLIENT: <span style={{color:C.par}}>{form.client_id}</span></div>
          <div style={{fontSize:9,color:C.cog,marginBottom:6}}>TIER: <span style={{color:C.emb}}>{form.tier.toUpperCase()}</span></div>
          <div style={{fontSize:9,color:C.cog,marginBottom:10}}>USED: <span style={{color:C.par}}>{used} / {max||"∞"}</span></div>
          {max&&<div style={{height:4,background:C.dim}}><div style={{height:"100%",width:`${Math.min((used/max)*100,100)}%`,background:used>=max?C.mar:C.sig,transition:"width .4s"}}/></div>}
        </Card>
      </div>
    </div>
  );
}

// ─── Metrics ──────────────────────────────────────────────────
function Metrics({jobs}) {
  const sCounts = {};
  ["pending","running","completed","failed","dead_letter","cancelled"].forEach(s=>{ sCounts[s]=jobs.filter(j=>j.status===s).length; });
  const cByTier = {};
  ["free","core","growth","elite"].forEach(t=>{ cByTier[t]=jobs.filter(j=>j.tier===t&&j.status==="completed").reduce((a,j)=>a+j.cost_usd,0).toFixed(4); });
  const total = jobs.length||1;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <SectionLabel>GET /metrics</SectionLabel>
      <div style={{display:"flex",gap:14}}>
        <Card style={{flex:1}}>
          <SectionLabel>STATUS DISTRIBUTION</SectionLabel>
          {Object.entries(sCounts).map(([s,n])=>(
            <div key={s} style={{marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                <span style={{fontSize:9,color:STATUS_COLOR[s],letterSpacing:1}}>{s.replace("_"," ").toUpperCase()}</span>
                <span style={{fontSize:11,color:STATUS_COLOR[s]}}>{n}</span>
              </div>
              <div style={{height:5,background:C.dim}}>
                <div style={{height:"100%",width:`${(n/total)*100}%`,background:STATUS_COLOR[s],transition:"width .5s"}}/>
              </div>
            </div>
          ))}
        </Card>
        <Card style={{flex:1}}>
          <SectionLabel>COST BY TIER (completed only)</SectionLabel>
          {Object.entries(cByTier).map(([t,c])=>(
            <div key={t} style={{marginBottom:10}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                <span style={{fontSize:9,color:C.cog,letterSpacing:1}}>{t.toUpperCase()}</span>
                <span style={{fontSize:11,color:C.emb}}>${c}</span>
              </div>
              <div style={{height:5,background:C.dim}}>
                <div style={{height:"100%",width:`${Math.min((parseFloat(c)/0.5)*100,100)}%`,background:C.emb,transition:"width .5s"}}/>
              </div>
            </div>
          ))}
          <div style={{marginTop:14,borderTop:`1px solid ${C.wal}`,paddingTop:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span style={{fontSize:9,color:C.cog,letterSpacing:2}}>TOTAL COST</span>
            <span style={{fontSize:22,color:C.emb,fontFamily:"Georgia,serif"}}>
              ${jobs.reduce((a,j)=>a+j.cost_usd,0).toFixed(4)}
            </span>
          </div>
        </Card>
        <Card style={{width:170}}>
          <SectionLabel>JOBS BY TIER</SectionLabel>
          {["free","core","growth","elite"].map(t=>{
            const n=jobs.filter(j=>j.tier===t).length;
            return (
              <div key={t} style={{marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
                <span style={{fontSize:9,color:C.cog,letterSpacing:1}}>{t.toUpperCase()}</span>
                <span style={{fontSize:22,fontFamily:"Georgia,serif",color:C.par,lineHeight:1}}>{n}</span>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
}

// ─── Logs ─────────────────────────────────────────────────────
function LiveLogs({logs}) {
  const ref = useRef();
  useEffect(()=>{ if(ref.current) ref.current.scrollTop=ref.current.scrollHeight; },[logs]);
  const col = l => {
    if(l.includes("completed")) return "#4ADE80";
    if(l.includes("dead_letter")) return C.mar;
    if(l.includes("retry")) return C.emb;
    if(l.includes("claimed")||l.includes("created")) return C.sig;
    if(l.includes("cancelled")) return C.cog;
    return "#5A7A55";
  };
  return (
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      <SectionLabel>STRUCTURED LOGS — LIVE</SectionLabel>
      <Card>
        <div ref={ref} style={{height:440,overflowY:"auto",fontSize:10,lineHeight:1.7}}>
          {logs.length===0&&<div style={{color:C.wal}}>Waiting for events…</div>}
          {[...logs].reverse().map((l,i)=>(
            <div key={i} style={{color:col(l),marginBottom:1}}>
              <span style={{color:C.wal,marginRight:8}}>{now().slice(11,23)}</span>{l}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── Job Detail Modal ─────────────────────────────────────────
function JobModal({job,onClose,onCancel}) {
  if(!job) return null;
  const rows = [
    ["ID",job.id],["Client",job.client_id],["Tier",job.tier],
    ["Job Type",job.job_type],["Status",<StatusBadge status={job.status}/>],
    ["Attempts",job.attempt_count],["Cost USD",job.cost_usd>0?`$${job.cost_usd}`:"—"],
    ["Last Error",job.last_error||"—"],["Payload",JSON.stringify(job.payload)],
    ["Created",job.created_at],["Started",job.started_at||"—"],["Completed",job.completed_at||"—"],
  ];
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100}} onClick={onClose}>
      <div style={{background:C.esp,border:`1px solid ${C.wal}`,padding:24,width:500,maxWidth:"90vw",maxHeight:"80vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{fontSize:11,letterSpacing:2,color:C.sig}}>GET /jobs/{job.id.slice(0,14)}…</div>
          <button onClick={onClose} style={{background:"transparent",border:`1px solid ${C.cog}`,color:C.cog,padding:"4px 10px",fontSize:9,cursor:"pointer",fontFamily:"inherit",letterSpacing:1}}>✕ CLOSE</button>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
          <tbody>
            {rows.map(([k,v])=>(
              <tr key={k}>
                <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`,color:C.cog,fontSize:9,letterSpacing:1,width:"30%"}}>{String(k).toUpperCase()}</td>
                <td style={{padding:"8px",borderBottom:`1px solid ${C.dim}`,color:C.par,wordBreak:"break-all"}}>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {job.status==="pending"&&(
          <button onClick={()=>{onCancel(job.id);onClose();}} style={{background:"transparent",border:`1px solid ${C.mar}`,color:C.mar,padding:"9px",fontSize:10,letterSpacing:1,cursor:"pointer",fontFamily:"inherit",width:"100%",marginTop:14}}>
            POST /jobs/{job.id.slice(0,10)}…/cancel
          </button>
        )}
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────
export default function App() {
  const [jobs,    setJobs]  = useState(seedJobs);
  const [view,    setView]  = useState("dashboard");
  const [logs,    setLogs]  = useState(["event:app_startup","event:db_tables_ready","event:worker_started poll_interval:2"]);
  const [selected,setSel]   = useState(null);

  const addLog = useCallback(msg => setLogs(l=>[...l.slice(-300),msg]),[]);

  // Simulated worker loop
  useEffect(()=>{
    const t = setInterval(()=>{
      setJobs(prev=>{
        const job = prev.find(j=>j.status==="pending"&&(!j._nextAttempt||Date.now()>=j._nextAttempt));
        if(!job) return prev;
        addLog(`event:job_claimed job_id:${job.id.slice(0,14)} attempt:${job.attempt_count+1} job_type:${job.job_type}`);
        const claimed = prev.map(j=>j.id===job.id?{...j,status:"running",started_at:now()}:j);
        setTimeout(()=>{
          setJobs(cur=>{
            const fail = shouldFail();
            const attempts = (job.attempt_count||0)+1;
            return cur.map(j=>{
              if(j.id!==job.id) return j;
              if(!fail){
                const cost=randomCost();
                addLog(`event:job_completed job_id:${j.id.slice(0,14)} cost_usd:${cost} attempts:${attempts}`);
                return {...j,status:"completed",attempt_count:attempts,cost_usd:cost,completed_at:now(),updated_at:now(),_nextAttempt:null};
              }
              if(attempts>=3){
                addLog(`event:job_dead_lettered job_id:${j.id.slice(0,14)} attempts:${attempts} last_error:mock_execute transient failure`);
                return {...j,status:"dead_letter",attempt_count:attempts,last_error:"mock_execute transient failure",updated_at:now()};
              }
              const backoff=Math.pow(2,attempts)*1000;
              addLog(`event:job_retry_scheduled job_id:${j.id.slice(0,14)} attempt:${attempts} backoff_seconds:${backoff/1000}`);
              return {...j,status:"pending",attempt_count:attempts,last_error:"mock_execute transient failure",_nextAttempt:Date.now()+backoff,updated_at:now()};
            });
          });
        },randomSleep());
        return claimed;
      });
    },2800);
    return ()=>clearInterval(t);
  },[addLog]);

  const handleSubmit = useCallback(({client_id,tier,job_type,payload})=>{
    const lim = TIER_LIMITS[tier];
    if(lim[0]!==null){
      const win = lim[1]*24*60*60*1000;
      const cut = Date.now()-win;
      const used = jobs.filter(j=>j.client_id===client_id&&j.tier===tier&&j.status!=="cancelled"&&new Date(j.created_at).getTime()>=cut).length;
      if(used>=lim[0]) return {error:`Rate limit exceeded for tier '${tier}': ${lim[0]} jobs per ${tier==="free"?"30 days":"24h"}`};
    }
    const job={id:uid(),client_id,tier,job_type,payload,status:"pending",attempt_count:0,cost_usd:0,last_error:null,created_at:now(),updated_at:now(),started_at:null,completed_at:null,_nextAttempt:null};
    setJobs(j=>[job,...j]);
    addLog(`event:job_created job_id:${job.id.slice(0,14)} tier:${tier} client_id:${client_id} job_type:${job_type}`);
    return {job_id:job.id};
  },[jobs,addLog]);

  const handleCancel = useCallback(id=>{
    setJobs(j=>j.map(x=>x.id===id&&x.status==="pending"?{...x,status:"cancelled",updated_at:now()}:x));
    addLog(`event:job_cancelled job_id:${id.slice(0,14)}`);
  },[addLog]);

  const navItems = [
    {id:"dashboard",label:"DASHBOARD"},
    {id:"jobs",     label:`JOBS (${jobs.length})`},
    {id:"submit",   label:"SUBMIT JOB"},
    {id:"metrics",  label:"METRICS"},
    {id:"logs",     label:"LIVE LOGS"},
  ];

  return (
    <div style={{fontFamily:"'SF Mono','Fira Code',monospace",background:C.obs,minHeight:"100vh",color:C.par,fontSize:12}}>
      <style>{`
        * { box-sizing: border-box; }
        select option { background: #181310; color: #F0EBE2; }
        ::-webkit-scrollbar { width:4px; height:4px; }
        ::-webkit-scrollbar-track { background:#0E0B07; }
        ::-webkit-scrollbar-thumb { background:#3D2F1F; }
        tr:hover td { background: #2A2118; }
      `}</style>

      {/* Top bar */}
      <div style={{background:C.esp,borderBottom:`1px solid ${C.wal}`,padding:"10px 20px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <span style={{fontFamily:"Georgia,serif",fontSize:17,fontWeight:700,letterSpacing:1}}>
            Mini<span style={{color:C.sig}}>Job</span>Orchestrator
          </span>
          <span style={{fontSize:9,color:C.sig,letterSpacing:2,border:`1px solid ${C.sig}`,padding:"2px 8px"}}>● SYSTEM ONLINE</span>
        </div>
        <div style={{display:"flex",gap:12,alignItems:"center"}}>
          <span style={{fontSize:9,color:C.sig,letterSpacing:1}}>
            {jobs.filter(j=>j.status==="running").length} RUNNING
          </span>
          <span style={{fontSize:10,color:C.cog,background:C.dim,padding:"3px 10px",letterSpacing:1}}>
            X-API-KEY: dev-secret-key
          </span>
        </div>
      </div>

      <div style={{display:"flex",height:"calc(100vh - 45px)"}}>
        {/* Sidebar */}
        <div style={{width:190,background:C.esp,borderRight:`1px solid ${C.wal}`,padding:16,display:"flex",flexDirection:"column",gap:4}}>
          <div style={{fontSize:9,letterSpacing:3,color:C.cog,marginBottom:8}}>NAVIGATION</div>
          {navItems.map(i=>(
            <div key={i.id} onClick={()=>setView(i.id)} style={{
              padding:"7px 12px",cursor:"pointer",fontSize:10,letterSpacing:1,
              color:view===i.id?C.par:C.cog,
              background:view===i.id?C.wal:"transparent",
              borderLeft:view===i.id?`3px solid ${C.sig}`:"3px solid transparent",
              transition:"all .15s",
            }}>{i.label}</div>
          ))}
          <div style={{flex:1}}/>
          <div style={{fontSize:9,color:C.wal,lineHeight:2,borderTop:`1px solid ${C.wal}`,paddingTop:12}}>
            <div>Python 3.11</div><div>FastAPI</div>
            <div>SQLAlchemy</div><div>SQLite</div>
            <div style={{color:C.sig}}>pytest ×33 ✓</div>
          </div>
        </div>

        {/* Main */}
        <div style={{flex:1,overflow:"auto",padding:20,display:"flex",flexDirection:"column",gap:16}}>
          {view==="dashboard" && <Dashboard jobs={jobs}/>}
          {view==="jobs"      && <JobList   jobs={jobs} onCancel={handleCancel} onSelect={setSel}/>}
          {view==="submit"    && <SubmitJob onSubmit={handleSubmit} jobs={jobs}/>}
          {view==="metrics"   && <Metrics   jobs={jobs}/>}
          {view==="logs"      && <LiveLogs  logs={logs}/>}
        </div>
      </div>

      <JobModal job={selected} onClose={()=>setSel(null)} onCancel={handleCancel}/>
    </div>
  );
}
