const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuración de APIs
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const NEWSAPI_KEY = process.env.NEWSAPI_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const NEWSAPI_URL = 'https://newsapi.org/v2/everything';

// Ruta del archivo JSON para almacenar innovaciones
const DB_FILE = path.join(__dirname, 'innovations.json');

// Cargar datos del archivo JSON
let innovationsDB = [];

function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      innovationsDB = JSON.parse(data);
      console.log(`✅ Base de datos cargada: ${innovationsDB.length} innovaciones`);
    } else {
      innovationsDB = [];
      saveDatabase();
      console.log('📝 Nueva base de datos creada');
    }
  } catch (error) {
    console.error('❌ Error cargando base de datos:', error.message);
    innovationsDB = [];
  }
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(innovationsDB, null, 2), 'utf-8');
  } catch (error) {
    console.error('❌ Error guardando base de datos:', error.message);
  }
}

// Cargar al iniciar
loadDatabase();

/**
 * Función para obtener noticias de NewsAPI
 */
async function fetchNewsFromNewsAPI() {
  console.log('📰 Obteniendo noticias de NewsAPI...');
  
  try {
    const response = await axios.get(NEWSAPI_URL, {
      params: {
        q: 'artificial intelligence AI neural networks deep learning machine learning GPT Claude Gemini',
        sortBy: 'publishedAt',
        language: 'en',
        apiKey: NEWSAPI_KEY,
        pageSize: 20
      }
    });

    const articles = response.data.articles || [];
    console.log(`✅ Se obtuvieron ${articles.length} artículos de noticias`);
    
    return articles;
  } catch (error) {
    console.error('❌ Error obteniendo noticias:', error.message);
    return [];
  }
}

/**
 * Función para extraer innovaciones usando DeepSeek
 * Procesa artículo por artículo con URL incluida
 */
