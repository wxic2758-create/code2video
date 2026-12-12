"use client";
import {SiteEvents} from "../SiteEvents";
import type {SiteConfig} from '@/lib/site-config';
import {usePathname} from 'next/navigation';
import {uiStringsFor} from '@/lib/ui-strings';
export function SiteHeader({config}:{config:SiteConfig,currentPath:string}){const currentPath=usePathname();const t=uiStringsFor(config.language);const links=config.nav.map(n=><a key={n.href} href={n.href} aria-current={currentPath?.replace(/\/$/,'')===n.href.replace(/\/$/,'')?'page':undefined}>{n.label}</a>);return <header><SiteEvents/><a className="skip" href="#main">{t.skip}</a><div className="ss-container top"><a className="wordmark" href="/">{config.brandLogo&&<img src={config.brandLogo} alt="" width="36" height="36"/>}{t.brand}</a><nav>{links}</nav><details className="mobilemenu"><summary>{t.menu}</summary><nav>{links}</nav></details></div></header>}
export function SiteFooter({config}:{config:SiteConfig}){return <footer><div className="ss-container foot"><strong>{uiStringsFor(config.language).brand}</strong>{config.footerGroups?.map(g=><div key={g.title}><b>{g.title}</b>{g.links.map(l=><a href={l.href} key={l.href}>{l.label}</a>)}</div>)}<small>{config.footerNote}</small></div></footer>}
