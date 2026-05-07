// ============================================================
// BETRANK BRASIL — BACKEND DE PAGAMENTO
// Node.js + Express + Mercado Pago SDK
// ============================================================
// INSTALAÇÃO:
//   npm install express mercadopago cors dotenv
//
// EXECUÇÃO LOCAL:
//   node server.js
//
// PRODUÇÃO (Vercel/Railway/Render):
//   Suba este arquivo como API e configure as variáveis de ambiente
// ============================================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { MercadoPagoConfig, Payment } = require('mercadopago');

const app = express();
app.use(express.json());
app.use(cors()); // Em produção, restrinja para o domínio do seu site

// ============================================================
// CONFIGURAÇÃO DO MERCADO PAGO
// Em produção: use variável de ambiente MP_ACCESS_TOKEN
// ============================================================
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || 'APP_USR-4008053311056368-050717-259e5d6b0e509ef965042fff16c882e3-76119104',
  options: { timeout: 5000, idempotencyKey: undefined }
});

const payment = new Payment(client);

// ============================================================
// ROTA DE PAGAMENTO
// ============================================================
app.post('/pagar', async (req, res) => {
  const { token, email, installments, paymentMethodId } = req.body;

  if (!token || !email) {
    return res.status(400).json({ status: 'error', message: 'Dados incompletos.' });
  }

  try {
    const result = await payment.create({
      body: {
        transaction_amount: 5.00,          // R$ 5,00
        token,                              // Token gerado pelo SDK no frontend
        description: 'Acesso BetRank Brasil — Vitalício',
        installments: installments || 1,
        payment_method_id: paymentMethodId || 'visa',
        payer: {
          email,
          identification: {
            type: 'CPF',
            number: req.body.cpf || '00000000000'
          }
        }
      },
      requestOptions: {
        idempotencyKey: `betrank-${email}-${Date.now()}`
      }
    });

    console.log(`Pagamento ${result.status} para ${email} — ID: ${result.id}`);

    if (result.status === 'approved') {
      // ✅ PAGAMENTO APROVADO
      // Aqui você pode:
      // 1. Salvar no banco de dados (Firebase, Supabase, MongoDB, etc.)
      // 2. Enviar e-mail de confirmação
      // 3. Gerar um token JWT de acesso
      return res.json({
        status: 'approved',
        message: 'Pagamento aprovado com sucesso!',
        paymentId: result.id
      });

    } else if (result.status === 'pending' || result.status === 'in_process') {
      return res.json({
        status: 'pending',
        message: 'Pagamento em análise. Você será notificado.',
        paymentId: result.id
      });

    } else {
      // Status: rejected, cancelled, etc.
      const motivo = result.status_detail || 'pagamento recusado';
      return res.json({
        status: 'rejected',
        message: `Pagamento recusado (${motivo}). Tente outro cartão.`,
        paymentId: result.id
      });
    }

  } catch (err) {
    console.error('Erro Mercado Pago:', err);
    return res.status(500).json({
      status: 'error',
      message: 'Erro ao processar. Tente novamente em instantes.'
    });
  }
});

// ============================================================
// WEBHOOK DO MERCADO PAGO (opcional mas recomendado)
// Configure em: mercadopago.com/developers > Webhooks
// URL: https://seusite.com/webhook
// ============================================================
app.post('/webhook', async (req, res) => {
  const { type, data } = req.body;

  if (type === 'payment') {
    const paymentId = data.id;
    try {
      const info = await payment.get({ id: paymentId });
      console.log(`Webhook: pagamento ${info.status} — ID ${paymentId}`);
      // Aqui você libera o acesso no banco de dados
    } catch (e) {
      console.error('Erro no webhook:', e);
    }
  }

  res.sendStatus(200);
});

// ============================================================
// ROTA DE HEALTH CHECK
// ============================================================
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'BetRank Backend', version: '1.0' });
});

// ============================================================
// INICIA O SERVIDOR
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ BetRank Backend rodando na porta ${PORT}`);
  console.log(`   POST http://localhost:${PORT}/pagar`);
});