async function extractInnovationsFromArticles(articles) {
  const allInnovations = [];

  for (const article of articles) {
    const prompt = `
Analiza el siguiente artículo de noticias sobre IA y extrae SOLO los próximos inventos/desarrollos en IA que:
1. AÚN NO han sido lanzados o están en desarrollo
2. Son desarrollos verificables
3. Son de empresas reales conocidas

IMPORTANTE: Este artículo está en esta URL: ${article.url}

Título: ${article.title}
Fuente: ${article.source.name}
Descripción: ${article.description || ''}
Contenido: ${article.content || ''}

Para cada invento encontrado, devuelve SOLO JSON válido (sin markdown):
{
  "innovations": [
    {
      "name": "nombre exacto del invento",
      "company": "empresa creadora",
      "category": "language|vision|robotics|audio|multimodal|agent",
      "description": "descripción concisa",
      "launchDate": "fecha o trimestre estimado",
      "status": "en desarrollo|fase avanzada|pruebas beta"
    }
  ]
}

Si no encuentras innovaciones, devuelve:
{"innovations": []}

Responde SOLO con JSON, sin explicaciones.
`;

    try {
      const response = await axios.post(
        DEEPSEEK_API_URL,
        {
          model: 'deepseek-chat',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const content = response.data.choices[0].message.content;
      
      // Limpiar respuesta
      const cleanedContent = content
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      
      const parsed = JSON.parse(cleanedContent);
      const innovations = parsed.innovations || [];

      // Agregar URL y fuente a cada innovación
      innovations.forEach(innovation => {
        allInnovations.push({
          ...innovation,
          sourceUrl: article.url,
          sourceName: article.source.name,
          sourceTitle: article.title
        });
      });

      console.log(`  ✓ ${innovations.length} innovaciones encontradas en: ${article.source.name}`);
    } catch (error) {
      console.error(`  ✗ Error procesando artículo:`, error.message);
    }
  }

  return allInnovations;
}

/**
 * Actualizar base de datos de innovaciones desde noticias reales
 */
async function updateInnovations() {
  try {
    console.log('🔄 Iniciando búsqueda de innovaciones...');
    
    // Obtener artículos
    const articles = await fetchNewsFromNewsAPI();
    
    if (articles.length === 0) {
      console.log('⚠️ No se pudieron obtener noticias');
      return [];
    }

    // Extraer innovaciones de cada artículo
    const newInnovations = await extractInnovationsFromArticles(articles);
    
    if (newInnovations.length > 0) {
      // Eliminar duplicados y agregar a la DB
      innovationsDB = deduplicateInnovations([
        ...innovationsDB,
        ...newInnovations.map(i => ({
          ...i,
          id: Date.now() + Math.random(),
          addedAt: new Date().toISOString()
        }))
      ]);
      
      saveDatabase();
      console.log(`✅ Se encontraron ${newInnovations.length} nuevas innovaciones`);
      return newInnovations;
    } else {
      console.log('ℹ️ No se encontraron nuevas innovaciones en esta búsqueda');
      return [];
    }
  } catch (error) {
    console.error('❌ Error actualizando innovaciones:', error);
    return [];
  }
}

/**
 * Eliminar duplicados
 */
function deduplicateInnovations(innovations) {
  const seen = new Set();
  return innovations.filter(innovation => {
    const key = `${innovation.name}-${innovation.company}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Ejecutar búsqueda automática cada 6 horas
setInterval(updateInnovations, 6 * 60 * 60 * 1000);

// Ejecutar búsqueda inicial al iniciar
setTimeout(updateInnovations, 2000);

/**
 * RUTAS API
 */

// GET /api/innovations - Obtener todas las innovaciones
app.get('/api/innovations', (req, res) => {
  const { category, search, sort = 'date' } = req.query;
  
  let filtered = [...innovationsDB];

  // Filtrar por categoría
  if (category && category !== 'all' && category !== '') {
    filtered = filtered.filter(i => i.category === category);
  }

  // Filtrar por búsqueda
  if (search) {
    const term = search.toLowerCase();
    filtered = filtered.filter(i =>
      i.name.toLowerCase().includes(term) ||
      i.company.toLowerCase().includes(term) ||
      i.description.toLowerCase().includes(term)
    );
  }

  // Ordenar
  if (sort === 'date') {
    filtered.sort((a, b) => new Date(b.addedAt || b.addedDate) - new Date(a.addedAt || a.addedDate));
  } else if (sort === 'company') {
    filtered.sort((a, b) => a.company.localeCompare(b.company));
  }

  res.json(filtered);
});

// GET /api/innovations/:id - Obtener una innovación específica
app.get('/api/innovations/:id', (req, res) => {
  const innovation = innovationsDB.find(i => i.id == req.params.id);
  
  if (!innovation) {
    return res.status(404).json({ error: 'Innovación no encontrada' });
  }
  
  res.json(innovation);
});

// POST /api/innovations - Agregar innovación manualmente
app.post('/api/innovations', (req, res) => {
  const { name, company, category, description, status } = req.body;

  if (!name || !company || !category) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }

  const newInnovation = {
    id: Date.now() + Math.random(),
    name,
    company,
    category,
    description: description || '',
    launchDate: 'TBD',
    sourceName: 'Manual',
    sourceUrl: '',
    sourceTitle: 'Agregado manualmente',
    status: status || 'en desarrollo',
    addedAt: new Date().toISOString()
  };

  innovationsDB.push(newInnovation);
  saveDatabase();
  res.status(201).json(newInnovation);
});

// PUT /api/innovations/:id - Actualizar innovación
app.put('/api/innovations/:id', (req, res) => {
  const index = innovationsDB.findIndex(i => i.id == req.params.id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Innovación no encontrada' });
  }

  innovationsDB[index] = {
    ...innovationsDB[index],
    ...req.body,
    id: innovationsDB[index].id
  };

  saveDatabase();
  res.json(innovationsDB[index]);
});

// DELETE /api/innovations/:id - Eliminar innovación
app.delete('/api/innovations/:id', (req, res) => {
  const index = innovationsDB.findIndex(i => i.id == req.params.id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Innovación no encontrada' });
  }

  const deleted = innovationsDB.splice(index, 1);
  saveDatabase();
  res.json({ success: true, deleted: deleted[0] });
});

// POST /api/sync - Buscar nuevas innovaciones manualmente
app.post('/api/sync', async (req, res) => {
  const newInnovations = await updateInnovations();
  res.json({ newCount: newInnovations.length, innovations: newInnovations });
});

// GET /api/stats - Estadísticas
app.get('/api/stats', (req, res) => {
  const stats = {
    totalInnovations: innovationsDB.length,
    byCategory: {},
    byCompany: {},
    byStatus: {}
  };

  innovationsDB.forEach(i => {
    stats.byCategory[i.category] = (stats.byCategory[i.category] || 0) + 1;
    stats.byCompany[i.company] = (stats.byCompany[i.company] || 0) + 1;
    stats.byStatus[i.status] = (stats.byStatus[i.status] || 0) + 1;
  });

  res.json(stats);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    innovationsCount: innovationsDB.length,
    timestamp: new Date().toISOString()
  });
});

// Manejo de errores
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🚀 AI Innovation Journal Backend v2 (NewsAPI + DeepSeek)`);
  console.log(`   Servidor corriendo en http://localhost:${PORT}`);
  console.log(`   GET  /api/innovations      - Obtener todas`);
  console.log(`   POST /api/innovations      - Agregar manual`);
  console.log(`   POST /api/sync             - Buscar nuevas`);
  console.log(`   GET  /api/stats            - Estadísticas`);
  console.log(`   GET  /health               - Health check`);
  console.log(`\n   📰 Búsquedas automáticas cada 6 horas`);
  console.log(`   🔑 NewsAPI: ${NEWSAPI_KEY ? '✅ Configurado' : '❌ NO configurado'}`);
  console.log(`   🤖 DeepSeek: ${DEEPSEEK_API_KEY ? '✅ Configurado' : '❌ NO configurado'}`);
  console.log(`\n`);
});

module.exports = app;
