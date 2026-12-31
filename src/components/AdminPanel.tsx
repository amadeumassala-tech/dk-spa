import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X, CircleUserRound, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import '../admin.css';

type BusinessHour = { weekday: number; opens_at: string | null; closes_at: string | null; is_closed: boolean; };
type SpaService = { id: string; name: string; description: string | null; duration_minutes: number; price_amount: number | null; currency: string; is_active: boolean; display_order: number; };
const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

type Booking = {
  id: string;
  reference: string;
  customer_name: string;
  customer_phone: string;
  starts_at: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';
  notes: string | null;
  spa_services: { name: string } | null;
};


type Payment = {
  id: string;
  booking_id: string;
  amount: number;
  method: 'cash' | 'bank_transfer' | 'multicaixa' | 'other';
  status: 'received' | 'refunded' | 'void';
  received_at: string;
  reference: string | null;
  notes: string | null;
  spa_bookings: { reference: string; customer_name: string } | null;
};
const paymentMethods = { cash: 'Numerário', bank_transfer: 'Transferência', multicaixa: 'Multicaixa', other: 'Outro' };
const money = (value: number) => new Intl.NumberFormat('pt-AO', { maximumFractionDigits: 2 }).format(value) + ' Kz';

const luandaDateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Luanda', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
};

const getLuandaToday = () => luandaDateKey(new Date());

