import express from 'express';
import path from 'node:path';

const app = express();
const port = Number(process.env.PORT || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '16kb' }));
app.use(express.static(path.resolve('dist')));
app.get(/.*/, (request, response) => {
  response.sendFile(path.resolve('dist/index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Freductive is running on http://0.0.0.0:${port}`);
});
