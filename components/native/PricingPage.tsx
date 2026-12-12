'use client';
import {useState} from 'react';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Container} from '../Layout';
import type {NativeRouteProps} from './registry';
import {renderCopy} from './renderCopy';
import {uiStringsFor} from '@/lib/ui-strings';
export default function PricingPage({config,content,route}:NativeRouteProps){const t=uiStringsFor(config.language),[annual,setAnnual]=useState(false);return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Container><h1>{content.h1}</h1><p className="lede">{renderCopy(content.heroText)}</p>{content.sections.map(s=><section key={s.id} id={s.id}><h2>{s.title}</h2>{s.body&&<p>{renderCopy(s.body)}</p>}{s.items&&<><button onClick={()=>setAnnual(!annual)} aria-pressed={annual}>{annual?t.yearly:t.monthly}</button><div className="price-grid">{s.items.filter((_,i)=>!i||i%2===(annual?0:1)).map((v,i)=><article key={v.title}><h3>{v.title}</h3><strong>{v.body.match(/\$[\d.]+/)?.[0]}</strong><p>{renderCopy(v.body)}</p>{!i&&<a href="/#tool">{t.clipMaker}</a>}</article>)}</div></>}{s.table&&<div className="price-table"><table><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map(r=><tr key={r.cells[0]}>{r.cells.map((v,i)=>i?<td key={i}>{v}</td>:<th scope="row" key={i}>{v}</th>)}</tr>)}</tbody></table></div>}</section>)}{content.faq?.map(f=><details key={f.question}><summary>{f.question}</summary><p>{renderCopy(f.answer)}</p></details>)}</Container></main><SiteFooter config={config}/></>}
