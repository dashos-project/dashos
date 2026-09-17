import express from 'express';
const app = express();
const port = 3000;

// Rota principal (GET)
app.get('/', (req, res) => {
  res.send('Olá, mundo! Servidor rodando com Express.');
});

// Inicia o servidor
app.listen(port, () => {
  console.log(`Servidor rodando na porta ${port} (http://localhost:${port})`);
});
