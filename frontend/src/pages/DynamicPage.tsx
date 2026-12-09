import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { api } from "../lib/api";

const PREFIX = "RBD_BLOCKS_V1:";
type Block = { id?: string; type: string; html?: string; text?: string; level?: number; url?: string; alt?: string; caption?: string; items?: string[]; label?: string; left?: string; right?: string };
const safeUrl = (value = "") => /^(https?:\/\/|mailto:|tel:|\/|#)/i.test(value.trim()) ? value.trim() : "#";
const sanitize = (html = "") => DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, ADD_ATTR: ["target", "rel", "style", "colspan", "rowspan", "scope"] });
function RichHtml({ html }: { html: string }) { return <div className="rbd-public-richtext prose max-w-none break-words" dangerouslySetInnerHTML={{__html:sanitize(html)}}/>; }
function RenderBlocks({ content }: { content: string }) {
  if (!content?.startsWith(PREFIX)) return <RichHtml html={content || ""}/>;
  let blocks: Block[] = [];
  try { const parsed = JSON.parse(content.slice(PREFIX.length)); blocks = Array.isArray(parsed) ? parsed : []; } catch { return <p className="text-gray-500">Konten halaman tidak dapat dibaca.</p>; }
  return <div className="space-y-8">{blocks.map((b,i)=><section key={b.id||i}>
    {b.type==="legacy"&&<RichHtml html={b.html||""}/>}
    {b.type==="heading"&&(b.html?<RichHtml html={b.html}/>:b.level===3?<h3 className="text-xl font-bold text-[#49362e]">{b.text}</h3>:<h2 className="text-2xl font-bold text-[#49362e]">{b.text}</h2>)}
    {b.type==="paragraph"&&(b.html?<RichHtml html={b.html}/>:<p className="whitespace-pre-wrap leading-8 text-gray-700">{b.text}</p>)}
    {b.type==="quote"&&(b.html?<blockquote className="border-l-4 border-[#b47a5d] bg-[#faf7f2] px-5 py-4 text-lg italic text-[#60483d]"><RichHtml html={b.html}/></blockquote>:<blockquote className="border-l-4 border-[#b47a5d] bg-[#faf7f2] px-5 py-4 text-lg italic text-[#60483d]">{b.text}</blockquote>)}
    {b.type==="table"&&<div className="rbd-public-table max-w-full overflow-x-auto" dangerouslySetInnerHTML={{__html:sanitize(b.html||"")}}/>}
    {b.type==="image"&&<figure>{b.url&&<img src={safeUrl(b.url)} alt={b.alt||""} loading="lazy" className="h-auto max-h-[560px] w-full rounded-xl object-cover"/>}{b.caption&&<figcaption className="mt-2 text-center text-sm text-gray-500">{b.caption}</figcaption>}</figure>}
    {b.type==="list"&&<ul className="list-disc space-y-2 pl-6 text-gray-700">{(b.items||[]).map((x,j)=><li key={j}>{x}</li>)}</ul>}
    {b.type==="button"&&<a href={safeUrl(b.url)} className="inline-flex rounded-lg bg-[#96513b] px-5 py-3 font-semibold text-white">{b.label||"Selengkapnya"}</a>}
    {b.type==="columns"&&<div className="grid gap-5 md:grid-cols-2"><div className="rounded-xl bg-[#faf8f5] p-5" dangerouslySetInnerHTML={{__html:sanitize(b.left||"")}}/><div className="rounded-xl bg-[#faf8f5] p-5" dangerouslySetInnerHTML={{__html:sanitize(b.right||"")}}/></div>}
    {b.type==="divider"&&<hr className="border-[#e9e3da]"/>}
  </section>)}</div>;
}
export function DynamicPage() {
  const { slug } = useParams(); const [page,setPage]=useState<any>(null); const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;setLoading(true);if(slug)api.get(`/pages/${slug}`).then(r=>{if(active)setPage(r.data);}).catch(()=>{if(active)setPage(null);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[slug]);
  if(loading)return <p className="py-20 text-center">Memuat halaman...</p>;
  if(!page)return <div className="py-20 text-center"><h1 className="mb-4 text-4xl font-bold text-gray-800">404</h1><p className="mb-6 text-gray-500">Halaman tidak ditemukan.</p><Link to="/" className="rounded-lg bg-[#96513b] px-6 py-2 text-white">Kembali ke Beranda</Link></div>;
  return <div className="mx-auto max-w-5xl px-4 py-12 md:py-16"><h1 className="mb-8 text-center font-serif text-4xl font-bold text-[#96513b]">{page.title}</h1><article className="rbd-public-content max-w-full overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:p-12"><RenderBlocks content={page.content}/></article><style>{`.rbd-public-richtext p{margin:.65rem 0;line-height:1.85}.rbd-public-richtext h1{font-size:2rem;font-weight:700;line-height:1.25}.rbd-public-richtext h2{font-size:1.65rem;font-weight:700;line-height:1.3}.rbd-public-richtext h3{font-size:1.35rem;font-weight:700}.rbd-public-richtext ul{list-style:disc;padding-left:1.5rem}.rbd-public-richtext ol{list-style:decimal;padding-left:1.5rem}.rbd-public-richtext a{color:#96513b;text-decoration:underline}.rbd-public-richtext mark{padding:0 .12em}.rbd-public-table table{width:100%;min-width:max-content;border-collapse:collapse;table-layout:auto}.rbd-public-table th,.rbd-public-table td{min-width:90px;max-width:420px;border:1px solid #d8cec4;padding:.65rem .8rem;vertical-align:top;overflow-wrap:anywhere}.rbd-public-table th{background:#faf3ec;font-weight:700}.rbd-public-table tr:nth-child(even) td{background:#fffdfa}.rbd-public-table p{margin:.25rem 0;line-height:1.65}.rbd-public-table img{max-width:100%;height:auto}.rbd-public-table a{color:#96513b;text-decoration:underline}.rbd-public-content img{max-width:100%;height:auto}`}</style></div>;
}
