
require('dotenv').config();
const {Telegraf} = require('telegraf');
const {createClient}=require('@supabase/supabase-js');
const axios=require('axios');
const cron=require('node-cron');

const bot=new Telegraf(process.env.BOT_TOKEN);
const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_KEY);

async function isAllowed(id){
 const {data}=await db.from('whitelist').select('*').eq('telegram_id',id);
 return data && data.length>0;
}

bot.start(async(ctx)=>{
 if(!await isAllowed(ctx.from.id)) return ctx.reply('Akses ditolak');
 ctx.reply('📦 Vargas Package Assistant Aktif');
});

bot.command('add', async(ctx)=>{
 if(!await isAllowed(ctx.from.id)) return;
 const text=ctx.message.text.split('|');
 if(text.length<6){
   return ctx.reply('/add|RESI|KURIR|BARANG|COD(ya/tidak)|NOMINAL');
 }
 await db.from('paket').insert({
  user_id:ctx.from.id,
  resi:text[1],
  kurir:text[2],
  barang:text[3],
  is_cod:text[4].toLowerCase()==='ya',
  nominal_cod:Number(text[5]||0)
 });
 ctx.reply('✅ Paket ditambahkan');
});

bot.command('dashboard', async(ctx)=>{
 const {data}=await db.from('paket').select('*');
 const total=(data||[]).reduce((a,b)=>a+(b.nominal_cod||0),0);
 ctx.reply(`📦 Total Paket: ${(data||[]).length}\n💰 Total COD: Rp${total}`);
});

cron.schedule('*/5 * * * *', async()=>{
 const {data}=await db.from('paket').select('*');
 for(const p of (data||[])){
   try{
     const r=await axios.get('https://api.binderbyte.com/v1/track',{
      params:{
       api_key:process.env.BINDERBYTE_API_KEY,
       courier:p.kurir,
       awb:p.resi
      }
     });

     const status=r.data?.data?.summary?.status || 'UNKNOWN';

     if(status!==p.last_status){
       await db.from('paket')
       .update({last_status:status})
       .eq('id',p.id);

       let msg=`📦 UPDATE PAKET\n\n🏷 ${p.barang}\n📍 ${status}`;

       if(p.is_cod){
         msg+=`\n💰 COD Rp${p.nominal_cod.toLocaleString('id-ID')}`;
       }

       await bot.telegram.sendMessage(p.user_id,msg);
     }
   }catch(e){
     console.log(e.message);
   }
 }
});

bot.launch();
console.log('BOT ONLINE');
