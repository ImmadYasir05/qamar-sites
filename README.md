# Sahra Command

Sahra Command is a demonstration business operating system for **Sahra & Soul**, prepared by SteepSites for a client discovery meeting with the founder, Ameena Pirzada. It shows how all four divisions could run from one application:

- **Sahra & Soul**: retreats, international travel, wellness and community events
- **Sahra & Strength**: personal training, coaching and Fajr Move Club
- **Soul Strikers FC**: football and community membership (offerings unconfirmed)
- **Sahra Academy**: educational experiences and digital resources (offerings unconfirmed)

> Everything in this demonstration is fictional: people, applications, payments, budgets and messages. Nothing is sent, charged or published. The live sahraandsoul.com site is not connected.

## What is real

Only public facts, checked on sahraandsoul.com on 29 December 2026, are shown as verified (marked **Public details verified** in the app):

| Fact | Source |
| --- | --- |
| Uplift Our Ummah: Bangladesh Retreat, Cox's Bazar, 20 March – 3 April 2027, visa fee about $160 per person | /retreats |
| Umrah 2027: Back to the Beginning, 15–25 January 2027, five nights each in Makkah and Madinah, listed as sold out | /retreats |
| Past retreats: Imaan in Bloom (April 2026), Rooted & Rising (July 2026), A Day at the Farm (September and October 2026), Autumn in the Appalachians (October 2026). Month only; days are placeholders | /retreats |
| Fajr Move Club: about 6:30–7:30 am after Fajr; Sundays Madina Islamic Center, Tuesdays Muslim American Society, Wednesdays McLean Islamic Center, Saturdays Dar Al-Hijrah (December 2026 schedule) | /fajrmoveclub |
| Pass prices as listed: $20 daily (1 class), $60 weekly (up to 4 classes), $100 unlimited monthly | /fajrmoveclub |
| Sahra & Strength 1:1 coaching with Ameena, NASM Certified Personal Trainer; weekly check-ins; community access; applications via Jotform | /personaltraining |

Retreat prices, deposits, capacities and deadlines are **not published**, so the values in the demo are marked as demo values.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 55 checks on the data and business rules
npm run build    # static build in dist/
```

## Documents

- [Guided demonstration](DEMO-GUIDE.md)
- [Architecture](ARCHITECTURE.md)
- [API contracts for the public website](API.md)
- [What is simulated](SIMULATED.md)
- [Security and production requirements](SECURITY.md)
- [Deployment](DEPLOYMENT.md)
