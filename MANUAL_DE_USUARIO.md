# 📖 Manual de Usuario - Simulador de Campos Eléctricos v2.1

## 🎯 Introducción

El **Simulador de Campos Eléctricos v1.0** es una herramienta educativa interactiva diseñada para visualizar y estudiar campos electromagnéticos. Permite trabajar con cargas puntuales, distribuciones continuas de carga, y realizar ejercicios interactivos para el aprendizaje de conceptos de electromagnetismo.

---

## 🚀 Inicio Rápido

### 1. **Ejecución del Simulador**
- **Opción 1**: Abrir directamente `index.html` en un navegador web
- **Opción 2**: Usar el servidor local ejecutando `server.bat` (recomendado)
- **Requisitos**: Navegador web moderno (Chrome, Firefox, Edge, Safari)

### 2. **Primera Interacción**
1. Al abrir el simulador, verás un lienzo negro donde aparecerán las simulaciones
2. En el panel izquierdo encontrarás todos los controles
3. Por defecto, está seleccionado el modo "Cargas puntuales"

---

## 🎛️ Interfaz de Usuario

### **Panel de Control (Izquierda)**
- **Tipo de simulación**: Selector principal de modo
- **Configuración del lienzo**: Dimensiones del área de simulación
- **Controles específicos**: Cambian según el modo seleccionado
- **Gestión de archivos**: Guardar y cargar configuraciones

### **Área de Simulación (Centro)**
- **Lienzo interactivo**: Donde se visualizan las cargas y campos
- **Controles de ratón**: Click, arrastrar, scroll para interactuar
- **Información dinámica**: Tooltips y valores en tiempo real

### **Panel de Información (Inferior)**
- **Estado actual**: Información sobre la simulación activa
- **Instrucciones**: Ayuda contextual según el modo
- **Resultados**: Feedback en ejercicios y cálculos

---

## 🔬 Modos de Simulación

### 1️⃣ **Cargas Puntuales**

#### **Descripción**
Simula el campo eléctrico generado por cargas discretas en el espacio.

#### **Cómo usar**
1. **Configurar la carga**:
   - **Magnitud**: Valor entre -10 y +10 (unidades de carga)
   - **Signo**: Positiva (+) o Negativa (-)

2. **Añadir cargas**:
   - Clic en "➕ Añadir carga"
   - Haz clic en el lienzo donde quieras colocarla

3. **Interacciones**:
   - **Arrastrar**: Mueve las cargas existentes
   - **Eliminar**: Clic derecho sobre una carga
   - **Información**: Hover sobre una carga para ver detalles

#### **Visualización**
- **Cargas positivas**: Círculos azul claro con signo +
- **Cargas negativas**: Círculos rojo/rosa con signo -
- **Líneas de campo**: Vectores que muestran dirección e intensidad
- **Colores**: Intensidad del campo (rojo = fuerte, azul = débil)

---

### 2️⃣ **Distribuciones Continuas**

#### **Descripción**
Simula campos eléctricos de distribuciones continuas de carga con geometrías específicas.

#### **Geometrías Disponibles**

##### **Línea Infinita**
- **Densidad**: λ (C/m)
- **Visualización**: Línea vertical continua
- **Campo**: Radial desde la línea

##### **Línea Finita**
- **Densidad**: λ (C/m)
- **Parámetro**: Longitud (0.1 - 10 m)
- **Visualización**: Segmento de línea
- **Campo**: Variable según la distancia

##### **Anillo**
- **Densidad**: λ (C/m)
- **Parámetro**: Radio (0.1 - 5 m)
- **Visualización**: Círculo
- **Campo**: Característico de simetría circular

##### **Disco**
- **Densidad**: σ (C/m²)
- **Parámetro**: Radio (0.1 - 5 m)
- **Visualización**: Círculo relleno
- **Campo**: Perpendicular al disco

##### **Esfera**
- **Densidad**: ρ (C/m³)
- **Parámetro**: Radio (0.1 - 5 m)
- **Visualización**: Círculo con sombreado
- **Campo**: Radial desde el centro

##### **Cilindro Infinito**
- **Densidad**: ρ (C/m³)
- **Parámetro**: Radio (0.1 - 5 m)
- **Visualización**: Cilindro vertical
- **Campo**: Radial desde el eje

##### **Placas Paralelas**
- **Densidad**: σ (C/m²)
- **Parámetros**: 
  - Ancho (0.5 - 8 m)
  - Separación (0.2 - 5 m)
- **Visualización**: Dos placas verticales con símbolos de carga
- **Campo**: Uniforme entre las placas, con efectos de borde
- **Aplicación**: Ideal para estudiar capacitores de placas planas

#### **Cómo usar**
1. **Seleccionar geometría**: Menú desplegable "Geometría"
2. **Configurar densidad**: Valor numérico (positivo o negativo)
3. **Ajustar parámetros**: Según la geometría seleccionada
4. **Añadir**: Clic en "➕ Añadir distribución"
5. **Colocar**: Clic en el lienzo para posicionar

