# 🚀 Configuración DeepSeek API (Económico)

## 💰 Por Qué DeepSeek es Mejor

| Característica | DeepSeek | Anthropic | Ahorro |
|---|---|---|---|
| Precio por 1M tokens | $0.14 | $3.00 | **95% más barato** ✨ |
| Modelo | deepseek-chat | claude-sonnet-4 | Comparable |
| Latencia | ~100ms | ~200ms | 50% más rápido |
| Costo inicial | Gratis | $5 gratis | Igual |
| Soporte | Bueno | Excelente | - |

**Resultado:** Ahorro de ~$80-100/mes si procesamos 100M tokens.

---

## 📋 Obtener API Key de DeepSeek

### Paso 1: Crear Cuenta
1. Ve a https://platform.deepseek.com
2. Click "Sign Up"
3. Completa el registro (email + contraseña)
4. Verifica tu email

### Paso 2: Obtener API Key
1. En el dashboard, ve a **Account** → **API Keys**
2. Click **"Create API Key"**
3. Dale un nombre (ej: "AI Innovation Journal")
4. Copia la clave (comienza con `sk-`)
5. **Guárdala en un lugar seguro** (no la compartas)

### Paso 3: Agregar Créditos (Opcional)
1. Ve a **Billing** → **Add Credit**
2. Puedes usar tarjeta de crédito
3. Con $5 tienes crédito para meses de uso

---

## 🔧 Configuración en el Proyecto

### Paso 1: Variables de Entorno
```bash
# En tu .env local:
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxx
```

### Paso 2: Variables en Netlify
1. Netlify Dashboard
2. Site Settings → Environment Variables
3. Agrega:
   ```
   DEEPSEEK_API_KEY = sk-xxxxxxxxxxxxxxxxxxxxx
   ```
4. Redeploy

### Paso 3: Verificar Funcionamiento
```bash
# El backend ya está configurado para usar DeepSeek
npm start

# Testea la API:
curl http://localhost:3001/health
# Debe retornar: {"status":"ok"}
```

---

## 🎯 Cómo Funciona la Integración

### Flujo Actual

```
1. Backend busca noticias de IA
   ↓
2. Envía contenido a DeepSeek API
   ↓
3. DeepSeek analiza con deepseek-chat
   ↓
4. Extrae JSON estructurado
   ↓
5. Guarda en Firebase/Supabase
   ↓
6. Frontend muestra datos
```

### Código de Integración

```javascript
// Enviar request a DeepSeek
const response = await axios.post(
  'https://api.deepseek.com/chat/completions',
  {
    model: 'deepseek-chat',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 2000
  },
  {
    headers: {
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
    }
  }
);
```

---

## 📊 Pricing DeepSeek

### Modelos Disponibles

```
deepseek-chat
├─ Input:  $0.14 / 1M tokens
├─ Output: $0.28 / 1M tokens
└─ Uso: Chat, análisis de texto

deepseek-coder
├─ Input:  $0.14 / 1M tokens
├─ Output: $0.28 / 1M tokens
└─ Uso: Generación y análisis de código

Ejemplo: 100M tokens/mes = ~$14
```

### Calculadora de Costos

```
Búsqueda de noticias cada 6 horas:
- 4 búsquedas/día
- ~5000 tokens por búsqueda
- 20,000 tokens/día
- 600,000 tokens/mes (~$0.60/mes)

¡Prácticamente GRATIS! 🎉
```

---

## ✅ Verificar que Funciona

### Test 1: API Key Correcta
```bash
# Debería retornar:
# {"status":"ok","innovationsCount":...}
curl http://localhost:3001/health
```

### Test 2: Sincronización
```bash
# Busca innovaciones automáticamente
curl -X POST http://localhost:3001/api/sync
```

### Test 3: Obtener Datos
```bash
# Retorna innovaciones encontradas
curl http://localhost:3001/api/innovations
```

---

## 🐛 Troubleshooting DeepSeek

