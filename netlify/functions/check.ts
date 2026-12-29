import {replay} from '../../check.ts'
export default async function handler(request:Request){
  if(request.method!=='GET')return new Response(null,{status:405})
  const data=replay(new URL(request.url).searchParams.get('id')??'')
  return Response.json(data,{status:data?200:404})
}
