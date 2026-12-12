import {Fragment} from "react";
import {renderCopy} from "./renderCopy";
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Container,Section,Faq} from '../Layout';
import {ClipEditor} from './ClipEditor';
import type {NativeRouteProps} from './registry';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({config,content,route}:NativeRouteProps){const t=uiStringsFor(config.language);return <><SiteHeader config={config} currentPath={route.path}/><main id="main"><Container><h1>{content.h1}</h1><ClipEditor t={t}/><p className="lede">{renderCopy(content.heroText)}</p></Container>{content.sections.map(s=><Fragment key={s.id}>{s.id==="back-to-tool"&&content.faq?.length ? <Section id="faq" title={t.questions}><Faq items={content.faq}/></Section>:null}<Section id={s.id} title={s.title} lead={s.body ? renderCopy(s.body) : undefined}>{(s.steps??s.items)?.map(i=><article key={i.title}><h3>{i.title}</h3><p>{renderCopy(i.body)}</p></article>)}{s.id==='back-to-tool'&&<a href="#tool">{t.create}</a>}</Section></Fragment>)}</main><SiteFooter config={config}/></>}