#### **Interacciones**
- **Mover**: Arrastrar la distribución
- **Editar**: Doble clic para cambiar parámetros
- **Eliminar**: Clic derecho

---

### 3️⃣ **Superposición Mixta**

#### **Descripción**
Combina cargas puntuales y distribuciones continuas en una sola simulación.

#### **Cómo usar**
1. **Cambiar entre tipos**: Usa las pestañas para alternar
2. **Añadir elementos**: Según las instrucciones de cada tipo
3. **Observar superposición**: El campo total es la suma vectorial
4. **Analizar interacciones**: Efectos combinados de ambos tipos

#### **Casos de Estudio Recomendados**
- Carga puntual cerca de una línea infinita
- Esfera cargada con cargas puntuales externas
- Anillo con carga puntual en el centro

---

### 4️⃣ **Ejercicios Interactivos**

#### **Descripción**
Sistema educativo con preguntas guiadas y evaluación automática.

#### **Ejercicios Disponibles**

##### **1. Campo Eléctrico Básico** (Básico - 10 min)
- **Temas**: Unidades, intensidad, cálculos básicos
- **Objetivo**: Comprender conceptos fundamentales

##### **2. Principio de Superposición** (Intermedio - 15 min)
- **Temas**: Superposición, suma vectorial, cancelación
- **Objetivo**: Entender cómo se combinan los campos

##### **3. Líneas de Campo Eléctrico** (Básico - 12 min)
- **Temas**: Líneas de campo, densidad, dirección
- **Objetivo**: Interpretar visualizaciones de campo

##### **4. Potencial Eléctrico** (Avanzado - 20 min)
- **Temas**: Potencial, gradiente, energía
- **Objetivo**: Relacionar campo y potencial

##### **5. Análisis de Fuerzas** (Intermedio - 18 min)
- **Temas**: Ley de Coulomb, fuerzas, equilibrio
- **Objetivo**: Aplicar principios físicos

#### **Tipos de Preguntas**
- **Opción múltiple**: Selecciona la respuesta correcta
- **Respuesta numérica**: Ingresa un valor calculado
- **Interacción por clic**: Señala puntos en el lienzo

#### **Cómo usar**
1. **Seleccionar ejercicio**: Menú desplegable
2. **Leer descripción**: Contexto y objetivos
3. **Responder preguntas**: Según el tipo
4. **Usar pistas**: Botón "💡 Pista" para ayuda
5. **Verificar respuestas**: Botón "✓ Comprobar"
6. **Avanzar**: Botón "➡️ Siguiente"

#### **Sistema de Evaluación**
- **Puntuación en tiempo real**: Feedback inmediato
- **Explicaciones**: Razones de respuestas correctas/incorrectas
- **Progreso visual**: Barra de avance
- **Resumen final**: Puntuación total y áreas de mejora

---

## 💾 Gestión de Configuraciones

### **Guardar Configuraciones**
1. **Preparar simulación**: Configura cargas, distribuciones, visualización
2. **Abrir gestor**: Botón "💾 Gestión de archivos"
3. **Guardar**: Clic en "Guardar configuración"
4. **Archivo generado**: JSON con timestamp automático

### **Cargar Configuraciones**
1. **Abrir gestor**: Botón "💾 Gestión de archivos"
2. **Seleccionar archivo**: Input de archivo
3. **Cargar**: Archivo JSON válido
4. **Validación**: Verificación automática de integridad

### **Ejemplos Incluidos**
- `ejemplo-configuracion.json`: Sistema de tres cargas
- `ejemplo-distribuciones-continuas.json`: Múltiples geometrías
- `ejemplo-ejercicios.json`: Metadata de ejercicios

### **Formato de Archivo**
```json
{
  "metadata": {
    "version": "2.0",
    "type": "configuration",
    "timestamp": "2025-10-02T...",
    "description": "Descripción de la configuración"
  },
  "canvas": {
    "width": 800,
    "height": 600,
    "background": "#0a0f1e"
  },
  "charges": [...],
  "distributions": [...],
  "visualization": {...}
}
```

---

## 🎨 Personalización

### **Configuración del Lienzo**
- **Dimensiones**: Ancho × Alto (300-1920 × 200-1080 px)
- **Color de fondo**: Selector de color (por defecto: azul oscuro)
- **Adaptación responsiva**: Ajuste automático a pantalla

### **Visualización de Campo**
- **Densidad de vectores**: Ajustable según rendimiento
- **Escala de colores**: Representación de intensidad
- **Transparencia**: Control de opacidad de elementos

### **Accesibilidad**
- **Navegación por teclado**: Todos los controles accesibles
- **Etiquetas ARIA**: Descripción para lectores de pantalla
- **Alto contraste**: Colores optimizados para visibilidad

---

## 🔧 Solución de Problemas

### **Problemas Comunes**

#### **El simulador no carga**
- ✅ **Verificar navegador**: Usar versión actualizada
- ✅ **Habilitar JavaScript**: Requerido para funcionamiento
- ✅ **Comprobar archivos**: Todos los archivos en la misma carpeta

