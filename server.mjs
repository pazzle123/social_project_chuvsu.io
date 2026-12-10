import {createServer} from 'node:http';
import {createReadStream, existsSync, statSync, mkdirSync} from 'node:fs';
import {resolve, extname, sep} from 'node:path';
import {scryptSync, randomBytes, timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';

const port=Number(process.env.SHKOLOTA_PORT || 4173);
const database=process.env.SHKOLOTA_DB || 'data/shkolota.sqlite';
if(!process.env.SHKOLOTA_DB) mkdirSync('data',{recursive:true});
const db=new DatabaseSync(database);
db.exec(`
  PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user INTEGER REFERENCES users(id), expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS results (user INTEGER REFERENCES users(id), direction INTEGER, score INTEGER NOT NULL, PRIMARY KEY(user,direction));
`);
const root=resolve('dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
const sessionAge=7*86400;
function json(res,status,data){
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
function profile(user){
  return {name:user.name,results:Object.fromEntries(db.prepare('SELECT direction,score FROM results WHERE user=?').all(user.id).map(r=>[r.direction,r.score]))};
}
function tokenFrom(req){return req.headers.cookie?.match(/(?:^|;\s*)shkolota=([a-f0-9]{64})(?:;|$)/)?.[1];}
function setCookie(res,token,age){res.setHeader('Set-Cookie','shkolota='+token+'; Max-Age='+age+'; Path=/; HttpOnly; SameSite=Strict');}
async function body(req){
  let input='';
  for await(const chunk of req){input+=chunk;if(input.length>4096) throw Error('Слишком большой запрос.');}
  const value=JSON.parse(input);
  if(!value||typeof value!=='object'||Array.isArray(value)) throw Error('Некорректные данные.');
  return value;
}
async function handle(req,res){
  const url=new URL(req.url,'http://127.0.0.1');
  if(!url.pathname.startsWith('/api/')){
    if(req.method!=='GET'&&req.method!=='HEAD') return json(res,405,{error:'Метод не поддерживается.'});
    const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile()) return json(res,404,{error:'Файл не найден. Выполни npm run build.'});
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    return req.method==='HEAD'?res.end():createReadStream(file).pipe(res);
  }
  const action=url.pathname.slice(5);
  const token=tokenFrom(req);
  const user=token?db.prepare('SELECT users.id,users.name FROM sessions JOIN users ON users.id=sessions.user WHERE token=? AND expires>?').get(token,Date.now()):null;
  if(action==='profile'&&req.method==='GET') return json(res,200,user?profile(user):null);
  if(req.method!=='POST') return json(res,405,{error:'Метод не поддерживается.'});
  if(!req.headers['content-type']?.startsWith('application/json')) return json(res,415,{error:'Нужен JSON.'});
  let data;
  try{data=await body(req)}catch{return json(res,400,{error:'Некорректные данные запроса.'})}
  if(action==='logout'){
    if(token) db.prepare('DELETE FROM sessions WHERE token=?').run(token);
    setCookie(res,'',0);
    return json(res,200,null);
  }
  if(action==='register'||action==='login'){
    const email=typeof data.email==='string'?data.email.trim().toLowerCase():'';
    const password=data.password;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120||typeof password!=='string'||password.length<8||password.length>128) return json(res,400,{error:'Проверь адрес почты и пароль. Пароль должен содержать от 8 до 128 символов.'});
    let account=db.prepare('SELECT * FROM users WHERE email=?').get(email);
    if(action==='register'){
      const name=typeof data.name==='string'?data.name.trim():'';
      if(!name||name.length>60) return json(res,400,{error:'Укажи имя длиной от 1 до 60 символов.'});
      if(account) return json(res,409,{error:'Аккаунт с такой почтой уже существует.'});
      const salt=randomBytes(16).toString('hex');
      const passwordHash=scryptSync(password,salt,64).toString('hex');
      const {lastInsertRowid:id}=db.prepare('INSERT INTO users(name,email,salt,password) VALUES (?,?,?,?)').run(name,email,salt,passwordHash);
      account={id,name};
    }else{
      const hash=scryptSync(password,account?.salt??'00000000000000000000000000000000',64);
      if(!account||!timingSafeEqual(hash,Buffer.from(account.password,'hex'))) return json(res,401,{error:'Неверная почта или пароль.'});
    }
    const next=randomBytes(32).toString('hex');
    if(token) db.prepare('DELETE FROM sessions WHERE token=?').run(token);
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(next,account.id,Date.now()+sessionAge*1000);
    setCookie(res,next,sessionAge);
    return json(res,200,profile(account));
  }
  if(action==='result'){
    if(!user) return json(res,401,{error:'Войди, чтобы сохранить результат.'});
    const {id,score}=data;
    if(!Number.isInteger(id)||id<0||id>=20||!Number.isInteger(score)||score<0||score>5) return json(res,400,{error:'Некорректный результат.'});
    db.prepare('INSERT INTO results VALUES (?,?,?) ON CONFLICT(user,direction) DO UPDATE SET score=max(score,excluded.score)').run(user.id,id,score);
    return json(res,200,profile(user));
  }
  json(res,404,{error:'Неизвестное действие.'});
}
createServer((req,res)=>handle(req,res).catch(error=>{console.error(error.message);if(!res.headersSent)json(res,500,{error:'Внутренняя ошибка.'});else res.end()})).listen(port,'127.0.0.1',()=>console.log('ШколоТА: http://127.0.0.1:'+port));

