"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const LLAMA = process.env.LLAMA_URL || "http://127.0.0.1:8080";
const PASSWORD = process.env.CHAT_PASSWORD || "";
function send(res,status,type,body){res.writeHead(status,{"content-type":type,"cache-control":"no-store","x-content-type-options":"nosniff"});res.end(body);}
function safeEqual(a,b){const aa=Buffer.from(String(a)),bb=Buffer.from(String(b));return aa.length===bb.length&&require("node:crypto").timingSafeEqual(aa,bb);}
async function readBody(req,max=1024*1024){const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>max)throw new Error("Request too large");chunks.push(chunk);}return Buffer.concat(chunks).toString("utf8");}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,"http://"+req.headers.host);
 if(req.method==="GET"&&url.pathname==="/"){const html=fs.readFileSync(path.join(__dirname,"public","index.html"));return send(res,200,"text/html; charset=utf-8",html);}
 if(req.method==="GET"&&url.pathname==="/health"){try{const r=await fetch(LLAMA+"/health");return send(res,r.ok?200:503,"application/json",JSON.stringify({gateway:"ok",model:r.ok?"ready":"starting"}));}catch{return send(res,503,"application/json",JSON.stringify({gateway:"ok",model:"offline"}));}}
 if(req.method==="POST"&&url.pathname==="/api/chat"){
  if(!PASSWORD||!safeEqual(req.headers["x-chat-password"]||"",PASSWORD))return send(res,401,"application/json",JSON.stringify({error:"Incorrect session password"}));
  try{
   const parsed=JSON.parse(await readBody(req));if(!Array.isArray(parsed.messages))return send(res,400,"application/json",JSON.stringify({error:"messages must be an array"}));
   const upstream=await fetch(LLAMA+"/v1/chat/completions",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({model:"gemma-4-E4B-it-ultra-uncensored-heretic",messages:parsed.messages,stream:true,max_tokens:Math.min(Number(parsed.max_tokens||512),2048),temperature:0.8})});
   if(!upstream.ok||!upstream.body){const detail=await upstream.text();return send(res,502,"application/json",JSON.stringify({error:detail||"Model server unavailable"}));}
   res.writeHead(200,{"content-type":"text/event-stream; charset=utf-8","cache-control":"no-cache, no-transform","connection":"keep-alive","x-accel-buffering":"no"});
   for await(const chunk of upstream.body)res.write(chunk);res.end();
  }catch(err){if(!res.headersSent)send(res,400,"application/json",JSON.stringify({error:err.message||"Request failed"}));else res.end();}
  return;
 }
 send(res,404,"text/plain; charset=utf-8","Not found");
});
server.listen(PORT,HOST,()=>process.stdout.write("Mobile gateway listening on "+HOST+":"+PORT+"\n"));