#### **Rendimiento lento**
- ✅ **Reducir dimensiones**: Canvas más pequeño
- ✅ **Menos cargas**: Eliminar elementos innecesarios
- ✅ **Cerrar otras pestañas**: Liberar memoria del navegador

#### **Archivos no cargan**
- ✅ **Formato JSON válido**: Verificar sintaxis
- ✅ **Versión compatible**: Archivos de v2.0 o superior
- ✅ **Tamaño del archivo**: No exceder límites del navegador

#### **Ejercicios no funcionan**
- ✅ **Seleccionar ejercicio**: Elegir del menú desplegable
- ✅ **Completar campos**: Responder todas las preguntas
- ✅ **JavaScript habilitado**: Requerido para interactividad

---

## 📚 Conceptos Físicos

### **Campo Eléctrico**
- **Definición**: Fuerza por unidad de carga (N/C)
- **Dirección**: Desde cargas positivas hacia negativas
- **Principio de superposición**: Los campos se suman vectorialmente

### **Ley de Coulomb**
```
F = k × |q₁ × q₂| / r²
```
- **k**: Constante de Coulomb (8.99 × 10⁹ N⋅m²/C²)
- **q₁, q₂**: Magnitudes de las cargas
- **r**: Distancia entre cargas

### **Distribuciones Continuas**
- **Densidad lineal λ**: Carga por unidad de longitud (C/m)
- **Densidad superficial σ**: Carga por unidad de área (C/m²)
- **Densidad volumétrica ρ**: Carga por unidad de volumen (C/m³)

---

## 🎓 Uso Educativo

### **Para Estudiantes**
1. **Exploración libre**: Experimenta con diferentes configuraciones
2. **Ejercicios guiados**: Completa los 5 ejercicios disponibles
3. **Verificación visual**: Observa cómo cambia el campo
4. **Casos límite**: Prueba situaciones extremas

### **Para Docentes**
1. **Demostraciones**: Usa configuraciones predefinidas
2. **Ejercicios personalizados**: Crea configuraciones específicas
3. **Evaluación**: Sistema de puntuación automático
4. **Progresión gradual**: Ejercicios de básico a avanzado

### **Estrategias de Aprendizaje**
- **Predicción**: Anticipa resultados antes de simular
- **Comparación**: Contrasta diferentes configuraciones
- **Análisis cuantitativo**: Relaciona visualización con cálculos
- **Síntesis**: Combina conceptos en superposición mixta

---

## 🔄 Actualizaciones y Desarrollo

### **Versión Actual: v1.0**
- **Distribuciones continuas**: 7 geometrías implementadas
- **Ejercicios interactivos**: 5 módulos educativos
- **Superposición mixta**: Combinación de elementos
- **Gestión de archivos**: Guardar/cargar configuraciones

### **Próximas Funcionalidades**
- **Animaciones temporales**: Evolución del campo en el tiempo
- **Potencial eléctrico**: Visualización de superficies equipotenciales
- **Exportación de imágenes**: Guardar capturas de simulaciones
- **Más ejercicios**: Expansión del sistema educativo

### **Reportar Problemas**
Si encuentras errores o tienes sugerencias:
1. **Descripción detallada**: Qué pasó y qué esperabas
2. **Pasos para reproducir**: Cómo recrear el problema
3. **Configuración**: Navegador, SO, archivos utilizados
4. **Capturas**: Imágenes o videos del problema

---

## 📋 Especificaciones Técnicas

### **Requisitos del Sistema**
- **Navegador**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **JavaScript**: Habilitado y funcional
- **Memoria**: Mínimo 2GB RAM recomendados
- **Resolución**: 1024×768 mínimo, 1920×1080 recomendado

### **Archivos del Proyecto**
- `index.html`: Interfaz principal
- `script.js`: Lógica de simulación (orientada a objetos)
- `styles.css`: Estilos y diseño responsivo
- `ejemplo-*.json`: Configuraciones de demostración
- `server.bat`: Servidor local para desarrollo
- `README.md`: Documentación técnica

### **Arquitectura**
- **Orientación a objetos**: Clases especializadas para cada componente
- **Separación de responsabilidades**: Física, renderizado, UI
- **Gestión de estado**: Estado centralizado y tipado
- **Optimización**: Algoritmos eficientes para rendimiento

---

## 🏆 Casos de Uso Avanzados

### **Investigación Educativa**
- **Análisis de dipolo**: Configuración de cargas ±q
- **Líneas equipotenciales**: Combinación campo-potencial
- **Blindaje electrostático**: Conductor con carga interna
- **Capacitores**: Placas paralelas con distribuciones

### **Demostraciones Avanzadas**
- **Principio de jaula de Faraday**: Conductor hueco
- **Campo en conductores**: Distribución superficial
- **Efecto de las puntas**: Concentración de campo
- **Superposición compleja**: Múltiples elementos

---

¡Explora, experimenta y aprende con el Simulador de Campos Eléctricos v2.1! 🚀⚡

---
