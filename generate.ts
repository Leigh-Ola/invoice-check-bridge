import {PDFDocument,StandardFonts,rgb} from 'pdf-lib'
import {writeFile} from 'node:fs/promises'
import {fixtures,samples} from './check.ts'
const money=(n:number|null)=>'NGN '+(n!/100).toFixed(2)
for(const [i,f] of fixtures.entries()){
  const pdf=await PDFDocument.create()
  pdf.setCreationDate(new Date('2027-01-01T00:00:00Z'))
  pdf.setModificationDate(new Date('2027-01-01T00:00:00Z'))
  const p=pdf.addPage([540,600])
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold)
  function line(text:string,y:number,x=44,size=14){
    p.drawText(text,{x,y,size,font:bold,color:rgb(.06,.21,.24)})
  }
  line('SYNTHETIC SAMPLE   /   NO PAYMENT DUE',535,44,11)
  line('Invoice '+f.invoice,462,44,28)
  line('Example Paper Co.   /   Sample Studio',420)
  line('Due date',375); if(f.due) line(f.due,375,320)
  for(const [j,price] of f.lines!.entries()){
    line(['Paper stock','Delivery'][j],290-j*44); line(money(price),290-j*44,320)
  }
  p.drawLine({start:{x:44,y:210},end:{x:485,y:210}})
  line('Total',172);line(money(f.total),172,320)
  await writeFile('public/'+samples[i]+'.pdf',await pdf.save())
}
