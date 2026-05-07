require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

const MP_ACCESS_TOKEN = process.env.MP_ACCESS_TOKEN || 'APP_USR-4008053311056368-050717-259e5d6b0e509ef965042fff16c882e3-76119104';

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'BetRank Backend' });
});

app.post('/pagar', async (req, res) => {
  const { token, email, installments, cpf } = req.body;

  if (!token || !email) {
    return res.status(400).json({ status: 'error', message: 'Dados incompletos.' });
  }

  try {
    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `betrank-${email}-${Date.now()}`
      },
      body: JSON.stringify({
        transaction_amount: 5.00,
        token: token,
        description: 'Acesso BetRank Brasil — Vitalício',
        installments: installments || 1,
        payer: {
          email: email,
          identification: {
            type: 'CPF',
            number: cpf ? cpf.replace(/\D/g, '') : '00000000000'
          }
        }
      })
    });

    const data = await response.json();
    console.log('Resposta MP:', JSON.stringify(data));

    if (data.status === 'approved') {
      return res.json({ status: 'approved', message: 'Pagamento aprovado!', paymentId: data.id });
    } else if (data.status === 'in_process' || data.status === 'pending') {
      return res.json({ status: 'pending', message: 'Pagamento em análise.', paymentId: data.id });
    } else {
      const motivo = data.status_detail || data.message || 'recusado';
      return res.json({ status: 'rejected', message: `Pagamento recusado: ${motivo}` });
    }

  } catch (err) {
    console.error('Erro:', err);
    return res.status(500).json({ status: 'error', message: 'Erro interno: ' + err.message });
  }
});

app.post('/webhook', async (req, res) => {
  console.log('Webhook recebido:', req.body);
  res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`BetRank Backend rodando na porta ${PORT}`);
});
