import 'dotenv/config';
import express from 'express';
import { MongoClient } from 'mongodb';

const app = express();
let conexion;

async function conectar() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Falta MONGODB_URI');
  }
  if (!conexion) {
    const cliente = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000
    });
    conexion = cliente.connect().catch(error => {
      conexion = undefined;
      throw error;
    });
  }
  return conexion;
}

// API de solo lectura
app.get('/api/productos', async (req, res) => {
  try {
    const cliente = await conectar();
    const productos = await cliente.db('comercial_db')
      .collection('productos').find({}).toArray();
    res.json(productos);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ error: 'No fue posible consultar los productos.' });
  }
});

app.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Productos</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 30px; color: #222; }
    .tabla { overflow-x: auto; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ccc; padding: 10px; text-align: left; }
    th { background: #eee; }
  </style>
</head>
<body>
  <h1>Listado de productos</h1>
  <p id="estado">Cargando productos...</p>
  <div class="tabla">
    <table>
      <thead>
        <tr><th>_id</th><th>Nombre</th><th>Categoría</th><th>Precio (COP)</th><th>Stock</th><th>Proveedor</th></tr>
      </thead>
      <tbody id="productos"></tbody>
    </table>
  </div>
  <script>
    async function cargarProductos() {
      const estado = document.getElementById('estado');
      try {
        const respuesta = await fetch('/api/productos');
        if (!respuesta.ok) throw new Error('Error de consulta');
        const productos = await respuesta.json();
        const tabla = document.getElementById('productos');
        for (const producto of productos) {
          const fila = document.createElement('tr');
          for (const campo of ['_id', 'nombre', 'categoria', 'precio', 'stock', 'proveedor']) {
            const celda = document.createElement('td');
            celda.textContent = producto[campo] ?? '';
            fila.appendChild(celda);
          }
          tabla.appendChild(fila);
        }
        estado.textContent = 'Total de productos: ' + productos.length;
      } catch (error) {
        estado.textContent = 'No se pudieron cargar los productos.';
      }
    }
    cargarProductos();
  </script>
</body>
</html>`);
});

if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 3000, () => console.log('Servidor iniciado'));
}

export default app;
