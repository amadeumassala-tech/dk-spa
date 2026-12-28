import { useEffect, useState, type FormEvent } from 'react';
import { X, LockKeyhole, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabase';
import '../admin.css';

type BusinessHour = { weekday: number; opens_at: string | null; closes_at: string | null; is_closed: boolean; };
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

export default function AdminPanel() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('Intensotravel@gmail.com');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('week');
  const [calendarDate, setCalendarDate] = useState(() => { const now = new Date(); const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000); return local.toISOString().slice(0, 10); });

  useEffect(() => {
    if (!open) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user.email ?? null));
  }, [open]);

  const loadHours = async () => {
    const { data, error } = await supabase.from('spa_business_hours').select('weekday,opens_at,closes_at,is_closed').order('weekday');
    if (error) setMessage('Não foi possível carregar os horários de funcionamento.');
    else setHours((data ?? []) as BusinessHour[]);
  };

  const saveHour = async (hour: BusinessHour) => {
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

  useEffect(() => { if (user) { void loadBookings(); void loadHours(); } }, [user]);

  const calendarBookings = bookings.filter(item => {
    const bookingDate = new Date(item.starts_at);
    const selectedDate = new Date(calendarDate + 'T00:00:00');
    if (calendarView === 'day') return bookingDate.toDateString() === selectedDate.toDateString();
    if (calendarView === 'month') return bookingDate.getFullYear() === selectedDate.getFullYear() && bookingDate.getMonth() === selectedDate.getMonth();
    const weekStart = new Date(selectedDate);
    weekStart.setDate(selectedDate.getDate() - ((selectedDate.getDay() + 6) % 7));
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    return bookingDate >= weekStart && bookingDate < weekEnd;
  });

  const dashboardStats = {
    total: bookings.length,
    pending: bookings.filter(item => item.status === 'pending').length,
    confirmed: bookings.filter(item => item.status === 'confirmed').length,
    completed: bookings.filter(item => item.status === 'completed').length
  };
  const customers = Object.values(bookings.reduce<Record<string, { name: string; phone: string; visits: number; latest: string }>>((result, item) => {
    const key = item.customer_phone.replace(/\\s+/g, '').toLowerCase();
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
    else setUser(result.data.user?.email ?? email.trim());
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
    setPassword('');
  };

  return <>
    <button className="admin-access-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog"><LockKeyhole size={15}/> Área administrativa</button>
    {open && <div className="admin-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <section className="admin-panel" role="dialog" aria-modal="true" aria-labelledby="admin-title">
        <button className="admin-close" onClick={() => setOpen(false)} aria-label="Fechar"><X/></button>
        <div className="section-kicker">DK SPA · ACESSO RESTRITO</div>
        <h2 id="admin-title">Gestão de <em>marcações.</em></h2>
        {!user ? <form className="admin-auth-form" onSubmit={authenticate}>
          <p className="muted">Acesso reservado ao administrador autorizado.</p>
          <label>E-mail<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" required/></label>
          <label>Palavra-passe<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={8} required/></label>
          <button className="btn-primary" disabled={busy}>{busy ? 'A processar…' : mode === 'login' ? 'Entrar' : 'Criar acesso'}</button>
          <button type="button" className="admin-mode" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Primeiro acesso? Criar conta' : 'Já tem conta? Entrar'}</button>
        </form> : <>
          <div className="admin-toolbar"><span>{user}</span><button onClick={loadBookings} aria-label="Actualizar lista"><RefreshCw size={16}/></button><button onClick={signOut}><LogOut size={16}/> Sair</button></div>
          {busy && <p className="muted">A actualizar…</p>}
          <section className="admin-dashboard" aria-label="Resumo de actividade">
            <div className="admin-stat"><span>Pedidos registados</span><strong>{dashboardStats.total}</strong><small>Total de marcações</small></div>
            <div className="admin-stat"><span>Pendentes</span><strong>{dashboardStats.pending}</strong><small>Aguardam análise</small></div>
            <div className="admin-stat"><span>Confirmadas</span><strong>{dashboardStats.confirmed}</strong><small>Visitas agendadas</small></div>
            <div className="admin-stat"><span>Concluídas</span><strong>{dashboardStats.completed}</strong><small>Atendimentos finalizados</small></div>
          </section>
          <h3 className="admin-subtitle">Clientes</h3>
          {customers.length === 0 ? <p className="muted">A lista de clientes aparecerá aqui quando forem recebidos pedidos de marcação.</p> : <div className="admin-customers">{customers.map(customer => <article className="admin-customer" key={customer.phone}><div><b>{customer.name}</b><small>{customer.phone}</small></div><span>{customer.visits} {customer.visits === 1 ? 'pedido' : 'pedidos'}</span><small>Último pedido: {new Date(customer.latest).toLocaleDateString('pt-AO')}</small></article>)}</div>}
          <h3 className="admin-subtitle">Horário de funcionamento</h3><div className="admin-hours">{hours.map(hour => <div className="admin-hour" key={hour.weekday}><b>{weekdays[hour.weekday]}</b><label><input type="checkbox" checked={hour.is_closed} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, is_closed: e.target.checked } : row))}/> Encerrado</label><input aria-label={'Abertura ' + weekdays[hour.weekday]} type="time" disabled={hour.is_closed} value={hour.opens_at?.slice(0,5) ?? ''} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, opens_at: e.target.value } : row))}/><input aria-label={'Fecho ' + weekdays[hour.weekday]} type="time" disabled={hour.is_closed} value={hour.closes_at?.slice(0,5) ?? ''} onChange={e => setHours(current => current.map(row => row.weekday === hour.weekday ? { ...row, closes_at: e.target.value } : row))}/><button disabled={busy} onClick={() => void saveHour(hour)}>Guardar</button></div>)}</div><h3 className="admin-subtitle">Calendário de marcações</h3><div className="calendar-toolbar"><div className="calendar-views"><button type="button" className={calendarView === 'day' ? 'is-active' : ''} onClick={() => setCalendarView('day')}>Dia</button><button type="button" className={calendarView === 'week' ? 'is-active' : ''} onClick={() => setCalendarView('week')}>Semana</button><button type="button" className={calendarView === 'month' ? 'is-active' : ''} onClick={() => setCalendarView('month')}>Mês</button></div><label>Data de referência<input type="date" value={calendarDate} onChange={e => setCalendarDate(e.target.value)}/></label></div>{!busy && calendarBookings.length === 0 && <p className="muted">Não existem marcações neste período.</p>}<div className="admin-bookings">{calendarBookings.map(item => <article className="admin-booking" key={item.id}>
            <div><b>{item.customer_name}</b><small>{item.reference} · {item.spa_services?.name ?? 'Serviço'}</small><small>{new Date(item.starts_at).toLocaleString('pt-PT', { dateStyle: 'medium', timeStyle: 'short' })} · {item.customer_phone}</small>{item.notes && <p>{item.notes}</p>}</div>
            <select aria-label={'Estado da marcação ' + item.reference} value={item.status} onChange={e => void updateStatus(item.id, e.target.value as Booking['status'])}>
              <option value="pending">Pendente</option><option value="confirmed">Confirmada</option><option value="rejected">Rejeitada</option><option value="cancelled">Cancelada</option><option value="completed">Concluída</option>
            </select>
          </article>)}</div>
        </>}
        {message && <p className="admin-message" role="status">{message}</p>}
      </section>
    </div>}
  </>;
}
