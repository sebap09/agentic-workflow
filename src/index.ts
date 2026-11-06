import express, { type Request, type Response } from 'express';

const app = express();
const PORT = 3000;

app.get('/', (req: Request, res: Response) => {
  res.send('Serwer Express + TypeScript działa!');
});

app.listen(PORT, () => {
  console.log(`Serwer ruszył na porcie http://localhost:${PORT}`);
});