export default function AdminPanel() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('Intensotravel@gmail.com');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [services, setServices] = useState<SpaService[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentDraft, setPaymentDraft] = useState({ booking_id: '', amount: '', method: 'cash' as Payment['method'], reference: '', notes: '' });
  const [serviceDraft, setServiceDraft] = useState({ name: '', description: '', duration_minutes: '60', price_amount: '' });
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('week');
  const [calendarDate, setCalendarDate] = useState(getLuandaToday);

  const verifyAdminAccess = async (userId: string, emailAddress: string) => {
    const { data, error } = await supabase
      .from('spa_admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      await supabase.auth.signOut();
      setUser(null);
      setMessage('Esta conta não tem permissões de administrador para aceder ao painel.');
      return false;
    }

    setMessage('');
    setUser(emailAddress);
    return true;
  };

  useEffect(() => {
    if (!open) return;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data.session?.user) {
        setUser(null);
        return;
      }
      void verifyAdminAccess(data.session.user.id, data.session.user.email ?? 'Administrador');
    });
  }, [open]);

  const loadServices = async () => {
    const { data, error } = await supabase.from('spa_services').select('id,name,description,duration_minutes,price_amount,currency,is_active,display_order').order('display_order').order('name');
    if (error) setMessage('Não foi possível carregar o catálogo de serviços.');
    else setServices((data ?? []) as SpaService[]);
  };

  const saveService = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = serviceDraft.name.trim();
    const duration = Number(serviceDraft.duration_minutes);
    const price = serviceDraft.price_amount.trim() === '' ? null : Number(serviceDraft.price_amount);
    if (name.length < 2 || !Number.isInteger(duration) || duration < 15 || duration > 480 || (price !== null && (!Number.isFinite(price) || price < 0))) {
      setMessage('Verifique o nome, a duração (15–480 minutos) e o preço do serviço.');
      return;
    }
    setBusy(true);
    setMessage('');
    const payload = { name, description: serviceDraft.description.trim() || null, duration_minutes: duration, price_amount: price, currency: 'AOA', updated_at: new Date().toISOString() };
    const result = editingServiceId
      ? await supabase.from('spa_services').update(payload).eq('id', editingServiceId)
      : await supabase.from('spa_services').insert({ ...payload, is_active: true, display_order: services.length + 1 });
    if (result.error) setMessage('Não foi possível guardar o serviço. Confirme o acesso de administrador.');
    else {
      setMessage(editingServiceId ? 'Serviço actualizado.' : 'Serviço adicionado ao catálogo.');
      setServiceDraft({ name: '', description: '', duration_minutes: '60', price_amount: '' });
      setEditingServiceId(null);
      await loadServices();
    }
    setBusy(false);
  };

  const editService = (service: SpaService) => {
    setEditingServiceId(service.id);
    setServiceDraft({ name: service.name, description: service.description ?? '', duration_minutes: String(service.duration_minutes), price_amount: service.price_amount === null ? '' : String(service.price_amount) });
  };

  const toggleService = async (service: SpaService) => {
    setBusy(true);
    const { error } = await supabase.from('spa_services').update({ is_active: !service.is_active, updated_at: new Date().toISOString() }).eq('id', service.id);
    if (error) setMessage('Não foi possível alterar o estado do serviço.');
    else { setMessage(service.is_active ? 'Serviço desactivado. Continua no histórico das marcações.' : 'Serviço activado e disponível para novas marcações.'); await loadServices(); }
    setBusy(false);
  };

  const loadHours = async () => {
    const { data, error } = await supabase.from('spa_business_hours').select('weekday,opens_at,closes_at,is_closed').order('weekday');
    if (error) setMessage('Não foi possível carregar os horários de funcionamento.');
    else setHours((data ?? []) as BusinessHour[]);
  };

  const saveHour = async (hour: BusinessHour) => {
    if (!hour.is_closed && (!hour.opens_at || !hour.closes_at || hour.opens_at >= hour.closes_at)) {
      setMessage('Indique um horário válido: a abertura deve ser anterior ao fecho.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('spa_business_hours').update({ opens_at: hour.is_closed ? null : hour.opens_at, closes_at: hour.is_closed ? null : hour.closes_at, is_closed: hour.is_closed }).eq('weekday', hour.weekday);
    if (error) setMessage('Não foi possível guardar o horário.');
    else setMessage('Horário actualizado.');
    setBusy(false);
  };

  const loadBookings = async () => {
    setBusy(true);
    const { data, error } = await supabase.from('spa_bookings')
      .select('id, reference, customer_name, customer_phone, starts_at, status, notes, spa_services(name)')
      .order('starts_at', { ascending: true });
    if (error) setMessage('Não foi possível carregar as marcações. Confirme se esta conta tem permissões de administrador.');
    else setBookings((data ?? []) as unknown as Booking[]);
    setBusy(false);
  };


  const loadPayments = async () => {
    const { data, error } = await supabase.from('spa_payments')
      .select('id,booking_id,amount,method,status,received_at,reference,notes,spa_bookings(reference,customer_name)')
      .order('received_at', { ascending: false });
    if (error) setMessage('Não foi possível carregar os registos financeiros.');
    else setPayments((data ?? []) as unknown as Payment[]);
  };

  const savePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(paymentDraft.amount);
    if (!paymentDraft.booking_id || !Number.isFinite(amount) || amount <= 0) {
      setMessage('Seleccione uma marcação e indique um valor válido.');
      return;
    }
    setBusy(true);
    setMessage('');
    const { error } = await supabase.from('spa_payments').insert({
      booking_id: paymentDraft.booking_id,
      amount,
      method: paymentDraft.method,
      reference: paymentDraft.reference.trim() || null,
      notes: paymentDraft.notes.trim() || null
    });
    if (error) setMessage('Não foi possível registar o pagamento. Confirme as permissões e os dados.');
    else {
      setMessage('Pagamento registado com sucesso.');
      setPaymentDraft({ booking_id: '', amount: '', method: 'cash', reference: '', notes: '' });
      await loadPayments();
    }
    setBusy(false);
  };

  const updatePaymentStatus = async (id: string, status: Payment['status']) => {
    setBusy(true);
    const { error } = await supabase.from('spa_payments').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) setMessage('Não foi possível actualizar o estado do pagamento.');
    else await loadPayments();
    setBusy(false);
  };

  useEffect(() => { if (user) { void loadBookings(); void loadHours(); void loadServices(); void loadPayments(); } }, [user]);


  useEffect(() => {
    if (!open || !user) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('admin-mode');
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove('admin-mode');
    };
  }, [open, user]);

  const calendarBookings = bookings.filter(item => {
    const bookingDay = luandaDateKey(new Date(item.starts_at));
    if (calendarView === 'day') return bookingDay === calendarDate;
    if (calendarView === 'month') return bookingDay.slice(0, 7) === calendarDate.slice(0, 7);

    const selectedDate = new Date(`${calendarDate}T00:00:00.000Z`);
    const weekStart = new Date(selectedDate);
    weekStart.setUTCDate(selectedDate.getUTCDate() - ((selectedDate.getUTCDay() + 6) % 7));
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekStart.getUTCDate() + 7);
    const weekStartKey = weekStart.toISOString().slice(0, 10);
    const weekEndKey = weekEnd.toISOString().slice(0, 10);
    return bookingDay >= weekStartKey && bookingDay < weekEndKey;
  });

  const dashboardStats = {
    total: bookings.length,
    pending: bookings.filter(item => item.status === 'pending').length,
    confirmed: bookings.filter(item => item.status === 'confirmed').length,
    completed: bookings.filter(item => item.status === 'completed').length
  };
  const customers = Object.values(bookings.reduce<Record<string, { name: string; phone: string; visits: number; latest: string }>>((result, item) => {
    const key = item.customer_phone.replace(/\s+/g, '').toLowerCase();
    const current = result[key];
    if (!current) result[key] = { name: item.customer_name, phone: item.customer_phone, visits: 1, latest: item.starts_at };
    else {
      current.visits += 1;
      if (new Date(item.starts_at) > new Date(current.latest)) {
        current.latest = item.starts_at;
        current.name = item.customer_name;
      }
    }
    return result;
  }, {})).sort((a, b) => new Date(b.latest).getTime() - new Date(a.latest).getTime());

  const authenticate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    if (email.trim().toLowerCase() !== 'intensotravel@gmail.com') {
      setMessage('Este endereço não está autorizado para administração.');
      setBusy(false);
      return;
    }
    const result = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
    if (result.error) setMessage(result.error.message);
    else if (mode === 'register' && !result.data.session) setMessage('Conta criada. Confirme o endereço através do e-mail enviado e depois entre no painel.');
    else if (result.data.user) await verifyAdminAccess(result.data.user.id, result.data.user.email ?? email.trim());
    setBusy(false);
  };

  const updateStatus = async (id: string, status: Booking['status']) => {
    setBusy(true);
    const { error } = await supabase.from('spa_bookings').update({ status }).eq('id', id);
    if (error) setMessage('Não foi possível actualizar a marcação. Verifique as permissões.');
    else await loadBookings();
    setBusy(false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setBookings([]);
    setPayments([]);
    setPassword('');
  };

  return <>
    {!open && <button className="admin-access-trigger" onClick={() => setOpen(true)} aria-label="Abrir área administrativa" title="Área administrativa" aria-haspopup="dialog"><CircleUserRound size={22}/></button>}
    {open && !user && createPortal(<div className="admin-portal admin-login-portal" role="main" aria-label="Acesso administrativo DK SPA">
      <div className="admin-portal-topline"><span>DK SPA · GESTÃO</span><span>Área reservada</span></div>
      <section className="admin-panel admin-login-panel" aria-labelledby="admin-title">
        <button className="admin-close" onClick={() => setOpen(false)} aria-label="Voltar ao site"><X/></button>
        <div className="section-kicker">DK SPA · ACESSO RESTRITO</div>
        <h2 id="admin-title">Gestão de <em>marcações.</em></h2>
        <form className="admin-auth-form" onSubmit={authenticate}>
          <p className="muted">Acesso reservado ao administrador autorizado.</p>
          <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" required/></label>
          <label>Palavra-passe<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required/></label>
          <button className="btn-primary" disabled={busy}>{busy ? 'A processar…' : mode === 'login' ? 'Entrar' : 'Criar acesso'}</button>
          <button type="button" className="admin-mode" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Primeiro acesso? Criar conta' : 'Já tem conta? Entrar'}</button>
        </form>
        {message && <p className="admin-message" role="status">{message}</p>}
      </section>
    </div>, document.body)}
    {open && user && createPortal(<div className="admin-portal" role="main" aria-label="Painel administrativo DK SPA">
      <div className="admin-portal-topline"><span>DK SPA · GESTÃO</span><span>Ambiente administrativo seguro</span></div>
      <div className="admin-toolbar"><div><div className="admin-eyebrow">DK SPA · PAINEL DE OPERAÇÕES</div><h2 className="admin-welcome-title">Bom dia. Aqui está o seu espaço.</h2><p className="admin-welcome-copy">Acompanhe as marcações, a agenda e a actividade do seu spa.</p></div><div className="admin-toolbar-actions"><span>{user}</span><button onClick={loadBookings} aria-label="Actualizar lista"><RefreshCw size={16}/></button><button onClick={() => setOpen(false)} title="Voltar ao site"><X size={16}/> Voltar ao site</button><button onClick={signOut}><LogOut size={16}/> Sair</button></div></div><div className="admin-app-shell"><aside className="admin-sidebar"><a className="admin-brand" href="#admin-overview"><strong>DK SPA</strong><small>GESTÃO & BEM-ESTAR</small></a><span className="admin-nav-heading">GESTÃO PRINCIPAL</span><a className="admin-nav-link is-current" href="#admin-overview">Visão geral</a><a className="admin-nav-link" href="#admin-bookings">Marcações</a><a className="admin-nav-link" href="#admin-calendar">Calendário</a><a className="admin-nav-link" href="#admin-customers">Clientes</a><a className="admin-nav-link" href="#admin-services">Serviços</a><a className="admin-nav-link" href="#admin-finance">Gestão financeira</a><a className="admin-nav-link" href="#admin-hours">Definições</a><div className="admin-sidebar-profile"><span className="admin-avatar">DK</span><span><b>Administrador</b><small>Acesso de gestão</small></span></div></aside><main className="admin-app-main">
          {busy && <p className="muted">A actualizar…</p>}
          <section id="admin-overview" className="admin-dashboard" aria-label="Resumo de actividade">
            <div className="admin-stat"><span>Pedidos registados</span><strong>{dashboardStats.total}</strong><small>Total de marcações</small></div>
            <div className="admin-stat"><span>Pendentes</span><strong>{dashboardStats.pending}</strong><small>Aguardam análise</small></div>
            <div className="admin-stat"><span>Confirmadas</span><strong>{dashboardStats.confirmed}</strong><small>Visitas agendadas</small></div>
            <div className="admin-stat"><span>Concluídas</span><strong>{dashboardStats.completed}</strong><small>Atendimentos finalizados</small></div>
          </section>
          <div className="admin-overview-grid"><section className="admin-overview-card"><h3 className="admin-subtitle">Próximas marcações</h3><div className="admin-upcoming-list">{bookings.filter(item => !['rejected','cancelled'].includes(item.status)).sort((a,b) => new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime()).slice(0,5).map(item => <article className="admin-upcoming-row" key={item.id}><span className="admin-upcoming-time">{new Date(item.starts_at).toLocaleTimeString('pt-AO',{timeZone:'Africa/Luanda',hour:'2-digit',minute:'2-digit'})}</span><span className="admin-upcoming-person"><b>{item.customer_name}</b><small>{item.spa_services?.name ?? 'Serviço'}</small></span><span className={'admin-status-pill '+item.status}>{item.status === 'pending' ? 'Pendente' : item.status === 'confirmed' ? 'Confirmada' : item.status === 'completed' ? 'Concluída' : item.status}</span></article>)}{bookings.length===0 && <p className="muted">As próximas marcações aparecerão aqui.</p>}</div></section><section className="admin-overview-card"><h3 className="admin-subtitle">Agenda de hoje</h3><p className="admin-agenda-date">{new Date().toLocaleDateString('pt-AO',{timeZone:'Africa/Luanda',weekday:'long',day:'numeric',month:'long'})} · WAT</p><div className="admin-agenda-list">{bookings.filter(item => new Date(item.starts_at).toLocaleDateString('en-CA',{timeZone:'Africa/Luanda'}) === new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Luanda'}) && !['rejected','cancelled'].includes(item.status)).sort((a,b)=>new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime()).map(item=><article className="admin-agenda-row" key={item.id}><b>{new Date(item.starts_at).toLocaleTimeString('pt-AO',{timeZone:'Africa/Luanda',hour:'2-digit',minute:'2-digit'})}</b><span>{item.customer_name}<small>{item.spa_services?.name ?? 'Serviço'}</small></span></article>)}{bookings.filter(item => new Date(item.starts_at).toLocaleDateString('en-CA',{timeZone:'Africa/Luanda'}) === new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Luanda'}) && !['rejected','cancelled'].includes(item.status)).length===0 && <p className="muted">Sem marcações para hoje.</p>}</div></section></div>
          <h3 id="admin-customers" className="admin-subtitle">Clientes</h3>
          {customers.length === 0 ? <p className="muted">A lista de clientes aparecerá aqui quando forem recebidos pedidos de marcação.</p> : <div className="admin-customers">{customers.map(customer => <article className="admin-customer" key={customer.phone}><div><b>{customer.name}</b><small>{customer.phone}</small></div><span>{customer.visits} {customer.visits === 1 ? 'pedido' : 'pedidos'}</span><small>Último pedido: {new Date(customer.latest).toLocaleDateString('pt-AO')}</small></article>)}</div>}

          <h3 id="admin-finance" className="admin-subtitle">Financeiro · pagamentos</h3>
          <p className="muted">Registe apenas valores efectivamente recebidos. Pagamentos parciais podem ser lançados em vários registos; estornos e anulações ficam identificados no histórico.</p>
          <section className="admin-dashboard admin-finance-summary" aria-label="Resumo financeiro">
            <div className="admin-stat"><span>Total recebido</span><strong>{money(payments.filter(item => item.status === 'received').reduce((sum, item) => sum + Number(item.amount), 0))}</strong><small>Registos recebidos</small></div>
            <div className="admin-stat"><span>Estornado</span><strong>{money(payments.filter(item => item.status === 'refunded').reduce((sum, item) => sum + Number(item.amount), 0))}</strong><small>Valores devolvidos</small></div>
            <div className="admin-stat"><span>Receita líquida</span><strong>{money(payments.reduce((sum, item) => sum + (item.status === 'received' ? Number(item.amount) : item.status === 'refunded' ? -Number(item.amount) : 0), 0))}</strong><small>Recebido menos estornos</small></div>
          </section>
          <form className="admin-payment-form" onSubmit={savePayment}>
            <label>Marcação associada
              <select value={paymentDraft.booking_id} onChange={e => setPaymentDraft(current => ({ ...current, booking_id: e.target.value }))} required>
                <option value="">Seleccione uma marcação</option>
                {bookings.map(item => <option key={item.id} value={item.id}>{item.reference} · {item.customer_name}</option>)}
              </select>
            </label>
            <div className="admin-payment-fields">
              <label>Valor recebido (Kz)<input type="number" min="1" step="0.01" value={paymentDraft.amount} onChange={e => setPaymentDraft(current => ({ ...current, amount: e.target.value }))} required/></label>
              <label>Meio de pagamento<select value={paymentDraft.method} onChange={e => setPaymentDraft(current => ({ ...current, method: e.target.value as Payment['method'] }))}><option value="cash">Numerário</option><option value="bank_transfer">Transferência</option><option value="multicaixa">Multicaixa</option><option value="other">Outro</option></select></label>
            </div>
            <label>Referência da operação (opcional)<input value={paymentDraft.reference} onChange={e => setPaymentDraft(current => ({ ...current, reference: e.target.value }))} maxLength={160} placeholder="N.º de transferência ou comprovativo"/></label>
            <label>Observações (opcional)<textarea value={paymentDraft.notes} onChange={e => setPaymentDraft(current => ({ ...current, notes: e.target.value }))} maxLength={1000} rows={2}/></label>
            <button className="btn-primary" type="submit" disabled={busy || bookings.length === 0}>{busy ? 'A guardar…' : 'Registar pagamento'}</button>
            {bookings.length === 0 && <small className="muted">É necessário existir uma marcação para associar o pagamento.</small>}
          </form>
          <div className="admin-payments-list">
            {payments.length === 0 ? <p className="muted">Ainda não existem pagamentos registados. Os indicadores permanecem a zero até serem lançadas operações reais.</p> : payments.map(payment => <article className="admin-payment-row" key={payment.id}>
              <div><b>{payment.spa_bookings?.customer_name ?? 'Cliente'} · {money(Number(payment.amount))}</b><small>{payment.spa_bookings?.reference ?? 'Marcação'} · {paymentMethods[payment.method]} · {new Date(payment.received_at).toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' })}</small>{payment.reference && <small>Referência: {payment.reference}</small>}{payment.notes && <p>{payment.notes}</p>}</div>
              <div className="admin-payment-actions"><span className={'payment-state ' + payment.status}>{payment.status === 'received' ? 'Recebido' : payment.status === 'refunded' ? 'Estornado' : 'Anulado'}</span><select aria-label={'Estado do pagamento ' + payment.id} value={payment.status} onChange={e => void updatePaymentStatus(payment.id, e.target.value as Payment['status'])} disabled={busy}><option value="received">Recebido</option><option value="refunded">Estornado</option><option value="void">Anulado</option></select></div>
            </article>)}
          </div>

          <h3 id="admin-services" className="admin-subtitle">Catálogo de serviços</h3>
          <p className="muted">Adicione e actualize os tratamentos, preços e duração. Desactivar um serviço impede novas marcações sem apagar o histórico existente.</p>
          <form className="admin-service-form" onSubmit={saveService}>
            <label>Nome do serviço<input value={serviceDraft.name} onChange={e => setServiceDraft(current => ({ ...current, name: e.target.value }))} minLength={2} maxLength={120} required placeholder="Ex.: Massagem relaxante"/></label>
            <label>Descrição<textarea value={serviceDraft.description} onChange={e => setServiceDraft(current => ({ ...current, description: e.target.value }))} maxLength={1000} rows={2} placeholder="Descreva brevemente a experiência"/></label>
            <div className="admin-service-fields">
              <label>Duração (minutos)<input type="number" min="15" max="480" step="5" value={serviceDraft.duration_minutes} onChange={e => setServiceDraft(current => ({ ...current, duration_minutes: e.target.value }))} required/></label>
              <label>Preço (Kz)<input type="number" min="0" step="1" value={serviceDraft.price_amount} onChange={e => setServiceDraft(current => ({ ...current, price_amount: e.target.value }))} placeholder="Opcional"/></label>
            </div>
            <div className="admin-service-actions"><button className="btn-primary" type="submit" disabled={busy}>{busy ? 'A guardar…' : editingServiceId ? 'Guardar alterações' : 'Adicionar serviço'}</button>{editingServiceId && <button type="button" className="admin-mode" onClick={() => { setEditingServiceId(null); setServiceDraft({ name: '', description: '', duration_minutes: '60', price_amount: '' }); }}>Cancelar edição</button>}</div>
          </form>
          <div className="admin-services-list">{services.map(service => <article className="admin-service-row" key={service.id}>
            <div className="admin-service-info"><div><b>{service.name}</b><span className={service.is_active ? 'service-state active' : 'service-state'}>{service.is_active ? 'Activo' : 'Inactivo'}</span></div><small>{service.duration_minutes} min · {service.price_amount === null ? 'Preço por definir' : new Intl.NumberFormat('pt-AO').format(service.price_amount) + ' Kz'}</small>{service.description && <p>{service.description}</p>}</div>
            <div className="admin-service-row-actions"><button type="button" onClick={() => editService(service)} disabled={busy}>Editar</button><button type="button" onClick={() => void toggleService(service)} disabled={busy}>{service.is_active ? 'Desactivar' : 'Activar'}</button></div>
          </article>)}</div>
          <h3 id="admin-hours" className="admin-subtitle">Horário de funcionamento</h3><div className="admin-hours">{hours.map(hour => <div className="admin-hour" key={hour.weekday}><b>{weekdays[hour.weekday]}</b><label><input type="checkbox" checked={hour.is_closed} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, is_closed: e.target.checked } : row))}/> Encerrado</label><input aria-label={'Abertura ' + weekdays[hour.weekday]} type="time" disabled={hour.is_closed} value={hour.opens_at?.slice(0,5) ?? ''} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, opens_at: e.target.value } : row))}/><input aria-label={'Fecho ' + weekdays[hour.weekday]} type="time" disabled={hour.is_closed} value={hour.closes_at?.slice(0,5) ?? ''} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, closes_at: e.target.value } : row))}/><button disabled={busy} onClick={() => void saveHour(hour)}>Guardar</button></div>)}</div><h3 id="admin-calendar" className="admin-subtitle">Calendário de marcações</h3><div className="calendar-toolbar"><div className="calendar-views"><button type="button" className={calendarView === 'day' ? 'is-active' : ''} onClick={() => setCalendarView('day')}>Dia</button><button type="button" className={calendarView === 'week' ? 'is-active' : ''} onClick={() => setCalendarView('week')}>Semana</button><button type="button" className={calendarView === 'month' ? 'is-active' : ''} onClick={() => setCalendarView('month')}>Mês</button></div><label>Data de referência<input type="date" value={calendarDate} onChange={e => setCalendarDate(e.target.value)}/></label></div>{!busy && calendarBookings.length === 0 && <p className="muted">Não existem marcações neste período.</p>}<div className="admin-bookings">{calendarBookings.map(item => <article className="admin-booking" key={item.id}>
            <div><b>{item.customer_name}</b><small>{item.reference} · {item.spa_services?.name ?? 'Serviço'}</small><small>{new Date(item.starts_at).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Luanda' })} · {item.customer_phone}</small>{item.notes && <p>{item.notes}</p>}</div>
            <select aria-label={'Estado da marcação ' + item.reference} value={item.status} onChange={e => void updateStatus(item.id, e.target.value as Booking['status'])}>
              <option value="pending">Pendente</option><option value="confirmed">Confirmada</option><option value="rejected">Rejeitada</option><option value="cancelled">Cancelada</option><option value="completed">Concluída</option>
            </select>
          </article>)}</div>
          </main></div>
      {message && <p className="admin-message admin-portal-message" role="status">{message}</p>}
    </div>, document.body)}
  </>;
}
