/// <reference types="vite/client" />

import {useEffect,useState} from 'react';
import type {FormEvent} from 'react';
import {createRoot} from 'react-dom/client';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer} from 'recharts';
import {directions} from './data';
import './style.css';
import {MiniGames} from './mini-games/MiniGames';

type Profile={name:string,results:Record<string,number>};
type Cart=Record<string,number>;
const money=(n:number)=>n.toLocaleString('ru-RU')+' ₽';
const links=[['/','Главная'],['/catalog','Направления'],['/theory','Теория'],['/interactive','Интерактив'],['/mini-games','Мини-игры'],['/merch','Мерч'],['/profile','Профиль']];
const goods=[['Шоппер',1290,'bag'],['Кружка',790,'mug'],['Блокнот',590,'book'],['Набор стикеров',390,'stickers']] as const;
const cost=(key:string)=>goods.find(([name])=>name===key)?.[1]??4990;
async function api(path:string,body?:object) {
  const response=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const value=await response.json();
  if(!response.ok) throw new Error(value.error);
  return value;
}
function Compass(){return <div className="compass" aria-hidden="true"><i/><b/></div>}
function App(){
  const [route,setRoute]=useState(location.hash.slice(1)||'/');
  const [profile,setProfile]=useState<Profile|null>(null);
  const [cart,setCart]=useState<Cart>(()=>{try{return JSON.parse(localStorage.getItem('shkolota-cart')||'{}')}catch{return {}}});
  const [category,setCategory]=useState('Все');
  const [selected,setSelected]=useState(9);
  const [query,setQuery]=useState('');
  const [notice,setNotice]=useState('');
  const [size,setSize]=useState('M');
  const [color,setColor]=useState('Чёрный');
  const [register,setRegister]=useState(false);
  const count=Object.values(cart).reduce((a,b)=>a+b,0);
  useEffect(()=>{const onHash=()=>{setRoute(location.hash.slice(1)||'/');setNotice('');window.scrollTo(0,0)};window.addEventListener('hashchange',onHash);api('profile').then(setProfile).catch(()=>{});return()=>window.removeEventListener('hashchange',onHash)},[]);
  useEffect(()=>{localStorage.setItem('shkolota-cart',JSON.stringify(cart))},[cart]);
  const modify=(key:string,delta:number)=>setCart(old=>({...old,[key]:Math.max(0,(old[key]||0)+delta)}));
  async function auth(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); const fields=Object.fromEntries(new FormData(e.currentTarget));
    try{setProfile(await api(register?'register':'login',fields));location.hash='/profile'}catch(error){setNotice(String((error as Error).message))}
  }
  const id=Number(route.split('/')[2])-1;
  const direction=directions[id];
  const progress=Object.entries(profile?.results??{}).map(([key,score])=>({name:directions[Number(key)][1],score}));
  const card=(d:string[],i:number)=><a className="card" key={i} href={(route==='/interactive'?'#/practice/':'#/direction/')+(i+1)}><span className="profession">{d[1]}</span><strong>{d[0]}</strong><span className="card-link">Открыть направление</span></a>;
  let content;
  if(route==='/'){
    content=<><section className="hero"><div className="hero-inner"><div><span className="eyebrow">Школьная траектория амбиций</span><h1>Найди направление, которое тебе <em>действительно интересно</em></h1><p>Примерь разные профессии, реши реальные задачи и пойми, чем тебе интересно заниматься.</p><div className="actions"><a className="button" href="#/catalog">Начать путь</a><a className="button secondary" href="#/catalog">Смотреть направления</a></div></div><div className="hero-art"><Compass/></div></div></section><section className="wrap"><div className="row-section"><h2>Как это работает</h2><div className="steps">{["◈ Выбери направление","▣ Изучи теорию","▷ Пройди интерактив","▥ Посмотри прогресс"].map(label=><div className="step" key={label}>{label}</div>)}</div></div></section><section className="wrap section"><div className="section-head"><div><span className="eyebrow">Профориентация</span><h2>Популярные направления <em>2026</em></h2></div><a href="#/catalog">Все 20 направлений</a></div><div className="grid">{[9,18,10,8,16,2].map(i=>card(directions[i],i))}</div></section><section className="wrap section"><h2>Личная <em>аналитика</em></h2><div className="grid">{[['Выбери сферу','Узнай, чем занимаются специалисты и какие навыки им нужны.'],['Попробуй профессию','Ответь на три вопроса и выполни две практические задачи.'],['Сравни результаты','Создай профиль, чтобы сохранять прогресс по направлениям.']].map(([title,body])=><article className="card" key={title}><strong>{title}</strong><p>{body}</p></article>)}</div><div className="panel merch-banner"><img src={import.meta.env.BASE_URL + 'hoodie.png'} alt=""/><div><h2>Мерч <em>ШколоТА</em></h2><a className="button secondary" href="#/merch">Подробнее</a></div></div></section></>;
  }else if(['/catalog','/theory','/interactive'].includes(route)){
    const groups:Record<string,number[]>={'IT':[8,9],'Дизайн и медиа':[16,18],'Бизнес и аналитика':[10,11,15,17],'Инженерия':[0,1,3,5,6,7,12,13,19],'Медицина':[2],'Образование':[4],'Туризм':[14]};
    const filtered=directions.map((d,i)=>({d,i})).filter(({d,i})=>d.slice(0,2).join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())&&(category==='Все'||groups[category]?.includes(i)));
    content=<section className="wrap section"><div className="theory"><div><h1>{route==='/interactive'?'Интерактив':route==='/theory'?'Теория':<>Выбери своё <em>направление</em></>}</h1><p>Выбери сферу, чтобы посмотреть профессиональный маршрут и попробовать задания.</p></div>{route==='/interactive'?<img src={import.meta.env.BASE_URL + 'game.png'} alt=""/>:<Compass/>}</div>{route==='/interactive'?<><div className="panel"><label>Направление<select value={selected} onChange={e=>setSelected(Number(e.target.value))}>{directions.map((d,i)=><option key={i} value={i}>{d[0]}</option>)}</select></label></div><h2>Путь <em>обучения</em></h2><div className="steps five">{['Основы профессии','Рабочий процесс','Инструменты','Мини-кейс','Практика'].map((label,i)=><div className="step" key={label}>{i+1}. {label}</div>)}</div><div className="theory"><div><h2>{directions[selected][0]}</h2><p>Три тестовых и два практических задания.</p><a className="button" href={'#/practice/'+(selected+1)}>Начать задания</a></div><img src={import.meta.env.BASE_URL + 'game.png'} alt=""/></div></>:<><h2>{route==='/theory'?'Выбери направление':<>Топ-20 направлений <em>2026</em></>}</h2><div className="chips">{['Все',...Object.keys(groups)].map(group=><button type="button" className={category===group?'':'secondary'} key={group} aria-pressed={category===group} onClick={()=>setCategory(group)}>{group}</button>)}</div><label className="search">Поиск направления<input value={query} placeholder="Например, дизайн" onChange={e=>setQuery(e.target.value)}/></label><div className="grid">{filtered.map(({d,i})=>card(d,i))}</div>{!filtered.length&&<p>По этому запросу ничего не найдено.</p>}</>}</section>;
  }else if(route.startsWith('/direction/')&&direction){
    const [title,role,theory,first,middle,last]=direction;
    content=<section className="wrap section"><a className="back" href="#/catalog">Все направления</a><div className="theory"><div><span className="eyebrow">{role}</span><h1>{title}</h1><p>{theory}</p></div><img src={import.meta.env.BASE_URL + 'theory.png'} alt=""/></div><div className="theory-grid"><ol className="road">{['Познакомиться с профессией',first,middle,last,'Пройти тест и практику'].map(step=><li key={step}>{step}</li>)}</ol><div>{[['Чем занимается специалист',theory],['С чего начать',first],['Какие навыки развивать',middle],['Что попробовать на практике',direction[6]]].map(([heading,body])=><article className="panel" key={heading}><h2>{heading}</h2><p>{body.charAt(0).toUpperCase()+body.slice(1)}</p></article>)}<div className="actions panel"><a className="button" href={'#/practice/'+(id+1)}>Перейти к интерактиву</a></div></div></div></section>;
  }else if(route.startsWith('/practice/')&&direction){
    content=<Practice key={id} id={id} save={profile?async score=>setProfile(await api('result',{id,score})):undefined}/>;
  }else if(route==='/mini-games' || route==='/mini-games/programmer' || route==='/mini-games/lawyer'){
    const role = route.endsWith('/programmer') ? 'programmer' : route.endsWith('/lawyer') ? 'lawyer' : undefined;
    content=<MiniGames role={role}/>;
  }else if(route==='/merch'){
    content=<section className="wrap section"><div className="shop"><div><h1>Официальный мерч проекта <em>ШколоТА</em></h1><p>Фирменное худи и аксессуары.</p></div><div className={'product '+(color==='Белый'?'white':'black')} role="img" aria-label={color+' худи с логотипом ШколоТА'}/><div className="panel"><h2>Худи «ШколоТА»</h2><p>Фирменный компас и фиолетовая волна.</p><p className="price">{money(4990)}</p><label>Цвет<select value={color} onChange={e=>{setColor(e.target.value);setNotice('')}}><option>Чёрный</option><option>Белый</option></select></label><label>Размер<select value={size} onChange={e=>setSize(e.target.value)}>{['XS','S','M','L','XL'].map(s=><option key={s}>{s}</option>)}</select></label><button onClick={()=>{modify(color+' / '+size,1);setNotice('Худи добавлено в корзину.')}}>В корзину</button><p role="status">{notice}</p></div></div><h2>Коллекция <em>ШколоТА</em></h2><div className="grid collection">{goods.map(([name,price,img])=><article className="card" key={name}><img src={import.meta.env.BASE_URL + img + '.png'} alt=""/><strong>{name} ШколоТА</strong><span className="price">{money(price)}</span><button onClick={()=>modify(name,1)}>В корзину</button></article>)}</div></section>;
  }else if(route==='/cart'){
    content=<section className="wrap section"><h1>Корзина</h1>{count?<><div className="cart">{Object.entries(cart).filter(([,q])=>q>0).map(([key,q])=><article className="panel cart-row" key={key}><div><strong>{key.includes(' / ')?'Худи ШколоТА':key}</strong>{key.includes(' / ')&&<p>{key}</p>}</div><div className="quantity"><button aria-label={'Убрать '+key} onClick={()=>modify(key,-1)}>−</button><span>{q}</span><button aria-label={'Добавить '+key} onClick={()=>modify(key,1)}>+</button></div><strong>{money(cost(key)*q)}</strong></article>)}</div><h2>Итого {money(Object.entries(cart).reduce((v,[key,q])=>v+cost(key)*q,0))}</h2></>:<p>Корзина пока пуста.</p>}<a className="button" href="#/merch">К витрине</a></section>;
  }else if(route==='/profile'&&profile){
    content=<section className="wrap section"><div className="theory"><div><span className="eyebrow">Личный кабинет</span><h1>{profile.name}</h1></div><div className="steps"><div className="step">Направлений пройдено: {progress.length}</div><div className="step">Заданий пройдено: {progress.length*5}</div></div></div><h2>Аналитика <em>обучения</em></h2><div className="grid"><div className="panel"><strong>Общий прогресс</strong><div className="ring" style={{background:'conic-gradient(#b048ff '+progress.length*5+'%, #3b2b58 0)'}}><span>{progress.length*5}%</span></div></div><div className="panel"><strong>Верных ответов</strong><p className="price">{progress.reduce((sum,row)=>sum+row.score,0)} из {progress.length*5}</p></div><div className="panel"><strong>Лучший результат</strong><p>{progress.length?[...progress].sort((a,b)=>b.score-a.score)[0].name:'Пройди первое направление'}</p></div></div><h2 className="result-title">Результаты по направлениям</h2>{progress.length?<div className="panel chart"><ResponsiveContainer width="100%" height={Math.max(200,progress.length*42)}><BarChart layout="vertical" data={progress} margin={{right:20}}><XAxis type="number" domain={[0,5]} allowDecimals={false}/><YAxis width={150} type="category" dataKey="name" tick={{fontSize:12}}/><Tooltip formatter={v=>[v,'Верных ответов из 5']}/><Bar dataKey="score" fill="#9a65ff" radius={6}/></BarChart></ResponsiveContainer></div>:<p>Результаты появятся после прохождения первого направления.</p>}<div className="actions"><a className="button" href="#/catalog">К направлениям</a><button className="secondary" onClick={async()=>{try{await api('logout',{});setProfile(null)}catch{setNotice('Не удалось выйти. Попробуй ещё раз.')}}}>Выйти</button></div><p role="status">{notice}</p></section>;
  }else if(route==='/profile'){
    content=<section className="wrap section"><form className="panel form" onSubmit={auth}><h1>{register?'Регистрация':'Вход'}</h1>{register&&<label>Имя<input name="name" required maxLength={60} autoComplete="name"/></label>}<label>Электронная почта<input name="email" type="email" required maxLength={120} autoComplete="email"/></label><label>Пароль<input name="password" type="password" required minLength={8} maxLength={128} autoComplete={register?'new-password':'current-password'}/></label><p role="status">{notice}</p><button>{register?'Создать аккаунт':'Войти'}</button><button type="button" className="secondary" onClick={()=>{setRegister(!register);setNotice('')}}>{register?'У меня уже есть аккаунт':'Зарегистрироваться'}</button></form></section>;
  }else{
    content=<section className="wrap section"><h1>Страница не найдена</h1><a className="button" href="#/">На главную</a></section>;
  }
  return <><header><div className="wrap navigation"><a href="#/" className="brand"><img src={import.meta.env.BASE_URL + 'logo.png'} alt="ШколоТА"/></a><nav aria-label="Главное меню">{links.map(([url,label])=><a key={url} href={'#'+url} aria-current={route===url || (url==='/mini-games' && route.startsWith('/mini-games/'))?'page':undefined}>{label}</a>)}</nav><div className="nav-end"><a href="#/cart">Корзина{count?' · '+count:''}</a><a href="#/profile" className="profile">{profile?'Профиль':'Войти'}</a></div></div></header><main>{content}</main><footer><div className="wrap footer"><span>ШколоТА · Школьная траектория амбиций</span><div><a href="https://vk.com/">VK</a><a href="https://t.me/">Telegram</a><a href="https://www.tiktok.com/">TikTok</a></div></div></footer><nav className="mobile-nav" aria-label="Мобильное меню">{[['/','⌂','Главная'],['/catalog','▤','Направления'],['/interactive','▷','Уроки'],['/mini-games','◇','Игры'],['/profile','♙','Профиль']].map(([url,icon,label])=><a key={url} href={'#'+url} aria-current={route===url || (url==='/mini-games' && route.startsWith('/mini-games/'))?'page':undefined}><b aria-hidden="true">{icon}</b>{label}</a>)}</nav></>;
}
function Practice({id,save}:{id:number,save?: (score:number)=>Promise<void>}){
  const [index,setIndex]=useState(0);
  const [choice,setChoice]=useState<string[]>([]);
  const [checked,setChecked]=useState(false);
  const [score,setScore]=useState(0);
  const [saving,setSaving]=useState(false);
  const [saved,setSaved]=useState('');
  const [failed,setFailed]=useState(false);
  const [title,role,fact,first,middle,last,situation,result,distractorA,distractorB,tool,wrongTool]=directions[id];
  const steps=[first,middle,last];
  const otherFacts=[directions[(id+1)%20][2],directions[(id+5)%20][2]];
  const questions=[
    {prompt:'Какой принцип относится к этой профессии?',options:[...otherFacts,fact],answer:[fact]},
    {prompt:'С чего начинается рабочий процесс в этом маршруте?',options:[middle,first,last],answer:[first]},
    {prompt:'Какой инструмент пригодится в этой работе?',options:[tool,wrongTool,directions[(id+3)%20][10]],answer:[tool]},
    {prompt:situation+'. Какое решение выберешь?',options:[distractorA,distractorB,result],answer:[result]},
    {prompt:'Собери последовательность работы. Выбери все шаги по порядку.',options:[last,first,middle],answer:steps}
  ];
  async function finish(value:number){
    if(!save||saving)return;
    setSaving(true);setFailed(false);
    try{await save(value);setSaved('Результат сохранён в профиле.')}catch{setSaved('Не удалось сохранить результат.');setFailed(true)}finally{setSaving(false)}
  }
  if(index===questions.length) return <section className="wrap section narrow"><div className="panel activity"><span className="eyebrow">Маршрут пройден</span><h1>{score} из 5</h1><p>{title}</p><p role="status">{saving?'Сохраняем результат…':saved}</p>{failed&&<button onClick={()=>void finish(score)}>Повторить сохранение</button>}{!save&&<p>Войди в профиль перед следующим прохождением, чтобы сохранить результат.</p>}<a className="button" href="#/catalog">Другие направления</a></div></section>;
  const question=questions[index];
  const correct=question.answer.every((answer,i)=>answer===choice[i]);
  function advance(){
    const nextScore=score+Number(correct);
    setScore(nextScore);setIndex(index+1);setChoice([]);setChecked(false);
    if(index===questions.length-1) void finish(nextScore);
  }
  return <section className="wrap section narrow"><a className="back" href={'#/direction/'+(id+1)}>К теории</a><div className="progress-label"><span>{role}</span><span>{index+1} / {questions.length}</span></div><progress value={index+1} max={questions.length}/><div className="panel activity"><span className="eyebrow">{index<3?'Тест':'Практика'}</span><h2>{question.prompt}</h2><div className="answers">{question.options.map((option,i)=><button className="answer" type="button" key={i} aria-pressed={choice.includes(option)} disabled={checked} onClick={()=>setChoice(index===4?(choice.includes(option)?choice.filter(o=>o!==option):[...choice,option]):[option])}>{index===4&&choice.includes(option)?(choice.indexOf(option)+1)+'. ':''}{option}</button>)}</div>{checked&&<p className={correct?'good':'bad'} role="status">{correct?'Верно!':'Пока неверно. Правильный ответ: '+question.answer.join(' → ')}</p>}<button disabled={!checked&&choice.length!==question.answer.length} onClick={()=>checked?advance():setChecked(true)}>{checked?'Продолжить':'Проверить ответ'}</button></div></section>;
}
createRoot(document.getElementById('root')!).render(<App/>);



