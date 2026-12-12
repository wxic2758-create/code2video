import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Container} from '../Layout';
import type {NativeRouteProps} from './registry';
import {renderCopy} from './renderCopy';
import {uiStringsFor} from '@/lib/ui-strings';
export default function TermsPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 const blocks=content.sections.map(s=><section key={s.id} id={s.id}><h2>{s.title}</h2><p>{renderCopy(s.body)}</p></section>);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="policy"><Container><h1>{content.h1}</h1><p className="lede">{renderCopy(content.heroText)}</p><div className="policy-terms"><nav className="term-index">{content.sections.map(s=><a key={s.id} href={"#"+s.id}>{s.title}</a>)}</nav><div>{blocks}</div></div><a href="/#tool">{t.clipMaker}</a></Container></main><SiteFooter config={config}/></>}