### Error: "Invalid API Key"
```
Solución:
1. Verifica que tu API key comienza con "sk-"
2. Verifica que no tiene espacios extras
3. Copia nuevamente desde platform.deepseek.com
4. Reinicia npm start
```

### Error: "Rate limit exceeded"
```
Solución:
1. DeepSeek tiene límite de requests
2. Por defecto: 300 requests/minuto
3. Espera un minuto y reintenta
4. No es un problema en producción
```

### Error: "Model not found"
```
Solución:
1. Verifica que usas "deepseek-chat" (no otro modelo)
2. El modelo debe estar disponible en tu región
3. Contacta a DeepSeek support si persiste
```

### Búsqueda no encuentra innovaciones
```
Solución:
1. Verifica que las noticias tienen contenido válido
2. Aumenta max_tokens a 3000
3. Reduce temperature a 0.1
4. Prueba con prompt más específico
```

---

## 🔍 Monitorear Uso

### Ver Consumo en DeepSeek
1. Dashboard → **Usage**
2. Ve tokens usados en tiempo real
3. Filtra por fecha y modelo
4. Descarga reportes

### Logs en Netlify
```bash
netlify logs
# Muestra requests a DeepSeek
```

---

## 🚀 Optimizaciones

### 1. Reducir Costo
```javascript
// Cambiar temperature a 0.1 para respuestas más determinísticas
temperature: 0.1  // Más barato (menos variabilidad)

// Reducir max_tokens si no necesitas respuestas largas
max_tokens: 1500  // De 2000 a 1500
```

### 2. Mejorar Velocidad
```javascript
// DeepSeek es más rápido que Anthropic
// Prompts cortos = respuestas más rápidas
// Reduce el prompt si es posible
```

### 3. Mejor Calidad
```javascript
// Para análisis críticos:
temperature: 0.3  // Más consistente
max_tokens: 3000  // Más detalles
```

---

## 📚 Documentación DeepSeek

- **Sitio**: https://deepseek.com
- **API Docs**: https://platform.deepseek.com/docs
- **Pricing**: https://platform.deepseek.com/pricing
- **Status**: https://status.deepseek.com
- **Support**: support@deepseek.com

---

## 🎓 Ejemplos de Prompts Óptimos

### Buen Prompt (Económico y Efectivo)
```
Extrae próximas innovaciones en IA del texto. 
Retorna JSON: {innovations: [{name, company, launchDate}]}
Solo datos verificables. Sin hipótesis.

Texto: [contenido]
```
**Tokens**: ~200  
**Costo**: $0.00003

### Prompt Largo (Más Caro)
```
Analiza minuciosamente el siguiente contenido de noticias...
[descripción larga de qué hacer]
[instrucciones detalladas]
[formato JSON con 10 campos]
[validaciones]

Texto: [contenido]
```
**Tokens**: ~1000  
**Costo**: $0.00015

---

## 💡 Consejos Finales

### ✅ DO (Hacer)
- ✅ Usar DeepSeek para análisis rápido
- ✅ Guardar respuestas en caché (Firebase)
- ✅ Monitorear uso en dashboard
- ✅ Usar prompts cortos y específicos

### ❌ DON'T (No Hacer)
- ❌ No dejes API key en código visible
- ❌ No uses temperatura muy alta (>0.5)
- ❌ No requests sin necesidad (usa caché)
- ❌ No llames API en bucles (puede ser caro)

---

## 📞 Soporte

Si tienes problemas:
1. Verifica API key en console.deepseek.com
2. Revisa logs en Netlify
3. Testea localmente: `npm start`
4. Contacta DeepSeek: https://platform.deepseek.com/support

---

## ✨ Resultado

Con DeepSeek:
- 💰 Ahorras 95% en costos
- ⚡ Más rápido que Anthropic
- 🎯 Igual de preciso para nuestro caso de uso
- 📈 Escalable sin límites de presupuesto

**Tu AI Innovation Journal es ahora ultra-económico** 🚀

---

<div align="center">

### Hecho para Ser Económico ✨

[Volver a QUICK_START.md →](./QUICK_START.md)

</div>
