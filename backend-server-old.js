const express = require('express');
const cors = require('cors');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Configuración de DeepSeek API
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';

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

// URLs de fuentes confiables para scraping
const NEWS_SOURCES = [
  'https://techcrunch.com/tag/artificial-intelligence/',
  'https://www.theverge.com/ai-artificial-intelligence',
  'https://www.cnbc.com/technology/artificial-intelligence/',
  'https://www.wired.com/tag/artificial-intelligence/',
  'https://arstechnica.com/gadgets/ai/',
];

// Categorías de IA
const CATEGORIES = {
  'GPT': 'language',
  'Claude': 'language',
  'Gemini': 'multimodal',
  'vision': 'vision',
  'robot': 'robotics',
  'audio': 'audio',
  'voice': 'audio',
  'agent': 'agent',
  'multimodal': 'multimodal',
};

/**
 * Función para extraer innovaciones usando DeepSeek
 * Parse el contenido de noticias y extrae info estructurada
 */
async function extractInnovationsFromText(newsContent) {
  const prompt = `
Analiza el siguiente contenido de noticias sobre IA y extrae SOLO los próximos inventos/desarrollos en IA que:
1. AÚN NO han sido lanzados
2. Tienen una fecha estimada de lanzamiento
3. Son desarrollos verificables (no hipotéticos)
4. Son de empresas reales conocidas

Para cada invento encontrado, devuelve SOLO JSON válido (sin markdown) con esta estructura:
{
  "innovations": [
    {
      "name": "nombre del invento",
      "company": "empresa creadora",
      "category": "language|vision|robotics|audio|multimodal|agent",
      "description": "descripción concisa (una sola línea)",
      "launchDate": "fecha o trimestre (ej: 2026-Q2)",
      "source": "URL de la fuente",
      "status": "en desarrollo|fase avanzada|pruebas beta|entrenamiento|beta cerrada"
    }
  ]
}

Contenido:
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
    console.error('Error extrayendo innovaciones con DeepSeek:', error.message);
    return [];
  }
}

/**
 * Simular búsqueda de noticias (en producción usar NewsAPI o scraping real)
 */
async function fetchAINews() {
  console.log('🔍 Buscando noticias de IA...');
  
  // En producción, aquí harías requests reales a las fuentes
  // Por ahora, retornamos datos de ejemplo
  const mockNewsContent = `
    OpenAI anuncia que GPT-5 estará listo para 2026 Q2 con capacidades mejoradas de razonamiento.
    Google DeepMind trabaja en Gemini 3.0, que tendrá mejor comprensión de video.
    Tesla Optimus Gen 3 robot llegará en 2026 Q4 con aprendizaje en tiempo real.
    xAI desarrolla Grok 3.0 con búsqueda en tiempo real para 2026 Q2.
    Anthropic está perfeccionando Claude 5 para lanzamiento en 2026 Q3.
    Boston Dynamics presenta su próxima generación de robots humanoides para finales de 2026.
  `;

  return await extractInnovationsFromText(mockNewsContent);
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

/**
 * Actualizar base de datos de innovaciones
 */
async function updateInnovations() {
  try {
    const newInnovations = await fetchAINews();
    
    if (newInnovations.length > 0) {
      // Combinar con existentes y eliminar duplicados
      innovationsDB = deduplicateInnovations([
        ...innovationsDB,
        ...newInnovations
      ]);
      
      console.log(`✅ Actualizadas ${newInnovations.length} innovaciones`);
      return newInnovations;
    } else {
      console.log('ℹ️ No se encontraron nuevas innovaciones');
      return [];
    }
  } catch (error) {
    console.error('❌ Error actualizando innovaciones:', error);
    return [];
  }
}

// Ejecutar búsqueda automática cada 6 horas
setInterval(updateInnovations, 6 * 60 * 60 * 1000);

// Ejecutar búsqueda inicial al iniciar
updateInnovations();

/**
 * RUTAS API
 */

// GET /api/innovations - Obtener todas las innovaciones
app.get('/api/innovations', (req, res) => {
  const { category, search, sort = 'date' } = req.query;
  
  let filtered = [...innovationsDB];

  // Filtrar por categoría
  if (category && category !== 'all') {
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
    filtered.sort((a, b) => new Date(a.launchDate) - new Date(b.launchDate));
  } else if (sort === 'company') {
    filtered.sort((a, b) => a.company.localeCompare(b.company));
  }

  res.json({
    total: filtered.length,
    innovations: filtered
  });
});

// GET /api/innovations/:id - Obtener una innovación específica
app.get('/api/innovations/:id', (req, res) => {
  const innovation = innovationsDB.find(i => i.name === req.params.id);
  
  if (!innovation) {
    return res.status(404).json({ error: 'Innovación no encontrada' });
  }
  
  res.json(innovation);
});

// POST /api/innovations - Agregar innovación manualmente (admin)
app.post('/api/innovations', (req, res) => {
  const { name, company, category, description, launchDate, source, status } = req.body;

  if (!name || !company || !category) {
    return res.status(400).json({ error: 'Faltan campos requeridos' });
  }

  const newInnovation = {
    id: Date.now(),
    name,
    company,
    category,
    description: description || '',
    launchDate: launchDate || 'TBD',
    source: source || '',
    status: status || 'en desarrollo',
    addedAt: new Date().toISOString()
  };

  innovationsDB.push(newInnovation);
  saveDatabase(); // Guardar en archivo JSON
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
    id: innovationsDB[index].id // No permitir cambiar ID
  };

  saveDatabase(); // Guardar cambios
  res.json(innovationsDB[index]);
});

// DELETE /api/innovations/:id - Eliminar innovación
app.delete('/api/innovations/:id', (req, res) => {
  const index = innovationsDB.findIndex(i => i.id == req.params.id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Innovación no encontrada' });
  }

  const deleted = innovationsDB.splice(index, 1);
  saveDatabase(); // Guardar cambios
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
    byQuarter: {}
  };

  innovationsDB.forEach(i => {
    // Por categoría
    stats.byCategory[i.category] = (stats.byCategory[i.category] || 0) + 1;
    
    // Por empresa
    stats.byCompany[i.company] = (stats.byCompany[i.company] || 0) + 1;
    
    // Por trimestre
    stats.byQuarter[i.launchDate] = (stats.byQuarter[i.launchDate] || 0) + 1;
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
  console.log(`\n🚀 AI Innovation Journal Backend`);
  console.log(`   Servidor corriendo en http://localhost:${PORT}`);
  console.log(`   GET  /api/innovations      - Obtener todas`);
  console.log(`   POST /api/innovations      - Agregar manual`);
  console.log(`   POST /api/sync             - Buscar nuevas`);
  console.log(`   GET  /api/stats            - Estadísticas`);
  console.log(`\n`);
});

module.exports = app;
