# ⚡ Quick Start: Cómo Empezar en 5 Minutos

## 🎯 Objetivo
Tendrás tu **AI Innovation Journal** publicado en Netlify en menos de 5 minutos.

---

## 📌 Paso 0: Requisitos Previos
- [ ] Node.js 18+ instalado ([nodejs.org](https://nodejs.org))
- [ ] Cuenta en GitHub (gratis: [github.com](https://github.com))
- [ ] Cuenta en Netlify (gratis: [netlify.com](https://netlify.com))
- [ ] API Key de Anthropic (gratis: [console.anthropic.com](https://console.anthropic.com))

---

## 🚀 Paso 1: Clonar/Descargar Archivos (1 min)

### Opción A: Con Git
```bash
# Crear carpeta
mkdir ai-journal && cd ai-journal

# Inicializar Git
git init
git config user.email "tu@email.com"
git config user.name "Tu Nombre"

# Crear rama main
git checkout -b main
```

### Opción B: Manual
Descarga todos los archivos de este proyecto y cópialos a una carpeta.

---

## 📦 Paso 2: Instalar Dependencias (1 min)

```bash
# Instalar paquetes
npm install

# Verificar que todo está bien
npm --version  # v9 o superior
node --version # v18 o superior
```

---

## 🔑 Paso 3: Configurar API Keys (1 min)

### 3.1 Obtener API Key de DeepSeek
1. Ve a [platform.deepseek.com](https://platform.deepseek.com)
2. Crea cuenta (es gratis)
3. Copia tu API Key
4. Nunca compartas esta clave
5. **Mucho más económica que Anthropic** (100x más barata)

### 3.2 Crear archivo `.env`
```bash
# Copia el template
cp .env.example .env

# Edita .env y agrega:
DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxx
FRONTEND_URL=http://localhost:3000
```

---

## ✅ Paso 4: Testear Localmente (1 min)

### Terminal 1 - Backend
```bash
npm start
# Deberías ver: 🚀 Server running on http://localhost:3001
```

### Terminal 2 - Test API
```bash
curl http://localhost:3001/api/innovations
# Deberías ver JSON con innovaciones
```

¡Ya funciona localmente! 🎉

---

## 🌐 Paso 5: Subir a GitHub (1 min)

```bash
# Preparar archivos
git add .
git commit -m "Initial commit: AI Innovation Journal"
git branch -M main

# Crear repositorio en GitHub
# 1. Ve a github.com/new
# 2. Nombre: ai-innovation-journal
# 3. Click "Create Repository"
# 4. Copia el comando que aparece:

git remote add origin https://github.com/TU_USUARIO/ai-innovation-journal.git
git push -u origin main
```

---

## 🚢 Paso 6: Conectar a Netlify (Automático)

### Opción A: Desde Netlify Dashboard (Recomendado)
1. Ve a [app.netlify.com](https://app.netlify.com)
2. Click **"Add new site"** → **"Import an existing project"**
3. Selecciona **GitHub**
4. Busca `ai-innovation-journal`
5. Click **"Deploy"**
6. ¡Listo! Netlify hará el deploy automático

### Opción B: Con CLI
```bash
npm install -g netlify-cli
netlify login
netlify deploy --prod
```

---

## 🔐 Paso 7: Agregar Variables de Entorno a Netlify (1 min)

En Netlify Dashboard:
1. Tu Sitio → **Site Settings**
2. **Environment** → **Environment Variables**
3. Agrega:
   ```
   DEEPSEEK_API_KEY = sk-xxxxxxxxxxxxxxxxxxxxx
   FRONTEND_URL = https://tu-sitio.netlify.app
   ```
4. Guarda y re-deploy

---

## ✨ ¡Listo!

Tu app está en línea en: `https://tu-sitio.netlify.app` 🎉

---

## 📝 Próximos Pasos (Opcional)

### 1. Agregar Base de Datos (Firebase)
- Ve a [firebase.google.com](https://firebase.google.com)
- Crea proyecto
- Obtén credenciales
- Agrega a `.env` en Netlify

### 2. Configurar Dominio Personalizado
- En Netlify → Site Settings → Domain Management
- Agrega tu propio dominio

### 3. Mejorar Búsqueda Automática
- Edita `backend-server.js`
- Agrega más fuentes de noticias
- Crea cron job para sincronizar cada 6 horas

### 4. Admin Dashboard
- Crea página `/admin` para editar innovaciones
- Agrega autenticación

---

## 🆘 Si Algo Falla

### Error: "Cannot find module 'express'"
```bash
rm -rf node_modules
npm install
```

### Error: "ANTHROPIC_API_KEY not found"
- ✅ Verifica que `.env` existe
- ✅ Verifica que está configurado en Netlify
- ✅ No subas `.env` a GitHub (revisa `.gitignore`)

### Error: "Port 3001 already in use"
```bash
# Usa otro puerto
PORT=3002 npm start
```

### El frontend no conecta con el backend
- ✅ Backend debe estar corriendo: `npm start`
- ✅ Backend en: http://localhost:3001
- ✅ Frontend en: http://localhost:3000 (Vite)

---

## 📞 Documentación Completa

Para más detalles, lee:
- **[GUIA_DEPLOYMENT.md](./GUIA_DEPLOYMENT.md)** - Guía detallada
- **[README.md](./README.md)** - Documentación completa

---

## 🎓 Lo que Aprendiste

✅ Clonar/descargar un proyecto  
✅ Instalar dependencias con npm  
✅ Configurar variables de entorno  
✅ Testear localmente  
✅ Subir a GitHub  
✅ Deployar a Netlify  
✅ Publicar un proyecto real en Internet  

**¡Felicidades! 🚀**

---

<div align="center">

### Hecho con ❤️

[⬆ Volver al inicio](#-quick-start-cómo-empezar-en-5-minutos)

</div>
