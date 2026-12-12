import {renderCopy} from "./renderCopy";
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Container,Section} from '../Layout';
import {ClipEditor} from './ClipEditor';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({config,content,route}:NativeRouteProps){const t=uiStringsFor(config.language);return <><SiteHeader config={config} currentPath={route.path}/><main id="main"><Container><h1>{content.h1}</h1><p className="lede">{renderCopy(content.heroText)}</p><ClipEditor t={t}/></Container>{content.sections.map(s=><Section key={s.id} id={s.id} title={s.title} lead={renderCopy(s.body)}>{(s.steps??s.items)?.map(i=><article key={i.title}><h3>{i.title}</h3><p>{renderCopy(i.body)}</p></article>)}{s.id==='back-to-tool'&&<a href="#tool">{t.create}</a>}</Section>)}</main><SiteFooter config={config}/></>}
