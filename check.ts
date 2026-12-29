import {z} from 'zod'

const amount = z.number().int().min(0).max(1_000_000_000).nullable()
export const schema = z.object({
  invoice: z.string().trim().min(1).max(40).nullable(),
  due: z.iso.date().nullable(),
  currency: z.literal('NGN').nullable(),
  lines: z.array(amount).min(1).max(20).nullable(),
  total: amount
}).strict()
export type Invoice = z.infer<typeof schema>
export const fixtures: Invoice[] = [
  {invoice:'IC-001', due:'2027-02-01',currency:'NGN',lines:[1250050,400025],total:1650075},
  {invoice:'IC-002', due:null,currency:'NGN',lines:[750000,250000],total:1000000},
  {invoice:'IC-003', due:'2027-02-08',currency:'NGN',lines:[620050,300025],total:950075}
]

export function check(raw: unknown) {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) return {status:'model-error'} as const
  const data = parsed.data
  const flags = Object.entries(data).filter(([,v])=>v===null).map(([key])=>'Missing '+key)
  const sum = data.lines?.every(n=>n!==null)
    ? data.lines.reduce<number>((a,n)=>a+n!,0) : null
  if(data.lines && sum===null) flags.push('Incomplete line amounts')
  if(sum!==null && data.total!==null && sum!==data.total) flags.push('Total differs from line items')
  return {status:flags.length?'review':'matched',data,sum,flags}
}
export const samples = ['balanced','undated','difference']
export function replay(id:string) {
  const index=samples.indexOf(id)
  return index<0 ? null : {source:'Offline fixture',...check(fixtures[index])}
}
