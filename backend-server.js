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
        q: 'artificial intelligence AI neural networks deep learning machine learning',
        sortBy: 'publishedAt',
        language: 'en',
        apiKey: NEWSAPI_KEY,
        pageSize: 20
      }
    });

    const articles = response.data.articles || [];
    console.log(`✅ Se obtuvieron ${articles.length} artículos de noticias`);
    
    // Combinar contenido de los artículos CON URLs
    const newsContent = articles
      .map(article => `
        Título: ${article.title}
        Fuente: ${article.source.name}
        URL: ${article.url}
        Descripción: ${article.description || ''}
        Contenido: ${article.content || ''}
      `)
      .join('\n---\n');

    // Devolver tanto el contenido como los artículos para mapear URLs
    return { newsContent, articles };
  } catch (error) {
    console.error('❌ Error obteniendo noticias:', error.message);
    return null;
  }
}

/**
 * Función para extraer innovaciones usando DeepSeek
 */
async function extractInnovationsFromText(newsContent) {
  const prompt = `
Analiza el siguiente contenido de noticias sobre IA y extrae SOLO los próximos inventos/desarrollos en IA que:
1. AÚN NO han sido lanzados o están en desarrollo
2. Son desarrollos verificables (mencionados en noticias reales)
3. Son de empresas reales conocidas

Para cada invento encontrado, devuelve SOLO JSON válido (sin markdown) con esta estructura:
{
  "innovations": [
    {
      "name": "nombre del invento",
      "company": "empresa creadora",
      "category": "language|vision|robotics|audio|multimodal|agent",
      "description": "descripción concisa (una sola línea)",
      "launchDate": "fecha o trimestre estimado (ej: 2026-Q2)",
      "source": "nombre del medio que lo reportó",
      "sourceTitle": "título del artículo original",
      "status": "en desarrollo|fase avanzada|pruebas beta"
    }
  ]
}

Si no encuentras innovaciones verificables, devuelve:
{"innovations": []}

Contenido de noticias:
${newsContent}

Devuelve SOLO el JSON, sin explicaciones adicionales.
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
        max_tokens: 2000
      },
      {
        headers: {
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const content = response.data.choices[0].message.content;
    
    // Limpiar respuesta si tiene markdown
    const cleanedContent = content
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    
    const parsed = JSON.parse(cleanedContent);
    return parsed.innovations || [];
  } catch (error) {
    console.error('❌ Error extrayendo innovaciones con DeepSeek:', error.message);
    return [];
  }
}

/**
 * Mapear URLs de artículos a las innovaciones extraídas
 */
function mapArticleURLs(innovations, articles) {
  return innovations.map(innovation => {
    // Buscar el artículo que mencione el título o la empresa
    const matchingArticle = articles.find(article => 
      (article.title && article.title.toLowerCase().includes(innovation.company.toLowerCase())) ||
      (article.title && article.title.toLowerCase().includes(innovation.name.toLowerCase()))
    );

    return {
      ...innovation,
      sourceUrl: matchingArticle?.url || '',
      sourceTitle: matchingArticle?.title || innovation.source
    };
  });
}

/**
 * Actualizar base de datos de innovaciones desde noticias reales
 */
async function updateInnovations() {
  try {
    console.log('🔄 Iniciando búsqueda de innovaciones...');
    
    // Obtener noticias reales
    const newsData = await fetchNewsFromNewsAPI();
    
    if (!newsData || !newsData.newsContent) {
      console.log('⚠️ No se pudieron obtener noticias');
      return [];
    }

    // Extraer innovaciones con DeepSeek
    const newInnovations = await extractInnovationsFromText(newsData.newsContent);
    
    if (newInnovations.length > 0) {
      // Mapear URLs de los artículos
      const innovationsWithURLs = mapArticleURLs(newInnovations, newsData.articles);
      
      // Combinar con existentes y eliminar duplicados
      innovationsDB = deduplicateInnovations([
        ...innovationsDB,
        ...innovationsWithURLs.map(i => ({
          ...i,
          id: Date.now() + Math.random(),
          addedAt: new Date().toISOString()
        }))
      ]);
      
      saveDatabase();
      console.log(`✅ Se encontraron ${newInnovations.length} nuevas innovaciones`);
      return innovationsWithURLs;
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

// Ejecutar búsqueda inicial al iniciar (con delay para que cargue la DB primero)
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
    source: 'Manual',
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
  console.log(`\n🚀 AI Innovation Journal Backend (con NewsAPI)`);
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
