require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const mysql = require('mysql2/promise');  // Usando versão com promises
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Configuração da conexão MySQL (leia do .env)
const dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
};

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/api/cep/:cep', async (req, res) => {
  const cep = req.params.cep;

  try {
    // Primeiro tenta buscar no banco
    const connection = await mysql.createConnection(dbConfig);

    const [rows] = await connection.execute('SELECT * FROM cep WHERE cep = ?', [cep]);

    if (rows.length > 0) {
      // Se achou no banco, retorna
      await connection.end();
      return res.json(rows[0]);
    }

    // Se não achou, busca na API externa
    const response = await axios.get(`https://viacep.com.br/ws/${cep}/json/`);

    if (response.data.erro) {
      await connection.end();
      return res.status(404).json({ erro: 'CEP não encontrado' });
    }

    const { cep: cepResp, logradouro, bairro, localidade: cidade, uf: estado } = response.data;

    // Salva no banco
    await connection.execute(
      'INSERT INTO cep (cep, logradouro, bairro, cidade, estado) VALUES (?, ?, ?, ?, ?)',
      [cepResp.replace('-', ''), logradouro, bairro, cidade, estado]
    );

    await connection.end();

    // Retorna os dados para o front
    res.json(response.data);

  } catch (error) {
    console.error(error);
    res.status(500).json({ erro: 'Erro ao buscar o CEP' });
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
