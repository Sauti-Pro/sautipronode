# Sauti Pro for Node.js

Send SMS, WhatsApp and one-time codes from Node.js 18 or newer. No dependencies.

```bash
npm install sautipro
```

Get an API key from **Developers > API keys** in your Sauti Pro portal.

```js
const SautiPro = require('sautipro');
const sp = new SautiPro(process.env.SAUTIPRO_API_KEY);

await sp.sms('254712345678', 'Your order has shipped', { sender_id: 'ACMEFOODS' });
await sp.whatsapp('SP_WP_7K2M', '254712345678', 'Hello from Acme Foods');
await sp.notify('254712345678', 'Your appointment is at 10am'); // WhatsApp, else SMS
```

## One-time codes

```js
const { otp_id } = await sp.otp.send('254712345678', { channel: 'auto' });
// later, when the user types the code
if (await sp.otp.check(otp_id, req.body.code)) {
  // verified
}
```

## Send later, or price it first

```js
await sp.sms('254712345678', 'Happy holidays!', { send_at: '2026-12-24T09:00:00+03:00' });
await sp.sms('254712345678', 'Test', { dry_run: true }); // price and checks, nothing sent
await sp.scheduled.list();
await sp.scheduled.cancel('SCH01J...');
```

## Errors

```js
try {
  await sp.sms(to, text);
} catch (e) {
  // e.code: insufficient_balance, warmup_limit, ...; e.httpStatus; e.retryAfter (seconds)
}
```

## Everything else

Any endpoint in the API reference works through `sp.get()` and `sp.post()`.

If your provider gave you their own address, pass it: `new SautiPro(key, { baseUrl: 'https://their-domain' })`.

Full reference: https://www.sautipro.co.ke/developers
