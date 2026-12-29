import 'dotenv/config';
import app from './app.js';
import { ensureSeeded } from './db/seed.js';

const PORT = Number(process.env.PORT || 5000);

await ensureSeeded();

app.listen(PORT, () => {
  console.log(`Vendora Backend API listening on http://localhost:${PORT}`);
});
