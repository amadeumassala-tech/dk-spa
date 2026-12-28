# DK Spa

Website institucional e futura plataforma de marcações do DK Spa.

## Stack
- React + TypeScript + Vite
- CSS responsivo, mobile-first
- Preparado para integração futura com Supabase e Cloudflare Workers Static Assets

## Desenvolvimento
```bash
npm install
npm run dev
npm run build
```

## Estado actual
A interface inicial e o formulário demonstrativo estão implementados. O formulário ainda não grava nem envia pedidos. Antes de receber marcações reais, é necessário configurar Supabase, autenticação, regras de acesso, gestão administrativa e notificações.

## Dados a confirmar
Morada, telefone/WhatsApp, horários, redes sociais, catálogo oficial, preços, durações e fotografias próprias do DK Spa.


## Supabase local configuration

Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the DK Spa Supabase project settings. Never commit `.env.local`, a secret key, or a service-role key.

The sample service catalogue and opening hours are fictional development data. Replace them with DK Spa's approved services, prices, durations and hours before public launch.
