import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowUpRight, Menu, X, MapPin, Clock3, Sparkles, Flower2, Heart, Check, ShieldCheck } from 'lucide-react';
import { supabase } from './lib/supabase';
import AdminPanel from './components/AdminPanel';

type ServiceOption = { id: string; name: string; description: string | null; duration_minutes: number; price_amount: number | null; currency: string; };

const services = [
  { n:'01', title:'Massagens & relaxamento', desc:'Momentos de pausa para aliviar a tensão e recuperar o equilíbrio.', time:'60–90 min', tag:'BEM-ESTAR', icon:Flower2 },
  { n:'02', title:'Cuidados faciais', desc:'Rituais de cuidado pensados para valorizar a saúde e a luminosidade da pele.', time:'45–60 min', tag:'ESTÉTICA', icon:Sparkles },
  { n:'03', title:'Cuidados corporais', desc:'Experiências de cuidado que combinam conforto, atenção e renovação.', time:'60 min', tag:'CUIDADO', icon:Heart }
];

function getToday() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Luanda', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

function App() {
  const [menu,setMenu] = useState(false);
  const [open,setOpen] = useState(false);
  const [sent,setSent] = useState(false);
  const [submitting,setSubmitting] = useState(false);
  const [submitError,setSubmitError] = useState('');
  const [serviceOptions,setServiceOptions] = useState<ServiceOption[]>([]);
  const [servicesLoading,setServicesLoading] = useState(false);
  const [availableSlots,setAvailableSlots] = useState<string[]>([]);
  const [slotsLoading,setSlotsLoading] = useState(false);
  const [form,setForm] = useState({service:'',date:'',time:'',name:'',phone:'',notes:''});
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    supabase.from('spa_services').select('id,name,description,duration_minutes,price_amount,currency').eq('is_active', true).order('display_order')
      .then(({ data }) => { if (active && data) setServiceOptions(data as ServiceOption[]); });
    return () => { active = false; };
  }, []);

  const update = (e:ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) =>
    setForm(current => ({...current,[e.target.name]:e.target.value}));

  const closeBooking = () => { setOpen(false); setSent(false); };

  useEffect(() => {
    if (!open) return;
    setServicesLoading(true);
    supabase.from('spa_services').select('id,name,description,duration_minutes,price_amount,currency').eq('is_active', true).order('display_order')
      .then(({ data, error }) => {
        if (!error && data) setServiceOptions(data as ServiceOption[]);
        setServicesLoading(false);
      });
  }, [open]);

  useEffect(() => {
    setForm(current => ({ ...current, time: '' }));
    setAvailableSlots([]);
    if (!form.service || !form.date) return;
    let active = true;
    setSlotsLoading(true);
    supabase.rpc('get_available_spa_slots', { p_service_id: form.service, p_date: form.date })
      .then(({ data, error }) => {
        if (!active) return;
        if (!error && data) setAvailableSlots((data as { slot_time: string }[]).map(row => row.slot_time.slice(0, 5)));
        setSlotsLoading(false);
      });
    return () => { active = false; };
  }, [form.service, form.date]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (event:KeyboardEvent) => {
      if (event.key === 'Escape') { closeBooking(); return; }
      if (event.key !== 'Tab') return;
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
      if (!dialog) return;
      const items = dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])');
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [open]);

  const submit = async (e:FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const start = new Date(`${form.date}T${form.time}:00+01:00`);
      if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) throw new Error('Escolha uma data e hora futuras.');
      const selectedService = serviceOptions.find(service => service.id === form.service);
      if (!selectedService) throw new Error('SERVICE_NOT_CONFIGURED');
      const end = new Date(start.getTime() + selectedService.duration_minutes * 60 * 1000);
      const { error } = await supabase.from('spa_bookings').insert({
        service_id: selectedService.id,
        customer_name: form.name.trim(),
        customer_phone: form.phone.trim(),
        notes: form.notes.trim() || null,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        status: 'pending'
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setSubmitError(message === 'SERVICE_NOT_CONFIGURED'
        ? 'Este serviço ainda não está configurado pela equipa. Contacte o DK Spa para concluir a marcação.'
        : 'Não foi possível enviar o pedido. O horário pode estar indisponível ou a configuração ainda pode estar incompleta. Tente novamente ou contacte o DK Spa.');
    } finally {
      setSubmitting(false);
    }
  };

  return <>
    <a className="skip-link" href="#conteudo">Saltar para o conteúdo</a>
    <header className="header">
      <a className="brand" href="#inicio" aria-label="DK Spa — página inicial"><svg className="brand-lotus" viewBox="0 0 72 58" role="img" aria-label="Símbolo floral DK Spa"><path d="M36 49C20 49 9 40 5 28c13-1 24 4 31 16C43 32 54 27 67 28 63 40 52 49 36 49Z"/><path d="M36 44C23 32 23 18 36 5c13 13 13 27 0 39Z"/><path d="M19 42C8 30 11 18 22 13c8 10 7 20-3 29ZM53 42c11-12 8-24-3-29-8 10-7 20 3 29Z"/></svg><span><b>DK SPA</b><small>Bem-estar em harmonia</small></span></a>
      <nav id="primary-navigation" className={menu?'nav nav-open':'nav'} aria-label="Navegação principal">
        <a className="active" href="#inicio" onClick={()=>setMenu(false)}>Início</a><a href="#servicos" onClick={()=>setMenu(false)}>Serviços⌄</a><a href="#sobre" onClick={()=>setMenu(false)}>Sobre Nós</a><a href="#galeria" onClick={()=>setMenu(false)}>Galeria</a><a href="#experiencia" onClick={()=>setMenu(false)}>A Experiência</a><a href="#contactos" onClick={()=>setMenu(false)}>Contactos</a>
      </nav>
      <AdminPanel />
      <button className="header-cta" onClick={()=>{setOpen(true);setMenu(false)}}><span aria-hidden="true">▦</span> Marcar Consulta</button>
      <button className="menu-toggle" aria-label={menu?'Fechar menu':'Abrir menu'} aria-expanded={menu} aria-controls="primary-navigation" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
    </header>
    <main id="conteudo">
      <section className="hero" id="inicio" aria-labelledby="hero-title">
        <div className="hero-backdrop"><img src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=2200&q=90" alt="Ambiente de spa durante um tratamento de bem-estar" fetchPriority="high"/><span className="hero-shade"/></div>
        <div className="hero-copy"><p className="eyebrow"><span/> DK SPA · LUANDA</p><h1 id="hero-title">Um espaço para<br/><em>cuidar de si.</em></h1><p className="hero-text">Descubra uma pausa de tranquilidade, beleza e bem-estar. Cuidados atentos, num ambiente preparado para receber-lhe.</p><div className="hero-actions"><button className="btn-primary" onClick={()=>setOpen(true)}>Marcar a sua experiência <ArrowUpRight size={17}/></button><a className="hero-outline-link" href="#servicos">Explorar tratamentos <span aria-hidden="true">↗</span></a></div><div className="hero-trust"><span><ShieldCheck size={15}/> Atendimento cuidado</span><span><Flower2 size={15}/> Ambiente sereno</span></div></div>
        <a className="hero-scroll" href="#sobre" aria-label="Descer para conhecer o DK Spa"><span>DESCUBRA O DK SPA</span><i/></a>
        <div className="hero-benefits"><div><span className="benefit-lotus"><Flower2 size={27}/></span><span>Tratamentos<br/>personalizados</span></div><div><span className="benefit-symbol"><ShieldCheck size={26}/></span><span>Atendimento<br/>atento</span></div><div><span className="benefit-lotus"><Flower2 size={27}/></span><span>Ambiente tranquilo<br/>e acolhedor</span></div><div><span className="benefit-heart"><Heart size={27}/></span><span>O seu bem-estar<br/>em primeiro lugar</span></div></div>
      </section>
      <section className="intro section" id="sobre"><div className="section-kicker">01 — SOBRE O DK SPA</div><div className="intro-grid"><h2>Mais do que um cuidado.<br/><em>Uma sensação.</em></h2><div><p className="lead">Acreditamos que cuidar de si não deve ser um luxo distante, mas uma parte essencial da vida.</p><p className="muted">No DK Spa, cada detalhe é pensado para criar uma experiência acolhedora, tranquila e atenta às suas necessidades. Um lugar para renovar a energia e reencontrar o seu equilíbrio.</p><a className="text-link" href="#experiencia">Conheça a nossa filosofia <span>↗</span></a></div></div><div className="values"><div><span>01</span><b>Cuidado atento</b><small>Cada pessoa é única.</small></div><div><span>02</span><b>Ambiente sereno</b><small>Conforto em cada detalhe.</small></div><div><span>03</span><b>Qualidade</b><small>Rigor, higiene e dedicação.</small></div></div></section>
      <section className="services section" id="servicos"><div className="services-head"><div><div className="section-kicker">02 — AS NOSSAS EXPERIÊNCIAS</div><h2>Escolha cuidar<br/><em>de si.</em></h2></div><p className="muted">Descubra uma selecção de experiências de beleza e bem-estar. A nossa equipa ajuda a encontrar o cuidado mais adequado para si.</p></div><div className="service-list service-grid">{serviceOptions.length ? serviceOptions.map((service,index)=>{const Icon=[Flower2,Sparkles,Heart][index%3];return <article className="service service-card" key={service.id}><div className="service-card-top"><span className="service-number">{String(index+1).padStart(2,'0')}</span><span className="service-icon" aria-hidden="true"><Icon size={22}/></span></div><div className="service-main"><span className="service-tag">DK SPA · TRATAMENTO</span><h3>{service.name}</h3><p>{service.description || 'Uma experiência de cuidado e bem-estar, preparada pela nossa equipa.'}</p></div><div className="service-card-meta"><span>{service.duration_minutes} min</span><span>{service.price_amount != null ? new Intl.NumberFormat('pt-AO').format(service.price_amount)+' Kz' : 'Preço sob consulta'}</span></div><button className="service-book-link" onClick={()=>{setForm(current=>({...current,service:service.id}));setOpen(true)}}>Reservar este cuidado <ArrowUpRight size={16}/></button></article>}) : services.map(service=><article className="service service-card" key={service.n}><div className="service-card-top"><span className="service-number">{service.n}</span><span className="service-icon" aria-hidden="true"><service.icon size={22}/></span></div><div className="service-main"><span className="service-tag">{service.tag}</span><h3>{service.title}</h3><p>{service.desc}</p></div><div className="service-card-meta"><span>{service.time}</span><span>Detalhes sob consulta</span></div><button className="service-book-link" onClick={()=>{setForm(current=>({...current,service:''}));setOpen(true)}}>Consultar disponibilidade <ArrowUpRight size={16}/></button></article>)}</div><p className="disclaimer">Os serviços e valores apresentados dependem do catálogo activo e da confirmação da equipa DK Spa.</p></div><div className="service-time">{s.time}<small>DURAÇÃO INDICATIVA</small></div><button className="round-arrow" aria-label={'Solicitar marcação: '+s.title} onClick={()=>{setForm(current=>({...current,service:''}));setOpen(true)}}><ArrowUpRight/></button></article>)}</div><p className="disclaimer">Os serviços, durações e disponibilidade serão confirmados pela equipa no momento da marcação.</p></section>
      <section className="gallery section" id="galeria"><div className="section-kicker">03 — GALERIA</div><div className="gallery-heading"><h2>Um ambiente que<br/><em>convida a ficar.</em></h2><p className="muted">Cada detalhe foi pensado para criar uma pausa tranquila no ritmo dos seus dias.</p></div><div className="gallery-grid"><figure><img src="https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=85" alt="Ambiente de spa com luz natural e água"/><figcaption>Um espaço de tranquilidade</figcaption></figure><figure><img src="https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85" alt="Experiência de massagem e cuidado corporal"/><figcaption>Rituais de bem-estar</figcaption></figure><figure><img src="https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=1000&q=85" alt="Detalhes de um ambiente de spa acolhedor"/><figcaption>Detalhes que acolhem</figcaption></figure></div></section>
      <section className="experience" id="experiencia"><div className="experience-image"><img src="https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=85" alt="Ritual de massagem num espaço de bem-estar"/></div><div className="experience-copy"><div className="section-kicker">03 — A EXPERIÊNCIA</div><h2>Desacelere.<br/><em>Estamos aqui.</em></h2><p>Reserve um momento para si. Do primeiro contacto à sua visita, queremos que se sinta recebido, respeitado e cuidado.</p><button className="btn-light" onClick={()=>setOpen(true)}>Encontrar o meu momento <ArrowUpRight size={17}/></button><span className="experience-foot">DK SPA · BELEZA, BEM-ESTAR E TRANQUILIDADE</span></div></section>
      <section className="contact section" id="contactos"><div><div className="section-kicker">04 — FALE CONNOSCO</div><h2>Estamos à sua<br/><em>espera.</em></h2><p className="muted">Tem dúvidas ou pretende marcar uma visita? Entre em contacto com a nossa equipa.</p><button className="btn-primary" onClick={()=>setOpen(true)}>Solicitar marcação <ArrowUpRight size={17}/></button></div><div className="contact-details"><div><MapPin/><span><b>DK SPA · Luanda</b><small>A morada exacta e os detalhes da visita serão partilhados pela equipa ao confirmar a sua marcação.</small></span></div><div><Clock3/><span><b>Atendimento com marcação</b><small>Os horários disponíveis são apresentados no formulário, mediante a configuração activa do spa.</small></span></div></div></section>
    </main>
    <footer><a className="brand footer-brand" href="#inicio"><span className="brand-mark" aria-hidden="true">DK</span><span><b>DK SPA</b><small>BEAUTY · WELLNESS · CARE</small></span></a><span>Um tempo só seu.</span><span>© {new Date().getFullYear()} DK Spa. Todos os direitos reservados.</span></footer>
    {open&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)closeBooking()}}><div className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title" aria-describedby="booking-description"><button ref={closeButtonRef} className="modal-close" aria-label="Fechar janela de marcação" onClick={closeBooking}><X/></button>{sent?<div className="success" role="status"><div className="success-icon"><Check/></div><h2 id="booking-title">Pedido preparado.</h2><p id="booking-description">Recebemos o seu pedido de marcação. A equipa DK Spa irá analisar a disponibilidade e entrar em contacto para confirmar.</p><button className="btn-primary" onClick={closeBooking}>Fechar</button></div>:<><div className="section-kicker">O SEU MOMENTO COMEÇA AQUI</div><h2 id="booking-title">Solicitar uma<br/><em>marcação.</em></h2><p id="booking-description" className="muted">Deixe os seus dados. A disponibilidade será confirmada pela equipa.</p><form onSubmit={submit}><label>Serviço pretendido<select name="service" value={form.service} onChange={update} required disabled={servicesLoading}><option value="">{servicesLoading?'A carregar serviços…':'Seleccione um serviço'}</option>{serviceOptions.map(service=><option key={service.id} value={service.id}>{service.name} · {service.duration_minutes} min{service.price_amount != null ? ' · '+new Intl.NumberFormat('pt-AO').format(service.price_amount)+' Kz' : ''}</option>)}</select></label><div className="form-row"><label>Data preferida<input type="date" name="date" min={getToday()} value={form.date} onChange={update} required/></label><label>Hora disponível<select name="time" value={form.time} onChange={update} required disabled={slotsLoading || !form.service || !form.date}><option value="">{slotsLoading ? "A consultar horários…" : !form.service || !form.date ? "Escolha primeiro o serviço e a data" : availableSlots.length ? "Seleccione uma hora" : "Sem horários disponíveis"}</option>{availableSlots.map(slot => <option key={slot} value={slot}>{slot}</option>)}</select></label></div><label>Nome completo<input name="name" autoComplete="name" value={form.name} onChange={update} placeholder="O seu nome" required/></label><label>Telefone / WhatsApp<input type="tel" name="phone" autoComplete="tel" inputMode="tel" minLength={6} value={form.phone} onChange={update} placeholder="+244 ..." required/></label><label>Observações gerais (opcional)<textarea name="notes" value={form.notes} onChange={update} rows={2} maxLength={120} placeholder="Partilhe apenas uma preferência breve; não inclua dados de saúde ou informações sensíveis."/></label><small className="privacy-note">Máximo de 120 caracteres. Não inclua diagnósticos, histórico clínico ou outros dados sensíveis.</small><label className="booking-consent"><input type="checkbox" name="privacyConsent" required/><span>Autorizo o DK Spa a utilizar os meus dados de contacto exclusivamente para responder a este pedido de marcação. Sei que o pedido só fica confirmado após contacto da equipa.</span></label>{submitError&&<p className="form-error" role="alert">{submitError}</p>}<button className="btn-primary form-submit" type="submit" disabled={submitting}>{submitting?"A enviar pedido…":"Enviar pedido de marcação"} <ArrowUpRight size={17}/></button><small className="privacy-note">Os seus dados serão utilizados para tratar deste pedido. O envio não significa confirmação automática da marcação.</small></form></>}</div></div>}
  </>;
}

export default App;
