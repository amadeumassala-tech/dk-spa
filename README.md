# DK Spa

Website institucional e plataforma de marcações e gestão do DK Spa.

## Stack
- React + TypeScript + Vite
- CSS responsivo, mobile-first
- Supabase para catálogo, marcações, horários e autenticação administrativa
- Preparado para publicação em Cloudflare Workers Static Assets

## Desenvolvimento
```bash
npm install
npm run dev
npm run build
```

## Estado actual
A interface institucional e o fluxo de pedidos de marcação estão ligados ao Supabase. Os pedidos são registados como pendentes; a confirmação continua a ser manual pela equipa. O painel administrativo permite gerir marcações, calendário, horários, clientes e catálogo de serviços.

## Dados a confirmar
Morada, telefone/WhatsApp, horários, redes sociais, catálogo oficial, preços, durações e fotografias próprias do DK Spa.


## Supabase local configuration

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the DK Spa Supabase project settings. Never commit `.env.local`, a secret key, or a service-role key.

The sample service catalogue and opening hours are fictional development data. Replace them with DK Spa's approved services, prices, durations and hours before public launch.

## Painel administrativo
O painel inclui indicadores, directório de clientes, gestão de marcações, calendário por dia/semana/mês, horários de funcionamento e catálogo de serviços (criar, editar, activar/desactivar, preço e duração). Os serviços desactivados permanecem associados ao histórico de marcações. O primeiro acesso administrativo é atribuído pelo trigger de autenticação apenas ao endereço autorizado `Intensotravel@gmail.com`.

O catálogo e os horários actuais são dados fictícios de desenvolvimento. Substitua-os pelos dados oficiais do DK Spa antes da entrada em produção. A integração de pagamentos e notificações ainda não está concluída.
