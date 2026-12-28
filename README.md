# DK Spa

Website institucional e futura plataforma de marcações do DK Spa.

## Stack
- React + TypeScript + Vite
- CSS responsivo, mobile-first
- Supabase (PostgreSQL + Auth + Row Level Security) — integração preparada
- Cloudflare — publicação planeada para a fase final

## Desenvolvimento
```bash
npm install
npm run dev
npm run build
```

## Estado actual
A interface institucional e o formulário demonstrativo estão implementados. A base de dados ainda não está ligada à aplicação. O esquema inicial encontra-se em `supabase/migrations/202612280001_booking_foundation.sql`.

## Modelo inicial de marcações
- Serviços activos consultáveis publicamente; gestão reservada a administradores.
- Pedidos públicos criados com estado inicial `pending`.
- Estados: `pending`, `confirmed`, `rejected`, `cancelled`, `completed`.
- Os administradores autenticados podem consultar e gerir marcações.
- Uma restrição PostgreSQL impede sobreposição de pedidos pendentes/confirmados. A regra inicial assume uma única capacidade de atendimento simultânea; deve ser adaptada se o DK Spa tiver várias salas/profissionais em paralelo.
- O acesso administrativo é atribuído explicitamente em `spa_admins`; nunca se deve colocar a chave `service_role` no frontend.

## Activação necessária
1. Criar/confirmar o projecto Supabase do DK Spa.
2. Aplicar a migração SQL no SQL Editor.
3. Criar o utilizador administrador em Supabase Auth e inserir o respectivo UUID em `public.spa_admins` (instrução comentada no fim da migração).
4. Configurar apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no ambiente de desenvolvimento/hosting.
5. Ligar o formulário e o painel administrativo à base de dados; testar concorrência, permissões e notificações antes de publicar.

## Dados oficiais ainda necessários
Morada, telefone/WhatsApp, horários, redes sociais, catálogo oficial, preços, durações e fotografias próprias do DK Spa.
